import { useEffect } from 'react'

declare const __APP_BUILD_ID__: string

const CHECK_INTERVAL_MS = 30_000
const RELOAD_GUARD_KEY = 'qbk_reloaded_build_id'

function isSafeReloadPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  return normalized === '/' || normalized === '/play'
}

/**
 * 배포 버전 자동 감지 훅 (프로덕션 전용).
 * 홈(/)·대기실(/play) 화면에서만 /version.json의 buildId 변화를 감지해 열린 탭을 1회 자동 새로고침한다.
 */
export function useAutoUpdate(): void {
  useEffect(() => {
    if (!import.meta.env.PROD) return

    let disposed = false

    const checkVersion = async () => {
      if (!isSafeReloadPath(window.location.pathname)) return
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
        if (!res.ok || disposed) return
        const data = (await res.json()) as { buildId?: string }
        const remoteId = data.buildId
        if (!remoteId || remoteId === __APP_BUILD_ID__) return
        if (!isSafeReloadPath(window.location.pathname)) return

        // 동일 buildId로 무한 새로고침되는 것을 방지
        try {
          if (sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteId) return
          sessionStorage.setItem(RELOAD_GUARD_KEY, remoteId)
        } catch {
          // sessionStorage 사용 불가 시에도 1회 새로고침 시도
        }
        window.location.reload()
      } catch {
        // 오프라인/일시 오류는 무시하고 다음 주기에 재시도
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion()
      }
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkVersion()
      }
    }, CHECK_INTERVAL_MS)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      disposed = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])
}
