import { useCallback, useEffect, useRef, useState } from 'react'

type ActivityTab = 'avatar' | 'rules' | 'mines'

// ── 규칙 미리보기 상수 ─────────────────────────────────────────
const PRACTICE_QUESTIONS = [
  { type: 'choice' as const, q: '12 ÷ 3 의 값은?', choices: ['2', '4', '6', '9'], answer: 1 },
  { type: 'ox' as const, q: '지구는 태양의 둘레를 돈다.', choices: ['O', 'X'], answer: 0 },
]

const SAMPLE_REWARDS = [
  { label: '+100G', img: '/img/01/금화.webp' },
  { label: '골드 2배', img: '/img/01/다이아몬드.webp' },
  { label: '산타', img: '/img/01/산타.webp' },
]

const CHOICE_BASE_BG = [
  'bg-red-50 hover:bg-red-200 border-black',
  'bg-blue-50 hover:bg-blue-200 border-black',
  'bg-amber-50 hover:bg-amber-200 border-black',
  'bg-green-50 hover:bg-green-200 border-black',
]

// ── 지뢰찾기 상수 (minesweeper.online 9×9 / 10지뢰) ────────────
const MS_SIZE = 9
const MS_MINES = 10

interface MsCell {
  mine: boolean
  open: boolean
  flag: boolean
  count: number
}

type FaceState = 'normal' | 'oh' | 'win' | 'lose'

const SEG_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
  '-': [0, 0, 0, 0, 0, 0, 1],
}

const MS_NUM_COLORS: Record<number, string> = {
  1: '#0000ff',
  2: '#008000',
  3: '#ff0000',
  4: '#000080',
  5: '#800000',
  6: '#008080',
  7: '#000000',
  8: '#808080',
}

const MS_GLASSES_B =
  'M5.5 23.5 L10 22 Q20.5 20.5 32 21.8 Q43.5 20.5 54 22 L58.5 23.5 L57.5 27.5 L54.5 27.5 C52.8 33.5 49.5 36.2 43.2 36.2 C37.2 36.2 34.4 33.2 33.4 27.8 L30.6 27.8 C29.6 33.2 26.8 36.2 20.8 36.2 C14.5 36.2 11.2 33.5 9.5 27.5 L6.5 27.5 Z'

function LedDisplay({ value, ariaLabel }: { value: number; ariaLabel: string }) {
  const clamped = Math.max(-99, Math.min(999, value))
  const str = clamped < 0
    ? '-' + String(Math.abs(clamped)).padStart(2, '0')
    : String(clamped).padStart(3, '0')
  return (
    <div className="win-led-box" aria-label={ariaLabel}>
      {[...str].map((ch, idx) => {
        const seg = SEG_MAP[ch] ?? SEG_MAP['0']
        const c = (i: number) => (seg[i] ? '#ff0000' : '#4a0000')
        return (
          <svg key={idx} width="20" height="34" viewBox="0 0 20 34" aria-hidden="true">
            <polygon points="3,2 17,2 14,5 6,5" fill={c(0)} />
            <polygon points="18,3 18,16 15,13 15,6" fill={c(1)} />
            <polygon points="18,18 18,31 15,28 15,21" fill={c(2)} />
            <polygon points="3,32 17,32 14,29 6,29" fill={c(3)} />
            <polygon points="2,18 2,31 5,28 5,21" fill={c(4)} />
            <polygon points="2,3 2,16 5,13 5,6" fill={c(5)} />
            <polygon points="3,17 6,14.5 14,14.5 17,17 14,19.5 6,19.5" fill={c(6)} />
          </svg>
        )
      })}
    </div>
  )
}

