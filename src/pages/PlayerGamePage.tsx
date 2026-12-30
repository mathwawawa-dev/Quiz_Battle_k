import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Volume2, VolumeX } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { getPlayer, submitPlayerAnswer } from '../lib/firebase'
import { useGameSession } from '../hooks/useGameSession'
import { useQuestions } from '../hooks/useQuestions'
import { usePreventGameExit } from '../hooks/usePreventGameExit'
import { useTabLeavePenalty } from '../hooks/useTabLeavePenalty'
import TabPenaltyOverlay from '../components/game/TabPenaltyOverlay'
import { checkAnswer, SS, getSavedPlayerSession, shouldUseTwoColumnChoices } from '../utils/gameUtils'
import { playCorrectSound, playWrongSound, isSoundMuted, toggleSoundMute } from '../utils/soundEffects'
import MathText from '../components/ui/MathText'
import type { Question } from '../types'

// 선택지 색상 (눈이 편안한 연한 파스텔 톤 + 검정 테두리)
const CHOICE_COLORS = [
  'bg-red-50 hover:bg-red-200 border-black',
  'bg-blue-50 hover:bg-blue-200 border-black',
  'bg-amber-50 hover:bg-amber-200 border-black',
  'bg-green-50 hover:bg-green-200 border-black',
  'bg-purple-50 hover:bg-purple-200 border-black',
  'bg-pink-50 hover:bg-pink-200 border-black',
]
const CHOICE_SELECTED_COLORS = [
  'bg-red-200 border-black',
  'bg-blue-200 border-black',
  'bg-amber-200 border-black',
  'bg-green-200 border-black',
  'bg-purple-200 border-black',
  'bg-pink-200 border-black',
]
const OX_LABELS = ['O', 'X']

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
  usePreventGameExit(session?.status === 'in_progress')
  const tabPenaltySec = useTabLeavePenalty(
    session?.status === 'in_progress' && session.tabLeavePenalty !== false,
    10
  )
  const questionSetId = session?.questionSetId ?? ''
  const { questions } = useQuestions(questionSetId, { useCache: true })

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
      if (!sessionId) return
      const player = await getPlayer(sessionId, activePlayerId)

      if (!isMounted) return

      const answers = player?.answers ?? {}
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

    // DB 업데이트: answers 병합, score/gold 원자적 누적
    if (sessionId) {
      await submitPlayerAnswer(sessionId, activePlayerId, question.id, answer, earnedPoints)
    }
  }, [submitted, question, activePlayerId, sessionId, selected, textAnswer])

  // 단일 선택(객관식/OX): 클릭 즉시 자동 제출
  const handleSelectAndSubmit = async (id: string) => {
    if (submitted || !question || !activePlayerId) return
    if (timerRef.current) clearInterval(timerRef.current)
    setSelected([id])
    setSubmitted(true)

    const isCorrect = checkAnswer(question, id)
    const earnedPoints = isCorrect ? question.points : 0

    if (isCorrect) {
      playCorrectSound()
    } else {
      playWrongSound()
    }

    setFeedback(isCorrect ? 'correct' : 'wrong')

    if (sessionId) {
      await submitPlayerAnswer(sessionId, activePlayerId, question.id, id, earnedPoints)
    }
  }

  // 선택지 선택 토글 (다지선다 전용)
  const toggleChoice = (id: string) => {
    if (submitted) return
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  // 로딩 중
  if (!session || !question) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="flex justify-center gap-1">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
          <p className="text-slate-500">불러오는 중...</p>
        </div>
      </div>
    )
  }

  const timePct = Math.min(100, Math.max(0, Math.round((timeLeft / (question.timeLimit || 30)) * 100)))
  const timerColor = timeLeft > 10 ? 'bg-green-500' : timeLeft > 5 ? 'bg-yellow-500' : 'bg-red-500'

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-x-hidden">
      <TabPenaltyOverlay remainingSec={tabPenaltySec} />
      {/* 상단 바 */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* <Trophy className="w-5 h-5 text-amber-400" /> */}
          <span className="text-sm font-bold text-slate-900">{activeNickname}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* 음소거 버튼 */}
          <button
            type="button"
            onClick={handleToggleMute}
            className="p-1.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-600 hover:text-black transition-colors cursor-pointer"
            title={soundMuted ? '음소거 해제' : '음소거'}
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-red-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-green-600" />
            )}
          </button>

          <div className="flex items-center gap-1.5 text-slate-700 text-sm bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
            <Clock className="w-4 h-4" />
            <span className={`font-black text-lg ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-slate-900'}`}>
              {timeLeft}
            </span>
          </div>

          <span className="text-slate-500 text-sm hidden sm:inline">{qIdx + 1} / {questions.length}</span>
        </div>
      </header>

      {/* 타이머 바 */}
      <div className="h-1.5 bg-slate-200 overflow-hidden">
        <div
          className={`h-full transition-all duration-1000 ${timerColor}`}
          style={{ width: `${timePct}%` }}
        />
      </div>

      <main className="flex-1 flex flex-col p-4 pt-6 gap-4 max-w-[614px] mx-auto w-full justify-start">
        {/* 문제 이미지 */}
        {question.imageUrl && (
          <img
            src={question.imageUrl}
            alt=""
            className="w-full max-h-40 object-contain rounded-xl border border-slate-300 bg-white"
          />
        )}

        {/* 문제 내용 */}
        <div className="bg-white rounded-xl p-5 border-[2.2px] border-black">
          <p className="text-black text-lg leading-relaxed text-center font-medium">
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
              onKeyDown={e => {
                if (e.key === 'Enter' && !submitted && textAnswer.trim()) {
                  handleSubmit()
                }
              }}
              disabled={submitted}
              autoFocus
              placeholder="정답을 입력하세요"
              className="w-full bg-white border-[1.7px] border-black rounded-xl px-4 py-3 text-black
                text-center text-lg placeholder-slate-400 focus:outline-none focus:border-black disabled:opacity-60"
            />
            {!submitted && (
              <button
                onClick={() => handleSubmit()}
                disabled={!textAnswer.trim()}
                className="w-full bg-amber-300 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-500 disabled:border-slate-300
                  text-black font-bold py-4 rounded-xl text-lg border-[1.7px] border-black transition-colors cursor-pointer"
              >
                제출
              </button>
            )}
          </div>
        ) : (
          <div className={`grid gap-3 ${question.type === 'ox' || shouldUseTwoColumnChoices(question.choices) ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {question.choices.map((choice, i) => {
              const isSelected = selected.includes(choice.id)
              const isMultiActive = !submitted && isSelected && question.type === 'multi_select'
              const showCheck = isSelected && question.type !== 'ox'
              const revealAnswer = feedback === 'correct' || Boolean(session?.showCorrectAnswer)
              let colorClass = CHOICE_COLORS[i % CHOICE_COLORS.length]
              let shadowClass = 'shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none'

              if (submitted && feedback !== null) {
                if (revealAnswer) {
                  colorClass = choice.isCorrect ? 'bg-green-200 border-black' : 'bg-slate-100 border-slate-300 opacity-60'
                } else {
                  colorClass = isSelected ? 'bg-red-100 border-black' : 'bg-slate-100 border-slate-300 opacity-60'
                }
                shadowClass = ''
              } else if (isMultiActive) {
                colorClass = CHOICE_SELECTED_COLORS[i % CHOICE_SELECTED_COLORS.length]
                shadowClass = 'shadow-none translate-x-[1.5px] translate-y-[1.5px]'
              } else if (isSelected) {
                colorClass += ' ring-2 ring-black'
              }

              const handleClick = question.type === 'multi_select'
                ? () => toggleChoice(choice.id)
                : () => handleSelectAndSubmit(choice.id)

              return (
                <button
                  key={choice.id}
                  onClick={handleClick}
                  disabled={submitted}
                  className={`${colorClass} border-[1.7px] text-black font-semibold py-4 px-5 rounded-xl text-left
                    transition-all disabled:cursor-not-allowed cursor-pointer
                    flex items-center gap-3 ${shadowClass}`}
                >
                  {question.type === 'ox' ? (
                    <span className="text-3xl w-full text-center font-black">{OX_LABELS[i]}</span>
                  ) : (
                    <>
                      <span className={`rounded-lg w-7 h-7 flex items-center justify-center shrink-0 text-sm font-bold ${showCheck ? 'bg-black text-white' : 'bg-black/10 text-black'}`}>
                        {showCheck ? '✓' : i + 1}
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
            className="w-full bg-amber-300 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-500 disabled:border-slate-300
              text-black font-bold py-4 rounded-xl text-lg border-[1.7px] border-black transition-colors cursor-pointer"
          >
            선택 완료 ({selected.length}개 선택)
          </button>
        )}

        {/* 피드백 텍스트 */}
        {feedback && (
          <div className="p-4 text-center space-y-1">
            <p className={`font-black text-2xl ${feedback === 'correct' ? 'text-blue-600' : 'text-red-600'}`}>
              {feedback === 'correct' ? `정답! +${question.points}점` : '오답!'}
            </p>
            <p className="text-sm text-slate-600">선생님이 다음 문제로 넘어갈 때까지 기다려주세요.</p>
          </div>
        )}

        {submitted && !feedback && (
          <div className="rounded-xl p-5 text-center bg-slate-100 border border-slate-300">
            <p className="text-black">답변이 제출되었습니다. 기다려주세요...</p>
          </div>
        )}
      </main>
    </div>
  )
}
