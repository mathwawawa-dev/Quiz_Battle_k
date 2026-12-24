import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Home, Download, Medal } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { getGameSession, getPlayers } from '../lib/firebase'
import { getSetFromDrive, saveResultToSheets } from '../lib/gas'
import { SS, clearPlayerSession, getSavedPlayerSession } from '../utils/gameUtils'
import Button from '../components/ui/Button'
import type { Player, QuestionSet } from '../types'

const MEDAL_ICONS = ['🥇', '🥈', '🥉']

export default function ResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [players, setPlayers]     = useState<Player[]>([])
  const [questionSet, setQuestionSet] = useState<QuestionSet | null>(null)
  const [gameMode, setGameMode]   = useState<string>('classic')
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [saved, setSaved]         = useState(false)

  const isHost = !!sessionStorage.getItem('gq_host_pin')

  useEffect(() => {
    if (!sessionId) return
    ;(async () => {
      // 세션 → 문제 세트 정보 가져오기
      const session = await getGameSession(sessionId)

      const mode = session?.gameMode ?? 'classic'
      setGameMode(mode)

      if (session?.questionSetId) {
        try {
          const qs = await getSetFromDrive(session.questionSetId)
          if (qs) {
            setQuestionSet({
              id: qs.id,
              title: qs.title,
              description: qs.description,
              createdAt: qs.createdAt,
              updatedAt: qs.updatedAt,
            })
          }
        } catch {
          // 문제 세트를 찾지 못해도 결과 화면은 표시
        }
      }

      // 플레이어 목록
      const mapped = await getPlayers(sessionId)
      if (mode === 'gold_quest') {
        mapped.sort((a, b) => b.gold - a.gold)
      } else {
        mapped.sort((a, b) => b.score - a.score)
      }
      setPlayers(mapped)

      setLoading(false)
    })()
  }, [sessionId])

  const handleSaveToSheets = async () => {
    if (!sessionId || !questionSet) return
    setSaving(true)
    await saveResultToSheets({
      sessionId,
      questionSetTitle: questionSet.title,
      gameMode,
      players: players.map(p => ({
        nickname: p.nickname,
        score: p.score,
        gold: p.gold,
        answers: Object.values(p.answers).map(a => (Array.isArray(a) ? a.join(', ') : String(a))),
      })),
    })
    setSaving(false)
    setSaved(true)
  }

  const handleGoHome = () => {
    clearPlayerSession()
    if (isHost) sessionStorage.removeItem('gq_host_pin')
    navigate('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-slate-500">결과를 불러오는 중...</p>
      </div>
    )
  }

  const myNickname = sessionStorage.getItem(SS.NICKNAME) ?? getSavedPlayerSession()?.nickname
  // const myRank  = players.findIndex(p => p.nickname === myNickname) + 1

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 pt-4 pb-8">
        <div className="flex items-center justify-start gap-2 mb-4">
          {/* <Trophy className="w-8 h-8 text-white" /> */}
          <span className="text-xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight">Quiz Battle K</span>
        </div>
        <div className="text-center">
          <h1 className="text-slate-900 text-3xl font-black">게임 종료!</h1>
          {isHost && questionSet && (
            <p className="text-slate-500 mt-1 text-sm">{questionSet.title}</p>
          )}
          {/* 내 순위 (플레이어 뷰) - 임시 주석 처리
          {!isHost && myRank > 0 && (
            <div className="mt-4 inline-block bg-amber-50 border-[1.7px] border-black rounded-2xl px-6 py-3">
              <p className="text-slate-600 text-sm font-bold">내 최종 순위</p>
              <p className="text-slate-900 text-4xl font-black">
                {myRank <= 3 ? MEDAL_ICONS[myRank - 1] : `${myRank}위`}
              </p>
              <p className="text-lg font-black text-black tabular-nums tracking-tight leading-none inline-flex items-baseline">
                {(gameMode === 'gold_quest'
                  ? players[myRank - 1]?.gold
                  : players[myRank - 1]?.score
                )?.toLocaleString()}
                <span className="ml-[0.12em]">G</span>
              </p>
            </div>
          )}
          */}
        </div>
      </header>

      {/* 리더보드 */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 space-y-3">
        <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
          <Medal className="w-5 h-5 text-amber-500" />
          {gameMode === 'gold_quest' ? '최종 골드 순위' : '최종 순위'}
        </h2>

        <div className="space-y-2">
          {players.map((player, i) => {
            const isMine = player.nickname === myNickname
            return (
              <div
                key={player.id}
                className={`flex items-center gap-4 rounded-2xl px-5 py-3 border transition-colors ${
                  i === 0
                    ? 'bg-amber-50 border-amber-300'
                    : i === 1
                    ? 'bg-slate-100 border-slate-300'
                    : i === 2
                    ? 'bg-orange-50 border-orange-300'
                    : isMine
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* 순위 */}
                <span className="text-2xl w-8 text-center shrink-0">
                  {i < 3 ? MEDAL_ICONS[i] : <span className="text-slate-500 font-bold text-lg">{i + 1}</span>}
                </span>

                {/* 닉네임 */}
                <span className={`flex-1 font-bold truncate ${isMine ? 'text-blue-700' : 'text-slate-900'}`}>
                  {player.nickname}
                  {isMine && <span className="ml-1 text-xs text-blue-600">(나)</span>}
                </span>

                {/* 점수/골드 */}
                <div className="text-right shrink-0">
                  {gameMode === 'gold_quest' ? (
                    <>
                      <p className="text-lg font-black text-black tabular-nums tracking-tight leading-none inline-flex items-baseline">
                        {player.gold.toLocaleString()}
                        <span className="ml-[0.12em]">G</span>
                      </p>
                      {/* <p className="text-slate-500 text-xs">{player.score.toLocaleString()}점</p> */}
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-black text-black tabular-nums tracking-tight leading-none inline-flex items-baseline">
                        {player.score.toLocaleString()}
                        <span className="ml-[0.12em]">G</span>
                      </p>
                      {/* <p className="text-amber-600 text-xs">골드 {player.gold.toLocaleString()}</p> */}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </main>

      {/* 하단 버튼 */}
      <footer className="px-4 py-6 flex flex-col gap-3 max-w-xl mx-auto w-full">
        {isHost && !saved && (
          <Button
            className="w-full flex items-center justify-center gap-2"
            onClick={handleSaveToSheets}
            disabled={saving}
            variant="secondary"
          >
            <Download className="w-4 h-4" />
            {saving ? '저장 중...' : 'Google Sheets에 저장'}
          </Button>
        )}
        {saved && (
          <p className="text-center text-green-400 text-sm font-semibold">✓ Google Sheets에 저장되었습니다!</p>
        )}
        <Button
          className="w-full flex items-center justify-center gap-2"
          onClick={handleGoHome}
        >
          <Home className="w-4 h-4" />
          홈으로
        </Button>
      </footer>
    </div>
  )
}
