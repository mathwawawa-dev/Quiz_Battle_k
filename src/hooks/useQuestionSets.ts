import { useEffect, useState } from 'react'
import { nanoid } from 'nanoid'
import {
  listSetsFromDrive,
  getSetFromDrive,
  saveSetToDrive,
  deleteSetFromDrive,
} from '../lib/gas'
import type { QuestionSet } from '../types'

export function useQuestionSets() {
  const [sets, setSets] = useState<QuestionSet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { fetchSets() }, [])

  async function fetchSets() {
    setLoading(true)
    setError(null)
    try {
      const data = await listSetsFromDrive()
      setSets(data.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description || undefined,
        questionCount: s.questionCount ?? 0,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })))
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트를 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  async function createSet(title: string, description?: string): Promise<QuestionSet | null> {
    try {
      const now = new Date().toISOString()
      const id = nanoid(12)
      const saved = await saveSetToDrive({
        id,
        title,
        description,
        questions: [],
        createdAt: now,
        updatedAt: now,
      })
      const newSet: QuestionSet = {
        id: saved.id,
        title,
        description,
        questionCount: 0,
        createdAt: now,
        updatedAt: saved.updatedAt,
      }
      setSets(prev => [newSet, ...prev])
      return newSet
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트 생성에 실패했습니다.')
      return null
    }
  }

  async function updateSet(id: string, title: string, description?: string): Promise<boolean> {
    try {
      const existing = await getSetFromDrive(id)
      const saved = await saveSetToDrive({
        ...existing,
        title,
        description,
      })
      setSets(prev => prev.map(s => s.id === id
        ? { ...s, title, description, updatedAt: saved.updatedAt }
        : s))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트 수정에 실패했습니다.')
      return false
    }
  }

  async function deleteSet(id: string): Promise<boolean> {
    try {
      await deleteSetFromDrive(id)
      setSets(prev => prev.filter(s => s.id !== id))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트 삭제에 실패했습니다.')
      return false
    }
  }

  return { sets, loading, error, createSet, updateSet, deleteSet, refetch: fetchSets }
}
