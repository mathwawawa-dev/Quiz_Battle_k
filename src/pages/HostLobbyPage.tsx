import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Copy, Check, Users, Zap, Coins } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { usePlayers } from '../hooks/usePlayers'
import { useGameSession } from '../hooks/useGameSession'
import Button from '../components/ui/Button'

export default function HostLobbyPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const pin = sessionStorage.getItem('gq_host_pin') ?? '------'
  const { players } = usePlayers(sessionId!)
  const { session, startGame } = useGameSession(sessionId!)
  const [copied, setCopied] = useState(false)
  const [starting, setStarting] = useState(false)

  const isGoldQuest = session?.gameMode === 'gold_quest'

  const handleCopyPin = () => {
    navigator.clipboard.writeText(pin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStart = async () => {
    if (players.length === 0) return
    setStarting(true)
    await startGame()
    if (isGoldQuest) {
      navigate(`/host/goldquest/${sessionId}`)
    } else {
      navigate(`/host/game/${sessionId}`)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* 헤더 */}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {/* <Trophy className="w-6 h-6 text-amber-400" /> */}
            <span className="text-lg font-black text-amber-400">Quiz Battle K</span>
          </div>
          {session && (
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
              isGoldQuest
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                : 'bg-slate-700/60 text-slate-300 border border-slate-600/40'
            }`}>
              {isGoldQuest ? (
                <>
                  <Coins className="w-3.5 h-3.5" />
                  골드 퀘스트 ({Math.round((session.timeLimitSeconds || 300) / 60)}분)
                </>
              ) : (
                <>클래식 퀴즈</>
              )}
            </span>
          )}
        </div>
        <Button
          onClick={handleStart}
          disabled={players.length === 0 || starting}
          className="flex items-center gap-2"
        >
          <Zap className="w-4 h-4" />
          {starting ? '시작 중...' : `게임 시작 (${players.length}명)`}
        </Button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center gap-8 p-6">
        {/* PIN 안내 */}
        <div className="text-center">
          <p className="text-slate-400 text-sm mb-1">학생들에게 아래 코드를 알려주세요</p>
          <p className="text-slate-500 text-xs mb-4">접속: 이 사이트 주소 → "게임 참여"</p>
          {/* PIN 크게 표시 */}
          <div className="flex items-center gap-3 justify-center">
            <div className="bg-slate-800 border-2 border-amber-400 rounded-2xl px-10 py-6">
              <p className="text-6xl font-black text-amber-400 tracking-[0.3em]">{pin}</p>
            </div>
            <button
              onClick={handleCopyPin}
              className="p-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="복사"
            >
              {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* 참가자 목록 */}
        <div className="w-full max-w-2xl">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-5 h-5 text-slate-400" />
            <h2 className="text-white font-bold">참가자 ({players.length}명)</h2>
            {players.length === 0 && (
              <span className="text-slate-500 text-sm ml-1">— 학생들이 참여하기를 기다리는 중...</span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {players.map(player => (
              <div
                key={player.id}
                className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white text-sm font-semibold
                  animate-[fadeIn_0.3s_ease]"
              >
                {player.nickname}
              </div>
            ))}
          </div>

          {players.length === 0 && (
            <div className="mt-6 border-2 border-dashed border-slate-700 rounded-2xl p-10 text-center">
              <div className="flex justify-center gap-1 mb-3">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
              <p className="text-slate-400">참가자를 기다리는 중...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
