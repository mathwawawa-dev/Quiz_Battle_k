import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { QuestionSet } from '../types'

function mapRow(row: Record<string, unknown>): QuestionSet {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }
}

export function useQuestionSets() {
  const [sets, setSets] = useState<QuestionSet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { fetchSets() }, [])

  async function fetchSets() {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('question_sets')
      .select('*')
      .order('updated_at', { ascending: false })
    if (error) { setError(error.message); setLoading(false); return }
    setSets((data || []).map(mapRow))
    setLoading(false)
  }

  async function createSet(title: string, description?: string): Promise<QuestionSet | null> {
    const { data, error } = await supabase
      .from('question_sets')
      .insert({ title, description })
      .select()
      .single()
    if (error || !data) return null
    const newSet = mapRow(data)
    setSets(prev => [newSet, ...prev])
    return newSet
  }

  async function updateSet(id: string, title: string, description?: string): Promise<boolean> {
    const { error } = await supabase
      .from('question_sets')
      .update({ title, description, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) return false
    setSets(prev => prev.map(s => s.id === id ? { ...s, title, description } : s))
    return true
  }

  async function deleteSet(id: string): Promise<boolean> {
    const { error } = await supabase.from('question_sets').delete().eq('id', id)
    if (error) return false
    setSets(prev => prev.filter(s => s.id !== id))
    return true
  }

  return { sets, loading, error, createSet, updateSet, deleteSet, refetch: fetchSets }
}
