import { useCallback, useEffect, useState } from 'react'
import { getPlayers, subscribePlayers } from '../lib/firebase'
import type { Player } from '../types'

/** 특정 세션의 플레이어 목록을 실시간 구독(Firebase RTDB)하는 훅 */
export function usePlayers(sessionId: string | null) {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPlayers = useCallback(async () => {
    if (!sessionId) return
    const list = await getPlayers(sessionId)
    setPlayers(list)
    setLoading(false)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    const unsubscribe = subscribePlayers(sessionId, list => {
      setPlayers(list)
      setLoading(false)
    })
    return () => { unsubscribe() }
  }, [sessionId])

  return { players, loading, refetch: fetchPlayers }
}
