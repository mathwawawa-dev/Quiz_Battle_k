import { useCallback, useEffect, useState } from 'react'
import { nanoid } from 'nanoid'
import { getSetFromDrive, saveSetToDrive, type DriveSetData } from '../lib/gas'
import { patchCachedQuestionSetMeta } from './useQuestionSets'
import type { Question, NewQuestion } from '../types'

const QUESTIONS_CACHE_PREFIX = 'qbk_questions_cache_v1_'
const inFlightSetRequests = new Map<string, Promise<DriveSetData>>()

function readQuestionSetCache(questionSetId: string): DriveSetData | null {
  if (!questionSetId) return null
  try {
    const raw = sessionStorage.getItem(QUESTIONS_CACHE_PREFIX + questionSetId)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DriveSetData
    return Array.isArray(parsed?.questions) && parsed.questions.length > 0 ? parsed : null
  } catch {
    return null
  }
}

function writeQuestionSetCache(questionSetId: string, data: DriveSetData) {
  if (!questionSetId || !Array.isArray(data?.questions) || data.questions.length === 0) return
  try {
    sessionStorage.setItem(QUESTIONS_CACHE_PREFIX + questionSetId, JSON.stringify(data))
  } catch {
    // sessionStorage 용량 초과/차단 시 무시
  }
}

function fetchSetDeduplicated(questionSetId: string): Promise<DriveSetData> {
  const existing = inFlightSetRequests.get(questionSetId)
  if (existing) return existing
  const promise = getSetFromDrive(questionSetId).finally(() => {
    inFlightSetRequests.delete(questionSetId)
  })
  inFlightSetRequests.set(questionSetId, promise)
  return promise
}

/** 대기실에서 게임 시작 전에 문제 세트를 미리 내려받아 sessionStorage에 캐시 */
export async function preloadQuestionSet(questionSetId: string): Promise<void> {
  if (!questionSetId) return
  if (readQuestionSetCache(questionSetId)) return
  try {
    const data = await fetchSetDeduplicated(questionSetId)
    writeQuestionSetCache(questionSetId, data)
  } catch {
    // 사전 로딩 실패 시 게임 진입 시점에 정상 재시도
  }
}

export function useQuestions(questionSetId: string, options?: { useCache?: boolean }) {
  const useCache = Boolean(options?.useCache)
  const [setMeta, setSetMeta] = useState<Omit<DriveSetData, 'questions'> | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const applyDriveData = useCallback((data: DriveSetData) => {
    setSetMeta({
      id: data.id,
      title: data.title,
      description: data.description,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
    const sorted = [...(data.questions || [])].sort(
      (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
    )
    setQuestions(sorted)
    setIsDirty(false)
  }, [])

  const fetchQuestions = useCallback(async () => {
    if (!questionSetId) {
      setLoading(false)
      return
    }
    if (useCache) {
      const cached = readQuestionSetCache(questionSetId)
      if (cached) {
        applyDriveData(cached)
        setError(null)
        setLoading(false)
        return
      }
    }
    setLoading(true)
    setError(null)
    try {
      const data = await fetchSetDeduplicated(questionSetId)
      writeQuestionSetCache(questionSetId, data)
      applyDriveData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제를 불러오지 못했습니다.')
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }, [questionSetId, useCache, applyDriveData])

  useEffect(() => { fetchQuestions() }, [fetchQuestions])

  const saveAll = useCallback(async (): Promise<boolean> => {
    if (!questionSetId) return false
    setSaving(true)
    setError(null)
    try {
      const base = setMeta ?? {
        id: questionSetId,
        title: '문제 세트',
        description: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      const normalized = questions.map((q, idx) => ({ ...q, orderIndex: idx }))
      const saved = await saveSetToDrive({
        ...base,
        questions: normalized,
      })
      const savedData: DriveSetData = {
        ...base,
        updatedAt: saved.updatedAt,
        questions: normalized,
      }
      writeQuestionSetCache(questionSetId, savedData)
      setSetMeta({ ...base, updatedAt: saved.updatedAt })
      setQuestions(normalized)
      patchCachedQuestionSetMeta(questionSetId, {
        questionCount: normalized.length,
        updatedAt: saved.updatedAt,
      })
      setIsDirty(false)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 저장에 실패했습니다.')
      return false
    } finally {
      setSaving(false)
    }
  }, [questionSetId, setMeta, questions])

  async function addQuestion(q: NewQuestion): Promise<boolean> {
    const newItem: Question = {
      id: nanoid(12),
      questionSetId,
      type: q.type,
      content: q.content,
      imageUrl: q.imageUrl || undefined,
      choices: q.choices,
      correctAnswer: q.correctAnswer || undefined,
      timeLimit: q.timeLimit,
      points: q.points,
      orderIndex: questions.length,
    }
    setQuestions(prev => [...prev, newItem])
    setIsDirty(true)
    return true
  }

  async function updateQuestion(id: string, q: NewQuestion): Promise<boolean> {
    setQuestions(prev =>
      prev.map(item =>
        item.id === id
          ? {
              ...item,
              type: q.type,
              content: q.content,
              imageUrl: q.imageUrl || undefined,
              choices: q.choices,
              correctAnswer: q.correctAnswer || undefined,
              timeLimit: q.timeLimit,
              points: q.points,
            }
          : item
      )
    )
    setIsDirty(true)
    return true
  }

  async function deleteQuestion(id: string): Promise<boolean> {
    setQuestions(prev => prev.filter(q => q.id !== id).map((q, idx) => ({ ...q, orderIndex: idx })))
    setIsDirty(true)
    return true
  }

  /** 여러 문제를 한 번에 로컬 목록에 추가 (엑셀 업로드용 — 저장 버튼으로 Drive 일괄 반영) */
  async function bulkAddQuestions(newQuestions: NewQuestion[]): Promise<void> {
    setQuestions(prev => {
      const startIndex = prev.length
      const appended: Question[] = newQuestions.map((q, i) => ({
        id: nanoid(12),
        questionSetId,
        type: q.type,
        content: q.content,
        imageUrl: q.imageUrl || undefined,
        choices: q.choices,
        correctAnswer: q.correctAnswer || undefined,
        timeLimit: q.timeLimit,
        points: q.points,
        orderIndex: startIndex + i,
      }))
      return [...prev, ...appended]
    })
    setIsDirty(true)
  }

  return {
    questions,
    setTitle: setMeta?.title ?? '',
    loading,
    saving,
    isDirty,
    error,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    bulkAddQuestions,
    saveAll,
    refetch: fetchQuestions,
  }
}
