import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trophy, Clock, Volume2, VolumeX } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useGameSession } from '../hooks/useGameSession'
import { useQuestions } from '../hooks/useQuestions'
import { checkAnswer, SS, getSavedPlayerSession } from '../utils/gameUtils'
import { playCorrectSound, playWrongSound, isSoundMuted, toggleSoundMute } from '../utils/soundEffects'
import MathText from '../components/ui/MathText'
import type { Question } from '../types'

// 버튼 색상 (선택지 순서별)
const CHOICE_COLORS = [
  'bg-red-500 hover:bg-red-400',
  'bg-blue-500 hover:bg-blue-400',
  'bg-yellow-500 hover:bg-yellow-400',
  'bg-green-500 hover:bg-green-400',
  'bg-purple-500 hover:bg-purple-400',
  'bg-pink-500 hover:bg-pink-400',
]
const CORRECT_COLOR  = 'bg-green-500'
const WRONG_COLOR    = 'bg-slate-700'
const OX_LABELS      = ['O', 'X']

type FeedbackState = 'correct' | 'wrong' | null

export default function PlayerGamePage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [activePlayerId, setActivePlayerId] = useState<string>(() => {
    const direct = sessionStorage.getItem(SS.PLAYER_ID)
    if (direct) return direct
    const saved = getSavedPlayerSession()
    if (saved && saved.sessionId === sessionId) return saved.playerId
    return ''
  })

  const [activeNickname, setActiveNickname] = useState<string>(() => {
    const direct = sessionStorage.getItem(SS.NICKNAME)
    if (direct) return direct
    const saved = getSavedPlayerSession()
    if (saved && saved.sessionId === sessionId) return saved.nickname
    return ''
  })

  const { session } = useGameSession(sessionId ?? null)
  const questionSetId = session?.questionSetId ?? ''
  const { questions } = useQuestions(questionSetId)

  // 현재 문제
  const qIdx     = session?.currentQuestionIndex ?? 0
  const question: Question | undefined = questions[qIdx]

  // 답변 상태
  const [selected, setSelected]     = useState<string[]>([])   // 선택한 선택지 ID 또는 텍스트
  const [textAnswer, setTextAnswer] = useState('')
  const [submitted, setSubmitted]   = useState(false)
  const [feedback, setFeedback]     = useState<FeedbackState>(null)

  // 타이머
  const [timeLeft, setTimeLeft]     = useState(30)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 사운드 상태
  const [soundMuted, setSoundMuted] = useState(isSoundMuted())
  const handleToggleMute = () => {
    setSoundMuted(toggleSoundMute())
  }

  // 세션/플레이어 ID 없으면 저장소 복원 시도 후 실패 시 참여 페이지로 이동
  useEffect(() => {
    if (!activePlayerId) {
      const saved = getSavedPlayerSession()
      if (saved && saved.sessionId === sessionId) {
        setActivePlayerId(saved.playerId)
        setActiveNickname(saved.nickname)
      } else {
        navigate('/play', { replace: true })
      }
    }
  }, [activePlayerId, sessionId, navigate])

  // 문제가 바뀌거나 초기 진입 시 기존 제출 답변 확인 및 복원
  useEffect(() => {
    if (!question || !activePlayerId) return

    let isMounted = true

    const checkExistingAnswer = async () => {
      const { data: player } = await supabase
        .from('players')
        .select('answers')
        .eq('id', activePlayerId)
        .maybeSingle()

      if (!isMounted) return

      const answers = (player?.answers as Record<string, string | string[]>) ?? {}
      const existingAnswer = answers[question.id]

      if (existingAnswer !== undefined && existingAnswer !== null) {
        // 이미 제출된 답안 복원
        setSubmitted(true)
        if (question.type === 'multi_select') {
          setSelected(Array.isArray(existingAnswer) ? existingAnswer : [String(existingAnswer)])
        } else if (question.type === 'short_answer') {
          setTextAnswer(String(existingAnswer))
        } else {
          setSelected([String(existingAnswer)])
        }

        const isCorrect = checkAnswer(question, existingAnswer)
        setFeedback(isCorrect ? 'correct' : 'wrong')
        setTimeLeft(0)
      } else {
        // 새 문제 상태 초기화
        setSelected([])
        setTextAnswer('')
        setSubmitted(false)
        setFeedback(null)
        setTimeLeft(question.timeLimit ?? 30)
      }
    }

    checkExistingAnswer()

    return () => {
      isMounted = false
    }
  }, [qIdx, question, activePlayerId])

  // 타이머 카운트다운
  useEffect(() => {
    if (submitted || !question) return
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!)
          handleSubmit(true)  // 시간 초과 시 자동 제출
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, qIdx, question])

  // 게임 종료 감지
  useEffect(() => {
    if (session?.status === 'finished') navigate(`/result/${sessionId}`, { replace: true })
  }, [session?.status, sessionId, navigate])

  const handleSubmit = useCallback(async (timeout = false) => {
    if (submitted || !question || !activePlayerId) return
    if (timerRef.current) clearInterval(timerRef.current)
    setSubmitted(true)

    // 답변 값 결정
    let answer: string | string[]
    if (question.type === 'multi_select') {
      answer = selected
    } else if (question.type === 'short_answer') {
      answer = textAnswer.trim()
    } else {
      answer = selected[0] ?? ''
    }

    // 정답 판별 및 점수 계산
    const isCorrect = !timeout && checkAnswer(question, answer)
    const earnedPoints = isCorrect ? question.points : 0

    if (isCorrect) {
      playCorrectSound()
    } else {
      playWrongSound()
    }

    setFeedback(isCorrect ? 'correct' : 'wrong')

    // DB 업데이트: answers 병합, score/gold 누적
    const { data: current } = await supabase
      .from('players')
      .select('score, gold, answers')
      .eq('id', activePlayerId)
      .single()

    if (current) {
      const newAnswers = { ...(current.answers as object), [question.id]: answer }
      await supabase.from('players').update({
        answers: newAnswers,
        score: (current.score as number) + earnedPoints,
        gold:  (current.gold  as number) + earnedPoints,
      }).eq('id', activePlayerId)
    }
  }, [submitted, question, activePlayerId, selected, textAnswer])

  // 선택지 선택 토글 (다지선다)
  const toggleChoice = (id: string) => {
    if (submitted) return
    if (question?.type === 'multi_select') {
      setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    } else {
      setSelected([id])
    }
  }

  // 로딩 중
  if (!session || !question) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="flex justify-center gap-1">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
          <p className="text-slate-400">불러오는 중...</p>
        </div>
      </div>
    )
  }

  const timePct = Math.round((timeLeft / (question.timeLimit || 30)) * 100)
  const timerColor = timeLeft > 10 ? 'bg-green-500' : timeLeft > 5 ? 'bg-yellow-500' : 'bg-red-500'

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* 상단 바 */}
      <header className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          <span className="text-sm font-bold text-white">{activeNickname}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* 음소거 버튼 */}
          <button
            type="button"
            onClick={handleToggleMute}
            className="p-1.5 rounded-lg bg-slate-700 border border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title={soundMuted ? '음소거 해제' : '음소거'}
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-green-400" />
            )}
          </button>

          <div className="flex items-center gap-1.5 text-slate-300 text-sm bg-slate-900/60 px-2.5 py-1 rounded-lg">
            <Clock className="w-4 h-4" />
            <span className={`font-black text-lg ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
              {timeLeft}
            </span>
          </div>

          <span className="text-slate-500 text-sm hidden sm:inline">{qIdx + 1} / {questions.length}</span>
        </div>
      </header>

      {/* 타이머 바 */}
      <div className="h-1.5 bg-slate-700">
        <div
          className={`h-full transition-all duration-1000 ${timerColor}`}
          style={{ width: `${timePct}%` }}
        />
      </div>

      <main className="flex-1 flex flex-col p-4 gap-4 max-w-lg mx-auto w-full">
        {/* 문제 이미지 */}
        {question.imageUrl && (
          <img
            src={question.imageUrl}
            alt=""
            className="w-full max-h-40 object-contain rounded-xl border border-slate-700"
          />
        )}

        {/* 문제 내용 */}
        <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700">
          <p className="text-white text-lg leading-relaxed text-center">
            <MathText text={question.content} />
          </p>
        </div>

        {/* 선택지 / 입력창 */}
        {question.type === 'short_answer' ? (
          <div className="space-y-3">
            <input
              type="text"
              value={textAnswer}
              onChange={e => setTextAnswer(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !submitted && handleSubmit()}
              disabled={submitted}
              placeholder="정답을 입력하세요"
              className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white
                text-center text-lg focus:outline-none focus:border-amber-400 disabled:opacity-60"
            />
            {!submitted && (
              <button
                onClick={() => handleSubmit()}
                disabled={!textAnswer.trim()}
                className="w-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-500
                  text-slate-900 font-black py-4 rounded-2xl text-lg transition-colors cursor-pointer"
              >
                제출
              </button>
            )}
          </div>
        ) : (
          <div className={`grid gap-3 ${question.type === 'ox' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {question.choices.map((choice, i) => {
              const isSelected = selected.includes(choice.id)
              let colorClass = CHOICE_COLORS[i % CHOICE_COLORS.length]

              if (submitted && feedback !== null) {
                colorClass = choice.isCorrect ? CORRECT_COLOR : (isSelected ? WRONG_COLOR : WRONG_COLOR)
              } else if (isSelected) {
                colorClass = CHOICE_COLORS[i % CHOICE_COLORS.length] + ' ring-4 ring-white/40'
              }

              return (
                <button
                  key={choice.id}
                  onClick={() => toggleChoice(choice.id)}
                  disabled={submitted}
                  className={`${colorClass} text-white font-bold py-4 px-5 rounded-2xl text-left
                    transition-all duration-150 disabled:cursor-not-allowed cursor-pointer
                    flex items-center gap-3`}
                >
                  {question.type === 'ox' ? (
                    <span className="text-3xl w-full text-center font-black">{OX_LABELS[i]}</span>
                  ) : (
                    <>
                      <span className="bg-black/20 rounded-lg w-7 h-7 flex items-center justify-center shrink-0 text-sm">
                        {i + 1}
                      </span>
                      <span className="leading-snug"><MathText text={choice.text} /></span>
                    </>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* 다지선다 제출 버튼 */}
        {question.type === 'multi_select' && !submitted && (
          <button
            onClick={() => handleSubmit()}
            disabled={selected.length === 0}
            className="w-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-500
              text-slate-900 font-black py-4 rounded-2xl text-lg transition-colors cursor-pointer"
          >
            선택 완료 ({selected.length}개 선택)
          </button>
        )}

        {/* 피드백 오버레이 */}
        {feedback && (
          <div className={`rounded-2xl p-5 text-center border-2 ${
            feedback === 'correct'
              ? 'bg-green-500/10 border-green-500/50 text-green-400'
              : 'bg-red-500/10 border-red-500/50 text-red-400'
          }`}>
            <p className="text-4xl mb-1">{feedback === 'correct' ? '🎉' : '😢'}</p>
            <p className="text-xl font-black">
              {feedback === 'correct' ? `정답! +${question.points}점` : '오답'}
            </p>
            <p className="text-sm mt-1 opacity-75">선생님이 다음 문제로 넘어갈 때까지 기다려주세요.</p>
          </div>
        )}

        {submitted && !feedback && (
          <div className="rounded-2xl p-5 text-center bg-slate-800 border border-slate-700">
            <p className="text-slate-400">답변이 제출되었습니다. 기다려주세요...</p>
          </div>
        )}
      </main>
    </div>
  )
}
