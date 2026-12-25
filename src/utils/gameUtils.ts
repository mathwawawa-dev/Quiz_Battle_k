import type { Question } from '../types'

/** 6자리 숫자 PIN 생성 */
export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/** 정답 여부 판별 */
export function checkAnswer(question: Question, answer: string | string[]): boolean {
  switch (question.type) {
    case 'multiple_choice':
    case 'ox': {
      const correct = question.choices.find(c => c.isCorrect)
      return correct?.id === answer
    }
    case 'multi_select': {
      if (!Array.isArray(answer)) return false
      const correctIds = question.choices.filter(c => c.isCorrect).map(c => c.id).sort()
      const answerIds  = [...answer].sort()
      return JSON.stringify(correctIds) === JSON.stringify(answerIds)
    }
    case 'short_answer': {
      return String(answer).trim().toLowerCase() === (question.correctAnswer ?? '').trim().toLowerCase()
    }
    case 'ordering': {
      if (!Array.isArray(answer)) return false
      try {
        const correctOrder: string[] = JSON.parse(question.correctAnswer ?? '[]')
        // 길이 불일치 → 오답
        if (answer.length !== correctOrder.length) return false
        return answer.every((id, i) => id === correctOrder[i])
      } catch {
        return false
      }
    }
  }
}

/** 선지가 모두 짧으면 OX처럼 2열(grid-cols-2), 하나라도 길면 1열(grid-cols-1) 반환 */
export function shouldUseTwoColumnChoices(choices: { text: string }[]): boolean {
  if (choices.length < 2) return false
  return choices.every(c => {
    const raw = c.text ?? ''
    if (raw.includes('\n') || raw.includes('$$')) return false
    const cleaned = raw.replace(/\$/g, '').trim()
    let width = 0
    for (const ch of cleaned) {
      width += ch.charCodeAt(0) > 127 ? 1.7 : 1
    }
    return width <= 16
  })
}

/** 정답 텍스트 반환 */
export function getCorrectDisplay(question: Question): string {
  if (question.type === 'short_answer') return question.correctAnswer ?? ''
  const correct = question.choices.filter(c => c.isCorrect).map(c => c.text)
  return correct.join(', ')
}

/** sessionStorage 및 localStorage 키 */
export const SS = {
  PLAYER_ID:  'gq_player_id',
  NICKNAME:   'gq_nickname',
  SESSION_ID: 'gq_session_id',
  SAVED_KEY:  'gq_saved_session',
} as const

export interface SavedPlayerSession {
  playerId: string
  nickname: string
  sessionId: string
  pin?: string
  updatedAt: number
}

/** 플레이어 세션 저장 (sessionStorage + localStorage 백업) */
export function savePlayerSession(data: { playerId: string; nickname: string; sessionId: string; pin?: string }) {
  sessionStorage.setItem(SS.PLAYER_ID, data.playerId)
  sessionStorage.setItem(SS.NICKNAME, data.nickname)
  sessionStorage.setItem(SS.SESSION_ID, data.sessionId)

  const payload: SavedPlayerSession = {
    ...data,
    updatedAt: Date.now(),
  }
  try {
    localStorage.setItem(SS.SAVED_KEY, JSON.stringify(payload))
  } catch {
    // localStorage 사용 불가능 환경 무시
  }
}

/** 저장된 플레이어 세션 조회 및 복원 */
export function getSavedPlayerSession(): SavedPlayerSession | null {
  const sid = sessionStorage.getItem(SS.SESSION_ID)
  const pid = sessionStorage.getItem(SS.PLAYER_ID)
  const nick = sessionStorage.getItem(SS.NICKNAME)

  if (sid && pid && nick) {
    return { playerId: pid, nickname: nick, sessionId: sid, updatedAt: Date.now() }
  }

  try {
    const raw = localStorage.getItem(SS.SAVED_KEY)
    if (!raw) return null
    const parsed: SavedPlayerSession = JSON.parse(raw)
    // 24시간 지난 세션은 만료
    if (Date.now() - parsed.updatedAt > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(SS.SAVED_KEY)
      return null
    }
    // sessionStorage 복원
    sessionStorage.setItem(SS.PLAYER_ID, parsed.playerId)
    sessionStorage.setItem(SS.NICKNAME, parsed.nickname)
    sessionStorage.setItem(SS.SESSION_ID, parsed.sessionId)
    return parsed
  } catch {
    return null
  }
}

/** 플레이어 세션 삭제 */
export function clearPlayerSession() {
  sessionStorage.removeItem(SS.PLAYER_ID)
  sessionStorage.removeItem(SS.NICKNAME)
  sessionStorage.removeItem(SS.SESSION_ID)
  try {
    localStorage.removeItem(SS.SAVED_KEY)
  } catch {
    // 무시
  }
}
