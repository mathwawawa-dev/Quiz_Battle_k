import type { DetailedResultPayload, Question, ResultSummaryItem } from '../types'

/**
 * Quiz Battle K — Google Apps Script (GAS) 연동
 *  - Google Drive JSON 문제 세트 CRUD (`sets/` 하위 폴더)
 *  - Google Drive 이미지 업로드 (`images/` 하위 폴더)
 *  - Google Sheets 게임 결과 저장 / 문제 세트 백업
 */
export const DEFAULT_GAS_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbyjcFmZtgZ7COIeeEAxwZkdSk7kqU67SKgwgmejCnYy7WfFWpi11UU1Cgeur26VUJV6/exec'

function getGasEndpoint(): string {
  return (import.meta.env.VITE_GAS_ENDPOINT as string | undefined)?.trim() || DEFAULT_GAS_ENDPOINT
}

async function gasGet<T>(params: Record<string, string>): Promise<T> {
  const endpoint = getGasEndpoint()
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`${endpoint}?${qs}`, { method: 'GET', redirect: 'follow' })
  if (!res.ok) {
    throw new Error(`GAS GET 오류 (${res.status})`)
  }
  const data = await res.json()
  if (data && data.ok === false) {
    throw new Error(data.error || 'GAS 요청이 실패했습니다.')
  }
  return data as T
}

async function gasPost<T>(body: Record<string, unknown>): Promise<T> {
  const endpoint = getGasEndpoint()
  // text/plain은 CORS preflight(OPTIONS)를 발생시키지 않아 GAS 응답 JSON을 직접 읽을 수 있음
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    redirect: 'follow',
  })
  if (!res.ok) {
    throw new Error(`GAS POST 오류 (${res.status})`)
  }
  const data = await res.json()
  if (data && data.ok === false) {
    throw new Error(data.error || 'GAS 요청이 실패했습니다.')
  }
  return data as T
}

// ─── Google Drive JSON 문제 세트 ─────────────────────────────────────────────

export interface DriveSetSummary {
  id: string
  title: string
  description?: string
  questionCount: number
  createdAt: string
  updatedAt: string
  fileId?: string
}

export interface DriveSetData {
  id: string
  title: string
  description?: string
  questions: Question[]
  createdAt: string
  updatedAt: string
}

export async function listSetsFromDrive(): Promise<DriveSetSummary[]> {
  const res = await gasGet<{ ok: true; sets: DriveSetSummary[] }>({ action: 'list_sets' })
  return res.sets || []
}

export async function getSetFromDrive(setId: string): Promise<DriveSetData> {
  const res = await gasGet<{ ok: true; set: DriveSetData }>({ action: 'get_set', setId })
  return res.set
}

export async function saveSetToDrive(set: DriveSetData): Promise<{ id: string; updatedAt: string }> {
  const res = await gasPost<{ ok: true; id: string; updatedAt: string }>({
    action: 'save_set',
    ...set,
  })
  return { id: res.id, updatedAt: res.updatedAt }
}

export async function deleteSetFromDrive(setId: string): Promise<boolean> {
  await gasPost<{ ok: true }>({ action: 'delete_set', setId })
  return true
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'))
    reader.readAsDataURL(file)
  })
}

export async function uploadImageToDrive(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('이미지 파일만 업로드할 수 있습니다.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('이미지 크기는 5MB 이하만 업로드할 수 있습니다.')
  }
  const dataUrl = await fileToDataUrl(file)
  const ext = file.name.split('.').pop() || 'png'
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
  const res = await gasPost<{ ok: true; url: string }>({
    action: 'upload_image',
    fileName,
    mimeType: file.type,
    dataUrl,
  })
  return res.url
}

// ─── 교사 PIN 검증 (Apps Script 서버 검증) ───────────────────────────────────

export async function verifyTeacherPin(pin: string): Promise<{ ok: boolean; error?: string }> {
  const endpoint = getGasEndpoint()
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'verify_teacher_pin', pin: pin.trim() }),
    redirect: 'follow',
  })
  if (!res.ok) {
    return { ok: false, error: `서버 오류 (${res.status})` }
  }
  const data = (await res.json()) as { ok?: boolean; error?: string }
  if (data.ok) {
    return { ok: true }
  }
  return { ok: false, error: data.error || 'PIN이 일치하지 않습니다.' }
}

// ─── Google Sheets 결과 저장 / 문제 백업 ─────────────────────────────────────

export interface SaveResultPayload {
  action?: 'save_result'
  sessionId: string
  questionSetTitle: string
  gameMode?: string
  players: { nickname: string; score: number; gold?: number; answers: string[] }[]
  savedAt?: string
}

export interface QuestionSetExportItem {
  orderIndex: number
  type: string
  content: string
  timeLimit: number
  points: number
  choices: string[]
  correctAnswer: string
  imageUrl?: string
}

export interface SaveQuestionSetPayload {
  action?: 'save_question_set'
  setId: string
  title: string
  description?: string
  questions: QuestionSetExportItem[]
  savedAt?: string
}

export async function saveResultToSheets(payload: SaveResultPayload): Promise<void> {
  const endpoint = import.meta.env.VITE_GAS_ENDPOINT || DEFAULT_GAS_ENDPOINT
  if (!endpoint) {
    console.warn('VITE_GAS_ENDPOINT가 설정되지 않아 결과를 저장하지 않습니다.')
    return
  }

  const bodyData = {
    action: 'save_result',
    ...payload,
    savedAt: payload.savedAt || new Date().toISOString(),
  }

  await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyData),
    mode: 'no-cors', // GAS CORS 정책상 no-cors 필요
  })
}

export async function saveQuestionSetToSheets(payload: SaveQuestionSetPayload): Promise<void> {
  const endpoint = import.meta.env.VITE_GAS_ENDPOINT || DEFAULT_GAS_ENDPOINT
  if (!endpoint) {
    console.warn('VITE_GAS_ENDPOINT가 설정되지 않아 문제 세트를 저장하지 않습니다.')
    return
  }

  const bodyData = {
    action: 'save_question_set',
    ...payload,
    savedAt: payload.savedAt || new Date().toISOString(),
  }

  await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyData),
    mode: 'no-cors',
  })
}

// ─── Google Drive JSON 상세 게임 결과 (results/) ─────────────────────────────

export async function saveResultDetailToDrive(
  payload: DetailedResultPayload
): Promise<{ fileId: string; fileName: string }> {
  const res = await gasPost<{ ok: true; fileId: string; fileName: string }>({
    action: 'save_result_detail',
    ...payload,
  })
  return { fileId: res.fileId, fileName: res.fileName }
}

export async function listResultsFromDrive(): Promise<ResultSummaryItem[]> {
  const res = await gasGet<{ ok: true; results: ResultSummaryItem[] }>({
    action: 'list_results',
  })
  return res.results || []
}

export async function getResultFromDrive(fileId: string): Promise<DetailedResultPayload> {
  const res = await gasGet<{ ok: true; result: DetailedResultPayload }>({
    action: 'get_result',
    fileId,
  })
  return res.result
}

export async function deleteResultFromDrive(fileId: string): Promise<boolean> {
  await gasPost<{ ok: true }>({ action: 'delete_result', fileId })
  return true
}
