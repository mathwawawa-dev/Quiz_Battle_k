import katex from 'katex'
import 'katex/dist/katex.min.css'

const mathCache = new Map<string, string>()

// 앱 진입 직후 핵심 KaTeX 폰트를 미리 받아 크롬북에서 수식 지연(FOIT)을 방지
if (typeof document !== 'undefined' && 'fonts' in document) {
  void Promise.allSettled([
    document.fonts.load('400 1em KaTeX_Main'),
    document.fonts.load('700 1em KaTeX_Main'),
    document.fonts.load('italic 400 1em KaTeX_Math'),
  ])
}

/**
 * 텍스트에서 LaTeX 수식($...$, $$...$$)을 찾아 KaTeX HTML로 변환합니다.
 * 동일 텍스트는 캐시해 타이머 리렌더 시 재파싱 비용을 제거합니다.
 */
export function renderMath(text: string): string {
  const cached = mathCache.get(text)
  if (cached !== undefined) return cached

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

  if (mathCache.size > 500) mathCache.clear()
  mathCache.set(text, result)
  return result
}

/**
 * LaTeX 수식이 포함되었는지 확인합니다.
 */
export function hasMath(text: string): boolean {
  return /\$[^$]+\$/.test(text)
}
