import { memo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { nanoid } from 'nanoid'
import type { Choice, QuestionType } from '../../types'

interface ChoiceListProps {
  type: QuestionType
  choices: Choice[]
  correctAnswer?: string
  onChange: (choices: Choice[]) => void
  onCorrectAnswerChange?: (v: string) => void
}

/**
 * 선택지 편집기
 * - multiple_choice: 라디오 (1개 정답)
 * - multi_select: 체크박스 (복수 정답)
 * - ox: O / X 고정 (라디오)
 * - short_answer: 정답 텍스트 입력
 * - ordering: 순서 배열 (텍스트 입력, isCorrect 무관)
 */
function ChoiceList({
  type, choices, correctAnswer, onChange, onCorrectAnswerChange
}: ChoiceListProps) {

  /* ── 주관식 ── */
  if (type === 'short_answer') {
    return (
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-300">정답</label>
        <input
          type="text"
          value={correctAnswer ?? ''}
          onChange={e => onCorrectAnswerChange?.(e.target.value)}
          placeholder="정답을 입력하세요 (수식 포함 가능: $x^2$)"
          className="w-full bg-slate-900 border border-slate-600 rounded-xl px-4 py-2.5 text-white
            placeholder-slate-500 text-sm focus:outline-none focus:border-amber-400"
        />
      </div>
    )
  }

  /* ── OX ── */
  if (type === 'ox') {
    const oxChoices: Choice[] = [
      { id: 'O', text: 'O', isCorrect: choices.find(c => c.id === 'O')?.isCorrect ?? false },
      { id: 'X', text: 'X', isCorrect: choices.find(c => c.id === 'X')?.isCorrect ?? false },
    ]
    const setOxCorrect = (id: 'O' | 'X') => {
      onChange(oxChoices.map(c => ({ ...c, isCorrect: c.id === id })))
    }
    return (
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-300">정답 선택</label>
        <div className="flex gap-4">
          {(['O', 'X'] as const).map(id => (
            <button
              key={id}
              type="button"
              onClick={() => setOxCorrect(id)}
              className={`flex-1 py-6 text-4xl font-black rounded-xl border-2 transition-all cursor-pointer
                ${oxChoices.find(c => c.id === id)?.isCorrect
                  ? 'border-amber-400 bg-amber-400/10 text-amber-400'
                  : 'border-slate-600 text-slate-400 hover:border-slate-500'}`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
    )
  }

  /* ── 객관식 / 다지선다 / 순서 배열 ── */
  const isMulti = type === 'multi_select'
  const isOrdering = type === 'ordering'

  const addChoice = () => {
    if (choices.length >= 6) return
    onChange([...choices, { id: nanoid(6), text: '', isCorrect: false }])
  }

  const removeChoice = (id: string) => {
    onChange(choices.filter(c => c.id !== id))
  }

  const updateText = (id: string, text: string) => {
    onChange(choices.map(c => c.id === id ? { ...c, text } : c))
  }

  const toggleCorrect = (id: string) => {
    if (isOrdering) return
    if (isMulti) {
      onChange(choices.map(c => c.id === id ? { ...c, isCorrect: !c.isCorrect } : c))
    } else {
      // 라디오: 하나만 선택
      onChange(choices.map(c => ({ ...c, isCorrect: c.id === id })))
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-300">
          {isOrdering ? '순서 항목 (위에서 아래 = 정답 순서)' : `선택지 (${isMulti ? '복수 정답 가능' : '정답 하나 선택'})`}
        </label>
        <span className="text-xs text-slate-500">{choices.length}/6</span>
      </div>
      {isOrdering && (
        <p className="text-xs text-rose-400 bg-rose-400/10 border border-rose-400/20 rounded-lg px-3 py-2">
          ① 번호 순서가 정답 순서입니다. 학생은 화면에서 선택지를 <strong>작은 것부터 클릭</strong>하여 순서를 지정합니다.
        </p>
      )}

      <div className="space-y-2">
        {choices.map((choice, idx) => (
          <div key={choice.id} className="flex items-start gap-2">
            {/* 정답 표시 버튼 */}
            {!isOrdering && (
              <button
                type="button"
                onClick={() => toggleCorrect(choice.id)}
                title={choice.isCorrect ? '정답으로 선택됨' : '클릭하여 정답 선택'}
                className={`mt-2 w-6 h-6 shrink-0 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center
                  ${choice.isCorrect
                    ? 'border-amber-400 bg-amber-400'
                    : 'border-slate-500 hover:border-amber-400'}`}
              >
                {choice.isCorrect && <span className="text-slate-900 text-xs font-black">✓</span>}
              </button>
            )}
            {isOrdering && (
              <span className="mt-2 w-6 h-6 shrink-0 rounded-full bg-slate-700 text-slate-300
                text-xs flex items-center justify-center font-bold">{idx + 1}</span>
            )}

            {/* 텍스트 입력 (수식 지원) */}
            <input
              type="text"
              value={choice.text}
              onChange={e => updateText(choice.id, e.target.value)}
              placeholder={isOrdering ? `항목 ${idx + 1}` : `선택지 ${idx + 1} (수식: $x^2$)`}
              className="flex-1 bg-slate-900 border border-slate-600 rounded-xl px-3 py-2 text-white
                placeholder-slate-500 text-sm focus:outline-none focus:border-amber-400"
            />

            {/* 삭제 */}
            {choices.length > 2 && (
              <button
                type="button"
                onClick={() => removeChoice(choice.id)}
                className="mt-2 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {choices.length < 6 && (
        <button
          type="button"
          onClick={addChoice}
          className="flex items-center gap-1.5 text-sm text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> 선택지 추가
        </button>
      )}
    </div>
  )
}

export default memo(ChoiceList)
