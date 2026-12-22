import { memo, useDeferredValue, useMemo, useState } from 'react'
import { renderMath } from '../../utils/math'

interface MathEditorProps {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  rows?: number
}

/**
 * LaTeX 수식 입력 + 실시간 KaTeX 미리보기 텍스트에어리어
 * $...$ (인라인), $$...$$ (디스플레이) 모두 지원
 */
function MathEditor({ label, value, onChange, placeholder, rows = 4 }: MathEditorProps) {
  const [showPreview, setShowPreview] = useState(true)
  // 입력 반응을 막지 않도록 미리보기 렌더링만 지연 처리
  const deferredValue = useDeferredValue(value)
  const rendered = useMemo(() => {
    if (!showPreview || !deferredValue.trim()) return ''
    return renderMath(deferredValue)
  }, [showPreview, deferredValue])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-slate-300">{label}</label>
        <button
          type="button"
          onClick={() => setShowPreview(v => !v)}
          className="text-xs text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          {showPreview ? '미리보기 숨기기' : '미리보기 보기'}
        </button>
      </div>

      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? '내용을 입력하세요. 수식은 $x^2$ 또는 $$\\frac{a}{b}$$ 형식으로 입력하세요.'}
        rows={rows}
        className="w-full bg-slate-900 border border-slate-600 rounded-xl px-4 py-3 text-white
          placeholder-slate-500 text-sm font-mono resize-none focus:outline-none
          focus:border-amber-400 transition-colors"
      />

      {showPreview && deferredValue.trim() && (
        <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 min-h-[48px]">
          <p className="text-xs text-slate-500 mb-1">미리보기</p>
          <div
            className="text-white text-base leading-relaxed"
            dangerouslySetInnerHTML={{ __html: rendered }}
          />
        </div>
      )}

      <p className="text-xs text-slate-500">
        💡 인라인 수식: <code className="bg-slate-700 px-1 rounded">$x^2+y^2$</code>　
        디스플레이 수식: <code className="bg-slate-700 px-1 rounded">$$\int f dx$$</code>
      </p>
    </div>
  )
}

export default memo(MathEditor)
