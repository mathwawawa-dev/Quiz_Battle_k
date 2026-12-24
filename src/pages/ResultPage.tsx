import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Download, ChevronDown } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { getGameSession, getPlayers } from '../lib/firebase'
import { getSetFromDrive, saveResultToSheets } from '../lib/gas'
import { SS, checkAnswer, clearPlayerSession, getSavedPlayerSession } from '../utils/gameUtils'
import Button from '../components/ui/Button'
import type { Player, Question, QuestionSet } from '../types'

const RANK1_MESSAGES = [
  '대단합니다!',
  '완벽한 승리!',
  '최고의 실력!',
  '압도적인 승리!',
  '놀라운 실력!',
  '최고의 플레이!',
  '전설의 탄생!',
  '오늘의 챔피언!',
  '멋진 우승입니다!',
]

const TOP3_MESSAGES = [
  '축하합니다!',
  '멋진 실력!',
  '훌륭합니다!',
  '정말 잘했어요!',
  '대단한 활약!',
  '멋진 승부!',
  '실력 발휘 성공!',
  'TOP 3 달성!',
  '눈부신 활약!',
  '빛나는 성과!',
  '실력자 인정!',
]

const OTHER_MESSAGES = [
  '좋은 도전이었어요!',
  '멋진 승부였어요!',
  '다시 도전하세요!',
]

function getOrdinal(n: number): { num: number; suf: string } {
  const m100 = n % 100
  if (m100 >= 11 && m100 <= 13) return { num: n, suf: 'th' }
  const m10 = n % 10
  if (m10 === 1) return { num: n, suf: 'st' }
  if (m10 === 2) return { num: n, suf: 'nd' }
  if (m10 === 3) return { num: n, suf: 'rd' }
  return { num: n, suf: 'th' }
}

function OrdinalBadge({ rank, isMine: _isMine }: { rank: number; isMine: boolean }) {
  const { num, suf } = getOrdinal(rank)
  return (
    <span className="min-w-[2.4em] text-left text-lg font-bold shrink-0 inline-flex items-baseline justify-start leading-none tabular-nums bg-transparent text-slate-900">
      {num}
      <span style={{ fontVariantPosition: 'super' }}>{suf}</span>
    </span>
  )
}

