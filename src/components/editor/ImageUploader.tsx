import { useCallback, useRef, useState } from 'react'
import { ImagePlus, Link, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface ImageUploaderProps {
  value?: string
  onChange: (url: string | undefined) => void
}

/**
 * 이미지 업로더
 * - 드래그 앤 드롭
 * - 클립보드 붙여넣기 (Ctrl+V)
 * - URL 직접 입력
 * - Supabase Storage 업로드
 */
export default function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [urlMode, setUrlMode] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const uploadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return
    setUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    const { error } = await supabase.storage.from('question-images').upload(path, file)
    if (!error) {
      const { data } = supabase.storage.from('question-images').getPublicUrl(path)
      onChange(data.publicUrl)
    }
    setUploading(false)
  }, [onChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) uploadFile(file)
  }, [uploadFile])

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const file = e.clipboardData.files[0]
    if (file) uploadFile(file)
  }, [uploadFile])

  const handleUrlConfirm = () => {
    if (urlInput.trim()) onChange(urlInput.trim())
    setUrlMode(false)
    setUrlInput('')
  }

  // 이미지가 이미 있을 때
  if (value) {
    return (
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-300">이미지 (선택)</label>
        <div className="relative group rounded-xl overflow-hidden border border-slate-600">
          <img src={value} alt="문제 이미지" className="w-full max-h-48 object-contain bg-slate-900" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="absolute top-2 right-2 bg-red-600/80 hover:bg-red-600 text-white rounded-full p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2" onPaste={handlePaste}>
      <label className="text-sm font-semibold text-slate-300">이미지 (선택)</label>

      {urlMode ? (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUrlConfirm()}
            placeholder="https://..."
            className="flex-1 bg-slate-900 border border-slate-600 rounded-xl px-3 py-2 text-white text-sm
              placeholder-slate-500 focus:outline-none focus:border-amber-400"
            autoFocus
          />
          <button type="button" onClick={handleUrlConfirm}
            className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold rounded-xl text-sm cursor-pointer">
            적용
          </button>
          <button type="button" onClick={() => setUrlMode(false)}
            className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm cursor-pointer">
            취소
          </button>
        </div>
      ) : (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors
            ${dragOver ? 'border-amber-400 bg-amber-400/10' : 'border-slate-600 hover:border-slate-500'}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])}
          />
          {uploading ? (
            <p className="text-slate-400 text-sm">업로드 중...</p>
          ) : (
            <>
              <ImagePlus className="w-8 h-8 text-slate-500 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">드래그&드롭 또는 클릭하여 이미지 업로드</p>
              <p className="text-slate-500 text-xs mt-1">Ctrl+V로 클립보드 이미지 붙여넣기도 가능</p>
            </>
          )}
        </div>
      )}

      {!urlMode && (
        <button
          type="button"
          onClick={() => setUrlMode(true)}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
        >
          <Link className="w-3.5 h-3.5" /> URL로 이미지 삽입
        </button>
      )}
    </div>
  )
}
