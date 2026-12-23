import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  size?: 'md' | 'lg' | 'xl'
}

const sizes = { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }

export default function Modal({ title, onClose, children, size = 'lg' }: ModalProps) {
  // ESC 키로 닫기
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className={`w-full ${sizes[size]} bg-white rounded-xl shadow-[3px_3px_0_#000000] border-[1.7px] border-black flex flex-col max-h-[90vh]`}>
        {/* 헤더 */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 className="text-lg font-bold text-black truncate">{title}</h2>
          <button
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* 내용 */}
        <div className="overflow-y-auto flex-1 px-6 py-5 text-slate-900">
          {children}
        </div>
      </div>
    </div>
  )
}
