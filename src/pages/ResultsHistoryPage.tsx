import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, BarChart3, Download, RefreshCw, Trash2, Users } from 'lucide-react'
import { deleteResultFromDrive, getResultFromDrive, listResultsFromDrive } from '../lib/gas'
import MathText from '../components/ui/MathText'
import type { DetailedResultPayload, ResultSummaryItem } from '../types'

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleString('ko-KR', {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  } catch {
    return iso
  }
}

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value)
  return `"${s.replace(/"/g, '""')}"`
}

function downloadDetailCsv(detail: DetailedResultPayload) {
  const qHeaders = detail.questions.map(q => `Q${q.qNo}`)
  const header = ['순위', '닉네임', '골드', '점수', '총정답', '총시도', '전체정답률(%)', ...qHeaders]
  const rows = detail.players.map(p => [
    p.rank,
    p.nickname,
    p.gold,
    p.score,
    p.totalCorrect,
    p.totalAttempts,
    p.accuracy ?? '',
    ...detail.questions.map(q => {
      const st = p.stats?.[q.questionId]
      if (!st || !st.t) return ''
      const rate = Math.round((st.c / st.t) * 100)
      return `${st.c}/${st.t} (${rate}%)`
    }),
  ])

  const summaryRow = [
    '',
    '반 평균',
    '',
    '',
    '',
    '',
    detail.avgAccuracy ?? '',
    ...detail.questions.map(q => (q.total > 0 ? `${q.correct}/${q.total} (${q.rate}%)` : '')),
  ]

  const lines = [header, ...rows, summaryRow].map(r => r.map(csvCell).join(','))
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safeTitle = detail.questionSetTitle.replace(/[\\/:*?"<>|]+/g, '_')
  a.download = `${safeTitle}_결과.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function ResultsHistoryPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<ResultSummaryItem[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<DetailedResultPayload | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [tab, setTab] = useState<'questions' | 'players'>('questions')
  const [sortBy, setSortBy] = useState<'no' | 'wrong'>('wrong')
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchList = useCallback(async () => {
    setLoadingList(true)
    setListError(null)
    try {
      const list = await listResultsFromDrive()
      setItems(list)
    } catch (err) {
      setListError(err instanceof Error ? err.message : '결과 목록을 불러오지 못했습니다.')
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const handleSelectItem = async (fileId: string) => {
    setSelectedId(fileId)
    setDetail(null)
    setDetailError(null)
    setExpandedPlayerId(null)
    setLoadingDetail(true)
    try {
      const data = await getResultFromDrive(fileId)
      setDetail(data)
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : '상세 결과를 불러오지 못했습니다.')
    } finally {
      setLoadingDetail(false)
    }
  }

  const handleDeleteItem = async (item: ResultSummaryItem) => {
    if (deletingId) return
    if (!window.confirm(`"${item.questionSetTitle}" (${formatDate(item.savedAt)}) 결과를 삭제할까요?`)) return
    setDeletingId(item.fileId)
    try {
      await deleteResultFromDrive(item.fileId)
      setItems(prev => prev.filter(x => x.fileId !== item.fileId))
      if (selectedId === item.fileId) {
        setSelectedId(null)
        setDetail(null)
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '삭제에 실패했습니다.')
    } finally {
      setDeletingId(null)
    }
  }

  const sortedQuestions = useMemo(() => {
    if (!detail) return []
    const list = [...detail.questions]
    if (sortBy === 'wrong') {
      list.sort((a, b) => {
        if (a.rate === null && b.rate === null) return a.qNo - b.qNo
        if (a.rate === null) return 1
        if (b.rate === null) return -1
        if (a.rate !== b.rate) return a.rate - b.rate
        return a.qNo - b.qNo
      })
    } else {
      list.sort((a, b) => a.qNo - b.qNo)
    }
    return list
  }, [detail, sortBy])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 bg-white border-b-[1.5px] border-black px-5 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="p-2 rounded-lg border-[1.5px] border-black bg-white hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="홈으로"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-black tracking-tight truncate">지난 게임 결과</h1>
            <p className="text-xs text-slate-500">Google Drive `results/` 상세 JSON 조회</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchList()}
          disabled={loadingList}
          className="h-9 px-3 bg-white hover:bg-slate-100 border-[1.5px] border-black rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          새로고침
        </button>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
        {/* 좌측: 저장된 경기 목록 */}
        <section className="bg-white border-[1.7px] border-black rounded-2xl shadow-[2px_2px_0_#000000] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-black">저장된 수업 ({items.length})</h2>
          </div>

          {loadingList ? (
            <p className="p-6 text-center text-sm text-slate-500">목록 불러오는 중...</p>
          ) : listError ? (
            <div className="p-5 text-sm text-red-600 space-y-2">
              <p className="font-bold">불러오기 실패</p>
              <p className="text-xs">{listError}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 space-y-1">
              <p className="font-bold">아직 저장된 상세 결과가 없습니다.</p>
              <p className="text-xs">GAS 새 버전 배포 후 경기를 마치면 자동 저장됩니다.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[70vh] overflow-y-auto">
              {items.map(item => {
                const isSelected = selectedId === item.fileId
                return (
                  <div
                    key={item.fileId}
                    onClick={() => void handleSelectItem(item.fileId)}
                    className={`p-3.5 cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                      isSelected ? 'bg-amber-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-sm text-black truncate">{item.questionSetTitle}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {formatDate(item.savedAt)} · {item.playerCount}명 · {item.questionCount}문항
                      </p>
                      <p className="text-xs font-bold text-blue-700 mt-1 tabular-nums">
                        평균 정답률: {item.avgAccuracy !== null ? `${item.avgAccuracy}%` : '-'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleDeleteItem(item)
                      }}
                      disabled={deletingId === item.fileId}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0 disabled:opacity-40"
                      aria-label="결과 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* 우측: 상세 분석 */}
        <section className="bg-white border-[1.7px] border-black rounded-2xl shadow-[2px_2px_0_#000000] min-h-[420px] overflow-hidden">
          {!selectedId ? (
            <div className="h-[420px] flex flex-col items-center justify-center text-slate-500 gap-2 p-6 text-center">
              <BarChart3 className="w-10 h-10 text-slate-300" />
              <p className="font-bold text-sm">왼쪽 목록에서 수업을 선택하세요.</p>
              <p className="text-xs">문항별 정답률과 학생별 상세 기록을 확인할 수 있습니다.</p>
            </div>
          ) : loadingDetail ? (
            <div className="h-[420px] flex items-center justify-center text-sm text-slate-500">
              상세 결과를 불러오는 중...
            </div>
          ) : detailError || !detail ? (
            <div className="h-[420px] flex flex-col items-center justify-center text-red-600 p-6 text-center gap-2">
              <p className="font-bold text-sm">상세 결과 불러오기 실패</p>
              <p className="text-xs">{detailError ?? '데이터가 없습니다.'}</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {/* 상단 요약 */}
              <div className="p-4 md:p-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3 bg-slate-50/70">
                <div className="min-w-0">
                  <h2 className="text-xl font-black text-black truncate">{detail.questionSetTitle}</h2>
                  <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                    {formatDate(detail.savedAt)} · 모드: {detail.gameMode === 'gold_quest' ? '골드 퀘스트' : '클래식'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadDetailCsv(detail)}
                  className="h-9 px-3.5 bg-amber-300 hover:bg-amber-400 text-black border-[1.5px] border-black rounded-lg text-xs font-black inline-flex items-center gap-1.5 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV 다운로드
                </button>
              </div>

              {/* KPI */}
              <div className="grid grid-cols-3 gap-3 p-4 border-b border-slate-200">
                <div className="rounded-xl border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-slate-500">참여 인원</p>
                  <p className="text-xl font-black tabular-nums mt-0.5">{detail.playerCount}명</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-slate-500">문항 수</p>
                  <p className="text-xl font-black tabular-nums mt-0.5">{detail.questionCount}문항</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 text-center">
                  <p className="text-[11px] font-bold text-slate-500">반 평균 정답률</p>
                  <p className="text-xl font-black tabular-nums text-blue-700 mt-0.5">
                    {detail.avgAccuracy !== null ? `${detail.avgAccuracy}%` : '-'}
                  </p>
                </div>
              </div>

              {/* 탭 + 정렬 */}
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('questions')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black border-[1.5px] border-black inline-flex items-center gap-1.5 cursor-pointer ${
                      tab === 'questions' ? 'bg-black text-white' : 'bg-white text-black hover:bg-slate-100'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    문항별 정답률
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('players')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black border-[1.5px] border-black inline-flex items-center gap-1.5 cursor-pointer ${
                      tab === 'players' ? 'bg-black text-white' : 'bg-white text-black hover:bg-slate-100'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    학생별 상세
                  </button>
                </div>

                {tab === 'questions' && (
                  <div className="flex gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setSortBy('wrong')}
                      className={`px-2.5 py-1 rounded-md font-bold border cursor-pointer ${
                        sortBy === 'wrong' ? 'bg-red-100 border-red-400 text-red-700' : 'bg-white border-slate-300 text-slate-600'
                      }`}
                    >
                      오답률 높은 순
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('no')}
                      className={`px-2.5 py-1 rounded-md font-bold border cursor-pointer ${
                        sortBy === 'no' ? 'bg-slate-200 border-slate-500 text-slate-900' : 'bg-white border-slate-300 text-slate-600'
                      }`}
                    >
                      번호순
                    </button>
                  </div>
                )}
              </div>

              {/* 탭 내용 */}
              {tab === 'questions' ? (
                <div className="divide-y divide-slate-200">
                  {sortedQuestions.map(q => {
                    const rate = q.rate
                    const barColor =
                      rate === null ? 'bg-slate-300' : rate < 40 ? 'bg-red-500' : rate < 70 ? 'bg-amber-400' : 'bg-green-500'
                    return (
                      <div key={q.questionId} className="p-4 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <span className="inline-block text-[11px] font-black bg-slate-900 text-white px-2 py-0.5 rounded-md mr-2">
                              {q.qNo}번
                            </span>
                            <span className="text-sm font-semibold text-slate-900 break-words">
                              <MathText text={q.content} />
                            </span>
                          </div>
                          <span className="text-sm font-black tabular-nums shrink-0 whitespace-nowrap">
                            {q.total > 0 ? `${q.correct}/${q.total} (${rate}%)` : '미응답'}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${rate ?? 0}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {detail.players.map(p => {
                    const isOpen = expandedPlayerId === p.playerId
                    return (
                      <div key={p.playerId}>
                        <button
                          type="button"
                          onClick={() => setExpandedPlayerId(isOpen ? null : p.playerId)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 text-sm font-black tabular-nums text-slate-600 shrink-0">{p.rank}위</span>
                            <span className="font-bold text-sm text-black truncate">{p.nickname}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs font-bold tabular-nums shrink-0">
                            <span className="text-blue-700">{detail.gameMode === 'gold_quest' ? `${p.gold.toLocaleString()}G` : `${p.score.toLocaleString()}점`}</span>
                            <span className="text-slate-700">
                              {p.totalAttempts > 0 ? `${p.totalCorrect}/${p.totalAttempts} (${p.accuracy}%)` : '-'}
                            </span>
                          </div>
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 bg-slate-50/70 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                            {detail.questions.map(q => {
                              const st = p.stats?.[q.questionId]
                              const rate = st && st.t > 0 ? Math.round((st.c / st.t) * 100) : null
                              const tone =
                                rate === null
                                  ? 'bg-white border-slate-200 text-slate-400'
                                  : rate < 40
                                  ? 'bg-red-50 border-red-300 text-red-700'
                                  : rate < 70
                                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                                  : 'bg-green-50 border-green-300 text-green-700'
                              return (
                                <div key={q.questionId} className={`border rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums ${tone}`}>
                                  <span className="mr-1.5">{q.qNo}번</span>
                                  <span>{st && st.t > 0 ? `${st.c}/${st.t} (${rate}%)` : '-'}</span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
