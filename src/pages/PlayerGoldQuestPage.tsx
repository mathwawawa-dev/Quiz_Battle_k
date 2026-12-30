import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Flame, Volume2, VolumeX, Infinity as InfinityIcon } from 'lucide-react' // Trophy, Sparkles 아이콘 임시 숨김
import { adjustPlayerGold, recordQuestionAttempt, setPlayerGold } from '../lib/firebase'
import { useGameSession } from '../hooks/useGameSession'
import { useQuestions } from '../hooks/useQuestions'
import { usePlayers } from '../hooks/usePlayers'
import { usePreventGameExit } from '../hooks/usePreventGameExit'
import { useTabLeavePenalty } from '../hooks/useTabLeavePenalty'
import TabPenaltyOverlay from '../components/game/TabPenaltyOverlay'
import { checkAnswer, getOrderingCorrectOrder, SS, getSavedPlayerSession, shouldUseTwoColumnChoices } from '../utils/gameUtils'
import {
  playCorrectSound,
  playWrongSound,
  playChestOpenSound,
  playCoinShowerSound,
  playJackpotSound,
  playStealSound,
  playSwapSound,
  isSoundMuted,
  toggleSoundMute,
} from '../utils/soundEffects'
import CoinShower from '../components/game/CoinShower'
import AnimatedCounter from '../components/game/AnimatedCounter'
import SantaBatchView, { type SantaBatchPlayer, type SantaBatchTarget } from '../components/game/SantaBatchView'
import DarkSantaBatchView, {
  type DarkSantaBatchPlayer,
  type DarkSantaDonor,
  type DarkSantaReceiver,
} from '../components/game/DarkSantaBatchView'
import MathText from '../components/ui/MathText'
import Button from '../components/ui/Button'
import type { Question } from '../types'

// 선택지 색상 (눈이 편안한 연한 파스텔 톤 + 검정 테두리)
const CHOICE_COLORS = [
  'bg-red-50 hover:bg-red-200 border-black',
  'bg-blue-50 hover:bg-blue-200 border-black',
  'bg-amber-50 hover:bg-amber-200 border-black',
  'bg-green-50 hover:bg-green-200 border-black',
  'bg-purple-50 hover:bg-purple-200 border-black',
  'bg-pink-50 hover:bg-pink-200 border-black',
]
const CHOICE_SELECTED_COLORS = [
  'bg-red-200 border-black',
  'bg-blue-200 border-black',
  'bg-amber-200 border-black',
  'bg-green-200 border-black',
  'bg-purple-200 border-black',
  'bg-pink-200 border-black',
]
const OX_LABELS = ['O', 'X']

// ── 보물상자 CONFIG ─────────────────────────────────────────
const CHEST_CONFIG = {
  SMALL_GOLD:  { prob: 27, min: 20, max: 40 },
  MEDIUM_GOLD: { prob: 27, min: 50, max: 80 },
  BIG_GOLD:    { prob: 14, min: 90, max: 130 },
  DOUBLE:      { prob: 5 },
  TRIPLE:      { prob: 1 },
  STEAL:       { prob: 5,  pcts: [5, 10, 15, 20, 25, 30] as const },
  GIFT:        { prob: 1,  pcts: [10, 11, 12, 13, 14, 15] as const, maxTargets: 7, minPreferredGold: 15 },
  DARK_SANTA:  { prob: 1,  pct: 10, topCount: 7, minPlayers: 10 },
  TRAP:        {
    prob: 7,
    outcomes: [
      { kind: 'pct', value: 5 },
      { kind: 'pct', value: 10 },
      { kind: 'flat', value: 50 },
      { kind: 'flat', value: 100 },
      { kind: 'flat', value: 200 },
      { kind: 'flat', value: 500 },
    ] as const,
  },
  SWAP:        { prob: 5 },
  NOTHING:     { prob: 0 },
} as const

// 상자 개봉 → 타겟 선택 PPT 모핑 타이밍 설정 (타겟전환_모핑_샘플13.html 기준)
const TARGET_MORPH_CONFIG = {
  holdBeforeMorphMs: 1250,
  morphDurationMs: 380,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  ghostOpacity: { start: 0.05, solidAtPct: 100 },
  text1: { delayMs: 0, durationMs: 320 },
  list:  { delayMs: 0, durationMs: 320 },
  text2: { delayMs: 3000, durationMs: 200 },
  text3: { delayMs: 3000, durationMs: 180 },
} as const

