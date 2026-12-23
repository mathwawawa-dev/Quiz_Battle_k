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
        <label className="text-sm font-semibold text-black">{label}</label>
        <button
          type="button"
          onClick={() => setShowPreview(v => !v)}
          className="text-xs font-medium text-amber-700 hover:text-amber-800 transition-colors cursor-pointer"
        >
          {showPreview ? '미리보기 숨기기' : '미리보기 보기'}
        </button>
      </div>

      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? '내용을 입력하세요. 수식은 $x^2$ 또는 $$\\frac{a}{b}$$ 형식으로 입력하세요.'}
        rows={rows}
        className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-black
          placeholder-slate-400 text-sm font-mono resize-none focus:outline-none
          focus:border-black transition-colors"
      />

      {showPreview && deferredValue.trim() && (
        <div className="bg-white border border-slate-300 rounded-xl px-4 py-3 min-h-[48px]">
          <p className="text-xs font-medium text-slate-600 mb-1">미리보기</p>
          <div
            className="text-black text-base leading-relaxed"
            dangerouslySetInnerHTML={{ __html: rendered }}
          />
        </div>
      )}

      <p className="text-xs text-slate-600">
        💡 인라인 수식: <code className="bg-slate-100 text-black border border-slate-200 px-1 rounded">$x^2+y^2$</code>　
        디스플레이 수식: <code className="bg-slate-100 text-black border border-slate-200 px-1 rounded">$$\int f dx$$</code>
      </p>
    </div>
  )
}

export default memo(MathEditor)
