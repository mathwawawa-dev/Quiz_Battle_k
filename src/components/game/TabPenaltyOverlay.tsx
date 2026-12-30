interface TabPenaltyOverlayProps {
  remainingSec: number
}

/**
 * 탭 이탈 감지 시 전체 화면을 차단하는 10초 정지 패널티 오버레이.
 */
export default function TabPenaltyOverlay({ remainingSec }: TabPenaltyOverlayProps) {
  if (remainingSec <= 0) return null

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      className="fixed inset-0 z-[9999] bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center px-6 text-center select-none"
    >
      <div className="max-w-sm w-full border-2 border-black rounded-2xl bg-white p-8 shadow-[4px_4px_0_#000000] space-y-4">
        <p className="text-red-600 font-black text-2xl">탭 이탈 감지!</p>
        <p className="text-slate-900 text-lg font-extrabold tabular-nums">
          <span className="text-red-600 text-3xl font-black mr-1">{remainingSec}</span>초 동안 화면이 정지됩니다.
        </p>
        <p className="text-sm font-medium text-slate-600 break-keep">
          게임 중에는 다른 탭이나 창으로 이동하지 마세요.
        </p>
      </div>
    </div>
  )
}
