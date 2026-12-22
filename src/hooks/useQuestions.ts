import { useCallback, useEffect, useState } from 'react'
import { nanoid } from 'nanoid'
import { getSetFromDrive, saveSetToDrive, type DriveSetData } from '../lib/gas'
import type { Question, NewQuestion } from '../types'

export function useQuestions(questionSetId: string) {
  const [setMeta, setSetMeta] = useState<Omit<DriveSetData, 'questions'> | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchQuestions = useCallback(async () => {
    if (!questionSetId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await getSetFromDrive(questionSetId)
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
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제를 불러오지 못했습니다.')
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }, [questionSetId])

  useEffect(() => { fetchQuestions() }, [fetchQuestions])

  const persistQuestions = useCallback(async (nextQuestions: Question[]): Promise<boolean> => {
    if (!questionSetId) return false
    try {
      const base = setMeta ?? {
        id: questionSetId,
        title: '문제 세트',
        description: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      const normalized = nextQuestions.map((q, idx) => ({ ...q, orderIndex: idx }))
      const saved = await saveSetToDrive({
        ...base,
        questions: normalized,
      })
      setSetMeta({ ...base, updatedAt: saved.updatedAt })
      setQuestions(normalized)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : '문제 저장에 실패했습니다.')
      return false
    }
  }, [questionSetId, setMeta])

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
    return persistQuestions([...questions, newItem])
  }

  async function updateQuestion(id: string, q: NewQuestion): Promise<boolean> {
    const next = questions.map(item =>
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
    return persistQuestions(next)
  }

  async function deleteQuestion(id: string): Promise<boolean> {
    return persistQuestions(questions.filter(q => q.id !== id))
  }

  /** 여러 문제를 한 번에 저장 (엑셀 업로드용) */
  async function bulkAddQuestions(newQuestions: NewQuestion[]): Promise<void> {
    const startIndex = questions.length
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
    await persistQuestions([...questions, ...appended])
  }

  return {
    questions,
    setTitle: setMeta?.title ?? '',
    loading,
    error,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    bulkAddQuestions,
    refetch: fetchQuestions,
  }
}
