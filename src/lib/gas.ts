/**
 * 게임 종료 후 결과를 GAS(Google Apps Script)를 통해 Google Sheets에 저장
 */
export const DEFAULT_GAS_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbyDN4C_F4HlCZFuWXyywBjNFyiloFW1n5hCc7yyTOsmEa38dI1jnLcfXEASdDRL8kuJ/exec'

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
