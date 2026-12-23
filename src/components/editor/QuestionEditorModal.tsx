import { useMemo, useState } from 'react'
import { nanoid } from 'nanoid'
import { AlertTriangle } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import MathEditor from './MathEditor'
import ChoiceList from './ChoiceList'
import ImageUploader from './ImageUploader'
import type { Question, NewQuestion, QuestionType, Choice } from '../../types'

interface QuestionEditorModalProps {
  /** 편집 모드: 기존 문제 전달. 추가 모드: undefined */
  question?: Question
  onSave: (q: NewQuestion) => Promise<boolean>
  onClose: () => void
}

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: '객관식',
  multi_select:    '다지선다',
  short_answer:    '주관식',
  ox:              'OX 퀴즈',
  ordering:        '순서 배열',
}

const DEFAULT_CHOICES: Choice[] = [
  { id: nanoid(6), text: '', isCorrect: false },
  { id: nanoid(6), text: '', isCorrect: false },
  { id: nanoid(6), text: '', isCorrect: false },
  { id: nanoid(6), text: '', isCorrect: false },
]

const OX_CHOICES: Choice[] = [
  { id: 'O', text: 'O', isCorrect: true },
  { id: 'X', text: 'X', isCorrect: false },
]

function getInitialChoices(type: QuestionType, existing?: Choice[]): Choice[] {
  if (existing && existing.length > 0) return existing
  if (type === 'ox') return OX_CHOICES
  if (type === 'short_answer') return []
  return DEFAULT_CHOICES.map(c => ({ ...c, id: nanoid(6) }))
}

