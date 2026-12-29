import { useEffect, useRef, useState } from 'react'

export interface SantaBatchPlayer {
  id: string
  nickname: string
  gold: number
}

export interface SantaBatchTarget {
  id: string
  nickname: string
  prevGold: number
  take: number
}

interface SantaBatchViewProps {
  pct: number
  myNickname: string
  others: SantaBatchPlayer[]
  targets: SantaBatchTarget[]
  onFinish: (totalGained: number) => void
  onContinue: () => void
}

interface ArcParticle {
  el: HTMLDivElement
  sx: number
  sy: number
  cx: number
  cy: number
  ex: number
  ey: number
  start: number
  dur: number
}

// 공통 확정 규격 (산타 · 흑화한 산타 · 약탈 통일)
const START_DELAY_MS = 200
const WAVES = 5
const STEP_MS = 85
const FLIGHT_DUR_MS = 480
const SEQ_BADGE_STEP_MS = 150
const HEADER_LEAD_MS = 260
const COLLECT_FLIGHT_TOTAL_MS = (WAVES - 1) * STEP_MS + FLIGHT_DUR_MS // 820ms

export default function SantaBatchView({
  pct,
  myNickname,
  others,
  targets,
  onFinish,
  onContinue,
}: SantaBatchViewProps) {
  const [hitMap, setHitMap] = useState<Record<string, { take: number; afterGold: number }>>({})
  const [done, setDone] = useState(false)
  const [heroBump, setHeroBump] = useState(false)

  const heroTitleRef = useRef<HTMLParagraphElement>(null)
  const heroSlotRef = useRef<HTMLDivElement>(null)
  const fxLayerRef = useRef<HTMLDivElement>(null)
  const badgeRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  // 순차 150ms 회수 + 5연발 · 85ms · 480ms 상단 포물선(단일 rAF) + 연속 롤업 + -260ms 헤더 동기화
  useEffect(() => {
    const timers: number[] = []
    const particles: ArcParticle[] = []
    let rafId: number | null = null
    let sumRafId: number | null = null
    let displayedSum = 0
    let disposed = false

    const setSumText = (val: number) => {
      displayedSum = val
      const el = heroTitleRef.current
      if (el) {
        el.innerHTML = `+${val.toLocaleString()}<span style="margin-left:0.12em">G</span>`
      }
    }

    const animateSumTo = (target: number, dur: number) => {
      if (sumRafId !== null) {
        window.cancelAnimationFrame(sumRafId)
        sumRafId = null
      }
      const from = displayedSum
      if (target === from || dur <= 0) {
        setSumText(target)
        return
      }
      const t0 = performance.now()
      const step = (now: number) => {
        if (disposed) return
        const p = Math.min(1, (now - t0) / dur)
        const eased = 1 - Math.pow(1 - p, 3)
        setSumText(Math.round(from + (target - from) * eased))
        if (p < 1) {
          sumRafId = window.requestAnimationFrame(step)
        } else {
          setSumText(target)
          sumRafId = null
        }
      }
      sumRafId = window.requestAnimationFrame(step)
    }

    const ensureRaf = () => {
      if (rafId !== null || disposed) return
      const tick = (now: number) => {
        if (disposed) return
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i]
          const elapsed = now - p.start
          if (elapsed < 0) continue
          const raw = elapsed / p.dur
          if (raw >= 1) {
            p.el.remove()
            particles.splice(i, 1)
            continue
          }
          const t = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
          const inv = 1 - t
          const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.ex
          const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ey
          const scale = 0.78 + 0.22 * (1 - raw)
          p.el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale3d(${scale}, ${scale}, 1)`
          p.el.style.opacity = raw > 0.82 ? String((1 - raw) / 0.18) : (raw < 0.1 ? String(raw / 0.1) : '1')
        }
        if (particles.length > 0) rafId = window.requestAnimationFrame(tick)
        else rafId = null
      }
      rafId = window.requestAnimationFrame(tick)
    }

    const queueCoinStream = (sx: number, sy: number, ex: number, ey: number) => {
      const layerEl = fxLayerRef.current
      if (!layerEl) return
      const baseNow = performance.now()
      const frag = document.createDocumentFragment()
      const lift = Math.min(180, Math.abs(sx - ex) * 0.32 + 68)
      const cx = (sx + ex) / 2
      const cy = Math.min(sy, ey) - lift

      for (let w = 0; w < WAVES; w++) {
        const el = document.createElement('div')
        el.className = 'santa-arc-coin'
        el.textContent = 'G'
        el.style.opacity = '0'
        frag.appendChild(el)
        particles.push({
          el,
          sx,
          sy,
          cx,
          cy,
          ex,
          ey,
          start: baseNow + w * STEP_MS,
          dur: FLIGHT_DUR_MS,
        })
      }
      layerEl.appendChild(frag)
      ensureRaf()
    }

    setSumText(0)
    let runningSum = 0
    const totalGained = targets.reduce((sum, t) => sum + t.take, 0)

    targets.forEach((t, idx) => {
      const tid = window.setTimeout(() => {
        if (disposed) return
        runningSum += t.take
        setHitMap(prev => ({
          ...prev,
          [t.id]: { take: t.take, afterGold: Math.max(0, t.prevGold - t.take) },
        }))
        setHeroBump(true)
        timers.push(window.setTimeout(() => setHeroBump(false), 120))

        const badgeEl = badgeRefs.current[t.id]
        const heroEl = heroSlotRef.current
        if (badgeEl && heroEl) {
          const fr = badgeEl.getBoundingClientRect()
          const tr = heroEl.getBoundingClientRect()
          queueCoinStream(
            fr.left + fr.width / 2,
            fr.top + fr.height / 2,
            tr.left + tr.width / 2,
            tr.top + tr.height / 2
          )
        }
        animateSumTo(runningSum, COLLECT_FLIGHT_TOTAL_MS)
      }, START_DELAY_MS + idx * SEQ_BADGE_STEP_MS)
      timers.push(tid)
    })

    const sumDoneAt =
      targets.length > 0
        ? START_DELAY_MS + (targets.length - 1) * SEQ_BADGE_STEP_MS + COLLECT_FLIGHT_TOTAL_MS
        : START_DELAY_MS

    timers.push(
      window.setTimeout(() => {
        if (disposed) return
        onFinishRef.current(totalGained)
      }, Math.max(0, sumDoneAt - HEADER_LEAD_MS))
    )

    timers.push(
      window.setTimeout(() => {
        if (disposed) return
        setDone(true)
      }, sumDoneAt)
    )

    return () => {
      disposed = true
      timers.forEach(window.clearTimeout)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (sumRafId !== null) window.cancelAnimationFrame(sumRafId)
      particles.forEach(p => p.el.remove())
    }
  }, [targets])

  // 완료 후 Space / Enter → 다음 문제
  useEffect(() => {
    if (!done) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter') {
        e.preventDefault()
        onContinue()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [done, onContinue])

  return (
    <main
      onClick={done ? onContinue : undefined}
      className={`flex-1 flex flex-col px-5 pt-[28px] pb-12 w-full animate-[fadeIn_0.25s_ease] ${
        done ? 'cursor-pointer' : ''
      }`}
    >
      <div className="max-w-[850px] mx-auto w-full flex flex-col">
        <div className="w-full flex items-center justify-between gap-6">
          <div className="flex-1 min-w-0 flex flex-col justify-center items-start gap-2 text-left">
            <p
              ref={heroTitleRef}
              className="text-[32px] font-black tracking-[0.01em] leading-tight text-green-700 tabular-nums"
            >
              +0<span className="ml-[0.12em]">G</span>
            </p>
            <p className="text-[16px] font-semibold text-[#3c6eaf] leading-snug break-keep">
              산타가 {targets.length}명의 골드를 {pct}%씩 모아 {myNickname}님께 선물합니다.
            </p>
          </div>

          <div
            ref={heroSlotRef}
            className="w-[170px] h-[170px] sm:w-[194px] sm:h-[194px] shrink-0 flex items-center justify-center overflow-visible mix-blend-multiply pointer-events-none"
          >
            <img
              src="/img/01/산타.webp"
              alt="산타"
              draggable={false}
              className="w-full h-full object-contain block pointer-events-none transition-transform duration-150"
              style={{
                transform: heroBump ? 'translateY(-4%) scale(1.64)' : 'translateY(-4%) scale(1.52)',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 min-[640px]:grid-cols-3 min-[860px]:grid-cols-4 gap-x-[10px] gap-y-[20px] w-full mt-[28px]">
          {others.map(p => {
            const hit = hitMap[p.id]
            const isDim = done && !hit
            const shownGold = hit ? hit.afterGold : p.gold
            return (
              <div
                key={p.id}
                ref={el => { badgeRefs.current[p.id] = el }}
                className={`relative w-full min-w-0 rounded-[12px] px-[16px] py-[14px] flex items-center justify-between gap-2 border-[1.7px] transition-all duration-200 ${
                  hit
                    ? 'bg-[#fee2e2] border-[#dc2626] shadow-[1.5px_1.5px_0_#dc2626]'
                    : 'bg-white border-black shadow-[1.5px_1.5px_0_#000000]'
                } ${isDim ? 'opacity-45' : ''}`}
              >
                {hit && (
                  <span className="santa-float-tag">
                    -{hit.take.toLocaleString()}
                    <span className="ml-[0.12em]">G</span>
                  </span>
                )}
                <p className="font-bold text-black text-[16px] leading-tight truncate flex-1 min-w-0">
                  {p.nickname}
                </p>
                <p
                  className={`text-right text-[16px] font-extrabold tabular-nums shrink-0 whitespace-nowrap inline-flex items-baseline ${
                    hit ? 'text-[#dc2626]' : 'text-[#0000ff]'
                  }`}
                >
                  {shownGold.toLocaleString()}
                  <span className="ml-[0.12em]">G</span>
                </p>
              </div>
            )
          })}
        </div>

        <div className="mt-[32px] min-h-[36px] flex items-center justify-center">
          <p
            className={`text-[22px] font-bold tracking-[0.02em] text-black transition-opacity duration-200 ${
              done ? 'opacity-100 animate-continue-pulse' : 'opacity-0 pointer-events-none'
            }`}
          >
            화면을 눌러 계속합니다.
          </p>
        </div>
      </div>

      <div
        ref={fxLayerRef}
        className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
        style={{ contain: 'layout style size' }}
      />

      <style>{`
        .santa-float-tag {
          position: absolute;
          top: -16px;
          right: 6.4px;
          font-size: 16px;
          font-weight: 800;
          line-height: 1.1;
          padding: 2px 8px;
          border-radius: 7px;
          background: #fff;
          color: #dc2626;
          border: 1.6px solid #dc2626;
          box-shadow: 1.5px 1.5px 0 rgba(0, 0, 0, 0.18);
          font-variant-numeric: tabular-nums;
          display: inline-flex;
          align-items: baseline;
          white-space: nowrap;
          pointer-events: none;
          z-index: 5;
          animation: santaFloatUp 0.34s cubic-bezier(.22, 1, .36, 1) forwards;
        }
        @keyframes santaFloatUp {
          from { opacity: 0; transform: translateY(8px) scale(0.8); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .santa-arc-coin {
          position: fixed;
          top: 0;
          left: 0;
          width: 17px;
          height: 17px;
          border-radius: 9999px;
          background: radial-gradient(circle at 35% 30%, #fef08a, #f59e0b);
          border: 1.5px solid #92400e;
          color: #78350f;
          font-size: 10px;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          will-change: transform, opacity;
          backface-visibility: hidden;
          opacity: 0;
        }
      `}</style>
    </main>
  )
}
