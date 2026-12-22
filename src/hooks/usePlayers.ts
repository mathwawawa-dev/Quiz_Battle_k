import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Player } from '../types'

function mapRow(row: Record<string, unknown>): Player {
  return {
    id: row.id as string,
    sessionId: row.session_id as string,
    nickname: row.nickname as string,
    score: row.score as number,
    gold: row.gold as number,
    answers: (row.answers as Record<string, string | string[]>) ?? {},
    joinedAt: row.joined_at as string,
  }
}

/** 특정 세션의 플레이어 목록을 실시간으로 구독하는 훅 */
export function usePlayers(sessionId: string | null) {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPlayers = useCallback(async () => {
    if (!sessionId) return
    const { data } = await supabase
      .from('players')
      .select('*')
      .eq('session_id', sessionId)
      .order('score', { ascending: false })
    if (data) setPlayers(data.map(mapRow))
    setLoading(false)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    fetchPlayers()

    const channel = supabase
      .channel(`players-${sessionId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `session_id=eq.${sessionId}`,
      }, () => { fetchPlayers() })   // 변경 시 전체 재조회 (순위 재정렬 포함)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [sessionId, fetchPlayers])

  return { players, loading, refetch: fetchPlayers }
}
