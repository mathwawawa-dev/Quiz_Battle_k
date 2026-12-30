import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  runTransaction,
  serverTimestamp,
  type Database,
} from 'firebase/database'
import type { GameMode, GameSession, Player, SessionQuestionStats } from '../types'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

if (!firebaseConfig.databaseURL || !firebaseConfig.apiKey) {
  console.error(
    '[Quiz Battle K] Firebase 환경변수가 설정되지 않았습니다.\n' +
    'VITE_FIREBASE_API_KEY, VITE_FIREBASE_DATABASE_URL 등을 .env 및 Vercel 환경변수에 추가하세요.'
  )
}

const app: FirebaseApp = initializeApp(firebaseConfig)
export const db: Database = getDatabase(app)

// ─── 매퍼 유틸 ───────────────────────────────────────────────────────────────

function mapSession(id: string, raw: Record<string, unknown>): GameSession {
  return {
    id,
    pin: String(raw.pin ?? ''),
    questionSetId: String(raw.questionSetId ?? ''),
    status: (raw.status as GameSession['status']) ?? 'waiting',
    currentQuestionIndex: Number(raw.currentQuestionIndex ?? 0),
    gameMode: (raw.gameMode as GameMode) ?? 'classic',
    timeLimitSeconds: Number(raw.timeLimitSeconds ?? 300),
    showCorrectAnswer: Boolean(raw.showCorrectAnswer ?? false),
    shuffleChoices: Boolean(raw.shuffleChoices ?? false),
    allowLateJoin: raw.allowLateJoin !== false,
    tabLeavePenalty: raw.tabLeavePenalty !== false,
    maxNicknameLength: Math.max(2, Math.min(20, Number(raw.maxNicknameLength) || 10)),
    startedAt: raw.startedAt ? String(raw.startedAt) : undefined,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  }
}

function mapPlayer(id: string, sessionId: string, raw: Record<string, unknown>): Player {
  return {
    id,
    sessionId,
    nickname: String(raw.nickname ?? ''),
    score: Number(raw.score ?? 0),
    gold: Number(raw.gold ?? 0),
    answers: (raw.answers as Record<string, string | string[]>) ?? {},
    joinedAt:
      typeof raw.joinedAt === 'number'
        ? new Date(raw.joinedAt).toISOString()
        : String(raw.joinedAt ?? new Date().toISOString()),
  }
}

// ─── 세션 (sessions / pins) ──────────────────────────────────────────────────

export async function createGameSession(params: {
  id: string
  pin: string
  questionSetId: string
  gameMode: GameMode
  timeLimitSeconds: number
  showCorrectAnswer?: boolean
  shuffleChoices?: boolean
  allowLateJoin?: boolean
  tabLeavePenalty?: boolean
  maxNicknameLength?: number
}): Promise<GameSession> {
  const now = new Date().toISOString()
  const sessionData = {
    pin: params.pin,
    questionSetId: params.questionSetId,
    status: 'waiting' as const,
    currentQuestionIndex: 0,
    gameMode: params.gameMode,
    timeLimitSeconds: params.timeLimitSeconds,
    showCorrectAnswer: params.showCorrectAnswer ?? false,
    shuffleChoices: params.shuffleChoices ?? false,
    allowLateJoin: params.allowLateJoin ?? true,
    tabLeavePenalty: params.tabLeavePenalty ?? true,
    maxNicknameLength: Math.max(2, Math.min(20, Math.round(params.maxNicknameLength ?? 10))),
    createdAt: now,
  }
  await set(ref(db, `sessions/${params.id}`), sessionData)
  await set(ref(db, `pins/${params.pin}`), params.id)
  return { id: params.id, ...sessionData }
}

export async function getGameSession(sessionId: string): Promise<GameSession | null> {
  const snap = await get(ref(db, `sessions/${sessionId}`))
  if (!snap.exists()) return null
  return mapSession(sessionId, snap.val() as Record<string, unknown>)
}

export async function getSessionByPin(pin: string): Promise<GameSession | null> {
  const pinSnap = await get(ref(db, `pins/${pin}`))
  if (!pinSnap.exists()) return null
  const sessionId = String(pinSnap.val())
  return getGameSession(sessionId)
}

export function subscribeGameSession(
  sessionId: string,
  callback: (session: GameSession | null) => void
): () => void {
  const sessionRef = ref(db, `sessions/${sessionId}`)
  return onValue(sessionRef, snap => {
    if (!snap.exists()) {
      callback(null)
      return
    }
    callback(mapSession(sessionId, snap.val() as Record<string, unknown>))
  })
}

export async function updateGameSession(
  sessionId: string,
  patch: Partial<Pick<GameSession, 'status' | 'currentQuestionIndex' | 'startedAt'>>
): Promise<void> {
  await update(ref(db, `sessions/${sessionId}`), patch)
}

// ─── 플레이어 (players/{sessionId}/{playerId}) ───────────────────────────────

export async function getPlayers(sessionId: string): Promise<Player[]> {
  const snap = await get(ref(db, `players/${sessionId}`))
  if (!snap.exists()) return []
  const val = snap.val() as Record<string, Record<string, unknown>>
  return Object.entries(val)
    .map(([id, raw]) => mapPlayer(id, sessionId, raw))
    .sort((a, b) => b.score - a.score)
}

export function subscribePlayers(
  sessionId: string,
  callback: (players: Player[]) => void
): () => void {
  const playersRef = ref(db, `players/${sessionId}`)
  return onValue(playersRef, snap => {
    if (!snap.exists()) {
      callback([])
      return
    }
    const val = snap.val() as Record<string, Record<string, unknown>>
    const list = Object.entries(val)
      .map(([id, raw]) => mapPlayer(id, sessionId, raw))
      .sort((a, b) => b.score - a.score)
    callback(list)
  })
}

