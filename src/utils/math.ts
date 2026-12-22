import katex from 'katex'
import 'katex/dist/katex.min.css'

/**
 * 텍스트에서 LaTeX 수식($...$, $$...$$)을 찾아 KaTeX HTML로 변환합니다.
 * 파싱 오류 시 원문 텍스트를 그대로 반환합니다.
 */
export function renderMath(text: string): string {
  // $$...$$ (display mode) 먼저 처리
  let result = text.replace(/\$\$([^$]+)\$\$/g, (_, formula) => {
    try {
      return katex.renderToString(formula, { displayMode: true, throwOnError: false })
    } catch {
      return `$$${formula}$$`
    }
  })

  // $...$ (inline mode) 처리
  result = result.replace(/\$([^$\n]+)\$/g, (_, formula) => {
    try {
      return katex.renderToString(formula, { displayMode: false, throwOnError: false })
    } catch {
      return `$${formula}$`
    }
  })

  return result
}

/**
 * LaTeX 수식이 포함되었는지 확인합니다.
 */
export function hasMath(text: string): boolean {
  return /\$[^$]+\$/.test(text)
}
