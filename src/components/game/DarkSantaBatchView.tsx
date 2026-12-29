import { useEffect, useRef, useState } from 'react'

export interface DarkSantaBatchPlayer {
  id: string
  nickname: string
  gold: number
}

export interface DarkSantaDonor {
  id: string
  nickname: string
  prevGold: number
  take: number
}

export interface DarkSantaReceiver {
  id: string
  nickname: string
  prevGold: number
  share: number
  isMe: boolean
}

interface DarkSantaBatchViewProps {
  others: DarkSantaBatchPlayer[]
  donors: DarkSantaDonor[]
  receivers: DarkSantaReceiver[]
  totalPool: number
  onDistributeMyShare: (myShare: number) => void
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
const GAP_AFTER_COLLECT_MS = 650
const RECV_BADGE_DELAY_MS = 300
const END_WAIT_MS = 600
const HEADER_LEAD_MS = 260
const COLLECT_FLIGHT_TOTAL_MS = (WAVES - 1) * STEP_MS + FLIGHT_DUR_MS // 820ms

export default function DarkSantaBatchView({
  others,
  donors,
  receivers,
  totalPool,
  onDistributeMyShare,
  onContinue,
}: DarkSantaBatchViewProps) {
  const [donorHitMap, setDonorHitMap] = useState<Record<string, { take: number; afterGold: number }>>({})
  const [recvHitMap, setRecvHitMap] = useState<Record<string, { share: number; afterGold: number }>>({})
  const [done, setDone] = useState(false)
  const [heroBump, setHeroBump] = useState(false)

  const heroTitleRef = useRef<HTMLParagraphElement>(null)
  const heroSlotRef = useRef<HTMLDivElement>(null)
  const fxLayerRef = useRef<HTMLDivElement>(null)
  const badgeRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const onDistributeMyShareRef = useRef(onDistributeMyShare)
  onDistributeMyShareRef.current = onDistributeMyShare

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

    const queueCoinStream = (pairs: Array<{ sx: number; sy: number; ex: number; ey: number }>) => {
      const layerEl = fxLayerRef.current
      if (!layerEl || pairs.length === 0) return
      const baseNow = performance.now()
      const frag = document.createDocumentFragment()
      for (let w = 0; w < WAVES; w++) {
        const start = baseNow + w * STEP_MS
        for (let i = 0; i < pairs.length; i++) {
          const { sx, sy, ex, ey } = pairs[i]
          const lift = Math.min(180, Math.abs(sx - ex) * 0.32 + 68)
          const cx = (sx + ex) / 2
          const cy = Math.min(sy, ey) - lift
          const el = document.createElement('div')
          el.className = 'dark-santa-arc-coin'
          el.textContent = 'G'
          el.style.opacity = '0'
          frag.appendChild(el)
          particles.push({ el, sx, sy, cx, cy, ex, ey, start, dur: FLIGHT_DUR_MS })
        }
      }
      layerEl.appendChild(frag)
      ensureRaf()
    }

    const bumpHero = () => {
      setHeroBump(true)
      timers.push(window.setTimeout(() => setHeroBump(false), 120))
    }

    setSumText(0)
    const collectSpan = WAVES * STEP_MS
    const distStart = START_DELAY_MS + collectSpan + GAP_AFTER_COLLECT_MS

    // 1단계: 상위 k명 동시 회수
    timers.push(
      window.setTimeout(() => {
        if (disposed) return
        const heroEl = heroSlotRef.current
        if (!heroEl) return
        const hr = heroEl.getBoundingClientRect()
        const hx = hr.left + hr.width / 2
        const hy = hr.top + hr.height / 2

        const nextDonorMap: Record<string, { take: number; afterGold: number }> = {}
        const pairs: Array<{ sx: number; sy: number; ex: number; ey: number }> = []
        donors.forEach(d => {
          nextDonorMap[d.id] = { take: d.take, afterGold: Math.max(0, d.prevGold - d.take) }
          const badgeEl = badgeRefs.current[d.id]
          if (badgeEl) {
            const fr = badgeEl.getBoundingClientRect()
            pairs.push({ sx: fr.left + fr.width / 2, sy: fr.top + fr.height / 2, ex: hx, ey: hy })
          }
        })
        setDonorHitMap(nextDonorMap)
        bumpHero()
        queueCoinStream(pairs)
        animateSumTo(totalPool, COLLECT_FLIGHT_TOTAL_MS)
      }, START_DELAY_MS)
    )

    // 2단계: 나머지 참가자(나 포함) 동시 분배
    timers.push(
      window.setTimeout(() => {
        if (disposed) return
        const heroEl = heroSlotRef.current
        if (!heroEl) return
        const hr = heroEl.getBoundingClientRect()
        const hx = hr.left + hr.width / 2
        const hy = hr.top + hr.height / 2

        const headerAnchor = document.getElementById('player-header-gold-anchor')
        const pairs: Array<{ sx: number; sy: number; ex: number; ey: number }> = []
        const nextRecvMap: Record<string, { share: number; afterGold: number }> = {}
        let myShare = 0

        receivers.forEach(r => {
          if (r.isMe) {
            myShare = r.share
            if (headerAnchor) {
              const tr = headerAnchor.getBoundingClientRect()
              pairs.push({ sx: hx, sy: hy, ex: tr.left + tr.width / 2, ey: tr.top + tr.height / 2 })
            }
          } else {
            nextRecvMap[r.id] = { share: r.share, afterGold: r.prevGold + r.share }
            const badgeEl = badgeRefs.current[r.id]
            if (badgeEl) {
              const tr = badgeEl.getBoundingClientRect()
              pairs.push({ sx: hx, sy: hy, ex: tr.left + tr.width / 2, ey: tr.top + tr.height / 2 })
            }
          }
        })

        bumpHero()
        queueCoinStream(pairs)

        // 배지 초록 강조/태그 (300ms)
        timers.push(
          window.setTimeout(() => {
            if (disposed) return
            setRecvHitMap(nextRecvMap)
          }, RECV_BADGE_DELAY_MS)
        )

        // 헤더 +XG (분배 시작 후 560ms → 완성 740ms, 약탈·산타와 통일)
        if (myShare > 0) {
          timers.push(
            window.setTimeout(() => {
              if (disposed) return
              onDistributeMyShareRef.current(myShare)
            }, Math.max(0, COLLECT_FLIGHT_TOTAL_MS - HEADER_LEAD_MS))
          )
        }

        timers.push(
          window.setTimeout(() => {
            if (disposed) return
            setDone(true)
          }, Math.max(COLLECT_FLIGHT_TOTAL_MS, RECV_BADGE_DELAY_MS) + END_WAIT_MS)
        )
      }, distStart)
    )

    return () => {
      disposed = true
      timers.forEach(window.clearTimeout)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (sumRafId !== null) window.cancelAnimationFrame(sumRafId)
      particles.forEach(p => p.el.remove())
    }
  }, [donors, receivers, totalPool])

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
              className="text-[32px] font-black tracking-[0.01em] leading-tight text-[#6d28d9] tabular-nums"
            >
              +0<span className="ml-[0.12em]">G</span>
            </p>
            <p className="text-[16px] font-semibold text-[#3c6eaf] leading-snug break-keep">
              흑화한 산타가 상위 {donors.length}명에게서 {totalPool.toLocaleString()}G를 빼앗은 뒤, 나머지 참가자에게 나눠줍니다.
            </p>
          </div>

          <div
            ref={heroSlotRef}
            className="w-[170px] h-[170px] sm:w-[194px] sm:h-[194px] shrink-0 flex items-center justify-center overflow-visible mix-blend-multiply pointer-events-none"
          >
            <img
              src="/img/01/산타(암흑).webp"
              alt="흑화한 산타"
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
            const dHit = donorHitMap[p.id]
            const rHit = recvHitMap[p.id]
            const shownGold = dHit ? dHit.afterGold : rHit ? rHit.afterGold : p.gold
            return (
              <div
                key={p.id}
                ref={el => { badgeRefs.current[p.id] = el }}
                className={`relative w-full min-w-0 rounded-[12px] px-[16px] py-[14px] flex items-center justify-between gap-2 border-[1.7px] transition-all duration-200 ${
                  dHit
                    ? 'bg-[#ede9fe] border-[#6d28d9] shadow-[1.5px_1.5px_0_#6d28d9]'
                    : rHit
                    ? 'bg-[#dcfce7] border-[#16a34a] shadow-[1.5px_1.5px_0_#16a34a]'
                    : 'bg-white border-black shadow-[1.5px_1.5px_0_#000000]'
                }`}
              >
                {dHit && (
                  <span className="dark-santa-float-tag dark">
                    -{dHit.take.toLocaleString()}
                    <span className="ml-[0.12em]">G</span>
                  </span>
                )}
                {rHit && (
                  <span className="dark-santa-float-tag recv">
                    +{rHit.share.toLocaleString()}
                    <span className="ml-[0.12em]">G</span>
                  </span>
                )}
                <p className="font-bold text-black text-[16px] leading-tight truncate flex-1 min-w-0">
                  {p.nickname}
                </p>
                <p
                  className={`text-right text-[16px] font-extrabold tabular-nums shrink-0 whitespace-nowrap inline-flex items-baseline ${
                    dHit ? 'text-[#6d28d9]' : rHit ? 'text-[#15803d]' : 'text-[#0000ff]'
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
        .dark-santa-float-tag {
          position: absolute;
          top: -16px;
          right: 6.4px;
          font-size: 16px;
          font-weight: 800;
          line-height: 1.1;
          padding: 2px 8px;
          border-radius: 7px;
          background: #fff;
          border: 1.6px solid;
          box-shadow: 1.5px 1.5px 0 rgba(0, 0, 0, 0.18);
          font-variant-numeric: tabular-nums;
          display: inline-flex;
          align-items: baseline;
          white-space: nowrap;
          pointer-events: none;
          z-index: 5;
          animation: darkSantaFloatUp 0.34s cubic-bezier(.22, 1, .36, 1) forwards;
        }
        .dark-santa-float-tag.dark { color: #6d28d9; border-color: #6d28d9; }
        .dark-santa-float-tag.recv { color: #15803d; border-color: #16a34a; }
        @keyframes darkSantaFloatUp {
          from { opacity: 0; transform: translateY(8px) scale(0.8); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .dark-santa-arc-coin {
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