export default function QuestionEditorModal({ question, onSave, onClose }: QuestionEditorModalProps) {
  const [type, setType]                   = useState<QuestionType>(question?.type ?? 'multiple_choice')
  const [content, setContent]             = useState(question?.content ?? '')
  const [imageUrl, setImageUrl]           = useState<string | undefined>(question?.imageUrl)
  const [choices, setChoices]             = useState<Choice[]>(() => getInitialChoices(type, question?.choices))
  const [correctAnswer, setCorrectAnswer] = useState(question?.correctAnswer ?? '')
  const [timeLimit, setTimeLimit]         = useState(question?.timeLimit ?? 30)
  const [points, setPoints]               = useState(question?.points ?? 100)
  const [saving, setSaving]               = useState(false)
  const [error, setError]                 = useState('')
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

  // ── 변경 여부 감지 ──────────────────────────────────────────────────────────
  const isDirty = useMemo(() => {
    if (!question) {
      // 새 문제: 뭔가 입력했으면 dirty
      return (
        content.trim() !== '' ||
        imageUrl !== undefined ||
        correctAnswer.trim() !== '' ||
        choices.some(c => c.text.trim() !== '') ||
        type !== 'multiple_choice'
      )
    }
    // 편집 모드: 원본과 비교
    if (type !== question.type) return true
    if (content !== question.content) return true
    if (imageUrl !== question.imageUrl) return true
    if (correctAnswer !== (question.correctAnswer ?? '')) return true
    if (timeLimit !== question.timeLimit) return true
    if (points !== question.points) return true
    if (choices.length !== question.choices.length) return true
    for (let i = 0; i < choices.length; i++) {
      const a = choices[i]
      const b = question.choices[i]
      if (a.id !== b.id || a.text !== b.text || a.isCorrect !== b.isCorrect) return true
    }
    return false
  }, [question, type, content, imageUrl, correctAnswer, timeLimit, points, choices])

  // ── 닫기 처리 ───────────────────────────────────────────────────────────────
  const handleClose = () => {
    if (isDirty) {
      setShowCloseConfirm(true)
    } else {
      onClose()
    }
  }

  // ── 저장 후 닫기 ─────────────────────────────────────────────────────────────
  const handleSaveAndClose = async () => {
    const err = validate()
    if (err) {
      setShowCloseConfirm(false)
      setError(err)
      return
    }
    setSaving(true)
    const validChoices = type === 'short_answer' ? [] : choices.filter(c => c.text.trim() || c.id === 'O' || c.id === 'X')
    const finalCorrectAnswer = type === 'ordering'
      ? JSON.stringify(validChoices.map(c => c.id))
      : (correctAnswer || undefined)
    const ok = await onSave({ type, content, imageUrl, choices: validChoices, correctAnswer: finalCorrectAnswer, timeLimit, points })
    setSaving(false)
    if (ok) onClose()
    else { setShowCloseConfirm(false); setError('저장에 실패했습니다. 다시 시도해주세요.') }
  }

  const handleTypeChange = (t: QuestionType) => {
    setType(t)
    setChoices(getInitialChoices(t, undefined))
    setCorrectAnswer('')
    setError('')
  }

  const validate = (): string => {
    if (!content.trim()) return '문제 내용을 입력하세요.'
    if (type === 'short_answer' && !correctAnswer.trim()) return '정답을 입력하세요.'
    if (type === 'ox') {
      if (!choices.some(c => c.isCorrect)) return 'O 또는 X 중 정답을 선택하세요.'
    }
    if (['multiple_choice', 'multi_select', 'ordering'].includes(type)) {
      if (choices.filter(c => c.text.trim()).length < 2) return '선택지를 2개 이상 입력하세요.'
      if (type !== 'ordering' && !choices.some(c => c.isCorrect)) return '정답을 최소 1개 선택하세요.'
    }
    return ''
  }

  const handleSave = async () => {
    const err = validate()
    if (err) { setError(err); return }
    setSaving(true)
    const validChoices = type === 'short_answer' ? [] : choices.filter(c => c.text.trim() || c.id === 'O' || c.id === 'X')
    // ordering: correctAnswer에 정답 순서(choice id 배열)를 JSON으로 자동 저장
    const finalCorrectAnswer = type === 'ordering'
      ? JSON.stringify(validChoices.map(c => c.id))
      : (correctAnswer || undefined)
    const ok = await onSave({ type, content, imageUrl, choices: validChoices, correctAnswer: finalCorrectAnswer, timeLimit, points })
    setSaving(false)
    if (ok) onClose()
    else setError('저장에 실패했습니다. 다시 시도해주세요.')
  }

  return (
    <>
      <Modal title={question ? '문제 편집' : '새 문제 추가'} onClose={handleClose} size="xl">
        <div className="space-y-6">

          {/* 문제 유형 선택 */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-black">문제 유형</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TYPE_LABELS) as QuestionType[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTypeChange(t)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer border
                    ${type === t
                      ? 'bg-amber-400 text-black border-black'
                      : 'bg-white text-black border-slate-300 hover:bg-slate-100'}`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* 문제 내용 */}
          <MathEditor
            label="문제 내용"
            value={content}
            onChange={setContent}
            rows={3}
          />

          {/* 이미지 업로드 */}
          <ImageUploader value={imageUrl} onChange={setImageUrl} />

          {/* 선택지 / 정답 */}
          <ChoiceList
            type={type}
            choices={choices}
            correctAnswer={correctAnswer}
            onChange={setChoices}
            onCorrectAnswerChange={setCorrectAnswer}
          />

          {/* 설정: 제한시간 / 배점 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-black">제한 시간 (초)</label>
              <select
                value={timeLimit}
                onChange={e => setTimeLimit(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-black text-sm
                  focus:outline-none focus:border-black cursor-pointer"
              >
                {[10, 15, 20, 30, 45, 60, 90, 120].map(s => (
                  <option key={s} value={s}>{s}초</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-black">배점</label>
              <select
                value={points}
                onChange={e => setPoints(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-black text-sm
                  focus:outline-none focus:border-black cursor-pointer"
              >
                {[100, 200, 300, 500, 1000].map(p => (
                  <option key={p} value={p}>{p}점</option>
                ))}
              </select>
            </div>
          </div>

          {/* 에러 */}
          {error && <p className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2">{error}</p>}

          {/* 저장 / 취소 */}
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
            <Button variant="ghost" onClick={handleClose}>취소</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? '저장 중...' : (question ? '수정 완료' : '문제 추가')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── 저장 확인 다이얼로그 ───────────────────────────────────────────── */}
      {showCloseConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full border-[1.7px] border-black shadow-[3px_3px_0_#000000] space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-black font-bold text-lg leading-tight">저장되지 않은 변경사항</h3>
                <p className="text-slate-600 text-sm mt-1">
                  수정한 내용이 있습니다. 어떻게 하시겠습니까?
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <Button
                onClick={handleSaveAndClose}
                disabled={saving}
                className="w-full justify-center"
              >
                {saving ? '저장 중...' : '저장하고 닫기'}
              </Button>
              <Button
                variant="danger"
                onClick={onClose}
                className="w-full justify-center"
              >
                저장하지 않고 닫기
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowCloseConfirm(false)}
                className="w-full justify-center"
              >
                계속 편집
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
