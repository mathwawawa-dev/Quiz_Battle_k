import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Square, Crown, Sparkles, AlertCircle } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { useGameSession } from '../hooks/useGameSession'
import { usePlayers } from '../hooks/usePlayers'
import Button from '../components/ui/Button'

export default function HostGoldQuestPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { session, endGame } = useGameSession(sessionId ?? null)
  const { players } = usePlayers(sessionId ?? null)

  const [ending, setEnding] = useState(false)
  const [timeLeft, setTimeLeft] = useState<number>(300)

  // 골드 기준 내림차순 정렬
  const rankedPlayers = [...players].sort((a, b) => (b.gold ?? 0) - (a.gold ?? 0))
  const maxGold = Math.max(...rankedPlayers.map(p => p.gold ?? 0), 100)
  const totalGoldInPlay = rankedPlayers.reduce((sum, p) => sum + (p.gold ?? 0), 0)

  // 타이머 계산 (startedAt 기준)
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return

    const totalSeconds = session.timeLimitSeconds || 300
    const startedMs = session.startedAt ? new Date(session.startedAt).getTime() : Date.now()

    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - startedMs) / 1000)
      const remaining = Math.max(0, totalSeconds - elapsed)
      setTimeLeft(remaining)

      if (remaining <= 0) {
        handleEndGame()
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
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

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <p className="text-slate-400">골드 퀘스트 로딩 중...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-white">
      {/* 상단 컨트롤 헤더 */}
      <header className="border-b border-amber-500/20 bg-slate-900/80 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
            {/* <Trophy className="w-6 h-6" /> */}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-amber-400 tracking-tight">골드 퀘스트 LIVE</h1>
              <span className="bg-amber-400 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full">
                {players.length}명 참여 중
              </span>
            </div>
            <p className="text-xs text-slate-400">총 누적 골드: <span className="text-amber-300 font-bold">{totalGoldInPlay.toLocaleString()} G</span></p>
          </div>
        </div>

        {/* 타이머 & 종료 버튼 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-4 py-2 rounded-xl">
            <Clock className={`w-5 h-5 ${timeLeft <= 30 ? 'text-red-400 animate-spin' : 'text-amber-400'}`} />
            <span className={`text-2xl font-black font-mono ${timeLeft <= 30 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
              {formatTime(timeLeft)}
            </span>
          </div>

          <Button
            variant="danger"
            onClick={handleEndGame}
            disabled={ending}
            className="flex items-center gap-1.5"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>{ending ? '종료 중...' : '게임 종료'}</span>
          </Button>
        </div>
      </header>

      {/* 메인 리더보드 디스플레이 */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-6 space-y-6">
        {/* 상위 1, 2, 3위 포디움 하이라이트 */}
        {rankedPlayers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* 2위 */}
            <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden order-2 md:order-1">
              <span className="text-3xl mb-1">🥈</span>
              <p className="text-xs text-slate-400 font-semibold">2위</p>
              <p className="text-lg font-bold text-white truncate max-w-[180px]">{rankedPlayers[1]?.nickname ?? '-'}</p>
              <p className="text-2xl font-black text-slate-200 mt-1">
                {(rankedPlayers[1]?.gold ?? 0).toLocaleString()} <span className="text-xs text-amber-400">G</span>
              </p>
            </div>

            {/* 1위 왕관 */}
            <div className="bg-gradient-to-b from-amber-500/20 to-slate-900 border-2 border-amber-400 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative shadow-xl shadow-amber-500/10 order-1 md:order-2">
              <div className="absolute -top-3">
                <Crown className="w-8 h-8 text-amber-400 fill-amber-400 drop-shadow animate-bounce" />
              </div>
              <span className="text-4xl mb-1 mt-1">🥇</span>
              <p className="text-xs text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> 현재 1위
              </p>
              <p className="text-2xl font-black text-white truncate max-w-[220px]">{rankedPlayers[0]?.nickname ?? '-'}</p>
              <p className="text-4xl font-black text-amber-300 mt-1">
                {(rankedPlayers[0]?.gold ?? 0).toLocaleString()} <span className="text-sm">G</span>
              </p>
            </div>

            {/* 3위 */}
            <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden order-3 md:order-3">
              <span className="text-3xl mb-1">🥉</span>
              <p className="text-xs text-slate-400 font-semibold">3위</p>
              <p className="text-lg font-bold text-white truncate max-w-[180px]">{rankedPlayers[2]?.nickname ?? '-'}</p>
              <p className="text-2xl font-black text-amber-600 mt-1">
                {(rankedPlayers[2]?.gold ?? 0).toLocaleString()} <span className="text-xs text-amber-400">G</span>
              </p>
            </div>
          </div>
        )}

        {/* 전체 실시간 골드 랭킹 목록 (바 차트) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-sm text-slate-400 font-semibold">
            <span>실시간 골드 현황</span>
            <span>참가 학생 총 {rankedPlayers.length}명</span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {rankedPlayers.map((player, idx) => {
              const gold = player.gold ?? 0
              const percentage = Math.min(100, Math.max(6, Math.round((gold / maxGold) * 100)))

              return (
                <div key={player.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm px-1">
                    <span className="font-bold flex items-center gap-2">
                      <span className={`w-6 text-center ${idx < 3 ? 'font-black text-amber-400' : 'text-slate-400'}`}>
                        {idx + 1}
                      </span>
                      <span className="text-white text-base truncate max-w-[200px]">{player.nickname}</span>
                    </span>
                    <span className="font-mono font-black text-amber-300 text-base">
                      {gold.toLocaleString()} G
                    </span>
                  </div>

                  {/* 골드 게이지 바 */}
                  <div className="h-4 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700/50">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        idx === 0
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-300 shadow-sm shadow-amber-400'
                          : idx === 1
                          ? 'bg-gradient-to-r from-slate-400 to-slate-200'
                          : idx === 2
                          ? 'bg-gradient-to-r from-amber-700 to-amber-500'
                          : 'bg-amber-600/70'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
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
        </div>
      </main>
    </div>
  )
}