export default function ResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [players, setPlayers]     = useState<Player[]>([])
  const [questionSet, setQuestionSet] = useState<QuestionSet | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [gameMode, setGameMode]   = useState<string>('classic')
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [saved, setSaved]         = useState(false)
  const [showAllRanks, setShowAllRanks] = useState(false)
  const [msgSeed]                 = useState(() => Math.random())
  const autoSavedRef              = useRef(false)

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
            setQuestions(qs.questions ?? [])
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

  const handleSaveToSheets = useCallback(async () => {
    if (!sessionId || !questionSet) return
    const savedKey = `qbk_result_saved_${sessionId}`
    setSaving(true)
    try {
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
      try {
        sessionStorage.setItem(savedKey, '1')
      } catch {
        // sessionStorage 차단 시 무시
      }
      setSaved(true)
    } catch {
      autoSavedRef.current = false
    } finally {
      setSaving(false)
    }
  }, [sessionId, questionSet, gameMode, players])

  // 호스트 결과 화면 진입 시 자동 저장 (세션당 1회)
  useEffect(() => {
    if (loading || !isHost || !sessionId || !questionSet || players.length === 0) return
    const savedKey = `qbk_result_saved_${sessionId}`
    try {
      if (sessionStorage.getItem(savedKey) === '1') {
        setSaved(true)
        return
      }
    } catch {
      // sessionStorage 차단 시 ref로만 중복 방지
    }
    if (autoSavedRef.current) return
    autoSavedRef.current = true
    void handleSaveToSheets()
  }, [loading, isHost, sessionId, questionSet, players.length, handleSaveToSheets])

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

  // 동점자 공동 순위 계산 (예: 100, 100, 0 → 1, 1, 3)
  const rankedEntries = players.reduce<Array<{ player: Player; rank: number; value: number }>>(
    (acc, player, idx) => {
      const value = gameMode === 'gold_quest' ? player.gold : player.score
      const prev = acc[idx - 1]
      const rank = prev && prev.value === value ? prev.rank : idx + 1
      acc.push({ player, rank, value })
      return acc
    },
    []
  )

  const myNickname = sessionStorage.getItem(SS.NICKNAME) ?? getSavedPlayerSession()?.nickname
  const myEntryIdx = rankedEntries.findIndex(e => e.player.nickname === myNickname)
  const myEntry = myEntryIdx >= 0 ? rankedEntries[myEntryIdx] : null
  const myRank = myEntry?.rank ?? 0
  const myPlayer = myEntry?.player ?? null

  // 기본 노출: 3등 이내 전원 (공동 1등이 3명 초과면 모두 포함)
  const defaultTopEntries = rankedEntries.filter(e => e.rank <= 3)
  const remainingCount = rankedEntries.length - defaultTopEntries.length
  const visibleEntries = isHost
    ? (showAllRanks ? rankedEntries : defaultTopEntries)
    : defaultTopEntries
  const showEllipsis = !isHost && myEntry !== null && myEntry.rank > 3 && myEntryIdx > defaultTopEntries.length
  const extraMyEntry = !isHost && myEntry !== null && myEntry.rank > 3 ? myEntry : null

  // 학생 정답률 계산
  let correctCount = 0
  let answeredTotal = 0
  if (!isHost && myPlayer && questions.length > 0) {
    const qMap = new Map(questions.map(q => [q.id, q]))
    Object.entries(myPlayer.answers ?? {}).forEach(([qId, ans]) => {
      const q = qMap.get(qId)
      if (!q) return
      answeredTotal += 1
      if (checkAnswer(q, ans)) correctCount += 1
    })
  }
  const accuracyPct = answeredTotal > 0 ? Math.round((correctCount / answeredTotal) * 100) : 0
  const accuracyColor =
    accuracyPct >= 80 ? 'text-green-500' : accuracyPct >= 50 ? 'text-amber-500' : 'text-red-500'

  const renderPlayerRow = (player: Player, rank: number) => {
    const isMine = !isHost && player.nickname === myNickname
    const value = gameMode === 'gold_quest' ? player.gold : player.score
    return (
      <div
        key={player.id}
        className={`flex items-center gap-3 rounded-xl px-4 py-[14px] text-lg leading-none ${
          isMine
            ? 'bg-sky-100 border-[1.5px] border-slate-400 rank-shimmer-soft'
            : 'bg-white border-[1.5px] border-slate-400'
        }`}
      >
        <OrdinalBadge rank={rank} isMine={isMine} />
        <span className="flex-1 text-lg leading-none text-slate-900 truncate font-bold tracking-[0.03em]">
          {player.nickname}
        </span>
        <div className="text-right shrink-0">
          <p className="text-lg font-bold text-black tabular-nums tracking-tight leading-none inline-flex items-baseline">
            {value.toLocaleString()}
            <span className="ml-[0.12em]">G</span>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 헤더 (추천 1: 1줄 고정 + 불투명 흰색 + 하단 검정 선 2px) */}
      <header className="sticky top-0 z-20 relative bg-white border-b-2 border-black px-4 sm:px-6 py-3 flex items-center justify-between gap-2">
        {/* <Trophy className="w-8 h-8 text-white" /> */}
        <span className="text-[11px] sm:text-[11.5px] font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight whitespace-nowrap shrink-0">
          Quiz Battle K
        </span>
        <h1 className="absolute left-1/2 -translate-x-1/2 max-w-[calc(100%-210px)] sm:max-w-[calc(100%-240px)] text-slate-900 text-sm sm:text-xl font-black text-center truncate pointer-events-none">
          {isHost || myRank <= 0
            ? '게임 종료!'
            : myRank === 1
            ? `1등! ${RANK1_MESSAGES[Math.floor(msgSeed * RANK1_MESSAGES.length)]}`
            : myRank <= 3
            ? `${myRank}등! ${TOP3_MESSAGES[Math.floor(msgSeed * TOP3_MESSAGES.length)]}`
            : `${myRank}등! ${OTHER_MESSAGES[Math.floor(msgSeed * OTHER_MESSAGES.length)]}`}
        </h1>
        {/* {isHost && questionSet && (
          <p className="text-slate-500 mt-1 text-sm">{questionSet.title}</p>
        )} */}
        <button
          type="button"
          onClick={handleGoHome}
          className="btn-shimmer-soft h-9 px-2.5 sm:px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold border-2 border-black shadow-[2px_2px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center whitespace-nowrap cursor-pointer shrink-0"
        >
          첫 화면으로
        </button>
      </header>

      {/* 리더보드 */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 pt-5 pb-6 space-y-3">
        <div className="space-y-2">
          {visibleEntries.map(entry => renderPlayerRow(entry.player, entry.rank))}

          {showEllipsis && (
            <div className="flex flex-col items-center gap-1 py-1.5" aria-hidden="true">
              <span className="w-[3px] h-[3px] rounded-full bg-slate-400" />
              <span className="w-[3px] h-[3px] rounded-full bg-slate-400" />
              <span className="w-[3px] h-[3px] rounded-full bg-slate-400" />
            </div>
          )}

          {extraMyEntry && renderPlayerRow(extraMyEntry.player, extraMyEntry.rank)}
        </div>

        {/* 호스트 나머지 순위 보기 토글 (추천 1: 텍스트 링크 + 꺾쇠) */}
        {isHost && remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAllRanks(prev => !prev)}
            className="mt-1 w-full py-2 flex items-center justify-center gap-1.5 bg-transparent text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <span>{showAllRanks ? '상위 순위만 보기' : `나머지 순위 보기 (${remainingCount}명)`}</span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showAllRanks ? 'rotate-180' : ''}`} />
          </button>
        )}

        {/* 학생 정답률 요약 (C-5) */}
        {!isHost && answeredTotal > 0 && (
          <div className="mt-14 border-[1.5px] border-slate-400 rounded-xl grid grid-cols-[1fr_1px_1fr] items-center py-3 px-2 text-center bg-white">
            <div>
              <p className="text-xs font-bold text-black mb-1">정답 / 전체</p>
              <p className="text-[22px] font-black text-slate-900 tabular-nums leading-tight">
                {correctCount} / {answeredTotal}
              </p>
            </div>
            <div className="h-10 bg-slate-400" />
            <div>
              <p className="text-xs font-bold text-black mb-1">정답률</p>
              <p className={`text-[30px] font-black tabular-nums leading-none ${accuracyColor}`}>
                {accuracyPct}%
              </p>
            </div>
          </div>
        )}
      </main>

      {/* 하단 버튼 (호스트 시트 저장용) */}
      {(isHost || saved) && (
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
            <p className="text-center text-green-600 text-sm font-semibold">✓ Google Sheets에 저장되었습니다!</p>
          )}
        </footer>
      )}
    </div>
  )
}
