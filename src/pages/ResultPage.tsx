import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Download, ChevronDown } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { getGameSession, getPlayers, getSessionQuestionStats } from '../lib/firebase'
import { getSetFromDrive, saveResultDetailToDrive, saveResultToSheets } from '../lib/gas'
import { SS, checkAnswer, clearPlayerSession, getSavedPlayerSession } from '../utils/gameUtils'
import Button from '../components/ui/Button'
import MathText from '../components/ui/MathText'
import type { DetailedPlayerResult, DetailedQuestionResult, Player, Question, QuestionSet, SessionQuestionStats } from '../types'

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
  const [hostTab, setHostTab]       = useState<'rank' | 'questions' | 'students'>('rank')
  const [qSort, setQSort]           = useState<'wrong' | 'num'>('wrong')
  const [expandedPlayerIds, setExpandedPlayerIds] = useState<Record<string, boolean>>({})
  const [sessionQStats, setSessionQStats] = useState<SessionQuestionStats>({})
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

      if (isHost) {
        try {
          const stats = await getSessionQuestionStats(sessionId)
          setSessionQStats(stats)
        } catch {
          // 통계 조회 실패 시에도 순위 화면은 정상 표시
        }
      }

      setLoading(false)
    })()
  }, [sessionId, isHost])

  const handleSaveToSheets = useCallback(async () => {
    if (!sessionId || !questionSet) return
    const savedKey = `qbk_result_saved_${sessionId}`
    setSaving(true)
    try {
      const savedAt = new Date().toISOString()

      // 1) 기존 Google Sheets('게임결과') 병행 저장
      await saveResultToSheets({
        sessionId,
        questionSetTitle: questionSet.title,
        gameMode,
        savedAt,
        players: players.map(p => ({
          nickname: p.nickname,
          score: p.score,
          gold: p.gold,
          answers: Object.values(p.answers).map(a => (Array.isArray(a) ? a.join(', ') : String(a))),
        })),
      })

      // 2) Google Drive JSON(results/) 상세 문항별 정답 통계 병행 저장
      try {
        const allStats = await getSessionQuestionStats(sessionId)
        const sortedQuestions = [...questions].sort((a, b) => a.orderIndex - b.orderIndex)

        const detailedPlayers: DetailedPlayerResult[] = players.reduce<DetailedPlayerResult[]>((acc, p, idx) => {
          const val = gameMode === 'gold_quest' ? p.gold : p.score
          const prev = acc[idx - 1]
          const prevVal = prev ? (gameMode === 'gold_quest' ? prev.gold : prev.score) : val
          const rank = prev && prevVal === val ? prev.rank : idx + 1
          const pStats = allStats[p.id] ?? {}
          let totalCorrect = 0
          let totalAttempts = 0
          Object.values(pStats).forEach(st => {
            totalCorrect += Number(st.c ?? 0)
            totalAttempts += Number(st.t ?? 0)
          })
          acc.push({
            rank,
            playerId: p.id,
            nickname: p.nickname,
            score: p.score,
            gold: p.gold,
            totalCorrect,
            totalAttempts,
            accuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
            stats: pStats,
          })
          return acc
        }, [])

        const detailedQuestions: DetailedQuestionResult[] = sortedQuestions.map((q, idx) => {
          let correct = 0
          let total = 0
          players.forEach(p => {
            const st = allStats[p.id]?.[q.id]
            if (st) {
              correct += Number(st.c ?? 0)
              total += Number(st.t ?? 0)
            }
          })
          return {
            qNo: idx + 1,
            questionId: q.id,
            content: q.content,
            type: q.type,
            correct,
            total,
            rate: total > 0 ? Math.round((correct / total) * 100) : null,
          }
        })

        const sumCorrect = detailedPlayers.reduce((s, p) => s + p.totalCorrect, 0)
        const sumAttempts = detailedPlayers.reduce((s, p) => s + p.totalAttempts, 0)
        const avgAccuracy = sumAttempts > 0 ? Math.round((sumCorrect / sumAttempts) * 100) : null

        await saveResultDetailToDrive({
          sessionId,
          questionSetId: questionSet.id,
          questionSetTitle: questionSet.title,
          gameMode,
          savedAt,
          questionCount: sortedQuestions.length,
          playerCount: players.length,
          avgAccuracy,
          questions: detailedQuestions,
          players: detailedPlayers,
        })
      } catch {
        // GAS 새 버전 배포 전이거나 네트워크 일시 오류 시 시트 저장만 성공 처리
      }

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
  }, [sessionId, questionSet, gameMode, players, questions])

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

  // 호스트 문항별·학생별 세부 통계 집계
  const sortedQuestions = [...questions].sort((a, b) => a.orderIndex - b.orderIndex)
  const questionStatsList = sortedQuestions.map((q, idx) => {
    let c = 0
    let t = 0
    players.forEach(p => {
      const st = sessionQStats[p.id]?.[q.id]
      if (st) {
        c += st.c
        t += st.t
      }
    })
    const pct = t > 0 ? Math.round((c / t) * 100) : 0
    return { id: q.id, num: idx + 1, prompt: q.content, c, t, pct }
  })
  const displayedQuestionStats = [...questionStatsList].sort((a, b) => {
    if (qSort === 'wrong') {
      if (a.t === 0 && b.t === 0) return a.num - b.num
      if (a.t === 0) return 1
      if (b.t === 0) return -1
      return a.pct - b.pct || a.num - b.num
    }
    return a.num - b.num
  })
  const hasAnyQStats = questionStatsList.some(q => q.t > 0)

  const getAccBadgeClass = (pct: number) =>
    pct >= 80
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : pct >= 50
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : 'bg-red-100 text-red-800 border-red-300'

  const getAccBarClass = (pct: number) =>
    pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'

  const getAccTextClass = (pct: number) =>
    pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-600'

  const togglePlayerExpand = (playerId: string) => {
    setExpandedPlayerIds(prev => ({ ...prev, [playerId]: !prev[playerId] }))
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 헤더 */}
      <header className="bg-white px-6 pt-4 pb-4">
        <div className="flex items-center justify-between gap-2 mb-4">
          {/* <Trophy className="w-8 h-8 text-white" /> */}
          <span className="text-xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight whitespace-nowrap shrink-0">
            Quiz Battle K
          </span>
          <button
            type="button"
            onClick={handleGoHome}
            className="btn-shimmer-soft h-9 px-3 rounded-lg bg-amber-300 hover:bg-amber-400 text-slate-950 text-xs font-bold border-2 border-black shadow-[2px_2px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center whitespace-nowrap cursor-pointer shrink-0"
          >
            첫 화면으로
          </button>
        </div>
        <div className="text-center">
          <h1 className="text-slate-900 text-3xl font-black">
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
        </div>
      </header>

      {/* 리더보드 / 호스트 세부 결과 탭 */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 pt-3 pb-6 space-y-3">
        {isHost && (
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 border-[1.5px] border-slate-300 mb-1">
            {([
              { id: 'rank', label: '최종 순위' },
              { id: 'questions', label: '문항별 정답률' },
              { id: 'students', label: '학생별 상세' },
            ] as const).map(tab => {
              const active = hostTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHostTab(tab.id)}
                  className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer select-none whitespace-nowrap ${
                    active
                      ? 'bg-amber-300 text-slate-950 border-[1.5px] border-black shadow-[2px_2px_0_#000000]'
                      : 'bg-transparent text-slate-600 border-[1.5px] border-transparent hover:text-slate-950 hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        )}

        {(!isHost || hostTab === 'rank') && (
          <>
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
          </>
        )}

        {/* 호스트: 문항별 정답률 탭 */}
        {isHost && hostTab === 'questions' && (
          <div className="space-y-2.5">
            {!hasAnyQStats ? (
              <div className="py-10 text-center text-sm text-slate-500 border-[1.5px] border-dashed border-slate-300 rounded-xl bg-slate-50">
                집계된 문항별 풀이 기록이 없습니다.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 px-0.5">
                  <span>전체 {sortedQuestions.length}문항</span>
                  <button
                    type="button"
                    onClick={() => setQSort(prev => (prev === 'wrong' ? 'num' : 'wrong'))}
                    className="px-2.5 py-1 rounded-lg bg-white border-[1.5px] border-slate-300 hover:border-black text-slate-800 cursor-pointer transition-colors"
                  >
                    정렬: {qSort === 'wrong' ? '오답률 높은 순' : '번호순'}
                  </button>
                </div>
                {displayedQuestionStats.map(q => (
                  <div
                    key={q.id}
                    className="rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2 text-sm">
                      <span className="font-bold text-slate-900 leading-snug">
                        {q.num}번. <MathText text={q.prompt} />
                      </span>
                      <span className={`font-black tabular-nums shrink-0 ${q.t > 0 ? getAccTextClass(q.pct) : 'text-slate-400'}`}>
                        {q.t > 0 ? `${q.pct}%` : '-'}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${q.t > 0 ? getAccBarClass(q.pct) : 'bg-slate-300'}`}
                        style={{ width: q.t > 0 ? `${q.pct}%` : '0%' }}
                      />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {q.t > 0 ? `총 ${q.t}번 시도 중 ${q.c}번 정답` : '풀이 기록 없음'}
                    </p>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* 호스트: 학생별 상세 탭 */}
        {isHost && hostTab === 'students' && (
          <div className="space-y-2">
            {rankedEntries.map(({ player, rank, value }) => {
              const pStats = sessionQStats[player.id] ?? {}
              let totalC = 0
              let totalT = 0
              sortedQuestions.forEach(q => {
                const st = pStats[q.id]
                if (st) {
                  totalC += st.c
                  totalT += st.t
                }
              })
              const avgPct = totalT > 0 ? Math.round((totalC / totalT) * 100) : 0
              const expanded = !!expandedPlayerIds[player.id]
              return (
                <div
                  key={player.id}
                  className="rounded-xl border-[1.5px] border-slate-400 bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => togglePlayerExpand(player.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-amber-50/60 transition-colors cursor-pointer"
                  >
                    <OrdinalBadge rank={rank} isMine={false} />
                    <span className="flex-1 text-base font-bold text-slate-900 truncate tracking-[0.02em]">
                      {player.nickname}
                    </span>
                    <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 tabular-nums ${
                      totalT > 0 ? getAccBadgeClass(avgPct) : 'bg-slate-100 text-slate-500 border-slate-300'
                    }`}>
                      {totalT > 0 ? `${avgPct}%` : '-'}
                    </span>
                    <span className="text-base font-bold text-black tabular-nums shrink-0 inline-flex items-baseline">
                      {value.toLocaleString()}
                      <span className="ml-[0.12em]">G</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  {expanded && (
                    <div className="border-t border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 space-y-2">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>총 정답/시도: <strong className="text-slate-900 tabular-nums">{totalC} / {totalT}</strong></span>
                        <span>평균 정답률: <strong className={`tabular-nums ${totalT > 0 ? getAccTextClass(avgPct) : 'text-slate-500'}`}>{totalT > 0 ? `${avgPct}%` : '-'}</strong></span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {sortedQuestions.map((q, qIdx) => {
                          const st = pStats[q.id]
                          if (!st || st.t === 0) {
                            return (
                              <div key={q.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs flex items-center justify-between text-slate-400">
                                <span className="font-bold text-slate-500">{qIdx + 1}번</span>
                                <span>-</span>
                              </div>
                            )
                          }
                          const pct = Math.round((st.c / st.t) * 100)
                          return (
                            <div
                              key={q.id}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs flex items-center justify-between tabular-nums font-bold ${getAccBadgeClass(pct)}`}
                            >
                              <span>{qIdx + 1}번</span>
                              <span>{st.c}/{st.t} ({pct}%)</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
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
