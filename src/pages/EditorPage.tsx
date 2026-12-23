import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Pencil, Trash2, Clock, Star, FileSpreadsheet, Save, Download, ChevronDown, ChevronUp } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { useQuestions } from '../hooks/useQuestions'
import { saveQuestionSetToSheets, type QuestionSetExportItem } from '../lib/gas'
import { exportQuestionsToExcel } from '../utils/excelImport'
import Button from '../components/ui/Button'
import QuestionEditorModal from '../components/editor/QuestionEditorModal'
import ExcelImportModal from '../components/editor/ExcelImportModal'
import MathText from '../components/ui/MathText'
import type { Question, NewQuestion } from '../types'

const TYPE_LABELS: Record<string, string> = {
  multiple_choice: '객관식',
  multi_select:    '다지선다',
  short_answer:    '주관식',
  ox:              'OX',
  ordering:        '순서 배열',
}
const TYPE_COLORS: Record<string, string> = {
  multiple_choice: 'bg-blue-500/20 text-blue-300',
  multi_select:    'bg-purple-500/20 text-purple-300',
  short_answer:    'bg-green-500/20 text-green-300',
  ox:              'bg-amber-500/20 text-amber-300',
  ordering:        'bg-rose-500/20 text-rose-300',
}

export default function EditorPage() {
  const { setId } = useParams<{ setId: string }>()
  const navigate = useNavigate()
  const {
    questions,
    setTitle,
    loading,
    saving,
    isDirty,
    error,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    bulkAddQuestions,
    saveAll,
  } = useQuestions(setId!)

  const [showModal, setShowModal]         = useState(false)
  const [showExcelModal, setShowExcelModal] = useState(false)
  const [editTarget, setEditTarget]       = useState<Question | undefined>()
  const [deleteTarget, setDeleteTarget]   = useState<Question | undefined>()
  const [savingSheets, setSavingSheets]   = useState(false)
  const [sheetSaved, setSheetSaved]       = useState(false)
  const [driveSaved, setDriveSaved]       = useState(false)
  const [expandedIds, setExpandedIds]     = useState<Set<string>>(() => new Set())

  const allExpanded = questions.length > 0 && questions.every(q => expandedIds.has(q.id))

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set())
    } else {
      setExpandedIds(new Set(questions.map(q => q.id)))
    }
  }

  // 미저장 상태에서 탭 닫기/새로고침 방지
  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  const handleBack = () => {
    if (isDirty && !window.confirm('저장하지 않은 변경사항이 있습니다. 저장하지 않고 나가시겠습니까?')) {
      return
    }
    navigate('/sets')
  }

  const handleSaveToDrive = async () => {
    const ok = await saveAll()
    if (ok) {
      setDriveSaved(true)
      setTimeout(() => setDriveSaved(false), 3000)
    }
  }

  const handleExportToSheets = async () => {
    if (!setId) return
    setSavingSheets(true)
    const exportQuestions: QuestionSetExportItem[] = questions.map((q, idx) => {
      const correctChoices = q.choices.filter(c => c.isCorrect).map(c => c.text)
      const correctAns = q.correctAnswer || correctChoices.join(', ')
      return {
        orderIndex: idx + 1,
        type: TYPE_LABELS[q.type] || q.type,
        content: q.content,
        timeLimit: q.timeLimit,
        points: q.points,
        choices: q.choices.map(c => c.text),
        correctAnswer: correctAns,
        imageUrl: q.imageUrl || '',
      }
    })

    await saveQuestionSetToSheets({
      setId,
      title: setTitle || '문제 세트',
      questions: exportQuestions,
    })

    setSavingSheets(false)
    setSheetSaved(true)
    setTimeout(() => setSheetSaved(false), 3000)
  }

  const handleSave = async (q: NewQuestion): Promise<boolean> => {
    if (editTarget) return updateQuestion(editTarget.id, q)
    return addQuestion(q)
  }

  const openAdd = () => { setEditTarget(undefined); setShowModal(true) }
  const openEdit = (q: Question) => { setEditTarget(q); setShowModal(true) }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await deleteQuestion(deleteTarget.id)
    setDeleteTarget(undefined)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* 헤더 */}
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 rounded-xl text-slate-600 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                {/* <Trophy className="w-4 h-4 text-amber-400" /> */}
                <span className="text-xs font-['Archivo_Black',sans-serif] font-normal text-black">Quiz Battle K</span>
              </div>
              <h1 className="text-lg font-black text-slate-900 leading-tight">
                {setTitle || '문제 편집기'}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span className="text-slate-600 text-sm">{questions.length}문제</span>
            {isDirty && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                미저장
              </span>
            )}
            <Button
              onClick={handleSaveToDrive}
              disabled={saving || !isDirty}
              size="sm"
              title="변경된 문제들을 Google Drive에 한 번에 저장"
            >
              <span className="flex items-center gap-1.5">
                <Save className="w-4 h-4" />
                {saving ? '저장 중...' : (driveSaved ? '✓ 저장 완료!' : '드라이브 저장')}
              </span>
            </Button>
            <Button
              variant="secondary"
              onClick={handleExportToSheets}
              disabled={savingSheets || questions.length === 0}
              size="sm"
              title="현재 문제들을 Google Sheets에 저장"
            >
              <span className="flex items-center gap-1.5 text-emerald-700">
                <FileSpreadsheet className="w-4 h-4" />
                {savingSheets ? '시트 저장 중...' : (sheetSaved ? '✓ 저장 완료!' : '구글 시트에 저장')}
              </span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => exportQuestionsToExcel(setTitle || '문제세트', questions)}
              disabled={questions.length === 0}
              size="sm"
              title="현재 문제 세트를 엑셀(.xlsx)로 다운로드"
            >
              <span className="flex items-center gap-1.5"><Download className="w-4 h-4" /> 엑셀 다운로드</span>
            </Button>
            <Button variant="secondary" onClick={() => setShowExcelModal(true)} size="sm">
              <span className="flex items-center gap-1.5"><FileSpreadsheet className="w-4 h-4" /> 엑셀 업로드</span>
            </Button>
            <Button variant="secondary" onClick={openAdd} size="sm">
              <span className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> 문제 추가</span>
            </Button>
          </div>
        </div>
      </header>

      {/* 메인 */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/30 rounded-xl px-4 py-3">
            {error}
          </div>
        )}
        {loading && <p className="text-slate-400 text-center py-16">불러오는 중...</p>}

        {!loading && questions.length === 0 && (
          <div className="text-center py-16">
            <p className="text-slate-400 text-lg mb-2">아직 문제가 없습니다.</p>
            <p className="text-slate-500 text-sm mb-6">+ 문제 추가 버튼을 눌러 첫 문제를 만들어보세요.</p>
            <Button onClick={openAdd}>
              <span className="flex items-center gap-2"><Plus className="w-4 h-4" /> 첫 문제 추가</span>
            </Button>
          </div>
        )}

        {!loading && questions.length > 0 && (
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs text-slate-600">문제를 클릭하면 전체 내용이 펼쳐집니다.</span>
            <button
              type="button"
              onClick={toggleExpandAll}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-black transition-colors cursor-pointer"
            >
              {allExpanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> 전체 접기
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> 전체 펼치기
                </>
              )}
            </button>
          </div>
        )}

        <div className="space-y-3">
          {questions.map((q, idx) => {
            const isExpanded = expandedIds.has(q.id)
            return (
              <div
                key={q.id}
                onClick={() => toggleExpand(q.id)}
                className={`bg-white rounded-xl border-[1.7px] transition-colors cursor-pointer ${
                  isExpanded ? 'border-amber-500' : 'border-black hover:border-slate-700'
                }`}
              >
                <div className="p-4 flex items-start gap-4">
                  {/* 번호 */}
                  <div className="shrink-0 w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center
                    text-black font-bold text-sm">
                    {idx + 1}
                  </div>

                  {/* 내용 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${TYPE_COLORS[q.type]}`}>
                        {TYPE_LABELS[q.type]}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-slate-600">
                        <Clock className="w-3 h-3" />{q.timeLimit}초
                      </span>
                      <span className="flex items-center gap-1 text-xs text-slate-600">
                        <Star className="w-3 h-3" />{q.points}점
                      </span>
                    </div>

                    {/* 문제 내용 */}
                    <div className={`text-black text-sm leading-relaxed ${isExpanded ? 'whitespace-pre-wrap break-words' : 'line-clamp-2'}`}>
                      <MathText text={q.content} />
                    </div>

                    {/* 이미지 */}
                    {q.imageUrl && (
                      <img
                        src={q.imageUrl}
                        alt=""
                        className={`mt-2 rounded-lg border border-slate-300 ${
                          isExpanded ? 'max-h-80 w-auto object-contain bg-white' : 'h-16 object-cover'
                        }`}
                      />
                    )}

                    {/* 주관식 정답 (펼쳤을 때 표시) */}
                    {isExpanded && q.type === 'short_answer' && q.correctAnswer && (
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border border-amber-400 bg-amber-50 text-amber-800">
                        <span className="font-semibold">정답:</span>
                        <MathText text={q.correctAnswer} />
                      </div>
                    )}

                    {/* 선택지 미리보기 */}
                    {q.choices.length > 0 && (
                      <div className={`mt-2 ${isExpanded ? 'flex flex-col gap-1.5' : 'flex flex-wrap gap-1'}`}>
                        {(isExpanded ? q.choices : q.choices.slice(0, 4)).map((c, cIdx) => (
                          <span
                            key={c.id}
                            className={`text-xs border ${
                              isExpanded ? 'px-3 py-1.5 rounded-xl flex items-start gap-2' : 'px-2 py-0.5 rounded-full'
                            } ${
                              c.isCorrect
                                ? 'border-amber-400 bg-amber-50 text-amber-900 font-medium'
                                : 'border-slate-300 text-slate-700'
                            }`}
                          >
                            {isExpanded && <span className="font-bold shrink-0">{cIdx + 1}.</span>}
                            <MathText text={c.text || '(비어있음)'} />
                          </span>
                        ))}
                        {!isExpanded && q.choices.length > 4 && (
                          <span className="text-xs px-2 py-0.5 text-slate-600">+{q.choices.length - 4}개</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 액션 버튼 */}
                  <div className="shrink-0 flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleExpand(q.id)}
                      className="p-2 rounded-lg text-slate-600 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
                      title={isExpanded ? '접기' : '펼치기'}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => openEdit(q)}
                      className="p-2 rounded-lg text-slate-600 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
                      title="편집"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(q)}
                      className="p-2 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      title="삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* 하단 추가 버튼 */}
        {questions.length > 0 && (
          <div className="mt-6 text-center">
            <Button onClick={openAdd} variant="secondary">
              <span className="flex items-center gap-2"><Plus className="w-4 h-4" /> 문제 추가</span>
            </Button>
          </div>
        )}
      </main>

      {/* 문제 편집 모달 */}
      {showModal && (
        <QuestionEditorModal
          question={editTarget}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditTarget(undefined) }}
        />
      )}

      {/* 엑셀 일괄 업로드 모달 */}
      {showExcelModal && (
        <ExcelImportModal
          onImport={bulkAddQuestions}
          onClose={() => setShowExcelModal(false)}
        />
      )}

      {/* 삭제 확인 모달 */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full border-[1.7px] border-black shadow-[3px_3px_0_#000000] space-y-4">
            <h3 className="text-lg font-bold text-black">문제 삭제</h3>
            <p className="text-slate-700 text-sm">
              이 문제를 삭제하시겠습니까? 되돌릴 수 없습니다.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(undefined)}>취소</Button>
              <Button variant="danger" size="sm" onClick={handleDelete}>삭제</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
