import { useEffect } from 'react'

/**
 * 게임 진행 중 실수로 새로고침/뒤로가기/탭 닫기를 방지하는 훅
 * - 차단: F5, Ctrl+R/Cmd+R, 뒤로가기(popstate), 닫기/새로고침 버튼(beforeunload 확인창)
 * - 허용: Ctrl+Shift+R / Cmd+Shift+R (테스트용 강력 새로고침)
 */
export function usePreventGameExit(active: boolean) {
  useEffect(() => {
    if (!active) return

    // 뒤로가기 트랩용 히스토리 항목 추가
    window.history.pushState({ qbkGameLock: true }, '', window.location.href)

    const handlePopState = () => {
      window.history.pushState({ qbkGameLock: true }, '', window.location.href)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const isF5 = e.key === 'F5'
      const isPlainReload = (e.ctrlKey || e.metaKey) && !e.shiftKey && key === 'r'
      if (isF5 || isPlainReload) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }

    window.addEventListener('popstate', handlePopState)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [active])
}
