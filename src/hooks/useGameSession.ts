import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getGameSession,
  subscribeGameSession,
  subscribeServerTimeOffset,
  updateGameSession,
} from '../lib/firebase'
import type { GameSession } from '../types'

/** 단일 게임 세션을 실시간 구독(Firebase RTDB)하고 관리하는 훅 */
export function useGameSession(sessionId: string | null) {
  const [session, setSession] = useState<GameSession | null>(null)
  const [loading, setLoading] = useState(true)
  const serverOffsetRef = useRef(0)

  const getServerNow = useCallback(() => Date.now() + serverOffsetRef.current, [])

  useEffect(() => {
    const unsubscribe = subscribeServerTimeOffset(offset => {
      serverOffsetRef.current = offset
    })
    return () => { unsubscribe() }
  }, [])

  const fetchSession = useCallback(async () => {
    if (!sessionId) return
    const data = await getGameSession(sessionId)
    setSession(data)
    setLoading(false)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    const unsubscribe = subscribeGameSession(sessionId, data => {
      setSession(data)
      setLoading(false)
    })
    return () => { unsubscribe() }
  }, [sessionId])

  const startGame = async () => {
    if (!sessionId) return
    await updateGameSession(sessionId, {
      status: 'in_progress',
      currentQuestionIndex: 0,
      startedAt: new Date(getServerNow()).toISOString(),
    })
  }

  const nextQuestion = async (currentIndex: number) => {
    if (!sessionId) return
    await updateGameSession(sessionId, {
      currentQuestionIndex: currentIndex + 1,
    })
  }

  const endGame = async () => {
    if (!sessionId) return
    await updateGameSession(sessionId, {
      status: 'finished',
    })
  }

  return { session, loading, getServerNow, startGame, nextQuestion, endGame, refetch: fetchSession }
}
