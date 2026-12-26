import { useEffect, useRef } from 'react'

interface CoinShowerProps {
  intensity?: 'normal' | 'jackpot'
  origin?: { x: number; y: number } | null
  onComplete?: () => void
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  rotationSpeed: number
  alpha: number
  scaleX: number
  color: string
  sparkle: boolean
}

const GOLD_COLORS = ['#fbbf24', '#f59e0b', '#d97706', '#fef08a', '#ffffff']

export default function CoinShower({ intensity = 'normal', origin = null, onComplete }: CoinShowerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const count = 18
    const particles: Particle[] = []

    const originX = origin?.x ?? canvas.width / 2
    const originY = origin?.y ?? canvas.height * 0.39
    const minSpeed = 1.5
    const maxSpeed = 4
    const upwardBoost = 9
    const minRadius = 4.5
    const maxRadius = 9
    const spreadX = 15
    const spreadY = 5
    const sparkleThreshold = 1 - 0.45

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed)

      particles.push({
        x: originX + (Math.random() - 0.5) * spreadX,
        y: originY + (Math.random() - 0.5) * spreadY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - upwardBoost,
        radius: minRadius + Math.random() * (maxRadius - minRadius),
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        alpha: 1,
        scaleX: Math.cos(Math.random() * Math.PI),
        color: GOLD_COLORS[Math.floor(Math.random() * GOLD_COLORS.length)],
        sparkle: Math.random() > sparkleThreshold,
      })
    }

    let animationId: number
    const gravity = 0.8
    const drag = 0.94
    const startTime = Date.now()
    const duration = 700

    const render = () => {
      const elapsed = Date.now() - startTime
      if (elapsed > duration) {
        onCompleteRef.current?.()
        return
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particles.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        p.vy += gravity
        p.vx *= drag
        p.rotation += p.rotationSpeed
        p.scaleX = Math.cos(p.rotation)

        if (elapsed > duration * 0.6) {
          p.alpha = Math.max(0, 1 - (elapsed - duration * 0.6) / (duration * 0.4))
        }

        ctx.save()
        ctx.globalAlpha = p.alpha
        ctx.translate(p.x, p.y)

        if (p.sparkle) {
          // 반짝이 별 파티클
          ctx.rotate(p.rotation)
          ctx.fillStyle = p.color
          ctx.beginPath()
          for (let s = 0; s < 4; s++) {
            ctx.lineTo(Math.cos((s * Math.PI) / 2) * p.radius, Math.sin((s * Math.PI) / 2) * p.radius)
            ctx.lineTo(
              Math.cos(((s + 0.5) * Math.PI) / 2) * (p.radius * 0.3),
              Math.sin(((s + 0.5) * Math.PI) / 2) * (p.radius * 0.3)
            )
          }
          ctx.closePath()
          ctx.fill()
        } else {
          // 회전하는 황금 코인
          ctx.scale(p.scaleX, 1)
          ctx.beginPath()
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2)
          ctx.fillStyle = p.color
          ctx.fill()

          // 코인 테두리
          ctx.lineWidth = 2
          ctx.strokeStyle = '#b45309'
          ctx.stroke()

          // 코인 중앙 각인
          ctx.fillStyle = '#b45309'
          ctx.font = `bold ${Math.round(p.radius * 0.9)}px sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('G', 0, 0)
        }

        ctx.restore()
      })

      animationId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationId)
    }
  }, [intensity, origin?.x, origin?.y])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 w-full h-full"
    />
  )
}
