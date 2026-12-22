import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Question, NewQuestion } from '../types'

function mapRow(row: Record<string, unknown>): Question {
  return {
    id: row.id as string,
    questionSetId: row.question_set_id as string,
    type: row.type as Question['type'],
    content: row.content as string,
    imageUrl: row.image_url as string | undefined,
    choices: (row.choices as Question['choices']) || [],
    correctAnswer: row.correct_answer as string | undefined,
    timeLimit: row.time_limit as number,
    points: row.points as number,
    orderIndex: row.order_index as number,
  }
}

export function useQuestions(questionSetId: string) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)

  const fetchQuestions = useCallback(async () => {
    if (!questionSetId) return
    setLoading(true)
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('question_set_id', questionSetId)
      .order('order_index', { ascending: true })
    setQuestions((data || []).map(mapRow))
    setLoading(false)
  }, [questionSetId])

  useEffect(() => { fetchQuestions() }, [fetchQuestions])

  async function addQuestion(q: NewQuestion): Promise<boolean> {
    const { data, error } = await supabase
      .from('questions')
      .insert({
        question_set_id: questionSetId,
        type: q.type,
        content: q.content,
        image_url: q.imageUrl || null,
        choices: q.choices,
        correct_answer: q.correctAnswer || null,
        time_limit: q.timeLimit,
        points: q.points,
        order_index: questions.length,
      })
      .select()
      .single()
    if (error || !data) return false
    setQuestions(prev => [...prev, mapRow(data)])
    return true
  }

  async function updateQuestion(id: string, q: NewQuestion): Promise<boolean> {
    const { data, error } = await supabase
      .from('questions')
      .update({
        type: q.type,
        content: q.content,
        image_url: q.imageUrl || null,
        choices: q.choices,
        correct_answer: q.correctAnswer || null,
        time_limit: q.timeLimit,
        points: q.points,
      })
      .eq('id', id)
      .select()
      .single()
    if (error || !data) return false
    setQuestions(prev => prev.map(item => item.id === id ? mapRow(data) : item))
    return true
  }

  async function deleteQuestion(id: string): Promise<boolean> {
    const { error } = await supabase.from('questions').delete().eq('id', id)
    if (error) return false
    setQuestions(prev => prev.filter(q => q.id !== id))
    return true
  }

  /** 여러 문제를 한 번에 저장 (엑셀 업로드용) */
  async function bulkAddQuestions(newQuestions: NewQuestion[]): Promise<void> {
    const startIndex = questions.length
    const rows = newQuestions.map((q, i) => ({
      question_set_id: questionSetId,
      type: q.type,
      content: q.content,
      image_url: q.imageUrl || null,
      choices: q.choices,
      correct_answer: q.correctAnswer || null,
      time_limit: q.timeLimit,
      points: q.points,
      order_index: startIndex + i,
    }))
    const { data, error } = await supabase.from('questions').insert(rows).select()
    if (!error && data) {
      setQuestions(prev => [...prev, ...data.map(mapRow)])
    }
  }

  return { questions, loading, addQuestion, updateQuestion, deleteQuestion, bulkAddQuestions, refetch: fetchQuestions }
}
