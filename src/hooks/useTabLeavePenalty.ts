import { useEffect, useRef, useState } from 'react'

/**
 * 게임 중 탭 이탈(visibilitychange hidden) 또는 다른 창 전환(blur) 감지 시
 * 복귀 시점부터 penaltySeconds(기본 10초) 동안 화면 조작 및 키보드 단축키를 잠그는 훅.
 */
export function useTabLeavePenalty(enabled: boolean, penaltySeconds = 10): number {
  const [remainingSec, setRemainingSec] = useState(0)
  const leftRef = useRef(false)
  const blurTimerRef = useRef<number | null>(null)
  const endTimeRef = useRef<number | null>(null)

  // 이탈/복귀 감지
  useEffect(() => {
    if (!enabled) {
      leftRef.current = false
      endTimeRef.current = null
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current)
        blurTimerRef.current = null
      }
      return
    }

    const markLeft = () => {
      leftRef.current = true
    }

    const startPenaltyOnReturn = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current)
        blurTimerRef.current = null
      }
      if (!leftRef.current) return
      leftRef.current = false
      const targetEnd = Date.now() + penaltySeconds * 1000
      // 이미 더 긴 패널티가 남아 있다면 유지
      if (endTimeRef.current === null || targetEnd > endTimeRef.current) {
        endTimeRef.current = targetEnd
      }
      setRemainingSec(Math.max(1, Math.ceil((endTimeRef.current - Date.now()) / 1000)))
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        markLeft()
      } else {
        startPenaltyOnReturn()
      }
    }

    const handleBlur = () => {
      if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current)
      // 짧은 포커스 흔들림 방지 후 실제 다른 창 이동 시 이탈 처리
      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null
        if (!document.hasFocus()) {
          markLeft()
        }
      }, 200)
    }

    const handleFocus = () => {
      startPenaltyOnReturn()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('focus', handleFocus)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('focus', handleFocus)
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current)
        blurTimerRef.current = null
      }
    }
  }, [enabled, penaltySeconds])

  // 카운트다운 (1초 간격이 아닌 200ms 체크로 탭 복귀 직후 정확히 동기화)
  useEffect(() => {
    if (remainingSec <= 0) return

    const tick = () => {
      if (endTimeRef.current === null) {
        setRemainingSec(0)
        return
      }
      const left = Math.ceil((endTimeRef.current - Date.now()) / 1000)
      if (left <= 0) {
        endTimeRef.current = null
        setRemainingSec(0)
      } else {
        setRemainingSec(left)
      }
    }

    const id = window.setInterval(tick, 200)
    return () => window.clearInterval(id)
  }, [remainingSec > 0])

  // 패널티 중 모든 키보드 단축키(1~4, Space, Enter 등) 차단
  useEffect(() => {
    if (remainingSec <= 0) return
    const blockKey = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('keydown', blockKey, true)
    return () => window.removeEventListener('keydown', blockKey, true)
  }, [remainingSec > 0])

  return enabled ? remainingSec : 0
}
