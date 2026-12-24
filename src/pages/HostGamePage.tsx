import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Square } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { useGameSession } from '../hooks/useGameSession'
import { usePlayers } from '../hooks/usePlayers'
import { useQuestions } from '../hooks/useQuestions'
import { getCorrectDisplay } from '../utils/gameUtils'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import MathText from '../components/ui/MathText'

const TYPE_LABELS: Record<string, string> = {
  multiple_choice: '객관식', multi_select: '다지선다',
  short_answer: '주관식', ox: 'OX', ordering: '순서 배열',
}

const CHOICE_COLORS = ['bg-red-500', 'bg-blue-500', 'bg-yellow-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500']

export default function HostGamePage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { session, nextQuestion, endGame } = useGameSession(sessionId!)
  const { players } = usePlayers(sessionId!)
  const [showAnswer, setShowAnswer] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const [confirmEndOpen, setConfirmEndOpen] = useState(false)
  const [ending, setEnding] = useState(false)

  const questionSetId = session?.questionSetId ?? ''
  const { questions } = useQuestions(questionSetId, { useCache: true })

  const qIdx      = session?.currentQuestionIndex ?? 0
  const question  = questions[qIdx]
  const isLast    = qIdx >= questions.length - 1

  // 문제 바뀌면 정답 숨기기
  useEffect(() => { setShowAnswer(false) }, [qIdx])

  // 게임 종료 감지
  useEffect(() => {
    if (session?.status === 'finished') navigate(`/result/${sessionId}`)
  }, [session?.status, sessionId, navigate])

  // 선택지별 답변 수 집계
  const answerCounts: Record<string, number> = {}
  const totalAnswered = players.filter(p => p.answers[question?.id ?? '']).length

  if (question) {
    question.choices.forEach(c => { answerCounts[c.id] = 0 })
    players.forEach(p => {
      const ans = p.answers[question.id]
      if (typeof ans === 'string') answerCounts[ans] = (answerCounts[ans] ?? 0) + 1
      if (Array.isArray(ans)) ans.forEach(a => { answerCounts[a] = (answerCounts[a] ?? 0) + 1 })
    })
  }

  const handleNext = async () => {
    setAdvancing(true)
    setShowAnswer(false)
    if (isLast) {
      await endGame()
      navigate(`/result/${sessionId}`)
    } else {
      await nextQuestion(qIdx)
    }
    setAdvancing(false)
  }

  const handleForceEnd = async () => {
    if (ending) return
    setEnding(true)
    try {
      await endGame()
      navigate(`/result/${sessionId}`)
    } finally {
      setEnding(false)
      setConfirmEndOpen(false)
    }
  }

  if (!session || questions.length === 0 || !question) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-slate-500">불러오는 중...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 헤더 */}
      <header className="border-b border-slate-200 bg-white px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* <Trophy className="w-5 h-5 text-amber-400" /> */}
          <span className="text-sm font-semibold text-slate-700">
            {qIdx + 1} / {questions.length}문제
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200`}>
            {TYPE_LABELS[question.type]}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-600 text-sm">
            답변 완료: <span className="text-slate-900 font-bold">{totalAnswered}</span> / {players.length}명
          </span>
          <Button size="sm" variant="secondary" onClick={() => setShowAnswer(v => !v)}>
            {showAnswer ? '정답 숨기기' : '정답 공개'}
          </Button>
          <Button size="sm" onClick={handleNext} disabled={advancing || ending} className="flex items-center gap-1.5">
            {isLast
              ? <><Square className="w-3.5 h-3.5" /> 게임 종료</>
              : <><ChevronRight className="w-4 h-4" /> 다음 문제</>}
          </Button>
          {!isLast && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirmEndOpen(true)}
              disabled={advancing || ending}
              className="flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              강제 종료
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 max-w-6xl mx-auto w-full">
        {/* 왼쪽: 문제 + 정답 */}
        <div className="space-y-4">
          {/* 문제 이미지 */}
          {question.imageUrl && (
            <img src={question.imageUrl} alt="" className="w-full max-h-48 object-contain rounded-xl border border-slate-700" />
          )}
          {/* 문제 내용 */}
          <div className="bg-white rounded-xl p-6 border-[1.7px] border-black shadow-[2px_2px_0_#000000]">
            <p className="text-black text-xl leading-relaxed">
              <MathText text={question.content} />
            </p>
          </div>

          {/* 정답 공개 */}
          {showAnswer && (
            <div className="bg-green-50 border border-green-400 rounded-xl p-4">
              <p className="text-xs text-green-700 font-semibold mb-1">정답</p>
              <p className="text-black text-lg font-bold">
                <MathText text={getCorrectDisplay(question)} />
              </p>
            </div>
          )}
        </div>

        {/* 오른쪽: 답변 현황 */}
        <div className="space-y-3">
          <p className="text-slate-600 text-sm font-semibold">답변 현황</p>
          {question.choices.length > 0 ? (
            question.choices.map((choice, i) => {
              const count = answerCounts[choice.id] ?? 0
              const pct   = players.length > 0 ? Math.round((count / players.length) * 100) : 0
              return (
                <div key={choice.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className={`${showAnswer && choice.isCorrect ? 'text-green-600 font-bold' : 'text-slate-900'}`}>
                      <MathText text={choice.text} />
                      {showAnswer && choice.isCorrect && ' ✓'}
                    </span>
                    <span className="text-slate-500">{count}명 ({pct}%)</span>
                  </div>
                  <div className="h-8 bg-slate-200 rounded-lg overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-lg flex items-center px-3 ${CHOICE_COLORS[i % CHOICE_COLORS.length]}`}
                      style={{ width: `${pct}%`, minWidth: pct > 0 ? '2rem' : '0' }}
                    />
                  </div>
                </div>
              )
            })
          ) : (
            <div className="bg-slate-100 rounded-xl p-4 text-slate-600 text-sm border border-slate-200">
              주관식 답변 {totalAnswered}명 제출 완료
            </div>
          )}

          {/* 순위 미리보기 */}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-slate-600 text-sm font-semibold mb-2">현재 순위 TOP 5</p>
            <div className="space-y-1">
              {[...players].sort((a, b) => b.score - a.score).slice(0, 5).map((p, i) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">
                    <span className="text-amber-600 font-bold w-5 inline-block">{i + 1}.</span>
                    {p.nickname}
                  </span>
                  <span className="text-slate-900 font-bold">{p.score.toLocaleString()}점</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* 강제 종료 확인 모달 */}
      {confirmEndOpen && (
        <Modal title="게임 강제 종료" onClose={() => !ending && setConfirmEndOpen(false)} size="md">
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              정말로 게임을 강제 종료하시겠습니까?<br />
              현재까지의 점수로 최종 순위가 집계되고 모든 참가자가 결과 화면으로 이동합니다.
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmEndOpen(false)}
                disabled={ending}
                className="border-[1.5px] border-black text-black hover:bg-slate-100 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
              >
                취소
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleForceEnd}
                disabled={ending}
                className="border-[1.5px] border-black shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
              >
                {ending ? '종료 중...' : '강제 종료'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
