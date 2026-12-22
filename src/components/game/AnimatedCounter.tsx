import { useEffect, useState } from 'react'

interface AnimatedCounterProps {
  value: number
  duration?: number
  className?: string
  suffix?: string
}

export default function AnimatedCounter({
  value,
  duration = 800,
  className = '',
  suffix = '',
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value)

  useEffect(() => {
    let startTimestamp: number | null = null
    const startVal = displayValue
    const diff = value - startVal

    if (diff === 0) return

    let animId: number

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)

      // easeOutExpo 이징
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
      const current = Math.round(startVal + diff * ease)

      setDisplayValue(current)

      if (progress < 1) {
        animId = requestAnimationFrame(step)
      } else {
        setDisplayValue(value)
      }
    }

    animId = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(animId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration])

  return (
    <span className={className}>
      {displayValue.toLocaleString()}
      {suffix && ` ${suffix}`}
    </span>
  )
}
