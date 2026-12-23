import { useEffect, useState } from 'react'
import { nanoid } from 'nanoid'
import {
  listSetsFromDrive,
  getSetFromDrive,
  saveSetToDrive,
  deleteSetFromDrive,
} from '../lib/gas'
import type { QuestionSet } from '../types'

const SETS_CACHE_KEY = 'qbk_question_sets_cache_v1'

function readSetsCache(): QuestionSet[] | null {
  try {
    const raw = sessionStorage.getItem(SETS_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as QuestionSet[]) : null
  } catch {
    return null
  }
}

function writeSetsCache(sets: QuestionSet[]) {
  try {
    sessionStorage.setItem(SETS_CACHE_KEY, JSON.stringify(sets))
  } catch {
    // sessionStorage 용량 초과/차단 시 무시
  }
}

/** 편집기에서 문제 저장 시 /sets 캐시의 문항 수·수정일을 즉시 동기화 */
export function patchCachedQuestionSetMeta(
  id: string,
  patch: Partial<Pick<QuestionSet, 'questionCount' | 'updatedAt' | 'title' | 'description'>>
) {
  const cached = readSetsCache()
  if (!cached) return
  writeSetsCache(cached.map(s => (s.id === id ? { ...s, ...patch } : s)))
}

export function useQuestionSets() {
  const [sets, setSets] = useState<QuestionSet[]>(() => readSetsCache() ?? [])
  const [loading, setLoading] = useState(() => readSetsCache() === null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (readSetsCache() === null) {
      fetchSets()
    }
  }, [])

  async function fetchSets() {
    setLoading(true)
    setError(null)
    try {
      const data = await listSetsFromDrive()
      const mapped = data.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description || undefined,
        questionCount: s.questionCount ?? 0,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      }))
      setSets(mapped)
      writeSetsCache(mapped)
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
      setSets(prev => {
        const next = [newSet, ...prev]
        writeSetsCache(next)
        return next
      })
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
      setSets(prev => {
        const next = prev.map(s => s.id === id
          ? { ...s, title, description, updatedAt: saved.updatedAt }
          : s)
        writeSetsCache(next)
        return next
      })
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트 수정에 실패했습니다.')
      return false
    }
  }

  async function deleteSet(id: string): Promise<boolean> {
    try {
      await deleteSetFromDrive(id)
      setSets(prev => {
        const next = prev.filter(s => s.id !== id)
        writeSetsCache(next)
        return next
      })
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 세트 삭제에 실패했습니다.')
      return false
    }
  }

  return { sets, loading, error, createSet, updateSet, deleteSet, refetch: fetchSets }
}
