import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Square, AlertCircle, Infinity as InfinityIcon } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { useGameSession } from '../hooks/useGameSession'
import { usePlayers } from '../hooks/usePlayers'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'

function getOrdinal(n: number): { num: number; suf: string } {
  const m100 = n % 100
  if (m100 >= 11 && m100 <= 13) return { num: n, suf: 'th' }
  const m10 = n % 10
  if (m10 === 1) return { num: n, suf: 'st' }
  if (m10 === 2) return { num: n, suf: 'nd' }
  if (m10 === 3) return { num: n, suf: 'rd' }
  return { num: n, suf: 'th' }
}

export default function HostGoldQuestPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { session, getServerNow, endGame } = useGameSession(sessionId ?? null)
  const { players } = usePlayers(sessionId ?? null)

  const [ending, setEnding] = useState(false)
  const [confirmEndOpen, setConfirmEndOpen] = useState(false)
  const [timeLeft, setTimeLeft] = useState<number>(300)
  const [pinCopied, setPinCopied] = useState(false)

  // 골드 기준 내림차순 정렬
  const rankedPlayers = [...players].sort((a, b) => (b.gold ?? 0) - (a.gold ?? 0))
  const totalGoldInPlay = rankedPlayers.reduce((sum, p) => sum + (p.gold ?? 0), 0)

  const isUnlimited = session?.timeLimitSeconds === 0

  // 타이머 계산 (startedAt 기준, 0초 = 무제한)
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return
    if (session.timeLimitSeconds === 0) return

    const totalSeconds = session.timeLimitSeconds || 300
    const startedMs = session.startedAt ? new Date(session.startedAt).getTime() : getServerNow()

    const updateTimer = () => {
      const elapsed = Math.floor((getServerNow() - startedMs) / 1000)
      const remaining = Math.max(0, totalSeconds - elapsed)
      setTimeLeft(remaining)

      if (remaining <= 0) {
        handleEndGame()
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    document.addEventListener('visibilitychange', updateTimer)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', updateTimer)
    }
  }, [session?.startedAt, session?.timeLimitSeconds, session?.status])

  // 게임 종료 감지
  useEffect(() => {
    if (session?.status === 'finished') {
      navigate(`/result/${sessionId}`)
    }
  }, [session?.status, sessionId, navigate])

  const handleEndGame = async () => {
    if (ending || !sessionId) return
    setEnding(true)
    await endGame()
    navigate(`/result/${sessionId}`)
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  const rawPin = session?.pin || sessionStorage.getItem('gq_host_pin') || ''
  const formattedPin = rawPin.length === 6 ? `${rawPin.slice(0, 3)} ${rawPin.slice(3)}` : rawPin

  const handleCopyPin = () => {
    if (!rawPin) return
    navigator.clipboard?.writeText(rawPin).catch(() => {})
    setPinCopied(true)
    setTimeout(() => setPinCopied(false), 1400)
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-slate-600 font-medium loading-dots">로딩중</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col text-slate-900">
      {/* 상단 컨트롤 헤더 (좌: 타이틀 / 중: 타이머 / 우: PIN) */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            {/* <Trophy className="w-6 h-6" /> */}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-black tracking-tight">골드 퀘스트 LIVE</h1>
              <span className="bg-amber-400 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full whitespace-nowrap">
                {players.length}명 참여 중
              </span>
            </div>
            <p className="text-xs text-slate-500">
              총 누적 골드:{' '}
              <span className="font-bold text-black tabular-nums tracking-tight leading-none inline-flex items-baseline">
                {totalGoldInPlay.toLocaleString()}
                <span className="ml-[0.12em]">G</span>
              </span>
            </p>
          </div>
        </div>

        {/* 중앙 타이머 */}
        <div className="flex items-center justify-center">
          <div className="h-12 flex items-center gap-2 bg-transparent border border-transparent px-2 rounded-xl">
            <Clock className={`w-5 h-5 shrink-0 ${!isUnlimited && timeLeft <= 30 ? 'text-red-500 animate-spin' : 'text-amber-500'}`} />
            {isUnlimited ? (
              <InfinityIcon className="w-8 h-8 text-slate-900" strokeWidth={2.6} aria-label="무제한" />
            ) : (
              <span className={`font-black font-mono leading-none text-2xl ${timeLeft <= 30 ? 'text-red-500 animate-pulse' : 'text-slate-900'}`}>
                {formatTime(timeLeft)}
              </span>
            )}
          </div>
        </div>

        {/* 우측 참여코드 (E안: PIN 태그 + 3자리씩 띄어쓰기) */}
        <div className="flex items-center justify-end relative">
          {formattedPin && (
            <button
              type="button"
              onClick={handleCopyPin}
              title="클릭하여 참여코드 복사"
              className="inline-flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 active:opacity-70 transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-extrabold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded tracking-[0.06em] leading-none">
                PIN
              </span>
              <span className="text-[22px] font-extrabold text-black tracking-[0.08em] tabular-nums leading-none whitespace-nowrap">
                {formattedPin}
              </span>
            </button>
          )}
          {pinCopied && (
            <span className="absolute -bottom-7 right-0 bg-slate-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap pointer-events-none">
              복사됨
            </span>
          )}
        </div>
      </header>

      {/* 메인 리더보드 디스플레이 (A안: 1열 전원 배지형) */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 pb-24 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 text-sm text-slate-600 font-semibold">
          <span>실시간 골드 순위</span>
          <span>총 {rankedPlayers.length}명</span>
        </div>

        <div className="space-y-2">
          {rankedPlayers.map((player, idx) => {
            const gold = player.gold ?? 0
            const { num, suf } = getOrdinal(idx + 1)

            return (
              <div
                key={player.id}
                className="flex items-center gap-3 rounded-xl px-4 py-[14px] text-lg leading-none bg-white border-[1.5px] border-slate-400"
              >
                <span className="min-w-[2.4em] text-left text-lg font-bold shrink-0 inline-flex items-baseline justify-start leading-none tabular-nums bg-transparent text-slate-900">
                  {num}
                  <span style={{ fontVariantPosition: 'super' }}>{suf}</span>
                </span>
                <span className="flex-1 text-lg leading-none text-slate-900 truncate font-bold tracking-[0.03em]">
                  {player.nickname}
                </span>
                <span className="text-lg font-bold text-black tabular-nums tracking-tight leading-none inline-flex items-baseline shrink-0">
                  {gold.toLocaleString()}
                  <span className="ml-[0.12em]">G</span>
                </span>
              </div>
            )
          })}

          {rankedPlayers.length === 0 && (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
              <AlertCircle className="w-8 h-8 opacity-40" />
              <p>참가자가 없습니다.</p>
            </div>
          )}
        </div>
      </main>

      {/* 우측 하단 고정 게임 종료 버튼 */}
      <Button
        variant="danger"
        onClick={() => setConfirmEndOpen(true)}
        disabled={ending}
        className="fixed bottom-6 right-6 z-20 h-12 flex items-center gap-1.5 border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
      >
        <Square className="w-4 h-4 fill-current" />
        <span>{ending ? '종료 중...' : '게임 종료'}</span>
      </Button>

      {/* 게임 종료 확인 모달 */}
      {confirmEndOpen && (
        <Modal title="게임 종료" onClose={() => !ending && setConfirmEndOpen(false)} size="md">
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              정말로 게임을 종료하시겠습니까?<br />
              현재까지의 골드로 최종 순위가 집계되고 모든 참가자가 결과 화면으로 이동합니다.
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmEndOpen(false)}
                disabled={ending}
                className="border-[1.5px] border-black text-black hover:bg-slate-100 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
              >
                취소
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  setConfirmEndOpen(false)
                  await handleEndGame()
                }}
                disabled={ending}
                className="border-[1.5px] border-black shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
              >
                {ending ? '종료 중...' : '게임 종료'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
