import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trophy, Home, Download, Medal } from 'lucide-react'
import { supabase } from '../lib/supabase'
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
      const { data: session } = await supabase
        .from('game_sessions')
        .select('question_set_id, game_mode')
        .eq('id', sessionId)
        .single()

      const mode = session?.game_mode ?? 'classic'
      setGameMode(mode)

      if (session?.question_set_id) {
        try {
          const qs = await getSetFromDrive(session.question_set_id)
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
      const { data: pData } = await supabase
        .from('players')
        .select('*')
        .eq('session_id', sessionId)

      if (pData) {
        const mapped = pData.map(row => ({
          id: row.id,
          sessionId: row.session_id,
          nickname: row.nickname,
          score: row.score ?? 0,
          gold: row.gold ?? 0,
          answers: row.answers ?? {},
          joinedAt: row.joined_at,
        }))

        // 모드별 정렬
        if (mode === 'gold_quest') {
          mapped.sort((a, b) => b.gold - a.gold)
        } else {
          mapped.sort((a, b) => b.score - a.score)
        }
        setPlayers(mapped)
      }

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
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <p className="text-slate-400">결과를 불러오는 중...</p>
      </div>
    )
  }

  const myNickname = sessionStorage.getItem(SS.NICKNAME) ?? getSavedPlayerSession()?.nickname
  const myRank     = players.findIndex(p => p.nickname === myNickname) + 1

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* 헤더 */}
      <header className="bg-gradient-to-r from-amber-600 to-amber-400 px-6 py-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Trophy className="w-8 h-8 text-white" />
          <span className="text-2xl font-black text-white">Gold Quest</span>
        </div>
        <h1 className="text-white text-3xl font-black">게임 종료!</h1>
        {questionSet && (
          <p className="text-amber-100 mt-1 text-sm">{questionSet.title}</p>
        )}
        {/* 내 순위 (플레이어 뷰) */}
        {!isHost && myRank > 0 && (
          <div className="mt-4 inline-block bg-white/20 rounded-2xl px-6 py-3">
            <p className="text-white/80 text-sm">내 최종 순위</p>
            <p className="text-white text-4xl font-black">
              {myRank <= 3 ? MEDAL_ICONS[myRank - 1] : `${myRank}위`}
            </p>
            <p className="text-white font-bold">
              {gameMode === 'gold_quest'
                ? `${players[myRank - 1]?.gold.toLocaleString()} G`
                : `${players[myRank - 1]?.score.toLocaleString()}점`}
            </p>
          </div>
        )}
      </header>

      {/* 리더보드 */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 space-y-3">
        <h2 className="text-white font-bold text-lg flex items-center gap-2">
          <Medal className="w-5 h-5 text-amber-400" />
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
                    ? 'bg-amber-500/20 border-amber-500/40'
                    : i === 1
                    ? 'bg-slate-400/10 border-slate-500/40'
                    : i === 2
                    ? 'bg-orange-800/20 border-orange-700/40'
                    : isMine
                    ? 'bg-blue-500/10 border-blue-500/30'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                {/* 순위 */}
                <span className="text-2xl w-8 text-center shrink-0">
                  {i < 3 ? MEDAL_ICONS[i] : <span className="text-slate-400 font-bold text-lg">{i + 1}</span>}
                </span>

                {/* 닉네임 */}
                <span className={`flex-1 font-bold truncate ${isMine ? 'text-blue-300' : 'text-white'}`}>
                  {player.nickname}
                  {isMine && <span className="ml-1 text-xs text-blue-400">(나)</span>}
                </span>

                {/* 점수/골드 */}
                <div className="text-right shrink-0">
                  {gameMode === 'gold_quest' ? (
                    <>
                      <p className="text-amber-300 font-black text-lg font-mono">{player.gold.toLocaleString()} G</p>
                      <p className="text-slate-400 text-xs">{player.score.toLocaleString()}점</p>
                    </>
                  ) : (
                    <>
                      <p className="text-white font-black">{player.score.toLocaleString()}점</p>
                      <p className="text-amber-400 text-xs">골드 {player.gold.toLocaleString()}</p>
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
