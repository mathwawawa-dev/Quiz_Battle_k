// ─── 문제 유형 ───────────────────────────────────────────────────────────────

export type QuestionType =
  | 'multiple_choice'   // 객관식 (1개 정답)
  | 'multi_select'      // 다지선다 (복수 정답)
  | 'short_answer'      // 주관식 (텍스트 입력)
  | 'ox'               // OX 퀴즈
  | 'ordering'         // 순서 배열

export interface Choice {
  id: string
  text: string
  isCorrect: boolean
}

export interface Question {
  id: string
  questionSetId: string
  type: QuestionType
  content: string
  imageUrl?: string
  choices: Choice[]
  correctAnswer?: string
  timeLimit: number
  points: number
  orderIndex: number
}

// ─── 문제 세트 ───────────────────────────────────────────────────────────────

export interface QuestionSet {
  id: string
  title: string
  description?: string
  questionCount?: number
  createdAt: string
  updatedAt: string
}

// ─── 게임 세션 ───────────────────────────────────────────────────────────────

export type GameStatus = 'waiting' | 'in_progress' | 'finished'
export type GameMode = 'classic' | 'gold_quest'

export interface GameSession {
  id: string
  pin: string
  questionSetId: string
  status: GameStatus
  currentQuestionIndex: number
  gameMode: GameMode
  timeLimitSeconds: number
  showCorrectAnswer?: boolean
  startedAt?: string
  createdAt: string
}

// ─── 플레이어 ───────────────────────────────────────────────────────────────

export interface GoldEvent {
  type: 'steal' | 'gift' | 'swap'
  amount: number
  at: number
}

export interface Player {
  id: string
  sessionId: string
  nickname: string
  score: number
  gold: number
  answers: Record<string, string | string[]>
  joinedAt: string
  lastGoldEvent?: GoldEvent
}

// ─── 유틸리티 타입 ──────────────────────────────────────────────────────────

export type NewQuestion = Omit<Question, 'id' | 'questionSetId' | 'orderIndex'>