function SmileyFace({ state }: { state: FaceState }) {
  return (
    <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="msLobbyFaceGrad" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffd84d" />
          <stop offset="100%" stopColor="#f2a900" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill="url(#msLobbyFaceGrad)" stroke="#111" strokeWidth="3.4" />
      {state === 'win' && (
        <>
          <path d={MS_GLASSES_B} fill="#111" />
          <path d="M14.5 24.5 L20 24.5 L16 32.5 L13.2 32.5 Z" fill="#fff" opacity="0.35" />
          <path d="M38.5 24.5 L44 24.5 L40 32.5 L37.2 32.5 Z" fill="#fff" opacity="0.35" />
          <path d="M19 42.5 Q32 52.5 45 42.5 Q32 46.8 19 42.5 Z" fill="#23170b" stroke="#23170b" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      )}
      {state === 'lose' && (
        <>
          <path d="M18.5 21.5 L26.5 29.5 M26.5 21.5 L18.5 29.5" stroke="#111" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M37.5 21.5 L45.5 29.5 M45.5 21.5 L37.5 29.5" stroke="#111" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M21 47 Q32 37.5 43 47" fill="none" stroke="#111" strokeWidth="3.6" strokeLinecap="round" />
        </>
      )}
      {state === 'oh' && (
        <>
          <circle cx="22.5" cy="25.5" r="3.8" fill="#111" />
          <circle cx="41.5" cy="25.5" r="3.8" fill="#111" />
          <circle cx="32" cy="43" r="6" fill="none" stroke="#111" strokeWidth="3.5" />
        </>
      )}
      {state === 'normal' && (
        <>
          <circle cx="22.5" cy="25.5" r="3.5" fill="#111" />
          <circle cx="41.5" cy="25.5" r="3.5" fill="#111" />
          <path d="M22 41.43 Q32 48.57 42 41.43" fill="none" stroke="#111" strokeWidth="3.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

function MineIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <line x1="12" y1="2" x2="12" y2="22" stroke="#000" strokeWidth="2.2" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="#000" strokeWidth="2.2" />
      <line x1="5" y1="5" x2="19" y2="19" stroke="#000" strokeWidth="2" />
      <line x1="19" y1="5" x2="5" y2="19" stroke="#000" strokeWidth="2" />
      <circle cx="12" cy="12" r="6.5" fill="#000" />
      <rect x="9" y="9" width="2.8" height="2.8" fill="#fff" />
    </svg>
  )
}

function FlagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points="13,3 4,8.5 13,13.5" fill="#ff0000" />
      <rect x="12" y="3" width="2" height="14" fill="#000" />
      <rect x="7" y="16" width="10" height="2.5" fill="#000" />
      <rect x="4.5" y="18.5" width="15" height="2.5" fill="#000" />
    </svg>
  )
}

function getNeighbors(idx: number): number[] {
  const r = Math.floor(idx / MS_SIZE)
  const c = idx % MS_SIZE
  const res: number[] = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < MS_SIZE && nc >= 0 && nc < MS_SIZE) res.push(nr * MS_SIZE + nc)
    }
  }
  return res
}

function createEmptyBoard(): MsCell[] {
  return Array.from({ length: MS_SIZE * MS_SIZE }, () => ({
    mine: false,
    open: false,
    flag: false,
    count: 0,
  }))
}

