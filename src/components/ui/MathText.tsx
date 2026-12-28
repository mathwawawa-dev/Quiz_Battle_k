import { memo } from 'react'
import { renderMath } from '../../utils/math'

interface MathTextProps {
  /** 일반 텍스트 + LaTeX 수식($...$, $$...$$) 혼합 가능 */
  text: string
  className?: string
}

/**
 * 텍스트 안의 LaTeX 수식을 KaTeX로 렌더링하는 컴포넌트
 */
function MathText({ text, className = '' }: MathTextProps) {
  const html = renderMath(text)
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export default memo(MathText)
