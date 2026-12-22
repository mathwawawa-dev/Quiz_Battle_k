import { useCallback, useRef, useState } from 'react'
import { Download, CheckCircle, XCircle, AlertCircle, FileSpreadsheet } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import MathText from '../ui/MathText'
import { parseExcel, downloadTemplate, type ImportRow } from '../../utils/excelImport'
import type { NewQuestion } from '../../types'

const TYPE_LABELS: Record<string, string> = {
  multiple_choice: '객관식', multi_select: '다지선다',
  short_answer: '주관식', ox: 'OX', ordering: '순서배열',
}
const TYPE_COLORS: Record<string, string> = {
  multiple_choice: 'bg-blue-500/20 text-blue-300',
  multi_select: 'bg-purple-500/20 text-purple-300',
  short_answer: 'bg-green-500/20 text-green-300',
  ox: 'bg-amber-500/20 text-amber-300',
  ordering: 'bg-rose-500/20 text-rose-300',
}

interface ExcelImportModalProps {
  onImport: (questions: NewQuestion[]) => Promise<void>
  onClose: () => void
}

type Step = 'upload' | 'preview' | 'done'

export default function ExcelImportModal({ onImport, onClose }: ExcelImportModalProps) {
  const [step, setStep]         = useState<Step>('upload')
  const [rows, setRows]         = useState<ImportRow[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [parsing, setParsing]   = useState(false)
  const [importing, setImporting] = useState(false)
  const [parseError, setParseError] = useState('')
  const [importedCount, setImportedCount] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const validRows   = rows.filter(r => !r.error)
  const invalidRows = rows.filter(r => r.error)

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setParseError('.xlsx 또는 .xls 파일만 업로드 가능합니다.')
      return
    }
    setParsing(true)
    setParseError('')
    try {
      const parsed = await parseExcel(file)
      if (parsed.length === 0) {
        setParseError('문제를 찾을 수 없습니다. 템플릿 양식에 맞게 입력했는지 확인하세요.')
      } else {
        setRows(parsed)
        setStep('preview')
      }
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : '파일 파싱 오류')
    }
    setParsing(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleImport = async () => {
    if (validRows.length === 0) return
    setImporting(true)
    await onImport(validRows.map(r => r.question))
    setImportedCount(validRows.length)
    setImporting(false)
    setStep('done')
  }

  return (
    <Modal title="엑셀로 문제 일괄 업로드" onClose={onClose} size="xl">
      {/* ── STEP 1: 파일 업로드 ── */}
      {step === 'upload' && (
        <div className="space-y-5">
          {/* 템플릿 다운로드 안내 */}
          <div className="bg-amber-400/10 border border-amber-400/30 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-200 space-y-1">
              <p className="font-semibold">먼저 템플릿을 다운로드하세요</p>
              <p className="text-amber-300/70">
                템플릿의 형식에 맞춰 문제를 작성한 뒤 업로드해주세요.
                수식은 <code className="bg-slate-700 px-1 rounded">$x^2$</code> 형식으로 입력하세요.
              </p>
            </div>
          </div>

          <Button variant="secondary" onClick={downloadTemplate} className="flex items-center gap-2 w-full justify-center">
            <Download className="w-4 h-4" />
            템플릿 다운로드 (GoldQuest_문제템플릿.xlsx)
          </Button>

          {/* 파일 드롭존 */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
              ${dragOver ? 'border-amber-400 bg-amber-400/10' : 'border-slate-600 hover:border-slate-500'}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <FileSpreadsheet className="w-12 h-12 text-slate-500 mx-auto mb-3" />
            {parsing ? (
              <p className="text-slate-300">파일 분석 중...</p>
            ) : (
              <>
                <p className="text-slate-300 font-semibold mb-1">엑셀 파일을 여기에 드롭하거나 클릭하여 선택</p>
                <p className="text-slate-500 text-sm">.xlsx, .xls 지원</p>
              </>
            )}
          </div>

          {parseError && (
            <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/30 rounded-xl px-4 py-3">
              ❌ {parseError}
            </p>
          )}
        </div>
      )}

      {/* ── STEP 2: 미리보기 ── */}
      {step === 'preview' && (
        <div className="space-y-4">
          {/* 요약 */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/30 rounded-xl px-3 py-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span className="text-green-300 text-sm font-semibold">정상 {validRows.length}문제</span>
            </div>
            {invalidRows.length > 0 && (
              <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-red-300 text-sm font-semibold">오류 {invalidRows.length}문제 (스킵됨)</span>
              </div>
            )}
            <button
              onClick={() => { setStep('upload'); setRows([]) }}
              className="text-slate-400 hover:text-white text-sm transition-colors cursor-pointer ml-auto"
            >
              다시 선택
            </button>
          </div>

          {/* 문제 목록 테이블 */}
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto rounded-xl border border-slate-700">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold w-10">행</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold w-20">유형</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold">문제 내용</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold w-12">시간</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold w-12">배점</th>
                  <th className="text-left px-3 py-2 text-slate-400 font-semibold w-10">상태</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr
                    key={row.rowNum}
                    className={`border-b border-slate-700/50 ${
                      row.error ? 'bg-red-900/10' : 'hover:bg-slate-700/30'
                    }`}
                  >
                    <td className="px-3 py-2 text-slate-500">{row.rowNum}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                        TYPE_COLORS[row.question.type] ?? ''
                      }`}>
                        {TYPE_LABELS[row.question.type] ?? '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-white max-w-xs">
                      {row.error ? (
                        <span className="text-red-400 text-xs">{row.error}</span>
                      ) : (
                        <span className="line-clamp-1">
                          <MathText text={row.question.content} />
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-400">{row.question.timeLimit}초</td>
                    <td className="px-3 py-2 text-slate-400">{row.question.points}점</td>
                    <td className="px-3 py-2">
                      {row.error
                        ? <XCircle className="w-4 h-4 text-red-400" />
                        : <CheckCircle className="w-4 h-4 text-green-400" />
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 버튼 */}
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-700">
            <Button variant="ghost" onClick={onClose}>취소</Button>
            <Button
              onClick={handleImport}
              disabled={validRows.length === 0 || importing}
            >
              {importing
                ? '저장 중...'
                : `정상 ${validRows.length}문제 추가`}
            </Button>
          </div>
        </div>
      )}

      {/* ── STEP 3: 완료 ── */}
      {step === 'done' && (
        <div className="text-center py-8 space-y-4">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto" />
          <p className="text-2xl font-black text-white">{importedCount}문제 추가 완료!</p>
          {invalidRows.length > 0 && (
            <p className="text-slate-400 text-sm">오류가 있던 {invalidRows.length}문제는 스킵되었습니다.</p>
          )}
          <Button onClick={onClose} className="mt-4">확인</Button>
        </div>
      )}
    </Modal>
  )
}