// 타겟 선택 → 결과 피드백 B안 설정 (타겟결과_피드백_샘플10.html 기준)
const TARGET_RESULT_CONFIG = {
  listFadeOutMs: 10,
  resultFadeInMs: 160,
  continueDelayMs: 400,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const

type ChestRewardType = 'small_gold' | 'medium_gold' | 'big_gold' | 'double' | 'triple' | 'steal' | 'gift' | 'dark_santa' | 'trap' | 'swap' | 'nothing'
// 이득 타입 집합 (최소 1개 보장 검사용)
const BENEFIT_TYPES: ChestRewardType[] = ['small_gold', 'medium_gold', 'big_gold', 'double', 'triple', 'gift', 'steal']

type GamePhase = 'question' | 'chest' | 'reward' | 'target_select' | 'santa_batch' | 'dark_santa_batch'

/** Fisher-Yates 셔플로 문제 출제 순서 배열 생성 (직전 문제와 첫 문제 중복 방지) */
function createShuffledOrder(length: number, lastIndex?: number): number[] {
  const order = Array.from({ length }, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (length > 1 && lastIndex !== undefined && order[0] === lastIndex) {
    const swapWith = 1 + Math.floor(Math.random() * (length - 1))
    ;[order[0], order[swapWith]] = [order[swapWith], order[0]]
  }
  return order
}

const REWARD_IMAGES: Record<string, string | readonly string[]> = {
  small_gold_low: '동화.webp',
  small_gold_mid: '은화.webp',
  small_gold_high: '금화.webp',
  medium_gold_low: '에메랄드3.webp',
  medium_gold_mid: '루비3.webp',
  medium_gold_high: '다이아몬드.webp',
  big_gold_low: '지팡이1.webp',
  big_gold_mid: '지팡이4.webp',
  big_gold_high: '지팡이5.webp',
  double: ['황금열쇠.webp', '황금열쇠2.webp'],
  triple: '네잎클로버2.webp',
  steal_5: '청소기.webp',
  steal_10: '로봇팔.webp',
  steal_15: '도둑장갑.webp',
  steal_20: '자석1.webp',
  steal_25: ['포켓몬나옹1.webp', '포켓몬나옹2.webp'],
  steal_30: ['포켓몬딜리버드1.webp', '포켓몬딜리버드2.webp', '포켓몬딜리버드3.webp', '포켓몬딜리버드4.webp'],
  gift: '산타.webp',
  dark_santa: '산타(암흑).webp',
  swap: '지니.webp',
  trap_5: ['포켓몬고오스.webp', '포켓몬고오스2.webp'],
  trap_10: [
    '포켓몬고우스트.webp',
    '포켓몬고우스트2.webp',
    '포켓몬고우스트3.webp',
    '포켓몬고우스트4.webp',
    '포켓몬고우스트5.webp',
    '포켓몬고우스트6.webp',
    '포켓몬고우스트7.webp',
  ],
  trap_15: ['포켓몬팬텀1.webp', '포켓몬팬텀2.webp', '포켓몬팬텀3.webp'],
  nothing: ['빈 상자.webp', '흙.webp'],
}

interface RewardInfo {
  type: ChestRewardType
  amount?: number      // 내 골드 변화량 (계산된 값)
  pct?: number         // 함정 손실/산타 비율 (%)
  flatLoss?: number    // 함정 고정 골드 손실 수치 (G)
  affectedCount?: number // 산타·흑화한 산타 대상 인원 수
  imageFile?: string   // 상자 생성 시 1회 확정된 보상 이미지 파일명
  targetId?: string   // steal/swap 대상 플레이어 ID (미리 결정)
  targetNickname?: string
  label: string
  desc: string
  icon: string
}

function pickFromEntry(entry: string | readonly string[]): string {
  if (typeof entry === 'string') return entry
  return entry[Math.floor(Math.random() * entry.length)]
}

function pickRewardImageFile(reward: RewardInfo): string {
  switch (reward.type) {
    case 'small_gold': {
      const amt = reward.amount ?? 20
      const entry = amt <= 26 ? REWARD_IMAGES.small_gold_low : amt <= 33 ? REWARD_IMAGES.small_gold_mid : REWARD_IMAGES.small_gold_high
      return pickFromEntry(entry)
    }
    case 'medium_gold': {
      const amt = reward.amount ?? 50
      const entry = amt <= 59 ? REWARD_IMAGES.medium_gold_low : amt <= 69 ? REWARD_IMAGES.medium_gold_mid : REWARD_IMAGES.medium_gold_high
      return pickFromEntry(entry)
    }
    case 'big_gold': {
      const amt = reward.amount ?? 90
      const entry = amt <= 102 ? REWARD_IMAGES.big_gold_low : amt <= 116 ? REWARD_IMAGES.big_gold_mid : REWARD_IMAGES.big_gold_high
      return pickFromEntry(entry)
    }
    case 'double': return pickFromEntry(REWARD_IMAGES.double)
    case 'triple': return pickFromEntry(REWARD_IMAGES.triple)
    case 'steal': {
      const pct = reward.amount ?? 5
      const entry =
        pct >= 30 ? REWARD_IMAGES.steal_30
        : pct >= 25 ? REWARD_IMAGES.steal_25
        : pct >= 20 ? REWARD_IMAGES.steal_20
        : pct >= 15 ? REWARD_IMAGES.steal_15
        : pct >= 10 ? REWARD_IMAGES.steal_10
        : REWARD_IMAGES.steal_5
      return pickFromEntry(entry)
    }
    case 'gift': return pickFromEntry(REWARD_IMAGES.gift)
    case 'dark_santa': return pickFromEntry(REWARD_IMAGES.dark_santa)
    case 'swap': return pickFromEntry(REWARD_IMAGES.swap)
    case 'trap': {
      const entry =
        reward.flatLoss !== undefined
          ? (reward.flatLoss >= 500 ? REWARD_IMAGES.trap_15 : reward.flatLoss >= 100 ? REWARD_IMAGES.trap_10 : REWARD_IMAGES.trap_5)
          : ((reward.pct ?? 10) >= 10 ? REWARD_IMAGES.trap_10 : REWARD_IMAGES.trap_5)
      return pickFromEntry(entry)
    }
    default: return pickFromEntry(REWARD_IMAGES.nothing)
  }
}

function getRewardImageUrl(reward: RewardInfo): string {
  const file = reward.imageFile ?? pickRewardImageFile(reward)
  return `/img/01/${encodeURIComponent(file)}`
}

function getRewardCaption(reward: RewardInfo): { title: string; sub: string; toneClass: string } {
  switch (reward.type) {
    case 'small_gold':
      return { title: `+${(reward.amount ?? 0).toLocaleString()}G`, sub: '소형 보물!', toneClass: 'text-green-700' }
    case 'medium_gold':
      return { title: `+${(reward.amount ?? 0).toLocaleString()}G`, sub: '중형 보물!', toneClass: 'text-green-700' }
    case 'big_gold':
      return { title: `+${(reward.amount ?? 0).toLocaleString()}G`, sub: '대형 보물!', toneClass: 'text-amber-700' }
    case 'double':
      return { title: '골드 2배!', sub: '2배 증가', toneClass: 'text-amber-700' }
    case 'triple':
      return { title: '골드 3배!', sub: '대박 3배', toneClass: 'text-amber-700' }
    case 'steal':
      return { title: `약탈 ${reward.amount ?? 0}%`, sub: '상대 선택', toneClass: 'text-green-700' }
    case 'gift':
      return {
        title: reward.amount !== undefined ? `+${reward.amount.toLocaleString()}G` : '산타!',
        sub: reward.affectedCount !== undefined ? `산타 (${reward.affectedCount}명 · ${reward.pct ?? 7}%)` : `랜덤 ${reward.pct ?? 7}% 흡수`,
        toneClass: 'text-green-700',
      }
    case 'dark_santa':
      return {
        title: '흑화한 산타!',
        sub: reward.amount !== undefined ? `총 ${reward.amount.toLocaleString()}G 분배` : `상위 ${CHEST_CONFIG.DARK_SANTA.topCount}명 ${CHEST_CONFIG.DARK_SANTA.pct}%`,
        toneClass: 'text-purple-700',
      }
    case 'swap':
      return { title: '맞바꾸기', sub: '지갑 교환', toneClass: 'text-blue-700' }
    case 'trap': {
      const actualLoss = Math.abs(reward.amount ?? 0)
      if (reward.flatLoss !== undefined) {
        return {
          title: `-${actualLoss.toLocaleString()}G 손실`,
          sub: `${actualLoss.toLocaleString()}G 감소`,
          toneClass: 'text-red-600',
        }
      }
      return {
        title: `-${reward.pct ?? 10}% 손실`,
        sub: `${actualLoss.toLocaleString()}G 감소`,
        toneClass: 'text-red-600',
      }
    }
    default:
      return { title: '빈 상자', sub: '다음 기회에', toneClass: 'text-slate-700' }
  }
}

function getRewardComment(reward: RewardInfo): string {
  switch (reward.type) {
    case 'small_gold':
    case 'medium_gold':
      return '골드를 획득했어요!'
    case 'big_gold':
      return '엄청난 보물이에요!'
    case 'double':
    case 'triple':
      return '보유 골드가 크게 불어났어요!'
    case 'steal':
      return '누구의 골드를 가져올까요?'
    case 'gift':
      return '산타가 골드를 모아옵니다.'
    case 'dark_santa':
      return '상위 7명의 골드를 모두에게 나눠줬어요!'
    case 'swap':
      return '누구와 지갑을 바꿀까요?'
    case 'trap':
      return '다음 문제에서 만회해봐요!'
    default:
      return '다음 상자엔 분명 있을 거예요!'
  }
}

export default function PlayerGoldQuestPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [activePlayerId, setActivePlayerId] = useState<string>(() => {
    const direct = sessionStorage.getItem(SS.PLAYER_ID)
    if (direct) return direct
    const saved = getSavedPlayerSession()
    if (saved && saved.sessionId === sessionId) return saved.playerId
    return ''
  })

  const [activeNickname, setActiveNickname] = useState<string>(() => {
    const direct = sessionStorage.getItem(SS.NICKNAME)
    if (direct) return direct
    const saved = getSavedPlayerSession()
    if (saved && saved.sessionId === sessionId) return saved.nickname
    return ''
  })

  const { session, getServerNow } = useGameSession(sessionId ?? null)
  usePreventGameExit(session?.status === 'in_progress')
  const tabPenaltySec = useTabLeavePenalty(
    session?.status === 'in_progress' && session.tabLeavePenalty !== false,
    10
  )
  const questionSetId = session?.questionSetId ?? ''
  const { questions, loading: questionsLoading, error: questionsError, refetch: refetchQuestions } = useQuestions(questionSetId, { useCache: true })
  const { players, loading: playersLoading } = usePlayers(sessionId ?? null)

  // 현재 나의 플레이어 정보
  const me = players.find(p => p.id === activePlayerId)
  const myGold = me?.gold ?? 0
  const lastEventType = me?.lastGoldEvent?.type
  const lastEventAt = me?.lastGoldEvent?.at

  // 단계 관리
  const [phase, setPhase] = useState<GamePhase>('question')
  const [questionOrder, setQuestionOrder] = useState<number[]>([])
  const [qIndex, setQIndex] = useState(0)
  const [selectedChoices, setSelectedChoices] = useState<string[]>([])
  const [shortAnswer, setShortAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [wrongStreak, setWrongStreak] = useState(0)
  const [wrongWaitSec, setWrongWaitSec] = useState(0)
  const [wrongPenaltyPct, setWrongPenaltyPct] = useState<number | null>(null)
  const wrongTimersRef = useRef<number[]>([])
  const wrongLossFlagRef = useRef(false)

  // 상자 & 보상 상태
  const [preGenChests, setPreGenChests] = useState<RewardInfo[]>([])
  const [openedChestIndex, setOpenedChestIndex] = useState<number | null>(null)
  const [openingChestIdx, setOpeningChestIdx] = useState<number | null>(null) // 흔들림 애니메이션용
  const [chestRevealed, setChestRevealed] = useState(false)
  const chestRevealTimerRef = useRef<number | null>(null)
  const autoTargetTimerRef = useRef<number | null>(null)
  const autoSantaTimerRef = useRef<number | null>(null)
  const chestBtnRefs = useRef<(HTMLButtonElement | null)[]>([null, null, null])
  const [santaBatchData, setSantaBatchData] = useState<{
    pct: number
    others: SantaBatchPlayer[]
    targets: SantaBatchTarget[]
  } | null>(null)
  const [darkSantaBatchData, setDarkSantaBatchData] = useState<{
    others: DarkSantaBatchPlayer[]
    donors: DarkSantaDonor[]
    receivers: DarkSantaReceiver[]
    totalPool: number
  } | null>(null)
  const [currentReward, setCurrentReward] = useState<RewardInfo | null>(null)
  const [pendingAction, setPendingAction] = useState<'steal' | 'swap' | null>(null)
  const [targetSelectCountdown, setTargetSelectCountdown] = useState(10)
  const [targetCountdownActive, setTargetCountdownActive] = useState(false)
  const [morphActive, setMorphActive] = useState(false)
  const [morphLanded, setMorphLanded] = useState(true)
  const [morphSeq, setMorphSeq] = useState({ s1: true, s2: true, s3: true, list: true })
  const [targetResult, setTargetResult] = useState<{
    deltaText: string
    comment: string
    toneClass: string
    stage: 'out' | 'result' | 'ready'
    actionType: 'steal' | 'swap'
    targetId?: string
    stealAmt?: number
    afterGold?: number
  } | null>(null)
  const targetResultTimersRef = useRef<number[]>([])
  const targetHeroSlotRef = useRef<HTMLDivElement | null>(null)
  const targetBadgeRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const stealFxLayerRef = useRef<HTMLDivElement | null>(null)
  const stealSumRef = useRef<HTMLParagraphElement | null>(null)
  const stealSumRafRef = useRef<number | null>(null)
  const stealParticleRafRef = useRef<number | null>(null)
  const stealParticlesRef = useRef<Array<{
    el: HTMLDivElement
    sx: number
    sy: number
    cx: number
    cy: number
    ex: number
    ey: number
    start: number
    dur: number
  }>>([])
  const [stealHeroBump, setStealHeroBump] = useState(false)
  const morphFromRectRef = useRef<{ left: number; top: number; width: number; height: number; src: string } | null>(null)
  const morphTimersRef = useRef<number[]>([])
  const morphGhostRef = useRef<HTMLDivElement | null>(null)

  const clearTargetResultTimers = useCallback(() => {
    targetResultTimersRef.current.forEach(id => window.clearTimeout(id))
    targetResultTimersRef.current = []
    if (stealSumRafRef.current !== null) {
      window.cancelAnimationFrame(stealSumRafRef.current)
      stealSumRafRef.current = null
    }
    if (stealParticleRafRef.current !== null) {
      window.cancelAnimationFrame(stealParticleRafRef.current)
      stealParticleRafRef.current = null
    }
    stealParticlesRef.current.forEach(p => p.el.remove())
    stealParticlesRef.current = []
    setStealHeroBump(false)
  }, [])

  const clearMorphFx = useCallback(() => {
    morphTimersRef.current.forEach(id => window.clearTimeout(id))
    morphTimersRef.current = []
    if (morphGhostRef.current) {
      morphGhostRef.current.remove()
      morphGhostRef.current = null
    }
    morphFromRectRef.current = null
  }, [])

  // 사운드 & 파티클 상태
  const [soundMuted, setSoundMuted] = useState(isSoundMuted())
  const [showShower, setShowShower] = useState(false)
  const [showerIntensity, setShowerIntensity] = useState<'normal' | 'jackpot'>('normal')
  const [showerOrigin, setShowerOrigin] = useState<{ x: number; y: number } | null>(null)

  // 헤더 골드 E6 흡수 이펙트 상태
  const [headerGold, setHeaderGold] = useState(0)
  const [goldHit, setGoldHit] = useState<'plus' | 'minus' | null>(null)
  const deltaElRef = useRef<HTMLSpanElement>(null)
  const goldFxTimersRef = useRef<number[]>([])
  const goldAnimRafRef = useRef<number | null>(null)

  const handleToggleMute = () => {
    setSoundMuted(toggleSoundMute())
  }

  // 남은 세션 시간 (0초 = 무제한)
  const [timeLeft, setTimeLeft] = useState(300)
  const isUnlimited = session?.timeLimitSeconds === 0

  useEffect(() => {
    if (!session || session.status !== 'in_progress') return
    if (session.timeLimitSeconds === 0) return
    const totalSecs = session.timeLimitSeconds || 300
    const startedMs = session.startedAt ? new Date(session.startedAt).getTime() : getServerNow()
    let finishTimer: number | null = null

    const updateTimer = () => {
      const elapsed = Math.floor((getServerNow() - startedMs) / 1000)
      const remaining = Math.max(0, totalSecs - elapsed)
      setTimeLeft(remaining)
      // 호스트 탭이 백그라운드에서 지연되더라도 타이머 0 도달 시 즉시 결과 화면으로 전환
      if (remaining <= 0 && sessionId && finishTimer === null) {
        finishTimer = window.setTimeout(() => {
          clearMorphFx()
          clearTargetResultTimers()
          if (chestRevealTimerRef.current !== null) window.clearTimeout(chestRevealTimerRef.current)
          if (autoTargetTimerRef.current !== null) window.clearTimeout(autoTargetTimerRef.current)
          navigate(`/result/${sessionId}`, { replace: true })
        }, 600)
      }
    }

    updateTimer()
    const timer = setInterval(updateTimer, 1000)
    document.addEventListener('visibilitychange', updateTimer)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', updateTimer)
      if (finishTimer !== null) window.clearTimeout(finishTimer)
    }
  }, [session?.startedAt, session?.timeLimitSeconds, session?.status, sessionId, navigate, clearMorphFx, clearTargetResultTimers])

  // 상대방이 골드 건드렸을 때 알림 토스트 (헤더 중앙, 잔여시간 대체)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [toastTone, setToastTone] = useState<'loss' | 'gain' | 'swap'>('loss')
  const [toastPhase, setToastPhase] = useState<'idle' | 'toast' | 'gap'>('idle')
  const [toastVisible, setToastVisible] = useState(false)
  const [timerVisible, setTimerVisible] = useState(true)
  const toastTimersRef = useRef<number[]>([])
  const goldInitializedRef = useRef(false)
  const prevGoldRef = useRef(myGold)
  const shortAnswerInputRef = useRef<HTMLInputElement>(null)

  // 문제 목록 로드 시 학생별 랜덤 출제 순서 생성
  useEffect(() => {
    if (questions.length === 0) {
      setQuestionOrder([])
      setQIndex(0)
      return
    }
    setQuestionOrder(createShuffledOrder(questions.length))
    setQIndex(0)
  }, [questions.length])

  const currentQuestion: Question | undefined =
    questionOrder.length === questions.length && questionOrder.length > 0
      ? questions[questionOrder[qIndex]]
      : undefined

  // 세션 옵션(shuffleChoices)이 켜져 있으면 문항별로 선지 순서를 섞음 (OX는 고정)
  const displayChoices = useMemo(() => {
    if (!currentQuestion) return []
    const choices = currentQuestion.choices ?? []
    if (!session?.shuffleChoices || currentQuestion.type === 'ox' || choices.length < 2) {
      return choices
    }
    const copy = [...choices]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id, qIndex, session?.shuffleChoices])

  // 주관식 문제에선 포커스가 항상 정답 입력창 내부에 있도록 유지
  useEffect(() => {
    if (phase !== 'question' || submitted || currentQuestion?.type !== 'short_answer') return
    const focusInput = () => {
      const el = shortAnswerInputRef.current
      if (el && document.activeElement !== el) el.focus()
    }
    focusInput()
    const rafId = requestAnimationFrame(focusInput)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') focusInput()
    }
    window.addEventListener('focus', focusInput)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('focus', focusInput)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [phase, submitted, currentQuestion?.id, currentQuestion?.type])

  // 세션 복구 및 없으면 /play로
  useEffect(() => {
    if (!activePlayerId) {
      const saved = getSavedPlayerSession()
      if (saved && saved.sessionId === sessionId) {
        setActivePlayerId(saved.playerId)
        setActiveNickname(saved.nickname)
      } else {
        navigate('/play', { replace: true })
      }
    }
  }, [activePlayerId, sessionId, navigate])

  // 골드 변동 감지 (초기 로드 시 즉시 반영·토스트/이펙트 생략, 이후 E6 흡수 이펙트 + 헤더 중앙 토스트)
  useEffect(() => {
    if (playersLoading) return
    if (!goldInitializedRef.current) {
      goldInitializedRef.current = true
      prevGoldRef.current = myGold
      setHeaderGold(myGold)
      return
    }
    if (prevGoldRef.current !== myGold) {
      const from = prevGoldRef.current
      const to = myGold
      const diff = to - from
      const showToast = (msg: string, tone: 'loss' | 'gain' | 'swap') => {
        const TOAST_DURATION_MS = 3000
        const AFTER_TOAST_DELAY_MS = 300
        const FADE_MS = 400

        toastTimersRef.current.forEach(id => window.clearTimeout(id))
        toastTimersRef.current = []

        setToastTone(tone)
        setToastMessage(msg)
        setToastPhase('toast')
        setToastVisible(true)
        setTimerVisible(false)

        // 1) 3000ms 후 토스트 페이드 아웃 시작 (400ms)
        toastTimersRef.current.push(window.setTimeout(() => {
          setToastVisible(false)
        }, TOAST_DURATION_MS))

        // 2) 페이드 아웃 완료 후 빈 여백 대기 (300ms)
        toastTimersRef.current.push(window.setTimeout(() => {
          setToastMessage(null)
          setToastPhase('gap')
        }, TOAST_DURATION_MS + FADE_MS))

        // 3) 대기 종료 후 잔여시간 페이드 인 (400ms)
        toastTimersRef.current.push(window.setTimeout(() => {
          setToastPhase('idle')
          requestAnimationFrame(() => setTimerVisible(true))
        }, TOAST_DURATION_MS + FADE_MS + AFTER_TOAST_DELAY_MS))
      }
      const isRecentSwap = lastEventType === 'swap' && lastEventAt !== undefined && Date.now() - lastEventAt < 8000
      if (isRecentSwap && phase === 'question') {
        showToast('지갑이 바뀌었어요!', 'swap')
      } else if (diff < 0) {
        const isTrapLoss = (phase === 'reward' || phase === 'chest') && currentReward?.type === 'trap'
        const isWrongPenaltyLoss = wrongLossFlagRef.current
        if (isWrongPenaltyLoss) wrongLossFlagRef.current = false
        showToast(
          isTrapLoss || isWrongPenaltyLoss
            ? `${Math.abs(diff).toLocaleString()}G를 잃었습니다`
            : `${Math.abs(diff).toLocaleString()}G를 도둑맞았습니다...`,
          'loss'
        )
      } else if (diff > 0 && phase === 'question') {
        showToast(`${diff.toLocaleString()}G를 선물받았습니다.`, 'gain')
      }
      prevGoldRef.current = myGold

      // 기존 타이머·RAF 정리
      goldFxTimersRef.current.forEach(id => window.clearTimeout(id))
      goldFxTimersRef.current = []
      if (goldAnimRafRef.current !== null) {
        cancelAnimationFrame(goldAnimRafRef.current)
        goldAnimRafRef.current = null
      }

      // E6 타이밍: pop 180ms -> 정지 650ms -> 흡수 420ms -> 65% 시점에 총액 카운트(460ms)
      const popMs = 180
      const holdMs = 650
      const absorbMs = 420
      const countMs = 460
      const totalMs = popMs + holdMs + absorbMs
      const popOff = popMs / totalMs
      const holdOff = (popMs + holdMs) / totalMs

      const el = deltaElRef.current
      if (el) {
        el.getAnimations().forEach(a => a.cancel())
        el.style.color = diff >= 0 ? '#16a34a' : '#dc2626'
        const sign = diff >= 0 ? '+' : ''
        el.innerHTML = `${sign}${diff.toLocaleString()}<span style="margin-left:0.12em">G</span>`
        el.animate([
          { offset: 0, opacity: 0, transform: 'translate(0px, -50%) scale(0.85)' },
          { offset: popOff, opacity: 1, transform: 'translate(0px, -50%) scale(1)', easing: 'ease-out' },
          { offset: holdOff, opacity: 1, transform: 'translate(0px, -50%) scale(1)', easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
          { offset: 1, opacity: 0, transform: 'translate(28px, -50%) scale(0.45)' },
        ], { duration: totalMs, fill: 'forwards' })
      }

      const goldDelay = popMs + holdMs + Math.round(absorbMs * 0.65)
      goldFxTimersRef.current.push(window.setTimeout(() => {
        setGoldHit(diff >= 0 ? 'plus' : 'minus')
        goldFxTimersRef.current.push(window.setTimeout(() => setGoldHit(null), 460))

        const start = performance.now()
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / countMs)
          const eased = 1 - Math.pow(1 - p, 3)
          setHeaderGold(Math.round(from + (to - from) * eased))
          if (p < 1) {
            goldAnimRafRef.current = requestAnimationFrame(tick)
          } else {
            goldAnimRafRef.current = null
          }
        }
        goldAnimRafRef.current = requestAnimationFrame(tick)
      }, goldDelay))
    }
  }, [myGold, playersLoading, phase, currentReward?.type, lastEventType, lastEventAt])

  // 언마운트 시 골드 이펙트·토스트·상자·모핑 타이머/RAF 정리
  useEffect(() => {
    return () => {
      goldFxTimersRef.current.forEach(id => window.clearTimeout(id))
      if (goldAnimRafRef.current !== null) cancelAnimationFrame(goldAnimRafRef.current)
      toastTimersRef.current.forEach(id => window.clearTimeout(id))
      if (chestRevealTimerRef.current !== null) window.clearTimeout(chestRevealTimerRef.current)
      if (autoTargetTimerRef.current !== null) window.clearTimeout(autoTargetTimerRef.current)
      if (autoSantaTimerRef.current !== null) window.clearTimeout(autoSantaTimerRef.current)
      clearMorphFx()
      clearTargetResultTimers()
      wrongTimersRef.current.forEach(id => window.clearTimeout(id))
      wrongTimersRef.current = []
    }
  }, [clearMorphFx, clearTargetResultTimers])

  // 게임 종료 시 진행 중 타이머·모핑 고스트 즉시 정리 후 결과 페이지로 이동
  useEffect(() => {
    if (session?.status === 'finished') {
      if (chestRevealTimerRef.current !== null) {
        window.clearTimeout(chestRevealTimerRef.current)
        chestRevealTimerRef.current = null
      }
      if (autoTargetTimerRef.current !== null) {
        window.clearTimeout(autoTargetTimerRef.current)
        autoTargetTimerRef.current = null
      }
      if (autoSantaTimerRef.current !== null) {
        window.clearTimeout(autoSantaTimerRef.current)
        autoSantaTimerRef.current = null
      }
      clearMorphFx()
      clearTargetResultTimers()
      navigate(`/result/${sessionId}`, { replace: true })
    }
  }, [session?.status, sessionId, navigate, clearMorphFx, clearTargetResultTimers])

  // 문제 변경 시 상태 초기화
  const nextQuestion = useCallback(() => {
    setSelectedChoices([])
    setShortAnswer('')
    setSubmitted(false)
    setIsCorrect(null)
    if (chestRevealTimerRef.current !== null) {
      window.clearTimeout(chestRevealTimerRef.current)
      chestRevealTimerRef.current = null
    }
    if (autoTargetTimerRef.current !== null) {
      window.clearTimeout(autoTargetTimerRef.current)
      autoTargetTimerRef.current = null
    }
    if (autoSantaTimerRef.current !== null) {
      window.clearTimeout(autoSantaTimerRef.current)
      autoSantaTimerRef.current = null
    }
    clearMorphFx()
    clearTargetResultTimers()
    wrongTimersRef.current.forEach(id => window.clearTimeout(id))
    wrongTimersRef.current = []
    setSantaBatchData(null)
    setDarkSantaBatchData(null)
    setWrongWaitSec(0)
    setWrongPenaltyPct(null)
    setTargetResult(null)
    setMorphActive(false)
    setMorphLanded(true)
    setMorphSeq({ s1: true, s2: true, s3: true, list: true })
    setTargetCountdownActive(false)
    setOpenedChestIndex(null)
    setOpeningChestIdx(null)
    setChestRevealed(false)
    setShowerOrigin(null)
    setPreGenChests([])
    setCurrentReward(null)
    setPendingAction(null)
    setShowShower(false)
    setPhase('question')
    if (questions.length === 0) {
      setQIndex(0)
      return
    }
    const nextIdx = qIndex + 1
    if (nextIdx >= questions.length) {
      // 한 바퀴 완료 시 직전 문제와 겹치지 않게 재셔플
      setQuestionOrder(createShuffledOrder(questions.length, questionOrder[qIndex]))
      setQIndex(0)
    } else {
      setQIndex(nextIdx)
    }
  }, [questions.length, qIndex, questionOrder, clearMorphFx, clearTargetResultTimers])

  // 상자 → 타겟 선택 PPT 모핑 실행 (이미지 비행 + 문구1·2·3·명단 순차 페이드)
  useEffect(() => {
    if (phase !== 'target_select' || !morphActive) return
    const from = morphFromRectRef.current
    const slot = targetHeroSlotRef.current
    const cfg = TARGET_MORPH_CONFIG

    if (from && slot) {
      const to = slot.getBoundingClientRect()
      const dx = from.left - to.left
      const dy = from.top - to.top
      const sx = to.width > 0 ? from.width / to.width : 1
      const sy = to.height > 0 ? from.height / to.height : 1

      const ghost = document.createElement('div')
      ghost.style.position = 'fixed'
      ghost.style.zIndex = '9999'
      ghost.style.pointerEvents = 'none'
      ghost.style.mixBlendMode = 'multiply'
      ghost.style.display = 'flex'
      ghost.style.alignItems = 'center'
      ghost.style.justifyContent = 'center'
      ghost.style.transformOrigin = 'top left'
      ghost.style.left = `${to.left}px`
      ghost.style.top = `${to.top}px`
      ghost.style.width = `${to.width}px`
      ghost.style.height = `${to.height}px`
      ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`
      ghost.style.opacity = String(cfg.ghostOpacity.start)

      const img = document.createElement('img')
      img.src = from.src
      img.alt = ''
      img.draggable = false
      img.style.width = '100%'
      img.style.height = '100%'
      img.style.objectFit = 'contain'
      img.style.display = 'block'
      img.style.transform = 'translateY(-4%) scale(1.58)'
      ghost.appendChild(img)

      document.body.appendChild(ghost)
      morphGhostRef.current = ghost

      requestAnimationFrame(() => {
        if (morphGhostRef.current !== ghost) return
        ghost.style.transition = `transform ${cfg.morphDurationMs}ms ${cfg.easing}`
        ghost.style.transform = 'translate3d(0, 0, 0) scale(1, 1)'
        const solidOff = Math.max(0.15, Math.min(1, cfg.ghostOpacity.solidAtPct / 100))
        ghost.animate(
          [
            { offset: 0, opacity: cfg.ghostOpacity.start },
            { offset: solidOff, opacity: 1 },
            { offset: 1, opacity: 1 },
          ],
          { duration: cfg.morphDurationMs, easing: cfg.easing, fill: 'forwards' }
        )
      })
    }

    morphTimersRef.current.push(window.setTimeout(() => {
      setMorphSeq(prev => ({ ...prev, s1: true }))
    }, cfg.text1.delayMs))

    morphTimersRef.current.push(window.setTimeout(() => {
      setMorphSeq(prev => ({ ...prev, list: true }))
    }, cfg.list.delayMs))

    morphTimersRef.current.push(window.setTimeout(() => {
      if (morphGhostRef.current) {
        morphGhostRef.current.remove()
        morphGhostRef.current = null
      }
      morphFromRectRef.current = null
      setMorphLanded(true)
    }, cfg.morphDurationMs))

    morphTimersRef.current.push(window.setTimeout(() => {
      setMorphSeq(prev => ({ ...prev, s3: true }))
    }, cfg.text3.delayMs))

    // countdownStartOn: "timer" — 남은 시간 문구가 뜨는 시점에 15초 카운트다운 시작 및 모핑 종료
    morphTimersRef.current.push(window.setTimeout(() => {
      setMorphSeq(prev => ({ ...prev, s2: true }))
      setMorphActive(false)
      setTargetCountdownActive(true)
    }, cfg.text2.delayMs))

    return () => {
      clearMorphFx()
    }
  }, [phase, morphActive, clearMorphFx])

  // target_select 남은 시간 등장 이후 10초 카운트다운(약탈/맞바꾸기/선물 공통) → 시간 초과 시 자동 다음 문제
  useEffect(() => {
    if (phase !== 'target_select' || !targetCountdownActive) return
    const seconds = 10
    setTargetSelectCountdown(seconds)
    const interval = setInterval(() => {
      setTargetSelectCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    const timeout = setTimeout(() => {
      setPhase('question')
      nextQuestion()
    }, seconds * 1000)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [phase, targetCountdownActive, nextQuestion])

  // 순서 배열 문제: 클릭 순서대로 selectedChoices에 추가/제거
  const handleOrderingClick = (id: string) => {
    if (submitted) return
    setSelectedChoices(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  // ── 3개 상자 미리 생성 (최소 1개 이득 보장) ─────────────────
  const generateThreeChests = (currentGold: number): RewardInfo[] => {
    const otherPlayers = players.filter(p => p.id !== activePlayerId)
    const othersWithGold = otherPlayers.filter(p => (p.gold ?? 0) > 0)

    // 확률 테이블 빌드 (steal/swap은 상대 존재 시에만 가중치 부여)
    const table: { type: ChestRewardType; weight: number }[] = [
      { type: 'small_gold',  weight: CHEST_CONFIG.SMALL_GOLD.prob },
      { type: 'medium_gold', weight: CHEST_CONFIG.MEDIUM_GOLD.prob },
      { type: 'big_gold',    weight: CHEST_CONFIG.BIG_GOLD.prob },
      { type: 'double',      weight: currentGold > 0 ? CHEST_CONFIG.DOUBLE.prob : 0 },
      { type: 'triple',      weight: currentGold > 0 ? CHEST_CONFIG.TRIPLE.prob : 0 },
      { type: 'steal',       weight: othersWithGold.length > 0 ? CHEST_CONFIG.STEAL.prob : 0 },
      { type: 'gift',        weight: othersWithGold.length > 0 ? CHEST_CONFIG.GIFT.prob : 0 },
      { type: 'dark_santa',  weight: players.length >= CHEST_CONFIG.DARK_SANTA.minPlayers ? CHEST_CONFIG.DARK_SANTA.prob : 0 },
      { type: 'trap',        weight: CHEST_CONFIG.TRAP.prob },
      { type: 'swap',        weight: otherPlayers.length >= 2 ? CHEST_CONFIG.SWAP.prob : 0 },
      { type: 'nothing',     weight: CHEST_CONFIG.NOTHING.prob },
    ]

    const rollOne = (): ChestRewardType => {
      const total = table.reduce((s, t) => s + t.weight, 0)
      let r = Math.random() * total
      for (const t of table) {
        r -= t.weight
        if (r <= 0) return t.type
      }
      return 'nothing'
    }

    const buildReward = (type: ChestRewardType): RewardInfo => {
      const randomTarget = () => {
        const pool = type === 'steal' ? othersWithGold : otherPlayers
        return pool[Math.floor(Math.random() * pool.length)]
      }

      switch (type) {
        case 'small_gold': {
          const amt = Math.floor(Math.random() * (CHEST_CONFIG.SMALL_GOLD.max - CHEST_CONFIG.SMALL_GOLD.min + 1)) + CHEST_CONFIG.SMALL_GOLD.min
          return { type, amount: amt, label: `+${amt}G 소형 보물`, desc: `${amt} 골드를 획득했습니다!`, icon: '🪙' }
        }
        case 'medium_gold': {
          const amt = Math.floor(Math.random() * (CHEST_CONFIG.MEDIUM_GOLD.max - CHEST_CONFIG.MEDIUM_GOLD.min + 1)) + CHEST_CONFIG.MEDIUM_GOLD.min
          return { type, amount: amt, label: `+${amt}G 중형 보물`, desc: `${amt} 골드를 획득했습니다!`, icon: '💎' }
        }
        case 'big_gold': {
          const amt = Math.floor(Math.random() * (CHEST_CONFIG.BIG_GOLD.max - CHEST_CONFIG.BIG_GOLD.min + 1)) + CHEST_CONFIG.BIG_GOLD.min
          return { type, amount: amt, label: `+${amt}G 대형 보물!`, desc: `${amt} 골드를 획득했습니다!`, icon: '💰' }
        }
        case 'double': {
          if (currentGold <= 0) return buildReward('medium_gold')
          const bonus = currentGold
          return { type, amount: bonus, label: '골드 2배!', desc: '현재 골드가 2배로 증가합니다!', icon: '✨' }
        }
        case 'triple': {
          if (currentGold <= 0) return buildReward('big_gold')
          const bonus = currentGold * 2
          return { type, amount: bonus, label: '골드 3배!', desc: '대박! 현재 골드가 3배로 증가합니다!', icon: '🌟' }
        }
        case 'steal': {
          if (othersWithGold.length === 0) return buildReward('small_gold')
          const pct = CHEST_CONFIG.STEAL.pcts[Math.floor(Math.random() * CHEST_CONFIG.STEAL.pcts.length)]
          // 타겟은 target_select UI에서 사용자가 직접 선택 — 여기선 비율(amount)만 저장
          return { type, amount: pct, label: '🏴‍☠️ 약탈!', desc: `상대를 골라 골드의 ${pct}%를 약탈합니다!`, icon: '🦹' }
        }
        case 'gift': {
          if (othersWithGold.length === 0) return buildReward('small_gold')
          const pct = CHEST_CONFIG.GIFT.pcts[Math.floor(Math.random() * CHEST_CONFIG.GIFT.pcts.length)]
          return {
            type,
            pct,
            label: '산타!',
            desc: `랜덤 최대 ${CHEST_CONFIG.GIFT.maxTargets}명에게서 골드의 ${pct}%씩 가져옵니다!`,
            icon: '🎅',
          }
        }
        case 'dark_santa': {
          if (players.length < CHEST_CONFIG.DARK_SANTA.minPlayers) return buildReward('small_gold')
          return {
            type,
            pct: CHEST_CONFIG.DARK_SANTA.pct,
            label: '흑화한 산타!',
            desc: `상위 ${CHEST_CONFIG.DARK_SANTA.topCount}명의 골드 ${CHEST_CONFIG.DARK_SANTA.pct}%를 나머지 모두에게 분배합니다!`,
            icon: '😈',
          }
        }
        case 'trap': {
          // 고정 골드 함정(-50/-100/-200/-500G)은 보유 골드가 해당 금액의 10배 이상일 때만 등장
          const pool = CHEST_CONFIG.TRAP.outcomes.filter(
            o => o.kind === 'pct' || currentGold >= o.value * 10
          )
          const outcome = pool[Math.floor(Math.random() * pool.length)]
          if (outcome.kind === 'pct') {
            const loss = Math.max(0, Math.floor((currentGold * outcome.value) / 100))
            return { type, amount: -loss, pct: outcome.value, label: '⚠️ 함정!', desc: `보유 골드의 ${outcome.value}% (${loss.toLocaleString()}G)를 잃었습니다!`, icon: '🕸️' }
          }
          const loss = Math.min(currentGold, outcome.value)
          return { type, amount: -loss, flatLoss: outcome.value, label: '⚠️ 함정!', desc: `${loss.toLocaleString()}G를 잃었습니다!`, icon: '🕸️' }
        }
        case 'swap': {
          const tgt = randomTarget()
          if (!tgt) return buildReward('small_gold')
          return { type, targetId: tgt.id, targetNickname: tgt.nickname, label: '🔄 맞바꾸기!', desc: `${tgt.nickname}님과 골드를 맞바꿉니다!`, icon: '🔄' }
        }
        default:
          return { type: 'nothing', label: '빈 상자…', desc: '상자가 비어 있었습니다. 다음 기회에!', icon: '📦' }
      }
    }

    const buildRewardWithImage = (type: ChestRewardType): RewardInfo => {
      const reward = buildReward(type)
      return { ...reward, imageFile: pickRewardImageFile(reward) }
    }

    const chests: RewardInfo[] = [rollOne(), rollOne(), rollOne()].map(buildRewardWithImage)

    // 최소 1개 이득 보장 검사
    const hasBenefit = chests.some(c => BENEFIT_TYPES.includes(c.type))
    if (!hasBenefit) {
      const replaceIdx = Math.floor(Math.random() * 3)
      chests[replaceIdx] = buildRewardWithImage('small_gold')
    }
    return chests
  }

  // 연속 오답 패널티 처리 (C안: 1회부터 보유 골드 2→4→6→8→10% 차감, 대기시간은 4회부터 3→4→5초)
  const handleWrongOutcome = () => {
    playWrongSound()
    wrongTimersRef.current.forEach(id => window.clearTimeout(id))
    wrongTimersRef.current = []

    const nextStreak = wrongStreak + 1
    setWrongStreak(nextStreak)

    const pct = Math.min(10, nextStreak * 2) // 2%, 4%, 6%, 8%, 10%(상한)
    const loss = Math.min(myGold, Math.max(0, Math.floor((myGold * pct) / 100)))
    if (loss > 0 && sessionId && activePlayerId) {
      setWrongPenaltyPct(pct)
      wrongLossFlagRef.current = true
      void adjustPlayerGold(sessionId, activePlayerId, -loss).catch(() => {
        wrongLossFlagRef.current = false
      })
    } else {
      setWrongPenaltyPct(null)
    }

    const waitSec = nextStreak >= 4 ? Math.min(5, nextStreak - 1) : 0 // 4→3s, 5→4s, 6+→5s
    setWrongWaitSec(waitSec)

    if (waitSec > 0) {
      for (let s = 1; s < waitSec; s++) {
        const id = window.setTimeout(() => {
          setWrongWaitSec(waitSec - s)
        }, s * 1000)
        wrongTimersRef.current.push(id)
      }
    }
    const nextDelayMs = waitSec > 0 ? waitSec * 1000 : 1000
    const endId = window.setTimeout(() => {
      nextQuestion()
    }, nextDelayMs)
    wrongTimersRef.current.push(endId)
  }

  // 답안 제출 처리 (주관식 / 다지선다)
  const handleSubmitAnswer = async () => {
    if (submitted || !currentQuestion || !activePlayerId) return
    if (currentQuestion.type === 'short_answer' && !shortAnswer.trim()) return
    setSubmitted(true)

    let answer: string | string[]
    if (currentQuestion.type === 'multi_select' || currentQuestion.type === 'ordering') {
      answer = selectedChoices
    } else if (currentQuestion.type === 'short_answer') {
      answer = shortAnswer.trim()
    } else {
      answer = selectedChoices[0] ?? ''
    }

    const correct = checkAnswer(currentQuestion, answer)
    setIsCorrect(correct)
    if (sessionId) {
      void recordQuestionAttempt(sessionId, activePlayerId, currentQuestion.id, correct).catch(() => {})
    }

    if (correct) {
      setWrongStreak(0)
      setWrongWaitSec(0)
      setWrongPenaltyPct(null)
      playCorrectSound()
      // score = gold 통합: chest 결과에서 gold+score 동시 업데이트
      const chests = generateThreeChests(myGold)
      setPreGenChests(chests)
      setTimeout(() => { setPhase('chest') }, 800)
    } else {
      handleWrongOutcome()
    }
  }

  // 상자 클릭 처리 (340ms 흔들림·전체 둥둥 정지 → 같은 화면에서 보상 이미지 공개)
  const handleOpenChest = (chestIdx: number) => {
    if (openedChestIndex !== null || openingChestIdx !== null || preGenChests.length === 0) return

    playChestOpenSound()
    setOpeningChestIdx(chestIdx)

    const reward = preGenChests[chestIdx]
    const baseGold = myGold

    if (chestRevealTimerRef.current !== null) {
      window.clearTimeout(chestRevealTimerRef.current)
    }
    chestRevealTimerRef.current = window.setTimeout(async () => {
      chestRevealTimerRef.current = null
      setOpeningChestIdx(null)
      setOpenedChestIndex(chestIdx)
      setChestRevealed(true)
      setCurrentReward(reward)

      // steal / swap: 존버 방지 — 보상 확인 대기 후 PPT 모핑으로 target_select 이동
      if (reward.type === 'steal' || reward.type === 'swap') {
        if (autoTargetTimerRef.current !== null) {
          window.clearTimeout(autoTargetTimerRef.current)
        }
        const actionType = reward.type
        autoTargetTimerRef.current = window.setTimeout(() => {
          autoTargetTimerRef.current = null
          startTargetMorph(chestIdx, actionType, reward)
        }, TARGET_MORPH_CONFIG.holdBeforeMorphMs)
        return
      }

      // 산타(구 gift): 15G 이상 1순위 랜덤 최대 7명에게서 10~15% 흡수 → 학생 배지 순차 회수 연출(B-2)
      if (reward.type === 'gift') {
        const pct = reward.pct ?? 10
        const shuffle = <T,>(arr: T[]): T[] => {
          const copy = [...arr]
          for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[copy[i], copy[j]] = [copy[j], copy[i]]
          }
          return copy
        }
        const otherPlayers = players.filter(p => p.id !== activePlayerId)
        const preferred = shuffle(otherPlayers.filter(p => (p.gold ?? 0) >= CHEST_CONFIG.GIFT.minPreferredGold))
        const small = shuffle(otherPlayers.filter(p => (p.gold ?? 0) > 0 && (p.gold ?? 0) < CHEST_CONFIG.GIFT.minPreferredGold))
        const pickedTargets = [...preferred, ...small].slice(0, CHEST_CONFIG.GIFT.maxTargets)

        const batchTargets: SantaBatchTarget[] = []
        if (sessionId && activePlayerId && pickedTargets.length > 0) {
          await Promise.all(
            pickedTargets.map(async (t) => {
              const prevGold = t.gold ?? 0
              if (prevGold <= 0) return
              const planned = Math.max(1, Math.floor((prevGold * pct) / 100))
              const actualTake = Math.min(planned, prevGold)
              batchTargets.push({ id: t.id, nickname: t.nickname, prevGold, take: actualTake })
              await adjustPlayerGold(sessionId, t.id, -actualTake, { type: 'steal', amount: -actualTake })
            })
          )
        }
        const totalGained = batchTargets.reduce((sum, t) => sum + t.take, 0)
        const othersSorted: SantaBatchPlayer[] = otherPlayers
          .map(p => ({ id: p.id, nickname: p.nickname, gold: p.gold ?? 0 }))
          .sort((a, b) => b.gold - a.gold)

        setCurrentReward({ ...reward, pct, amount: totalGained, affectedCount: batchTargets.length })
        playStealSound()
        if (batchTargets.length > 0) {
          setSantaBatchData({ pct, others: othersSorted, targets: batchTargets })
          if (autoSantaTimerRef.current !== null) window.clearTimeout(autoSantaTimerRef.current)
          autoSantaTimerRef.current = window.setTimeout(() => {
            autoSantaTimerRef.current = null
            setPhase('santa_batch')
          }, 650)
        } else if (totalGained > 0 && sessionId && activePlayerId) {
          await adjustPlayerGold(sessionId, activePlayerId, totalGained)
        }
        return
      }

      // 흑화한 산타(dark_santa): 본인 제외 상위 7명 10% 회수 → 나머지 참가자(본인 포함) 분배 + 통합 코인 연출
      if (reward.type === 'dark_santa') {
        const pct = reward.pct ?? CHEST_CONFIG.DARK_SANTA.pct
        const others = players.filter(p => p.id !== activePlayerId)
        for (let i = others.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[others[i], others[j]] = [others[j], others[i]]
        }
        others.sort((a, b) => (b.gold ?? 0) - (a.gold ?? 0))

        const donorsRaw = others.slice(0, CHEST_CONFIG.DARK_SANTA.topCount)
        const receiversRaw = [...others.slice(CHEST_CONFIG.DARK_SANTA.topCount)]
        const selfPlayer = players.find(p => p.id === activePlayerId)
        if (selfPlayer) receiversRaw.push(selfPlayer)

        const donorItems: DarkSantaDonor[] = []
        let totalPool = 0
        if (sessionId && activePlayerId && donorsRaw.length > 0 && receiversRaw.length > 0) {
          const collected = await Promise.all(
            donorsRaw.map(async (d) => {
              const prevGold = d.gold ?? 0
              if (prevGold <= 0) return null
              const planned = Math.max(1, Math.floor((prevGold * pct) / 100))
              const actualTake = Math.min(planned, prevGold)
              await adjustPlayerGold(sessionId, d.id, -actualTake, { type: 'steal', amount: -actualTake })
              return { id: d.id, nickname: d.nickname, prevGold, take: actualTake }
            })
          )
          collected.forEach(item => {
            if (item) {
              donorItems.push(item)
              totalPool += item.take
            }
          })
        }

        const receiverItems: DarkSantaReceiver[] = []
        if (totalPool > 0 && receiversRaw.length > 0) {
          const baseShare = Math.floor(totalPool / receiversRaw.length)
          const remainder = totalPool % receiversRaw.length
          const receiversAsc = [...receiversRaw].sort((a, b) => (a.gold ?? 0) - (b.gold ?? 0))
          const otherAdjustments: Array<Promise<void>> = []

          receiversAsc.forEach((r, idx) => {
            const share = baseShare + (idx < remainder ? 1 : 0)
            const isMe = r.id === activePlayerId
            receiverItems.push({ id: r.id, nickname: r.nickname, prevGold: r.gold ?? 0, share, isMe })
            if (!isMe && share > 0 && sessionId) {
              otherAdjustments.push(
                adjustPlayerGold(sessionId, r.id, share, { type: 'gift', amount: share }).then(() => undefined)
              )
            }
          })
          if (otherAdjustments.length > 0) {
            await Promise.all(otherAdjustments)
          }
        }

        const othersSorted: DarkSantaBatchPlayer[] = others.map(p => ({
          id: p.id,
          nickname: p.nickname,
          gold: p.gold ?? 0,
        }))

        setCurrentReward({ ...reward, amount: totalPool, affectedCount: donorItems.length })
        playSwapSound()
        if (donorItems.length > 0 && totalPool > 0) {
          setDarkSantaBatchData({
            others: othersSorted,
            donors: donorItems,
            receivers: receiverItems,
            totalPool,
          })
          if (autoSantaTimerRef.current !== null) window.clearTimeout(autoSantaTimerRef.current)
          autoSantaTimerRef.current = window.setTimeout(() => {
            autoSantaTimerRef.current = null
            setPhase('dark_santa_batch')
          }, 650)
        } else {
          setShowerOrigin(null)
          setShowerIntensity('normal')
          setShowShower(true)
        }
        return
      }

      let finalGold = baseGold
      if (reward.type === 'small_gold' || reward.type === 'medium_gold' || reward.type === 'big_gold') {
        finalGold = baseGold + (reward.amount ?? 0)
      } else if (reward.type === 'double' || reward.type === 'triple') {
        finalGold = baseGold + (reward.amount ?? 0)
      } else if (reward.type === 'trap') {
        finalGold = Math.max(0, baseGold + (reward.amount ?? 0)) // amount는 음수
      }

      // score = gold 동기화하여 저장 (트랜잭션)
      if (sessionId && activePlayerId) {
        await setPlayerGold(sessionId, activePlayerId, finalGold)
      }

      // 사운드 & 코인 샤워 (클릭한 상자 위치에서 솟구치도록 좌표 계산)
      const isJackpot = reward.type === 'big_gold' || reward.type === 'triple'
      const isNormalCoin = ['small_gold', 'medium_gold', 'double'].includes(reward.type)
      if (isJackpot || isNormalCoin) {
        const btnEl = chestBtnRefs.current[chestIdx]
        if (btnEl) {
          const rect = btnEl.getBoundingClientRect()
          setShowerOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.35 })
        } else {
          setShowerOrigin(null)
        }
        if (isJackpot) {
          playJackpotSound()
          setShowerIntensity('jackpot')
        } else {
          playCoinShowerSound()
          setShowerIntensity('normal')
        }
        setShowShower(true)
      }
    }, 340)
  }

  // 공개된 상자 이미지를 우측 상단 슬롯으로 이동시키며 타겟 선택 화면 진입
  const startTargetMorph = useCallback((
    chestIdx: number,
    actionType: 'steal' | 'swap',
    reward: RewardInfo,
  ) => {
    clearMorphFx()
    const btnEl = chestBtnRefs.current[chestIdx]
    if (btnEl) {
      const r = btnEl.getBoundingClientRect()
      morphFromRectRef.current = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        src: getRewardImageUrl(reward),
      }
      setMorphLanded(false)
      setMorphSeq({ s1: false, s2: false, s3: false, list: false })
      setTargetCountdownActive(false)
      setTargetSelectCountdown(10)
      setMorphActive(true)
    } else {
      setMorphLanded(true)
      setMorphSeq({ s1: true, s2: true, s3: true, list: true })
      setTargetCountdownActive(true)
      setTargetSelectCountdown(10)
      setMorphActive(false)
    }
    setPendingAction(actionType)
    setPhase('target_select')
  }, [clearMorphFx])

  // 공개된 상자에서 다음 단계로 진행 (타겟 선택 또는 다음 문제)
  const handleChestContinue = useCallback(() => {
    if (phase !== 'chest' || !chestRevealed || !currentReward) return
    if (autoTargetTimerRef.current !== null) {
      window.clearTimeout(autoTargetTimerRef.current)
      autoTargetTimerRef.current = null
    }
    if (currentReward.type === 'steal' || currentReward.type === 'swap') {
      startTargetMorph(openedChestIndex ?? 0, currentReward.type, currentReward)
      return
    }
    if (currentReward.type === 'gift' && santaBatchData) {
      if (autoSantaTimerRef.current !== null) {
        window.clearTimeout(autoSantaTimerRef.current)
        autoSantaTimerRef.current = null
      }
      setPhase('santa_batch')
      return
    }
    nextQuestion()
  }, [phase, chestRevealed, currentReward, openedChestIndex, santaBatchData, startTargetMorph, nextQuestion])

  // reward 단계, 상자 공개 후, 타겟 결과 표시 후 Space / Enter / NumpadEnter → 계속 진행
  useEffect(() => {
    const canContinue =
      phase === 'reward' ||
      (phase === 'chest' && chestRevealed) ||
      (phase === 'target_select' && (targetResult?.stage === 'result' || targetResult?.stage === 'ready'))
    if (!canContinue) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter') {
        e.preventDefault()
        if (phase === 'chest' && chestRevealed) {
          handleChestContinue()
        } else {
          nextQuestion()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [phase, chestRevealed, targetResult?.stage, handleChestContinue, nextQuestion])

  // 타겟 선택 실행 (steal: 공통 포물선 코인 엔진 + C안 태그 + -260ms 헤더 동기화 / swap: 인플레이스 결과 피드백)
  const handleExecuteTargetAction = async (targetPlayerId: string) => {
    if (targetResult) return
    const target = players.find(p => p.id === targetPlayerId)
    if (!target || !pendingAction) return

    setTargetCountdownActive(false)
    clearTargetResultTimers()

    if (pendingAction === 'steal') {
      const pct = currentReward?.amount ?? CHEST_CONFIG.STEAL.pcts[0]
      const targetGold = target.gold ?? 0
      const stealAmt = Math.min(Math.max(1, Math.floor(targetGold * pct / 100)), Math.max(0, targetGold))
      const afterGold = Math.max(0, targetGold - stealAmt)

      playStealSound()

      setTargetResult({
        deltaText: `+${stealAmt.toLocaleString()}G`,
        comment: `${target.nickname}님에게서 ${pct}%를 빼앗았습니다.`,
        toneClass: 'text-[#15803d]',
        stage: 'result',
        actionType: 'steal',
        targetId: target.id,
        stealAmt,
        afterGold,
      })

      // 상대 골드 차감은 즉시 실행(동시 약탈 경합 방지), 본인 가산은 560ms(헤더 팝인 동기화)에 실행
      if (sessionId && activePlayerId && stealAmt > 0) {
        void adjustPlayerGold(sessionId, target.id, -stealAmt, { type: 'steal', amount: -stealAmt })
      }

      const WAVES = 5
      const STEP_MS = 85
      const FLIGHT_DUR_MS = 480
      const HEADER_LEAD_MS = 260
      const flightTotal = (WAVES - 1) * STEP_MS + FLIGHT_DUR_MS // 820ms

      // 공통 상단 포물선 코인 스트림 (배지 → 일러스트)
      const badgeEl = targetBadgeRefs.current[target.id]
      const heroEl = targetHeroSlotRef.current
      const layerEl = stealFxLayerRef.current
      if (badgeEl && heroEl && layerEl) {
        const fr = badgeEl.getBoundingClientRect()
        const tr = heroEl.getBoundingClientRect()
        const sx = fr.left + fr.width / 2
        const sy = fr.top + fr.height / 2
        const ex = tr.left + tr.width / 2
        const ey = tr.top + tr.height / 2
        const lift = Math.min(180, Math.abs(sx - ex) * 0.32 + 68)
        const cx = (sx + ex) / 2
        const cy = Math.min(sy, ey) - lift
        const baseNow = performance.now()
        const frag = document.createDocumentFragment()

        for (let w = 0; w < WAVES; w++) {
          const el = document.createElement('div')
          el.className = 'steal-arc-coin'
          el.textContent = 'G'
          el.style.opacity = '0'
          frag.appendChild(el)
          stealParticlesRef.current.push({
            el, sx, sy, cx, cy, ex, ey, start: baseNow + w * STEP_MS, dur: FLIGHT_DUR_MS,
          })
        }
        layerEl.appendChild(frag)

        const tick = (now: number) => {
          const arr = stealParticlesRef.current
          for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i]
            const elapsed = now - p.start
            if (elapsed < 0) continue
            const raw = elapsed / p.dur
            if (raw >= 1) { p.el.remove(); arr.splice(i, 1); continue }
            const t = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
            const inv = 1 - t
            const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.ex
            const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ey
            const scale = 0.78 + 0.22 * (1 - raw)
            p.el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale3d(${scale}, ${scale}, 1)`
            p.el.style.opacity = raw > 0.82 ? String((1 - raw) / 0.18) : (raw < 0.1 ? String(raw / 0.1) : '1')
          }
          if (arr.length > 0) stealParticleRafRef.current = window.requestAnimationFrame(tick)
          else stealParticleRafRef.current = null
        }
        stealParticleRafRef.current = window.requestAnimationFrame(tick)
      }

      setStealHeroBump(true)
      targetResultTimersRef.current.push(window.setTimeout(() => setStealHeroBump(false), 120))

      // 좌측 초록 총액 연속 롤업 (0 → stealAmt, 820ms)
      const sumStart = performance.now()
      const stepSum = (now: number) => {
        const p = Math.min(1, (now - sumStart) / flightTotal)
        const v = Math.round(stealAmt * (1 - Math.pow(1 - p, 3)))
        if (stealSumRef.current) {
          stealSumRef.current.innerHTML = `+${v.toLocaleString()}<span style="margin-left:0.12em">G</span>`
        }
        if (p < 1) {
          stealSumRafRef.current = window.requestAnimationFrame(stepSum)
        } else {
          stealSumRafRef.current = null
        }
      }
      stealSumRafRef.current = window.requestAnimationFrame(stepSum)

      // 헤더 +XG 동기화: 클릭 후 560ms (820 - 260) → 완성 740ms
      targetResultTimersRef.current.push(window.setTimeout(() => {
        if (sessionId && activePlayerId && stealAmt > 0) {
          void adjustPlayerGold(sessionId, activePlayerId, stealAmt)
        }
      }, Math.max(0, flightTotal - HEADER_LEAD_MS)))

      targetResultTimersRef.current.push(window.setTimeout(() => {
        setTargetResult(prev => (prev ? { ...prev, stage: 'ready' } : null))
      }, flightTotal))
      return
    }

    // swap: 기존 인플레이스 결과 피드백
    const targetGold = target.gold ?? 0
    const myNewGold = targetGold
    const targetNewGold = myGold

    if (sessionId && activePlayerId) {
      await setPlayerGold(sessionId, target.id, targetNewGold, { type: 'swap', amount: targetNewGold })
      await setPlayerGold(sessionId, activePlayerId, myNewGold)
    }

    playSwapSound()
    setShowerOrigin(null)
    setShowerIntensity('normal')
    setShowShower(true)

    const deltaText = `${myGold.toLocaleString()}G → ${targetGold.toLocaleString()}G`
    const comment = `${target.nickname}님과 지갑을 맞바꿨어요!`
    const toneClass = 'text-[#1d4ed8]'

    setTargetResult({ deltaText, comment, toneClass, stage: 'out', actionType: 'swap' })
    targetResultTimersRef.current.push(window.setTimeout(() => {
      setTargetResult(prev => (prev ? { ...prev, stage: 'result' } : null))
    }, TARGET_RESULT_CONFIG.listFadeOutMs))
    targetResultTimersRef.current.push(window.setTimeout(() => {
      setTargetResult(prev => (prev ? { ...prev, stage: 'ready' } : null))
    }, TARGET_RESULT_CONFIG.listFadeOutMs + TARGET_RESULT_CONFIG.continueDelayMs))
  }

  // 단일 선택(객관식/OX): 클릭 즉시 자동 제출
  const handleSelectAndSubmit = async (id: string) => {
    if (submitted || !currentQuestion || !activePlayerId) return
    setSelectedChoices([id])
    setSubmitted(true)

    const correct = checkAnswer(currentQuestion, id)
    setIsCorrect(correct)
    if (sessionId) {
      void recordQuestionAttempt(sessionId, activePlayerId, currentQuestion.id, correct).catch(() => {})
    }

    if (correct) {
      setWrongStreak(0)
      setWrongWaitSec(0)
      setWrongPenaltyPct(null)
      playCorrectSound()
      // score = gold 통합: chest 결과에서 gold+score 동시 업데이트
      const chests = generateThreeChests(myGold)
      setPreGenChests(chests)
      setTimeout(() => { setPhase('chest') }, 800)
    } else {
      handleWrongOutcome()
    }
  }

  // 다지선다 전용 토글 (제출 버튼 따로 있음)
  const toggleChoice = (id: string) => {
    if (submitted) return
    setSelectedChoices(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  // 숫자 키(상단 숫자 / 넘버패드)로 선지(1~6) 및 보물상자(1~3) 선택
  const numberKeyHandlerRef = useRef<(idx: number) => void>(() => {})
  numberKeyHandlerRef.current = (idx: number) => {
    if (phase === 'chest') {
      if (idx >= 0 && idx < 3 && openedChestIndex === null && openingChestIdx === null) {
        handleOpenChest(idx)
      }
      return
    }
    if (phase !== 'question' || submitted || !currentQuestion) return
    if (currentQuestion.type === 'short_answer') return
    const choice = displayChoices[idx]
    if (!choice) return
    if (currentQuestion.type === 'multi_select') {
      toggleChoice(choice.id)
    } else if (currentQuestion.type === 'ordering') {
      handleOrderingClick(choice.id)
    } else {
      handleSelectAndSubmit(choice.id)
    }
  }

  // 다지선다·순서배열 제출 단축키 (Space / Enter / NumpadEnter)
  const multiSubmitHandlerRef = useRef<() => boolean>(() => false)
  multiSubmitHandlerRef.current = () => {
    if (phase !== 'question' || submitted || !currentQuestion) return false
    const canSubmitMulti = currentQuestion.type === 'multi_select' && selectedChoices.length > 0
    const canSubmitOrdering = currentQuestion.type === 'ordering' && selectedChoices.length === currentQuestion.choices.length
    if (!canSubmitMulti && !canSubmitOrdering) return false
    handleSubmitAnswer()
    return true
  }

  useEffect(() => {
    const canHandleQuestion = phase === 'question' && !submitted
    const canHandleChest = phase === 'chest' && openedChestIndex === null && openingChestIdx === null
    if (!canHandleQuestion && !canHandleChest) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (
        canHandleQuestion &&
        (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter')
      ) {
        if (multiSubmitHandlerRef.current()) {
          e.preventDefault()
          return
        }
      }
      const match = /^(?:Digit|Numpad)([1-6])$/.exec(e.code)
      const digit = match ? Number(match[1]) : (/^[1-6]$/.test(e.key) ? Number(e.key) : 0)
      if (digit < 1) return
      if (canHandleChest && digit > 3) return
      e.preventDefault()
      numberKeyHandlerRef.current(digit - 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [phase, submitted, openedChestIndex, openingChestIdx])

  if (session && questionSetId && !questionsLoading && questionsError) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4 p-6 text-slate-900">
        <p className="text-red-600 font-bold text-base text-center">
          {questionsError}
        </p>
        <button
          type="button"
          onClick={() => void refetchQuestions()}
          className="bg-amber-300 hover:bg-amber-400 text-black font-bold px-5 py-2.5 rounded-xl border-[1.7px] border-black shadow-[2px_2px_0_#000] cursor-pointer"
        >
          다시 불러오기
        </button>
      </div>
    )
  }

  if (!session || playersLoading || questions.length === 0 || !currentQuestion) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-slate-900">
        <p className="text-slate-600 font-medium loading-dots">로딩중</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col text-slate-900 select-none relative overflow-x-hidden">
      <TabPenaltyOverlay remainingSec={tabPenaltySec} />
      {/* 코인 파티클 샤워 애니메이션 */}
      {showShower && (
        <CoinShower
          intensity={showerIntensity}
          origin={showerOrigin}
          onComplete={() => setShowShower(false)}
        />
      )}

      {/* 상단 헤더 (좌 아이디 · 중 잔여시간/토스트 · 우 보유골드 + E6 흡수 이펙트) */}
      <header className="bg-white border-b-[1.5px] border-black px-5 py-3 min-h-[58px] grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 sticky top-0 z-10">
        <span className="font-bold text-sm text-black truncate min-w-0">{activeNickname}</span>

        {/* 중앙: 토스트 표시(3s) → 페이드아웃(0.4s) → 공백(0.3s) → 잔여시간 페이드인(0.4s) */}
        {toastPhase === 'toast' && toastMessage ? (
          <div
            className={`text-sm font-bold text-center whitespace-nowrap transition-opacity duration-[400ms] ease-in-out ${
              toastTone === 'gain' ? 'text-green-600' : toastTone === 'swap' ? 'text-blue-600' : 'text-red-600'
            } ${toastVisible ? 'opacity-100' : 'opacity-0'}`}
          >
            {toastMessage}
          </div>
        ) : toastPhase === 'gap' ? (
          <div aria-hidden="true" className="h-5" />
        ) : (
          <div
            className={`flex items-center gap-1 bg-transparent text-sm transition-opacity duration-[400ms] ease-in-out ${
              timerVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Clock className={`w-3.5 h-3.5 shrink-0 ${!isUnlimited && timeLeft <= 30 ? 'text-red-500 animate-spin' : 'text-slate-500'}`} />
            {isUnlimited ? (
              <InfinityIcon className="w-[18px] h-[18px] text-slate-700" strokeWidth={2.5} aria-label="무제한" />
            ) : (
              <span className={`font-bold tabular-nums leading-none whitespace-nowrap ${timeLeft <= 30 ? 'text-red-600' : 'text-slate-700'}`}>
                {`${Math.floor(timeLeft / 60)}:${(timeLeft % 60).toString().padStart(2, '0')}`}
              </span>
            )}
          </div>
        )}

        {/* 내 골드 표시 (우측 + E6 정지 후 흡수 이펙트) */}
        <div
          id="player-header-gold-anchor"
          className="justify-self-end relative inline-flex items-baseline"
        >
          <span
            className={`text-[22px] font-extrabold tabular-nums tracking-tight leading-none inline-flex items-baseline whitespace-nowrap transition-colors duration-150 ${
              goldHit === 'plus' ? 'text-green-600' : goldHit === 'minus' ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {headerGold.toLocaleString()}
            <span className="ml-[0.12em]">G</span>
          </span>
          <span
            ref={deltaElRef}
            aria-hidden="true"
            className="absolute top-1/2 right-[calc(100%+10px)] origin-right text-xl font-extrabold tabular-nums tracking-tight whitespace-nowrap pointer-events-none opacity-0 z-10"
            style={{ paintOrder: 'stroke fill', WebkitTextStroke: '3px #ffffff' }}
          />
        </div>
      </header>

      {/* ── 1. 문제 풀이 단계 ── */}
      {phase === 'question' && (
        <main className="flex-1 flex flex-col p-4 pt-6 gap-4 max-w-[614px] mx-auto w-full justify-start">
          {currentQuestion.imageUrl && (
            <img
              src={currentQuestion.imageUrl}
              alt=""
              className="w-full max-h-40 object-contain rounded-xl border border-slate-300 bg-white"
            />
          )}

          <div className="bg-white rounded-xl p-5 border-[2.2px] border-black">
            <p className="text-black text-lg leading-relaxed text-center font-medium">
              <MathText text={currentQuestion.content} />
            </p>
          </div>

          {/* 주관식 입력 */}
          {currentQuestion.type === 'short_answer' ? (
            <div className="space-y-3">
              <input
                ref={shortAnswerInputRef}
                type="text"
                value={shortAnswer}
                onChange={e => setShortAnswer(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !submitted && shortAnswer.trim()) {
                    handleSubmitAnswer()
                  }
                }}
                onBlur={() => {
                  if (phase === 'question' && !submitted && currentQuestion?.type === 'short_answer') {
                    setTimeout(() => shortAnswerInputRef.current?.focus(), 0)
                  }
                }}
                disabled={submitted}
                autoFocus
                placeholder="정답 입력"
                className="w-full bg-white border-[1.7px] border-black rounded-xl px-4 py-3 text-black text-center text-lg placeholder-slate-400 focus:outline-none focus:border-black"
              />
              {!submitted && (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!shortAnswer.trim()}
                  className="w-full bg-amber-300 hover:bg-amber-400 text-black font-bold py-4 rounded-xl text-lg border-[1.7px] border-black transition-colors cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 disabled:border-slate-300"
                >
                  제출하기
                </button>
              )}
            </div>
          ) : currentQuestion.type === 'ordering' ? (
            /* 순서 배열 문제 */
            <div className="space-y-3">
              <p className="text-[15px] text-black text-center">
                선택지를 <span className="text-amber-700 font-bold">정답 순서대로</span> 클릭하세요
              </p>
              <div className={`grid gap-3 ${shouldUseTwoColumnChoices(displayChoices) ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {displayChoices.map((choice) => {
                  const orderIndex = selectedChoices.indexOf(choice.id)
                  const rank = orderIndex + 1
                  const isSelected = orderIndex !== -1

                  let itemClass = 'bg-white border-black hover:bg-sky-50 active:bg-blue-200'
                  let shadowClass = 'shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'
                  if (submitted && isCorrect !== null) {
                    if (isCorrect === true || Boolean(session?.showCorrectAnswer)) {
                      const correctOrder = getOrderingCorrectOrder(currentQuestion)
                      const correctPos = correctOrder.indexOf(choice.id)
                      const isCorrectPos = selectedChoices[correctPos] === choice.id
                      itemClass = isCorrectPos
                        ? 'border-green-600 bg-green-100'
                        : 'border-red-400 bg-red-100'
                    } else {
                      itemClass = 'border-slate-300 bg-slate-100 opacity-70'
                    }
                    shadowClass = ''
                  } else if (isSelected) {
                    itemClass = 'bg-blue-200 border-black'
                    shadowClass = 'shadow-none translate-x-[1.5px] translate-y-[1.5px]'
                  }

                  return (
                    <button
                      key={choice.id}
                      onClick={() => handleOrderingClick(choice.id)}
                      disabled={submitted}
                      className={`${itemClass} w-full border-[1.7px] text-black font-semibold py-4 px-5 rounded-xl text-left flex items-center gap-3 transition-all cursor-pointer disabled:cursor-not-allowed ${shadowClass}`}
                    >
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${isSelected ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                        {isSelected ? rank : '?'}
                      </span>
                      <span className="leading-snug">
                        <MathText text={choice.text} />
                      </span>
                    </button>
                  )
                })}
              </div>
              {!submitted && (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={selectedChoices.length !== currentQuestion.choices.length}
                  className="w-full bg-amber-300 hover:bg-amber-400 text-black font-bold py-4 rounded-xl text-lg border-[1.7px] border-black transition-colors cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 disabled:border-slate-300"
                >
                  {selectedChoices.length === currentQuestion.choices.length
                    ? '제출'
                    : `${selectedChoices.length} / ${currentQuestion.choices.length}개 선택됨`}
                </button>
              )}
              {/* 오답 시 정답 순서 힌트 (호스트가 정답 표시 옵션을 켠 경우에만) */}
              {submitted && isCorrect === false && session?.showCorrectAnswer && (() => {
                const correctOrder = getOrderingCorrectOrder(currentQuestion)
                if (correctOrder.length === 0) return null
                return (
                  <div className="bg-slate-100 border border-slate-300 rounded-xl p-3 text-xs text-slate-700">
                    <p className="font-bold text-amber-700 mb-1">정답 순서:</p>
                    <p>{correctOrder.map((id, i) => {
                      const c = currentQuestion.choices.find(ch => ch.id === id)
                      return `${i + 1}. ${c?.text ?? id}`
                    }).join(' → ')}</p>
                  </div>
                )
              })()}
            </div>
          ) : (
            /* 객관식/OX/다지선다 */
            <div className={`grid gap-3 ${currentQuestion.type === 'ox' || shouldUseTwoColumnChoices(displayChoices) ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {displayChoices.map((choice, i) => {
                const isSelected = selectedChoices.includes(choice.id)
                const isMultiActive = !submitted && isSelected && currentQuestion.type === 'multi_select'
                const showCheck = isSelected && currentQuestion.type !== 'ox'
                const revealAnswer = isCorrect === true || Boolean(session?.showCorrectAnswer)
                let colorClass = CHOICE_COLORS[i % CHOICE_COLORS.length]
                let shadowClass = 'shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'

                if (submitted && isCorrect !== null) {
                  if (revealAnswer) {
                    colorClass = choice.isCorrect ? 'bg-green-200 border-black' : 'bg-slate-100 border-slate-300 opacity-60'
                  } else {
                    colorClass = isSelected ? 'bg-red-100 border-black' : 'bg-slate-100 border-slate-300 opacity-60'
                  }
                  shadowClass = ''
                } else if (isMultiActive) {
                  colorClass = CHOICE_SELECTED_COLORS[i % CHOICE_SELECTED_COLORS.length]
                  shadowClass = 'shadow-none translate-x-[1.5px] translate-y-[1.5px]'
                } else if (isSelected) {
                  colorClass += ' ring-2 ring-black'
                }

                // 다지선다: 토글(체크박스 방식) / 나머지: 클릭 즉시 제출
                const handleClick = currentQuestion.type === 'multi_select'
                  ? () => toggleChoice(choice.id)
                  : () => handleSelectAndSubmit(choice.id)

                return (
                  <button
                    key={choice.id}
                    onClick={handleClick}
                    disabled={submitted}
                    className={`${colorClass} border-[1.7px] text-black font-semibold py-4 px-5 rounded-xl text-left transition-all cursor-pointer disabled:cursor-not-allowed flex items-center gap-3 ${shadowClass}`}
                  >
                    {currentQuestion.type === 'ox' ? (
                      <span className="text-3xl w-full text-center font-black">{OX_LABELS[i]}</span>
                    ) : (
                      <>
                        <span className={`rounded-lg w-7 h-7 flex items-center justify-center shrink-0 text-sm font-bold ${showCheck ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                          {showCheck ? '✓' : i + 1}
                        </span>
                        <span className="leading-snug"><MathText text={choice.text} /></span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* 다지선다 제출 버튼 */}
          {currentQuestion.type === 'multi_select' && !submitted && (
            <button
              onClick={handleSubmitAnswer}
              disabled={selectedChoices.length === 0}
              className="w-full bg-amber-300 hover:bg-amber-400 text-black font-bold py-4 rounded-xl text-lg border-[1.7px] border-black transition-colors cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 disabled:border-slate-300"
            >
              선택 완료 ({selectedChoices.length}개)
            </button>
          )}

          {/* 정답/오답 결과 텍스트 (박스 투명) */}
          {submitted && isCorrect === true && (
            <div className="p-4 text-center">
              <p className="text-blue-600 font-black text-2xl">
                정답!
              </p>
            </div>
          )}

          {submitted && isCorrect === false && (
            <div className="p-4 text-center space-y-1.5">
              <p className="text-red-600 font-black text-2xl">
                오답!
              </p>
              {wrongPenaltyPct !== null && (
                <p className="text-[15px] font-extrabold text-red-600 tabular-nums">
                  {wrongStreak >= 4
                    ? `${wrongStreak}회 연속 오답! 보유 골드의 ${wrongPenaltyPct}%를 잃었습니다.`
                    : `보유 골드의 ${wrongPenaltyPct}%를 잃었습니다.`}
                </p>
              )}
              {wrongWaitSec > 0 && (
                <p className="text-[15px] font-semibold text-slate-600 tabular-nums">
                  {wrongWaitSec}초 후 다음 문제로 넘어갑니다.
                </p>
              )}
              {wrongStreak === 3 && (
                <p className="text-[14px] font-bold text-[#ef4444]">
                  4회 연속 오답부터 대기 시간이 생깁니다.
                </p>
              )}
            </div>
          )}
        </main>
      )}

      {/* ── 2. 보물상자 선택 단계 (Choose a Chest + 인플레이스 개봉) ── */}
      {phase === 'chest' && (
        <main
          onClick={chestRevealed ? handleChestContinue : undefined}
          className={`flex-1 w-full grid grid-rows-[1fr_auto_1fr] justify-items-center px-6 py-8 animate-[fadeIn_0.3s_ease] ${
            chestRevealed ? 'cursor-pointer' : ''
          }`}
        >
          {/* 상단: 메인 타이틀 (헤더 경계와 상자 윗면의 세로 정중앙) */}
          <div className="w-full max-w-[600px] flex items-center justify-center">
            <h2
              className={`text-[24px] font-bold tracking-[0.02em] text-black text-center ${
                chestRevealed && currentReward?.type !== 'steal' && currentReward?.type !== 'swap'
                  ? 'animate-continue-pulse'
                  : ''
              }`}
            >
              {chestRevealed
                ? (currentReward?.type === 'steal' || currentReward?.type === 'swap'
                  ? '잠시 후 대상을 선택합니다...'
                  : currentReward?.type === 'gift' && santaBatchData
                    ? '잠시 후 골드를 모읍니다...'
                    : '화면을 눌러 계속합니다.')
                : '상자를 선택하세요!'}
            </h2>
          </div>

          {/* 중앙: 상자 3개 (헤더 아래 영역의 세로 정중앙) */}
          <div
            className={`chest-float-grid grid grid-cols-3 gap-[40px] w-full max-w-[600px] items-start ${
              openingChestIdx !== null || openedChestIndex !== null ? 'is-frozen' : ''
            }`}
          >
            {[0, 1, 2].map((idx) => {
              const isShaking = openingChestIdx === idx
              const isChosen = openedChestIndex === idx
              const isLocked = openedChestIndex !== null || openingChestIdx !== null
              const isDimmed = isLocked && !isShaking && !isChosen
              const showRevealed = isChosen && chestRevealed && !!currentReward
              const imgSrc = showRevealed && currentReward
                ? getRewardImageUrl(currentReward)
                : '/img/닫힌상자.webp'
              const cap = showRevealed && currentReward ? getRewardCaption(currentReward) : null
              return (
                <div key={idx} className="relative flex flex-col items-center">
                  <button
                    ref={(el) => { chestBtnRefs.current[idx] = el }}
                    type="button"
                    aria-label={`상자 ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (chestRevealed) {
                        handleChestContinue()
                      } else {
                        handleOpenChest(idx)
                      }
                    }}
                    disabled={isLocked && !chestRevealed}
                    className={`chest-float-btn w-full aspect-square flex items-center justify-center p-0 bg-transparent border-0 shadow-none outline-none cursor-pointer select-none ${
                      isChosen ? 'is-chosen' : isDimmed ? 'is-dimmed' : ''
                    } ${isShaking ? 'is-shaking' : ''}`}
                  >
                    <span
                      className="chest-float-wrap"
                      style={{ animationDelay: `${idx * 0.4}s` }}
                    >
                      <span className="chest-hover-wrap">
                        <img
                          src={imgSrc}
                          alt={showRevealed && currentReward ? currentReward.label : `상자 ${idx + 1}`}
                          draggable={false}
                          className={`chest-float-img ${showRevealed ? 'is-revealed' : ''}`}
                        />
                      </span>
                    </span>
                  </button>
                  <div
                    className={`absolute top-full left-1/2 -translate-x-1/2 mt-[8px] flex flex-col items-center justify-start transition-opacity duration-200 ${
                      cap ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {cap && (
                      <span className={`text-[24px] font-bold tracking-[0.02em] whitespace-nowrap ${cap.toneClass}`}>
                        {cap.title}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 하단: 보조 안내 문구 / 개봉 후 보상별 한 줄 코멘트 */}
          <div className="w-full max-w-[600px] flex items-start justify-center pt-[56px]">
            <p className="text-[15px] font-medium text-[#3c6eaf] text-center">
              {chestRevealed && currentReward
                ? getRewardComment(currentReward)
                : '어떤 행운이 기다리고 있을까요?'}
            </p>
          </div>
          <style>{`
            @keyframes shake{0%,100%{transform:scale(1.12) translateX(0) rotate(0)}20%{transform:scale(1.12) translateX(-6px) rotate(-4deg)}40%{transform:scale(1.12) translateX(6px) rotate(4deg)}60%{transform:scale(1.12) translateX(-4px) rotate(-3deg)}80%{transform:scale(1.12) translateX(4px) rotate(3deg)}}
            @keyframes chestFloat{0%,100%{transform:translateY(0);animation-timing-function:ease-out}25%{transform:translateY(-2.25px);animation-timing-function:ease-in-out}75%{transform:translateY(2.25px);animation-timing-function:ease-in}}
            @keyframes revealPop{0%{transform:translateY(-4%) scale(1.14);opacity:0.4}65%{transform:translateY(-4%) scale(1.67);opacity:1}100%{transform:translateY(-4%) scale(1.58);opacity:1}}
            .chest-float-btn{background:transparent!important;border:0!important;box-shadow:none!important;mix-blend-mode:multiply;-webkit-tap-highlight-color:transparent;transition:transform 0.18s ease,opacity 0.22s ease;}
            .chest-float-btn:hover,.chest-float-btn:focus-visible,.chest-float-btn:active,.chest-float-btn.is-chosen{background:transparent!important;box-shadow:none!important;}
            .chest-float-btn.is-shaking{animation:shake 0.34s ease;}
            .chest-float-wrap{width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:chestFloat 2.8s ease-in-out infinite;}
            .chest-float-grid.is-frozen .chest-float-wrap{animation-play-state:paused!important;}
            .chest-hover-wrap{width:100%;height:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;transition:transform 0.16s ease,filter 0.16s ease;}
            .chest-float-btn.is-chosen .chest-hover-wrap{overflow:visible;}
            .chest-float-img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;transform:translateY(-4%) scale(1.58);}
            .chest-float-img.is-revealed{transform:translateY(-4%) scale(1.58);animation:revealPop 0.28s ease;}
            .chest-float-btn:hover .chest-float-wrap{animation-play-state:paused;}
            .chest-float-btn:hover:not(.is-dimmed):not(.is-chosen) .chest-hover-wrap{transform:scale(1.1) rotate(-3deg);}
            .chest-float-btn:focus-visible .chest-hover-wrap{filter:brightness(1.08) saturate(1.18);}
            .chest-float-btn:active:not(.is-dimmed):not(.is-chosen) .chest-hover-wrap{transform:scale(0.95);}
            .chest-float-btn.is-chosen{transform:scale(1.12);}
            .chest-float-btn.is-dimmed{opacity:0.32;pointer-events:none;cursor:default;}
          `}</style>
        </main>
      )}

      {/* ── 2-1. 산타 학생 시점 순차 회수 단계 (공통 포물선 코인 엔진 · 순차 150ms) ── */}
      {phase === 'santa_batch' && santaBatchData && (
        <SantaBatchView
          pct={santaBatchData.pct}
          myNickname={me?.nickname ?? ''}
          others={santaBatchData.others}
          targets={santaBatchData.targets}
          onFinish={totalGained => {
            if (totalGained > 0 && sessionId && activePlayerId) {
              void adjustPlayerGold(sessionId, activePlayerId, totalGained)
            }
          }}
          onContinue={nextQuestion}
        />
      )}

      {/* ── 2-2. 흑화한 산타 학생 시점 동시 회수/분배 단계 (공통 포물선 코인 엔진) ── */}
      {phase === 'dark_santa_batch' && darkSantaBatchData && (
        <DarkSantaBatchView
          others={darkSantaBatchData.others}
          donors={darkSantaBatchData.donors}
          receivers={darkSantaBatchData.receivers}
          totalPool={darkSantaBatchData.totalPool}
          onDistributeMyShare={myShare => {
            if (myShare > 0 && sessionId && activePlayerId) {
              void adjustPlayerGold(sessionId, activePlayerId, myShare, { type: 'gift', amount: myShare })
            }
          }}
          onContinue={nextQuestion}
        />
      )}

      {/* ── 3. 약탈/맞바꾸기/선물 타겟 선택 단계 (+ B안 인플레이스 결과 피드백) ── */}
      {phase === 'target_select' && (
        <main
          onClick={targetResult && (targetResult.stage === 'result' || targetResult.stage === 'ready') ? nextQuestion : undefined}
          className={`flex-1 flex flex-col px-5 pt-[28px] pb-9 w-full ${
            targetResult && (targetResult.stage === 'result' || targetResult.stage === 'ready') ? 'cursor-pointer' : ''
          }`}
        >
          <div className="max-w-[850px] mx-auto w-full flex flex-col">
            <div className="w-full flex items-center justify-between gap-6">
              <div className="relative flex-1 min-w-0 min-h-[112px] flex items-center">
                {/* 기존 타겟 선택 문구 */}
                <div
                  className={`w-full text-left flex flex-col items-start ${targetResult ? 'pointer-events-none' : ''}`}
                  style={
                    targetResult
                      ? {
                          opacity: 0,
                          transition: `opacity ${TARGET_RESULT_CONFIG.listFadeOutMs}ms ${TARGET_RESULT_CONFIG.easing}`,
                        }
                      : undefined
                  }
                >
                  <h2
                    className="text-[22px] font-bold text-black leading-snug break-keep"
                    style={{
                      opacity: morphSeq.s1 ? 1 : 0,
                      transition: `opacity ${TARGET_MORPH_CONFIG.text1.durationMs}ms ${TARGET_MORPH_CONFIG.easing}`,
                    }}
                  >
                    {pendingAction === 'steal'
                      ? `상대를 선택하여 골드 ${currentReward?.amount ?? ''}%를 빼앗습니다.`
                      : '상대를 선택하여 골드 전액을 맞바꿉니다.'}
                  </h2>
                  {/* 카운트다운: "남은 시간: N초" (동일 글자 크기, 3초 이하 숫자만 빨간색) */}
                  <p
                    className="text-black text-[16px] font-bold mt-[22px] tabular-nums"
                    style={{
                      opacity: morphSeq.s2 ? 1 : 0,
                      transition: `opacity ${TARGET_MORPH_CONFIG.text2.durationMs}ms ${TARGET_MORPH_CONFIG.easing}`,
                    }}
                  >
                    {targetSelectCountdown > 0 ? (
                      <>
                        남은 시간:{' '}
                        <span className={`font-black text-[16px] ${targetSelectCountdown <= 3 ? 'text-red-600' : 'text-black'}`}>
                          {targetSelectCountdown}
                        </span>
                        초
                      </>
                    ) : (
                      <span className="text-red-600 font-black">시간 초과!</span>
                    )}
                  </p>
                  <p
                    className="text-xs font-semibold text-red-600 mt-1"
                    style={{
                      opacity: morphSeq.s3 ? 1 : 0,
                      transition: `opacity ${TARGET_MORPH_CONFIG.text3.durationMs}ms ${TARGET_MORPH_CONFIG.easing}`,
                    }}
                  >
                    시간이 지나면 다음 문제로 넘어갑니다.
                  </p>
                </div>

                {/* 결과 피드백 문구 (약탈: 연속 롤업 / 맞바꾸기: 수치 + 코멘트 동시 등장) */}
                {targetResult && (
                  <div className="absolute inset-0 flex flex-col justify-center items-start gap-2 text-left pointer-events-none">
                    <p
                      ref={targetResult.actionType === 'steal' ? stealSumRef : undefined}
                      className={`text-[32px] font-extrabold tracking-[0.01em] leading-tight whitespace-nowrap tabular-nums ${targetResult.toneClass}`}
                      style={{
                        opacity: targetResult.stage === 'result' || targetResult.stage === 'ready' ? 1 : 0,
                        transition: `opacity ${TARGET_RESULT_CONFIG.resultFadeInMs}ms ${TARGET_RESULT_CONFIG.easing}`,
                      }}
                    >
                      {targetResult.actionType === 'steal' ? (
                        <>
                          +0<span className="ml-[0.12em]">G</span>
                        </>
                      ) : (
                        targetResult.deltaText
                      )}
                    </p>
                    <p
                      className="text-[16px] font-semibold text-[#3c6eaf] leading-snug break-keep"
                      style={{
                        opacity: targetResult.stage === 'result' || targetResult.stage === 'ready' ? 1 : 0,
                        transition: `opacity ${TARGET_RESULT_CONFIG.resultFadeInMs}ms ${TARGET_RESULT_CONFIG.easing}`,
                      }}
                    >
                      {targetResult.comment}
                    </p>
                  </div>
                )}
              </div>

              {currentReward && (
                <div
                  ref={targetHeroSlotRef}
                  className="w-[194px] h-[194px] mb-[8px] shrink-0 flex items-center justify-center overflow-visible mix-blend-multiply pointer-events-none"
                >
                  <img
                    src={getRewardImageUrl(currentReward)}
                    alt={currentReward.label}
                    draggable={false}
                    className="w-full h-full object-contain block pointer-events-none transition-transform duration-150"
                    style={{
                      transform: stealHeroBump ? 'translateY(-4%) scale(1.68)' : 'translateY(-4%) scale(1.58)',
                      opacity: morphLanded ? 1 : 0,
                    }}
                  />
                </div>
              )}
            </div>

            <div className="relative w-full mt-[32px]">
              <div
                className={`grid grid-cols-1 min-[420px]:grid-cols-2 min-[640px]:grid-cols-3 min-[860px]:grid-cols-4 gap-x-[10px] gap-y-[20px] ${
                  morphSeq.list && !targetResult ? '' : 'pointer-events-none'
                }`}
                style={
                  targetResult && targetResult.actionType === 'swap'
                    ? {
                        opacity: 0,
                        transition: `opacity ${TARGET_RESULT_CONFIG.listFadeOutMs}ms ${TARGET_RESULT_CONFIG.easing}`,
                      }
                    : {
                        opacity: morphSeq.list ? 1 : 0,
                        transition: `opacity ${TARGET_MORPH_CONFIG.list.durationMs}ms ${TARGET_MORPH_CONFIG.easing}`,
                      }
                }
              >
                {players
                  .filter(p => p.id !== activePlayerId && (pendingAction === 'steal' ? (p.gold ?? 0) > 0 : true))
                  .sort((a, b) => (b.gold ?? 0) - (a.gold ?? 0))
                  .map(target => {
                    const isStealTarget = targetResult?.actionType === 'steal' && targetResult.targetId === target.id
                    const isStealDim = targetResult?.actionType === 'steal' && !isStealTarget
                    const shownGold = isStealTarget && targetResult.afterGold !== undefined
                      ? targetResult.afterGold
                      : (target.gold ?? 0)
                    return (
                      <button
                        key={target.id}
                        ref={el => { targetBadgeRefs.current[target.id] = el }}
                        onClick={() => handleExecuteTargetAction(target.id)}
                        className={`relative w-full min-w-0 border-[1.7px] rounded-[12px] px-[16px] py-[14px] flex items-center justify-between gap-2 text-left transition-all ${
                          targetResult ? 'cursor-default' : 'cursor-pointer active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'
                        } ${
                          isStealTarget
                            ? 'bg-[#fee2e2] border-[#dc2626] shadow-[1.5px_1.5px_0_#dc2626] z-[4]'
                            : `bg-white border-black shadow-[1.5px_1.5px_0_#000000] ${
                                !targetResult
                                  ? pendingAction === 'steal'
                                    ? 'hover:bg-[#fee2e2]'
                                    : 'hover:bg-amber-100'
                                  : ''
                              }`
                        } ${isStealDim ? 'opacity-35' : ''}`}
                      >
                        {isStealTarget && targetResult.stealAmt !== undefined && (
                          <span className="steal-float-tag">
                            -{targetResult.stealAmt.toLocaleString()}
                            <span className="ml-[0.12em]">G</span>
                          </span>
                        )}
                        <p className="font-bold text-black text-[16px] leading-tight truncate flex-1 min-w-0">
                          {target.nickname}
                        </p>
                        <p
                          className={`text-right text-[16px] font-extrabold tabular-nums shrink-0 whitespace-nowrap inline-flex items-baseline ${
                            isStealTarget ? 'text-[#dc2626]' : 'text-[#0000ff]'
                          }`}
                        >
                          {shownGold.toLocaleString()}
                          <span className="ml-[0.12em]">G</span>
                        </p>
                      </button>
                    )
                  })}
              </div>

              {targetResult && targetResult.actionType === 'swap' && (
                <div className="absolute inset-x-0 top-0 flex justify-center pt-[28px] pointer-events-none">
                  <p
                    className="text-[24px] font-bold tracking-[0.02em] text-black leading-[1.3]"
                    style={{
                      opacity: targetResult.stage === 'ready' ? 1 : 0,
                      transition: `opacity ${TARGET_RESULT_CONFIG.resultFadeInMs}ms ${TARGET_RESULT_CONFIG.easing}`,
                    }}
                  >
                    <span className={targetResult.stage === 'ready' ? 'inline-block animate-continue-pulse' : 'inline-block'}>
                      화면을 눌러 계속합니다.
                    </span>
                  </p>
                </div>
              )}

              {targetResult && targetResult.actionType === 'steal' && (
                <div className="mt-[28px] min-h-[36px] flex items-center justify-center pointer-events-none">
                  <p
                    className={`text-[22px] font-bold tracking-[0.02em] text-black transition-opacity duration-200 ${
                      targetResult.stage === 'ready' ? 'opacity-100 animate-continue-pulse' : 'opacity-0'
                    }`}
                  >
                    화면을 눌러 계속합니다.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div
            ref={stealFxLayerRef}
            className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
            style={{ contain: 'layout style size' }}
          />
          <style>{`
            .steal-float-tag {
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
              animation: stealFloatUp 0.34s cubic-bezier(.22, 1, .36, 1) forwards;
            }
            @keyframes stealFloatUp {
              from { opacity: 0; transform: translateY(8px) scale(0.8); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
            .steal-arc-coin {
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
      )}

      {/* ── 4. 보상 공개 연출 단계 ── */}
      {phase === 'reward' && currentReward && (
        <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-lg mx-auto w-full text-center space-y-6 animate-[fadeIn_0.3s_ease]">
          <div className="bg-amber-50 border-2 border-black rounded-2xl p-8 w-full space-y-4">
            <span className="text-6xl inline-block animate-bounce-four">{currentReward.icon}</span>
            <h2 className="text-2xl font-black text-black">{currentReward.label}</h2>
            <p className="text-slate-700 text-sm">{currentReward.desc}</p>

            <div className="pt-2 border-t border-amber-200">
              <p className="text-xs text-slate-600">내 현재 골드</p>
              <p className="text-3xl font-bold text-black tabular-nums tracking-tight leading-none mt-1 inline-flex items-baseline justify-center">
                <AnimatedCounter value={myGold} />
                <span className="ml-[0.12em]">G</span>
              </p>
            </div>
          </div>

          <Button
            onClick={nextQuestion}
            className="w-full py-4 text-base font-black flex items-center justify-center gap-2 border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
          >
            <span>다음 문제 풀기</span>
            <Flame className="w-4 h-4 text-amber-950 fill-amber-950" />
          </Button>
        </main>
      )}

      {/* 좌측 하단 음소거 토글 버튼 (테두리 없음, 헤더 아이디 좌측선 정렬) */}
      <button
        type="button"
        onClick={handleToggleMute}
        className="fixed bottom-5 left-5 z-20 p-0 border-0 bg-transparent inline-flex items-center justify-center leading-none cursor-pointer"
        title={soundMuted ? '음소거 해제' : '음소거'}
        aria-label={soundMuted ? '음소거 해제' : '음소거'}
      >
        {soundMuted ? (
          <VolumeX className="w-[18px] h-[18px] text-red-600" />
        ) : (
          <Volume2 className="w-[18px] h-[18px] text-green-600" />
        )}
      </button>
    </div>
  )
}
