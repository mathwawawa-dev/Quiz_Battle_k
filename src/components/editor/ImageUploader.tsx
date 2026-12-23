import { memo, useCallback, useRef, useState } from 'react'
import { ImagePlus, Link, X } from 'lucide-react'
import { uploadImageToDrive } from '../../lib/gas'

interface ImageUploaderProps {
  value?: string
  onChange: (url: string | undefined) => void
}

/**
 * 이미지 업로더
 * - 드래그 앤 드롭
 * - 클립보드 붙여넣기 (Ctrl+V)
 * - URL 직접 입력
 * - Google Drive (GAS) 업로드
 */
function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [urlMode, setUrlMode] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const uploadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return
    setUploading(true)
    setUploadError('')
    try {
      const publicUrl = await uploadImageToDrive(file)
      onChange(publicUrl)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '이미지 업로드에 실패했습니다.')
    } finally {
      setUploading(false)
    }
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
        <label className="text-sm font-semibold text-black">이미지 (선택)</label>
        <div className="relative group rounded-xl overflow-hidden border border-slate-300 bg-white">
          <img src={value} alt="문제 이미지" className="w-full max-h-48 object-contain bg-white" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="absolute top-2 right-2 bg-red-600/85 hover:bg-red-600 text-white rounded-full p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2" onPaste={handlePaste}>
      <label className="text-sm font-semibold text-black">이미지 (선택)</label>

      {urlMode ? (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUrlConfirm()}
            placeholder="https://..."
            className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-black text-sm
              placeholder-slate-400 focus:outline-none focus:border-black"
            autoFocus
          />
          <button type="button" onClick={handleUrlConfirm}
            className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-black font-semibold rounded-xl text-sm cursor-pointer">
            적용
          </button>
          <button type="button" onClick={() => setUrlMode(false)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-black border border-slate-300 rounded-xl text-sm cursor-pointer">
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
            ${dragOver ? 'border-amber-500 bg-amber-50' : 'border-slate-300 bg-white hover:border-slate-500'}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])}
          />
          {uploading ? (
            <p className="text-slate-700 text-sm">업로드 중...</p>
          ) : (
            <>
              <ImagePlus className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-800 text-sm">드래그&드롭 또는 클릭하여 이미지 업로드</p>
              <p className="text-slate-600 text-xs mt-1">Ctrl+V로 클립보드 이미지 붙여넣기도 가능</p>
            </>
          )}
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-red-600">{uploadError}</p>
      )}

      {!urlMode && (
        <button
          type="button"
          onClick={() => setUrlMode(true)}
          className="flex items-center gap-1.5 text-xs text-slate-700 hover:text-black transition-colors cursor-pointer"
        >
          <Link className="w-3.5 h-3.5" /> URL로 이미지 삽입
        </button>
      )}
    </div>
  )
}

export default memo(ImageUploader)
