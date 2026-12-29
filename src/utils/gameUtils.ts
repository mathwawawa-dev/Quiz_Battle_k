import type { Question } from '../types'

/** 6자리 숫자 PIN 생성 */
export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/** 순서 배열 문제의 정답 ID 순서 반환 (correctAnswer 누락 시 원본 choices 순서 사용) */
export function getOrderingCorrectOrder(question: Question): string[] {
  try {
    const parsed = JSON.parse(question.correctAnswer ?? '[]')
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(String)
  } catch { /* fallback below */ }
  return (question.choices ?? []).map(c => c.id)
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
      const normalized = String(answer).trim().toLowerCase()
      if (!normalized) return false
      const accepted = (question.correctAnswer ?? '')
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean)
      return accepted.includes(normalized)
    }
    case 'ordering': {
      if (!Array.isArray(answer)) return false
      const correctOrder = getOrderingCorrectOrder(question)
      // 길이 불일치 → 오답
      if (answer.length !== correctOrder.length) return false
      return answer.every((id, i) => id === correctOrder[i])
    }
  }
}

/** LaTeX 수식을 화면에 실제로 보이는 대략적 문자 폭으로 환산 */
function estimateVisualWidth(text: string): number {
  let s = text.replace(/\$/g, '').trim()
  // \left, \right, \mathrm, \text 등 서식 명령 제거
  s = s.replace(/\\(?:left|right|displaystyle|textstyle|mathrm|text|mathbf|boldsymbol)\b/g, '')
  // 제곱근 \sqrt{a} → √a (분수 안의 \sqrt{2}도 먼저 단순화)
  let prev: string
  do {
    prev = s
    s = s.replace(/\\sqrt(?:\[[^\]]*\])?\{([^{}]*)\}/g, '√$1')
    // 분수 \frac{a}{b}는 상하로 쌓이므로 더 넓은 쪽(a 또는 b)의 폭으로 근사
    s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string, b: string) =>
      estimateVisualWidth(a) >= estimateVisualWidth(b) ? a : b
    )
  } while (s !== prev)
  // 1글자 기호로 렌더링되는 LaTeX 명령 치환
  s = s.replace(/\\(?:circ|deg|cdot|times|div|pm|mp|le|leq|ge|geq|neq|ne|approx|pi|alpha|beta|gamma|theta|infty|triangle|angle|perp|parallel)\b/g, '○')
  // 남은 명령의 역슬래시·중괄호·위아래첨자 기호 제거
  s = s.replace(/[\\{}^_]/g, '')
  let width = 0
  for (const ch of s) {
    width += ch.charCodeAt(0) > 127 ? 1.7 : 1
  }
  return width
}

/** 선지가 모두 짧으면 OX처럼 2열(grid-cols-2), 하나라도 길면 1열(grid-cols-1) 반환 */
export function shouldUseTwoColumnChoices(choices: { text: string }[]): boolean {
  if (choices.length < 2) return false
  return choices.every(c => {
    const raw = c.text ?? ''
    if (raw.includes('\n') || raw.includes('$$')) return false
    return estimateVisualWidth(raw) <= 16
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