export default function LobbyMiniActivities() {
  const [tab, setTab] = useState<ActivityTab>('rules')

  // ── 규칙 미리보기 상태 ──
  const [rulePhase, setRulePhase] = useState<'question' | 'chest'>('question')
  const [qIdx, setQIdx] = useState(0)
  const [pickedChoiceIdx, setPickedChoiceIdx] = useState<number | null>(null)
  const [isCorrectSolved, setIsCorrectSolved] = useState(false)
  const [openedChestIdx, setOpenedChestIdx] = useState<number | null>(null)
  const [shakingChestIdx, setShakingChestIdx] = useState<number | null>(null)
  const [pressedKey, setPressedKey] = useState<string | null>(null)

  const chestShakeTimerRef = useRef<number | null>(null)
  const autoChestTimerRef = useRef<number | null>(null)
  const pressedTimerRef = useRef<number | null>(null)

  const flashKey = useCallback((label: string) => {
    setPressedKey(label)
    if (pressedTimerRef.current !== null) window.clearTimeout(pressedTimerRef.current)
    pressedTimerRef.current = window.setTimeout(() => setPressedKey(null), 220)
  }, [])

  const handleChoicePick = useCallback((idx: number) => {
    if (rulePhase !== 'question' || isCorrectSolved) return
    const pq = PRACTICE_QUESTIONS[qIdx]
    setPickedChoiceIdx(idx)
    flashKey(String(idx + 1))
    if (idx === pq.answer) {
      setIsCorrectSolved(true)
      if (autoChestTimerRef.current !== null) window.clearTimeout(autoChestTimerRef.current)
      autoChestTimerRef.current = window.setTimeout(() => {
        setRulePhase('chest')
        setOpenedChestIdx(null)
        setShakingChestIdx(null)
      }, 700)
    }
  }, [rulePhase, isCorrectSolved, qIdx, flashKey])

  const handleChestPick = useCallback((idx: number) => {
    if (rulePhase !== 'chest' || shakingChestIdx !== null || openedChestIdx !== null) return
    if (chestShakeTimerRef.current !== null) window.clearTimeout(chestShakeTimerRef.current)
    setShakingChestIdx(idx)
    flashKey(String(idx + 1))
    chestShakeTimerRef.current = window.setTimeout(() => {
      setShakingChestIdx(null)
      setOpenedChestIdx(idx)
    }, 340)
  }, [rulePhase, shakingChestIdx, openedChestIdx, flashKey])

  const handleNextPractice = useCallback((keyLabel: string) => {
    if (rulePhase !== 'chest' || openedChestIdx === null) return
    setQIdx(prev => (prev + 1) % PRACTICE_QUESTIONS.length)
    setRulePhase('question')
    setPickedChoiceIdx(null)
    setIsCorrectSolved(false)
    setOpenedChestIdx(null)
    setShakingChestIdx(null)
    flashKey(keyLabel)
  }, [rulePhase, openedChestIdx, flashKey])

  useEffect(() => {
    if (tab !== 'rules') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      const match = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
      const digit = match ? Number(match[1]) : (/^[1-4]$/.test(e.key) ? Number(e.key) : 0)

      const maxChoiceDigit = PRACTICE_QUESTIONS[qIdx].choices.length
      if (rulePhase === 'question' && !isCorrectSolved && digit >= 1 && digit <= maxChoiceDigit) {
        e.preventDefault()
        handleChoicePick(digit - 1)
      } else if (rulePhase === 'chest' && openedChestIdx === null && shakingChestIdx === null && digit >= 1 && digit <= 3) {
        e.preventDefault()
        handleChestPick(digit - 1)
      } else if (rulePhase === 'chest' && openedChestIdx !== null && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter')) {
        e.preventDefault()
        handleNextPractice(e.code === 'Space' ? 'Space' : 'Enter')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tab, rulePhase, qIdx, isCorrectSolved, openedChestIdx, shakingChestIdx, handleChoicePick, handleChestPick, handleNextPractice])

  // ── 지뢰찾기 상태 ──
  const [board, setBoard] = useState<MsCell[]>(() => createEmptyBoard())
  const [firstClick, setFirstClick] = useState(true)
  const [gameOver, setGameOver] = useState(false)
  const [explodedIdx, setExplodedIdx] = useState(-1)
  const [elapsed, setElapsed] = useState(0)
  const [face, setFace] = useState<FaceState>('normal')
  const [tip, setTip] = useState('좌클릭: 열기 · 우클릭: 깃발 · 좌+우 동시클릭: 주변 열기')
  const timerRef = useRef<number | null>(null)
  const chordSetRef = useRef<Set<number>>(new Set())
  const [chordPreview, setChordPreview] = useState<number[]>([])
  const mouseButtonsRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false })
  const skipClickRef = useRef(false)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
      if (chestShakeTimerRef.current !== null) window.clearTimeout(chestShakeTimerRef.current)
      if (autoChestTimerRef.current !== null) window.clearTimeout(autoChestTimerRef.current)
      if (pressedTimerRef.current !== null) window.clearTimeout(pressedTimerRef.current)
    }
  }, [])

  const resetMines = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setElapsed(0)
    setFirstClick(true)
    setGameOver(false)
    setExplodedIdx(-1)
    setFace('normal')
    setTip('좌클릭: 열기 · 우클릭: 깃발 · 좌+우 동시클릭: 주변 열기')
    setBoard(createEmptyBoard())
    setChordPreview([])
    chordSetRef.current.clear()
  }

  const startTimer = () => {
    if (timerRef.current !== null) return
    timerRef.current = window.setInterval(() => {
      setElapsed(prev => Math.min(999, prev + 1))
    }, 1000)
  }

  const revealFlood = (next: MsCell[], startIdx: number) => {
    const stack = [startIdx]
    while (stack.length > 0) {
      const i = stack.pop()!
      const cell = next[i]
      if (cell.open || cell.flag) continue
      cell.open = true
      if (cell.count === 0 && !cell.mine) {
        for (const n of getNeighbors(i)) {
          if (!next[n].open && !next[n].flag) stack.push(n)
        }
      }
    }
  }

  const finalizeCheck = (next: MsCell[], hitIdx: number | null) => {
    if (hitIdx !== null) {
      setGameOver(true)
      setExplodedIdx(hitIdx)
      setFace('lose')
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
      setTip('지뢰를 밟았어요! 스마일을 눌러 다시 도전하세요.')
      return
    }
    const closedSafe = next.filter(c => !c.mine && !c.open).length
    if (closedSafe === 0) {
      setGameOver(true)
      setFace('win')
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
      setTip(`클리어! ${elapsed}초 만에 성공했어요.`)
    }
  }

  const handleOpenCell = (idx: number) => {
    if (gameOver) return
    const current = board[idx]
    if (current.open || current.flag) return

    const next = board.map(c => ({ ...c }))
    if (firstClick) {
      const safeSet = new Set([idx, ...getNeighbors(idx)])
      let placed = 0
      while (placed < MS_MINES) {
        const r = Math.floor(Math.random() * MS_SIZE * MS_SIZE)
        if (next[r].mine || safeSet.has(r)) continue
        next[r].mine = true
        placed++
      }
      for (let i = 0; i < next.length; i++) {
        next[i].count = getNeighbors(i).filter(n => next[n].mine).length
      }
      setFirstClick(false)
      startTimer()
    }

    if (next[idx].mine) {
      next[idx].open = true
      setBoard(next)
      finalizeCheck(next, idx)
      return
    }

    revealFlood(next, idx)
    setBoard(next)
    finalizeCheck(next, null)
  }

  const handleFlagCell = (idx: number) => {
    if (gameOver) return
    if (board[idx].open) return
    const next = board.map((c, i) => (i === idx ? { ...c, flag: !c.flag } : c))
    setBoard(next)
  }

  const handleChord = (idx: number) => {
    if (gameOver) return
    const cell = board[idx]
    if (!cell.open || cell.count <= 0) return
    const ns = getNeighbors(idx)
    const flags = ns.filter(n => board[n].flag).length
    if (flags !== cell.count) return

    const next = board.map(c => ({ ...c }))
    let hitMineIdx: number | null = null
    for (const n of ns) {
      if (next[n].open || next[n].flag) continue
      if (next[n].mine) {
        next[n].open = true
        hitMineIdx = n
      } else {
        revealFlood(next, n)
      }
    }
    setBoard(next)
    finalizeCheck(next, hitMineIdx)
  }

  const flagsUsed = board.filter(c => c.flag).length
  const minesLeft = MS_MINES - flagsUsed

  const pq = PRACTICE_QUESTIONS[qIdx]
  const nextNum = ((qIdx + 1) % PRACTICE_QUESTIONS.length) + 1
  const kbd = (k: string) => (
    <span className={`lobby-kbd ${pressedKey === k ? 'pressed' : ''}`}>{k}</span>
  )

  return (
    <div className="w-full max-w-[600px] mx-auto">
      {/* 탭 바 (글자형 + 활성 탭 밑줄) */}
      <div className="flex items-center justify-center gap-6 border-b border-slate-200 mb-5">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="flex items-center justify-center gap-1.5 pt-2 pb-2.5 px-1 text-xs sm:text-sm font-extrabold text-slate-400 border-b-[2.5px] border-transparent opacity-70 cursor-not-allowed"
        >
          <span>아바타</span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-500 leading-none">
            준비중
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`pt-2 pb-2.5 px-1 text-xs sm:text-sm border-b-[2.5px] transition-colors cursor-pointer ${
            tab === 'rules'
              ? 'text-black font-black border-black'
              : 'text-slate-500 font-bold border-transparent hover:text-slate-800'
          }`}
        >
          규칙 미리보기
        </button>
        <button
          type="button"
          onClick={() => setTab('mines')}
          className={`pt-2 pb-2.5 px-1 text-xs sm:text-sm border-b-[2.5px] transition-colors cursor-pointer ${
            tab === 'mines'
              ? 'text-black font-black border-black'
              : 'text-slate-500 font-bold border-transparent hover:text-slate-800'
          }`}
        >
          지뢰찾기
        </button>
      </div>

      {/* 본문 패널 (외곽 테두리·그림자 투명) */}
      <div className="bg-transparent p-2 sm:p-3">
        {tab === 'avatar' && (
          <div className="py-12 text-center space-y-2">
            <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-slate-100 border border-slate-300 text-slate-600">
              준비중
            </span>
            <p className="text-base font-extrabold text-slate-800">아바타 고르기 기능은 준비중입니다.</p>
            <p className="text-xs text-slate-500">기다리는 동안 규칙 미리보기나 지뢰찾기를 이용해 보세요.</p>
          </div>
        )}

        {tab === 'rules' && (
          <div className="flex flex-col min-h-[380px] justify-between">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 text-xs text-slate-600 mb-3.5">
              <strong className="text-black text-[13px] font-extrabold">
                {rulePhase === 'question'
                  ? `연습 ${qIdx + 1} · 게임 시작 전 미리보기`
                  : openedChestIdx === null
                    ? '보물상자 선택 (연습)'
                    : '다음 연습으로 이동'}
              </strong>
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-black/10 text-black">
                연습 {qIdx + 1} / {PRACTICE_QUESTIONS.length}
              </span>
            </div>

            {rulePhase === 'question' ? (
              <>
                <div className="flex-1 flex flex-col justify-start gap-3.5">
                  <div className="bg-white rounded-xl p-5 border-[2.2px] border-black min-h-[76px] flex items-center justify-center">
                    <p className="text-black text-lg leading-relaxed text-center font-medium">{pq.q}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 min-h-[136px] content-start">
                    {pq.choices.map((label, i) => {
                      const isSelected = pickedChoiceIdx === i
                      let cls = CHOICE_BASE_BG[i % CHOICE_BASE_BG.length]
                      let shadowCls = 'shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'

                      if (isCorrectSolved) {
                        cls = i === pq.answer ? 'bg-green-200 border-black' : 'bg-slate-100 border-slate-300 opacity-60'
                        shadowCls = ''
                      } else if (isSelected) {
                        cls = 'bg-red-100 border-black'
                        shadowCls = ''
                      }

                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={isCorrectSolved}
                          onClick={() => handleChoicePick(i)}
                          className={`${cls} ${shadowCls} border-[1.7px] text-black font-semibold py-3.5 px-4 rounded-xl text-left transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-3 ${pq.type === 'ox' ? 'min-h-[68px]' : 'min-h-[60px]'}`}
                        >
                          {pq.type === 'ox' ? (
                            <span className="text-3xl w-full text-center font-black">{label}</span>
                          ) : (
                            <>
                              <span className={`rounded-lg w-7 h-7 flex items-center justify-center shrink-0 text-sm font-bold ${isSelected ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                                {isSelected ? '✓' : i + 1}
                              </span>
                              <span className="leading-snug">{label}</span>
                            </>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="mt-[34px] min-h-[46px] flex items-center justify-center">
                  {pickedChoiceIdx === null ? (
                    pq.type === 'ox' ? (
                      <div className="lobby-key-banner lobby-banner-pulse w-full">
                        OX 문제도 키보드 {kbd('1')} (O) · {kbd('2')} (X) 키로 선택할 수 있어요!
                      </div>
                    ) : (
                      <div className="lobby-key-banner lobby-banner-pulse w-full">
                        키보드 {kbd('1')} ~ {kbd('4')} 키를 직접 눌러 보세요.
                      </div>
                    )
                  ) : isCorrectSolved ? (
                    <p className="text-center text-blue-600 font-black text-xl">정답!</p>
                  ) : (
                    <p className="text-center text-red-600 font-black text-xl">오답! 다시 풀어보세요.</p>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex-1 flex flex-col justify-center gap-3">
                  <h2 className={`text-lg font-bold text-black text-center tracking-[0.01em] ${openedChestIdx !== null ? 'animate-pulse' : ''}`}>
                    {openedChestIdx === null ? '상자를 선택하세요!' : '화면을 눌러 계속합니다.'}
                  </h2>

                  <div
                    className={`lobby-chest-grid ${shakingChestIdx !== null || openedChestIdx !== null ? 'is-frozen' : ''} ${openedChestIdx !== null ? 'cursor-pointer' : ''}`}
                    onClick={() => openedChestIdx !== null && handleNextPractice('Enter')}
                  >
                    {[0, 1, 2].map(i => {
                      const isShaking = shakingChestIdx === i
                      const opened = openedChestIdx === i
                      const isFrozen = shakingChestIdx !== null || openedChestIdx !== null
                      const isDimmed = isFrozen && !isShaking && !opened
                      const src = opened ? SAMPLE_REWARDS[i].img : '/img/닫힌상자.webp'
                      const cap = opened ? SAMPLE_REWARDS[i].label : ''
                      return (
                        <div key={i} className="relative flex flex-col items-center">
                          <button
                            type="button"
                            aria-label={`상자 ${i + 1}`}
                            onClick={e => {
                              e.stopPropagation()
                              if (openedChestIdx !== null) {
                                handleNextPractice('Enter')
                              } else {
                                handleChestPick(i)
                              }
                            }}
                            className={`lobby-chest-btn ${opened ? 'is-chosen' : ''} ${isShaking ? 'is-shaking' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                          >
                            <span className="lobby-chest-float" style={{ animationDelay: `${i * 0.4}s` }}>
                              <span className="lobby-chest-hover">
                                <img
                                  src={src}
                                  alt={opened ? cap : `상자 ${i + 1}`}
                                  draggable={false}
                                  className={`lobby-chest-img ${opened ? 'is-revealed' : ''}`}
                                />
                              </span>
                            </span>
                          </button>
                          {cap && (
                            <span className="absolute top-[calc(100%+4px)] left-1/2 -translate-x-1/2 text-base font-extrabold text-black whitespace-nowrap">
                              {cap}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="mt-[34px] min-h-[46px] flex items-center justify-center">
                  {openedChestIdx === null ? (
                    <div className="lobby-key-banner lobby-banner-pulse w-full">
                      키보드 {kbd('1')} ~ {kbd('3')} 키로 상자를 열어 보세요.
                    </div>
                  ) : (
                    <div className="lobby-key-banner lobby-banner-pulse w-full">
                      {kbd('Space')} 또는 {kbd('Enter')} 키로 다음 연습({nextNum}번)으로 넘어갑니다.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'mines' && (
          <div className="flex flex-col items-center gap-3">
            <div className="win-ms" onContextMenu={e => e.preventDefault()}>
              <div className="win-ms-top">
                <LedDisplay value={minesLeft} ariaLabel="남은 지뢰" />
                <button type="button" className="win-face" onClick={resetMines} aria-label="새 게임" title="새 게임">
                  <SmileyFace state={face} />
                </button>
                <LedDisplay value={elapsed} ariaLabel="경과 시간" />
              </div>
              <div className="win-ms-board">
                {board.map((cell, idx) => {
                  const isPreview = chordPreview.includes(idx)
                  const isExploded = gameOver && idx === explodedIdx
                  const showMine = gameOver && cell.mine && !cell.flag
                  const wrongFlag = gameOver && cell.flag && !cell.mine
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`win-ms-cell ${cell.open ? 'open' : ''} ${isExploded ? 'mine-hit' : ''} ${isPreview ? 'chord-preview' : ''}`}
                      style={cell.open && !cell.mine && cell.count > 0 ? { color: MS_NUM_COLORS[cell.count] } : undefined}
                      onMouseDown={e => {
                        if (gameOver) return
                        if (e.button === 0) mouseButtonsRef.current.left = true
                        if (e.button === 2) mouseButtonsRef.current.right = true
                        if (mouseButtonsRef.current.left && mouseButtonsRef.current.right) {
                          setFace('oh')
                          const targets = getNeighbors(idx).filter(n => !board[n].open && !board[n].flag)
                          setChordPreview(targets)
                          chordSetRef.current = new Set(targets)
                        } else if (e.button === 0 && !cell.open && !cell.flag) {
                          setFace('oh')
                        }
                      }}
                      onMouseUp={e => {
                        const wasBoth = mouseButtonsRef.current.left && mouseButtonsRef.current.right
                        if (e.button === 0) mouseButtonsRef.current.left = false
                        if (e.button === 2) mouseButtonsRef.current.right = false
                        if (!gameOver) setFace('normal')
                        if (wasBoth) {
                          skipClickRef.current = true
                          setChordPreview([])
                          chordSetRef.current.clear()
                          handleChord(idx)
                        }
                      }}
                      onMouseLeave={() => {
                        if (chordPreview.length > 0) setChordPreview([])
                      }}
                      onClick={() => {
                        if (skipClickRef.current) {
                          skipClickRef.current = false
                          return
                        }
                        handleOpenCell(idx)
                      }}
                      onContextMenu={e => {
                        e.preventDefault()
                        if (skipClickRef.current) {
                          skipClickRef.current = false
                          return
                        }
                        handleFlagCell(idx)
                      }}
                    >
                      {cell.open && cell.mine && <MineIcon />}
                      {cell.open && !cell.mine && cell.count > 0 && cell.count}
                      {!cell.open && showMine && <MineIcon />}
                      {!cell.open && cell.flag && !wrongFlag && <FlagIcon />}
                      {!cell.open && wrongFlag && (
                        <span className="text-red-600 font-black text-base leading-none">✕</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-600 text-center">{tip}</p>
          </div>
        )}
      </div>

      <style>{`
        .lobby-kbd {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 24px;
          height: 23px;
          padding: 0 7px;
          font-size: 12px;
          font-weight: 900;
          color: #1d4ed8;
          background: #fff;
          border: 1.5px solid #2563eb;
          border-bottom-width: 2.5px;
          border-radius: 6px;
          vertical-align: middle;
          transition: transform 0.08s, background 0.08s, color 0.08s;
        }
        .lobby-kbd.pressed {
          background: #2563eb;
          color: #fff;
          transform: translateY(1.5px);
          border-bottom-width: 1.5px;
        }
        @keyframes lobbyBannerPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.28); }
          50% { box-shadow: 0 0 0 5px rgba(37, 99, 235, 0); }
        }
        .lobby-key-banner {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 5px;
          padding: 10px 14px;
          border-radius: 10px;
          background: #eff6ff;
          border: 1.5px solid #2563eb;
          color: #1d4ed8;
          font-size: 13.5px;
          font-weight: 800;
          text-align: center;
        }
        .lobby-banner-pulse {
          animation: lobbyBannerPulse 1.8s ease-in-out infinite;
        }
        @keyframes lobbyChestFloat {
          0%, 100% { transform: translateY(0); animation-timing-function: ease-out; }
          25% { transform: translateY(-2.5px); animation-timing-function: ease-in-out; }
          75% { transform: translateY(2.5px); animation-timing-function: ease-in; }
        }
        @keyframes lobbyChestShake {
          0%, 100% { transform: translateX(0) rotate(0); }
          20% { transform: translateX(-6px) rotate(-4deg); }
          40% { transform: translateX(6px) rotate(4deg); }
          60% { transform: translateX(-4px) rotate(-3deg); }
          80% { transform: translateX(4px) rotate(3deg); }
        }
        @keyframes lobbyRevealPop {
          0% { transform: translateY(-4%) scale(1.14); opacity: 0.4; }
          65% { transform: translateY(-4%) scale(1.67); opacity: 1; }
          100% { transform: translateY(-4%) scale(1.58); opacity: 1; }
        }
        .lobby-chest-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 28px;
          align-items: start;
          max-width: 520px;
          width: 100%;
          margin: 0 auto 24px;
        }
        .lobby-chest-grid.is-frozen .lobby-chest-float { animation-play-state: paused; }
        .lobby-chest-btn {
          width: 100%;
          aspect-ratio: 1 / 1;
          background: transparent;
          border: 0;
          padding: 0;
          cursor: pointer;
          mix-blend-mode: multiply;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.18s ease, opacity 0.22s ease;
        }
        .lobby-chest-float {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: lobbyChestFloat 2.8s ease-in-out infinite;
        }
        .lobby-chest-hover {
          width: 100%;
          height: 100%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.16s ease, filter 0.16s ease;
        }
        .lobby-chest-btn.is-chosen .lobby-chest-hover { overflow: visible; }
        .lobby-chest-btn:hover .lobby-chest-float { animation-play-state: paused; }
        .lobby-chest-btn:hover:not(.is-dimmed):not(.is-chosen) .lobby-chest-hover { transform: scale(1.1) rotate(-3deg); }
        .lobby-chest-btn:active:not(.is-dimmed):not(.is-chosen) .lobby-chest-hover { transform: scale(0.95); }
        .lobby-chest-btn.is-shaking { animation: lobbyChestShake 0.34s ease; }
        .lobby-chest-btn.is-chosen { transform: scale(1.12); }
        .lobby-chest-btn.is-dimmed { opacity: 0.32; }
        .lobby-chest-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          pointer-events: none;
          transform: translateY(-4%) scale(1.58);
        }
        .lobby-chest-img.is-revealed {
          transform: translateY(-4%) scale(1.58);
          animation: lobbyRevealPop 0.28s ease;
        }

        /* minesweeper.online 45° 대각선 마이터 베벨 스타일 */
        .win-ms {
          display: inline-flex;
          flex-direction: column;
          background: #c6c6c6;
          padding: 10px;
          border: 4px solid;
          border-color: #ffffff #808080 #808080 #ffffff;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.14);
          user-select: none;
        }
        .win-ms-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #c6c6c6;
          padding: 6px 8px;
          margin-bottom: 10px;
          border: 3px solid;
          border-color: #808080 #ffffff #ffffff #808080;
        }
        .win-led-box {
          background: #000;
          padding: 2px 3px;
          display: inline-flex;
          align-items: center;
          gap: 2px;
          border: 2px solid;
          border-color: #808080 #ffffff #ffffff #808080;
        }
        .win-face {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #c6c6c6;
          border: 4px solid;
          border-color: #ffffff #808080 #808080 #ffffff;
          cursor: pointer;
          padding: 0;
        }
        .win-face:active {
          border-color: #808080 #ffffff #ffffff #808080;
          padding-top: 1px;
          padding-left: 1px;
        }
        .win-ms-board {
          display: grid;
          grid-template-columns: repeat(9, 32px);
          grid-template-rows: repeat(9, 32px);
          border: 4px solid;
          border-color: #808080 #ffffff #ffffff #808080;
          background: #c6c6c6;
        }
        .win-ms-cell {
          width: 32px;
          height: 32px;
          padding: 0;
          background: #c6c6c6;
          border: 4px solid;
          border-color: #ffffff #808080 #808080 #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: "Archivo Black", "Arial Black", sans-serif;
          font-size: 16px;
          font-weight: 900;
          line-height: 1;
          cursor: pointer;
        }
        .win-ms-cell.open,
        .win-ms-cell.chord-preview {
          background: #c6c6c6;
          border: 1px solid #808080;
          border-top-width: 1px;
          border-left-width: 1px;
          border-right-width: 0;
          border-bottom-width: 0;
          cursor: default;
        }
        .win-ms-cell.mine-hit {
          background: #ff0000;
        }
      `}</style>
    </div>
  )
}
