import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { GameSession } from '../types'

function mapRow(row: Record<string, unknown>): GameSession {
  return {
    id: row.id as string,
    pin: row.pin as string,
    questionSetId: row.question_set_id as string,
    status: row.status as GameSession['status'],
    currentQuestionIndex: (row.current_question_index as number) ?? 0,
    gameMode: (row.game_mode as GameSession['gameMode']) ?? 'classic',
    timeLimitSeconds: (row.time_limit_seconds as number) ?? 300,
    startedAt: row.started_at as string | undefined,
    createdAt: row.created_at as string,
  }
}

/** 단일 게임 세션을 구독하고 관리하는 훅 */
export function useGameSession(sessionId: string | null) {
  const [session, setSession]   = useState<GameSession | null>(null)
  const [loading, setLoading]   = useState(true)

  const fetchSession = useCallback(async () => {
    if (!sessionId) return
    const { data } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('id', sessionId)
      .single()
    if (data) setSession(mapRow(data))
    setLoading(false)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    fetchSession()

    const channel = supabase
      .channel(`session-${sessionId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_sessions',
        filter: `id=eq.${sessionId}`,
      }, payload => {
        setSession(mapRow(payload.new as Record<string, unknown>))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [sessionId, fetchSession])

  const startGame = async () => {
    if (!sessionId) return
    await supabase.from('game_sessions')
      .update({
        status: 'in_progress',
        current_question_index: 0,
        started_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
  }

  const nextQuestion = async (currentIndex: number) => {
    if (!sessionId) return
    await supabase.from('game_sessions')
      .update({ current_question_index: currentIndex + 1 })
      .eq('id', sessionId)
  }

  const endGame = async () => {
    if (!sessionId) return
    await supabase.from('game_sessions')
      .update({ status: 'finished' })
      .eq('id', sessionId)
  }

  return { session, loading, startGame, nextQuestion, endGame, refetch: fetchSession }
}