export async function getPlayer(sessionId: string, playerId: string): Promise<Player | null> {
  const snap = await get(ref(db, `players/${sessionId}/${playerId}`))
  if (!snap.exists()) return null
  return mapPlayer(playerId, sessionId, snap.val() as Record<string, unknown>)
}

export async function findPlayerByNickname(sessionId: string, nickname: string): Promise<Player | null> {
  const players = await getPlayers(sessionId)
  return players.find(p => p.nickname === nickname) ?? null
}

export async function addPlayer(sessionId: string, playerId: string, nickname: string): Promise<Player> {
  const now = new Date().toISOString()
  const payload = {
    nickname,
    score: 0,
    gold: 0,
    answers: {},
    joinedAt: serverTimestamp(),
  }
  await set(ref(db, `players/${sessionId}/${playerId}`), payload)
  return {
    id: playerId,
    sessionId,
    nickname,
    score: 0,
    gold: 0,
    answers: {},
    joinedAt: now,
  }
}

export function subscribePlayer(
  sessionId: string,
  playerId: string,
  callback: (player: Player | null) => void
): () => void {
  const playerRef = ref(db, `players/${sessionId}/${playerId}`)
  return onValue(playerRef, snap => {
    if (!snap.exists()) {
      callback(null)
      return
    }
    callback(mapPlayer(playerId, sessionId, snap.val() as Record<string, unknown>))
  })
}

export async function renamePlayer(
  sessionId: string,
  playerId: string,
  nickname: string
): Promise<void> {
  await update(ref(db, `players/${sessionId}/${playerId}`), { nickname })
}

export async function kickPlayer(
  sessionId: string,
  playerId: string
): Promise<void> {
  await remove(ref(db, `players/${sessionId}/${playerId}`))
}

/** 클래식 모드 답안 제출 (answers 병합 + score/gold 원자적 누적) */
export async function submitPlayerAnswer(
  sessionId: string,
  playerId: string,
  questionId: string,
  answer: string | string[],
  earnedPoints: number
): Promise<void> {
  const playerRef = ref(db, `players/${sessionId}/${playerId}`)
  await runTransaction(playerRef, current => {
    if (!current) return current
    const prev = current as Record<string, unknown>
    const prevAnswers = (prev.answers as Record<string, string | string[]>) ?? {}
    return {
      ...prev,
      answers: { ...prevAnswers, [questionId]: answer },
      score: Number(prev.score ?? 0) + earnedPoints,
      gold: Number(prev.gold ?? 0) + earnedPoints,
    }
  })
}

/** 플레이어 골드/점수를 동기화해 절대값으로 저장 (트랜잭션) */
export async function setPlayerGold(
  sessionId: string,
  playerId: string,
  gold: number,
  event?: { type: 'steal' | 'gift' | 'swap'; amount: number }
): Promise<void> {
  const safeGold = Math.max(0, Math.floor(gold))
  const playerRef = ref(db, `players/${sessionId}/${playerId}`)
  await runTransaction(playerRef, current => {
    if (!current) return current
    const prev = current as Record<string, unknown>
    return {
      ...prev,
      gold: safeGold,
      score: safeGold,
      ...(event ? { lastGoldEvent: { ...event, at: Date.now() } } : {}),
    }
  })
}

/** 플레이어 골드/점수를 증감 (선물/약탈 등 다중 동시 갱신 경합 방지용) */
export async function adjustPlayerGold(
  sessionId: string,
  playerId: string,
  delta: number,
  event?: { type: 'steal' | 'gift' | 'swap'; amount: number }
): Promise<number> {
  const playerRef = ref(db, `players/${sessionId}/${playerId}`)
  const result = await runTransaction(playerRef, current => {
    if (!current) return current
    const prev = current as Record<string, unknown>
    const nextGold = Math.max(0, Math.floor(Number(prev.gold ?? 0) + delta))
    return {
      ...prev,
      gold: nextGold,
      score: nextGold,
      ...(event ? { lastGoldEvent: { ...event, at: Date.now() } } : {}),
    }
  })
  const val = result.snapshot.val() as Record<string, unknown> | null
  return Number(val?.gold ?? 0)
}

/** 문항별 정답/시도 횟수를 별도 경로(qStats)에 원자적 누적 (기존 players 구독 영향 없음) */
export async function recordQuestionAttempt(
  sessionId: string,
  playerId: string,
  questionId: string,
  isCorrect: boolean
): Promise<void> {
  if (!sessionId || !playerId || !questionId) return
  const statRef = ref(db, `qStats/${sessionId}/${playerId}/${questionId}`)
  await runTransaction(statRef, current => {
    const prev = (current ?? {}) as { c?: number; t?: number }
    return {
      c: Number(prev.c ?? 0) + (isCorrect ? 1 : 0),
      t: Number(prev.t ?? 0) + 1,
    }
  })
}

/** 세션 전체의 문항별 통계 1회 조회 */
export async function getSessionQuestionStats(
  sessionId: string
): Promise<SessionQuestionStats> {
  const snap = await get(ref(db, `qStats/${sessionId}`))
  if (!snap.exists()) return {}
  return (snap.val() as SessionQuestionStats) ?? {}
}

/** Firebase 서버 시각과 기기 로컬 시각의 오프셋(ms)을 실시간 구독 (기기 시계 오차 보정용) */
export function subscribeServerTimeOffset(
  callback: (offsetMs: number) => void
): () => void {
  const offsetRef = ref(db, '.info/serverTimeOffset')
  return onValue(offsetRef, snap => {
    callback(Number(snap.val() ?? 0))
  })
}
