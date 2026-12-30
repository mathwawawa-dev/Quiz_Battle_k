import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogIn, RotateCcw, ArrowRight } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { nanoid } from 'nanoid'
import {
  getGameSession,
  getSessionByPin,
  getPlayer,
  findPlayerByNickname,
  addPlayer,
  subscribeGameSession,
  subscribePlayer,
} from '../lib/firebase'
import { getSavedPlayerSession, savePlayerSession, clearPlayerSession, SS, type SavedPlayerSession } from '../utils/gameUtils'
import { preloadQuestionSet } from '../hooks/useQuestions'
import Button from '../components/ui/Button'
import LobbyMiniActivities from '../components/game/LobbyMiniActivities'

type Step = 'pin' | 'nickname' | 'waiting'

export default function PlayerJoinPage() {
  const navigate = useNavigate()
  const [step, setStep]         = useState<Step>('pin')
  const [pinInput, setPinInput] = useState('')
  const [nickname, setNickname] = useState('')
  const [joinedNickname, setJoinedNickname] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [sessionStatus, setSessionStatus] = useState<string>('waiting')
  const [allowLateJoin, setAllowLateJoin] = useState(true)
  const [maxNicknameLength, setMaxNicknameLength] = useState(10)

  // 복구 가능한 저장된 세션 정보
  const [savedSession, setSavedSession] = useState<SavedPlayerSession | null>(null)

  // 세션 정보 (PIN 확인 후 채워짐)
  const sessionRef = useRef<{ id: string; status: string; pin: string; gameMode: string; questionSetId?: string; allowLateJoin: boolean } | null>(null)
  const pinInputRef = useRef<HTMLInputElement>(null)
  const nicknameInputRef = useRef<HTMLInputElement>(null)

  // 게임 코드/닉네임 입력 단계 진입 시 항상 입력창에 자동 포커스 및 탭 복귀 시 유지
  useEffect(() => {
    if (step !== 'pin' && step !== 'nickname') return
    const focusActiveInput = () => {
      const target = step === 'pin' ? pinInputRef.current : nicknameInputRef.current
      if (target && document.activeElement !== target) {
        target.focus()
      }
    }
    focusActiveInput()
    window.addEventListener('focus', focusActiveInput)
    return () => window.removeEventListener('focus', focusActiveInput)
  }, [step])

  // 입력창 바깥(흰 배경) 클릭 시에도 포커스가 풀리지 않도록 유지 (버튼 클릭은 허용)
  const handleKeepInputFocus = (e: React.MouseEvent<HTMLDivElement>) => {
    if (step !== 'pin' && step !== 'nickname') return
    const target = e.target as HTMLElement
    if (target.closest('button, a, input, textarea, select')) return
    e.preventDefault()
    const input = step === 'pin' ? pinInputRef.current : nicknameInputRef.current
    input?.focus()
  }

  // ── 저장된 세션 확인 및 복구 감지 ──────────────────────────────
  useEffect(() => {
    const checkActiveSession = async () => {
      const saved = getSavedPlayerSession()
      if (!saved) return

      // DB에서 실제 세션 상태 및 플레이어 존재 여부 검증
      const session = await getGameSession(saved.sessionId)

      if (!session || session.status === 'finished') {
        clearPlayerSession()
        return
      }

      // 플레이어도 존재하는지 확인
      const player = await getPlayer(saved.sessionId, saved.playerId)

      if (!player) {
        clearPlayerSession()
        return
      }

      setSavedSession({ ...saved, pin: session.pin })
    }

    checkActiveSession()
  }, [navigate])

  // 저장된 세션으로 바로 이어하기
  const handleResumeSavedSession = async () => {
    if (!savedSession) return
    setLoading(true)

    const session = await getGameSession(savedSession.sessionId)

    setLoading(false)
    if (!session || session.status === 'finished') {
      alert('이미 종료된 게임 세션입니다.')
      clearPlayerSession()
      setSavedSession(null)
      return
    }

    savePlayerSession(savedSession)

    if (session.status === 'in_progress') {
      const path = session.gameMode === 'gold_quest'
        ? `/play/goldquest/${savedSession.sessionId}`
        : `/play/game/${savedSession.sessionId}`
      navigate(path, { replace: true })
    } else {
      sessionRef.current = {
        id: savedSession.sessionId,
        status: session.status,
        pin: savedSession.pin ?? '',
        gameMode: session.gameMode ?? 'classic',
        questionSetId: session.questionSetId,
        allowLateJoin: session.allowLateJoin !== false,
      }
      setStep('waiting')
    }
  }

  // 저장된 세션 버리고 새로 참여
  const handleDiscardSavedSession = () => {
    clearPlayerSession()
    setSavedSession(null)
  }

  // ── Step 1: PIN 확인 ──────────────────────────────────
  const handleCheckPin = async () => {
    const pin = pinInput.trim()
    if (pin.length !== 6) { setError('6자리 숫자를 입력해주세요.'); return }
    setLoading(true)
    setError('')

    const data = await getSessionByPin(pin)

    setLoading(false)
    if (!data) { setError('해당 PIN의 게임을 찾을 수 없습니다.'); return }
    if (data.status === 'finished') { setError('이미 종료된 게임입니다.'); return }

    const lateJoinAllowed = data.allowLateJoin !== false
    sessionRef.current = {
      id: data.id,
      status: data.status,
      pin: data.pin,
      gameMode: data.gameMode ?? 'classic',
      questionSetId: data.questionSetId,
      allowLateJoin: lateJoinAllowed,
    }
    setSessionStatus(data.status)
    setAllowLateJoin(lateJoinAllowed)
    setMaxNicknameLength(Math.max(2, Math.min(20, Number(data.maxNicknameLength) || 10)))
    setStep('nickname')
  }

  // ── Step 2: 닉네임 입력 → 신규 등록 또는 재접속 ──────
  const handleJoin = async () => {
    const name = nickname.replace(/\s+/g, '')
    if (!name) { setError('닉네임을 입력해주세요.'); return }
    if (!sessionRef.current) return
    setLoading(true)
    setError('')

    const existing = await findPlayerByNickname(sessionRef.current.id, name)

    // 1) 기존 플레이어가 존재하는 경우 (재접속)
    if (existing) {
      setLoading(false)
      savePlayerSession({
        playerId: existing.id,
        nickname: existing.nickname,
        sessionId: sessionRef.current.id,
        pin: sessionRef.current.pin,
      })

      if (sessionRef.current.status === 'in_progress') {
        const path = sessionRef.current.gameMode === 'gold_quest'
          ? `/play/goldquest/${sessionRef.current.id}`
          : `/play/game/${sessionRef.current.id}`
        navigate(path, { replace: true })
        return
      } else {
        setStep('waiting')
        return
      }
    }

    // 2) 신규 참여인데 이미 게임이 시작된 경우 (옵션으로 막힌 경우에만 차단)
    if (sessionRef.current.status === 'in_progress' && !sessionRef.current.allowLateJoin) {
      setLoading(false)
      setError('게임이 이미 진행 중입니다. (뒤늦은 입장이 차단되었습니다.)')
      return
    }

    // 3) 신규 플레이어 등록 (대기실 또는 진행 중 뒤늦은 입장 허용)
    let player
    try {
      player = await addPlayer(sessionRef.current.id, nanoid(12), name)
    } catch {
      setLoading(false)
      setError('참여 중 오류가 발생했습니다. 다시 시도해주세요.')
      return
    }

    setLoading(false)

    savePlayerSession({
      playerId: player.id,
      nickname: name,
      sessionId: sessionRef.current.id,
      pin: sessionRef.current.pin,
    })
    if (sessionRef.current.status === 'in_progress') {
      const path = sessionRef.current.gameMode === 'gold_quest'
        ? `/play/goldquest/${sessionRef.current.id}`
        : `/play/game/${sessionRef.current.id}`
      navigate(path, { replace: true })
      return
    }
    setStep('waiting')
  }

  // ── Step 3: 대기실 — 게임 시작 감지 ──────────────────
  useEffect(() => {
    if (step !== 'waiting') return
    const sid = sessionRef.current?.id ?? getSavedPlayerSession()?.sessionId
    if (!sid) return

    // 대기실에서 문제 세트 미리 불러오기 (게임 시작 시 로딩 0초)
    if (sessionRef.current?.questionSetId) {
      void preloadQuestionSet(sessionRef.current.questionSetId)
    }

    const unsubscribe = subscribeGameSession(sid, updated => {
      if (updated?.questionSetId) {
        void preloadQuestionSet(updated.questionSetId)
      }
      if (updated && updated.status === 'in_progress') {
        const mode = updated.gameMode ?? sessionRef.current?.gameMode ?? 'classic'
        const path = mode === 'gold_quest'
          ? `/play/goldquest/${sid}`
          : `/play/game/${sid}`
        navigate(path, { replace: true })
      }
    })

    // 방장(교사)의 닉네임 수정 및 내쫓기 실시간 감지
    const pid = sessionStorage.getItem(SS.PLAYER_ID) ?? getSavedPlayerSession()?.playerId
    let unsubscribePlayer: (() => void) | undefined
    if (pid) {
      unsubscribePlayer = subscribePlayer(sid, pid, player => {
        if (!player) {
          clearPlayerSession()
          navigate('/', { replace: true })
          return
        }
        setJoinedNickname(player.nickname)
        if (sessionStorage.getItem(SS.NICKNAME) !== player.nickname) {
          savePlayerSession({
            playerId: pid,
            nickname: player.nickname,
            sessionId: sid,
            pin: sessionRef.current?.pin,
          })
        }
      })
    }

    return () => {
      unsubscribe()
      unsubscribePlayer?.()
    }
  }, [step, navigate])

  // ── 렌더 ─────────────────────────────────────────────
  return (
    <div
      className={`min-h-screen bg-white flex flex-col items-center ${
        step === 'waiting' ? 'justify-start' : 'justify-center p-6'
      }`}
      onMouseDown={handleKeepInputFocus}
    >
      {/* 대기실: 실제 게임 헤더와 동일한 좌측 상단 위치 */}
      {step === 'waiting' && (
        <header className="w-full px-5 pt-3 pb-4 flex flex-col items-start gap-3">
          <span className="text-2xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight leading-none">
            Quiz Battle K
          </span>
          <p className="text-sm sm:text-base font-bold text-slate-700 text-left break-keep animate-continue-pulse">
            <span className="font-black text-black">
              {joinedNickname || sessionStorage.getItem(SS.NICKNAME)}님
            </span>{' '}
            반갑습니다. 다른 학생들이 입장하면 시작하겠습니다.
          </p>
        </header>
      )}

      <div className={`w-full ${step === 'waiting' ? 'max-w-2xl px-5 pb-6' : 'max-w-sm'}`}>
        {/* 로고 (PIN / 닉네임 단계) */}
        {step !== 'waiting' && (
          <div className="flex items-center justify-center gap-2 mb-10">
            {/* <Trophy className="w-8 h-8 text-amber-400" /> */}
            <span className="text-3xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight">Quiz Battle K</span>
          </div>
        )}

        {/* ── PIN 입력 단계 ── */}
        {step === 'pin' && (
          <div className="space-y-5">
            {/* 저장된 세션 바로가기 배너 */}
            {savedSession && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-center space-y-3 mb-2 animate-[fadeIn_0.3s_ease]">
                <div className="flex items-center justify-center gap-1.5 text-amber-600 text-sm font-bold">
                  <RotateCcw className="w-4 h-4" />
                  <span>진행 중인 게임 복구 가능</span>
                </div>
                <p className="text-slate-800 text-sm">
                  <span className="font-bold text-amber-700">"{savedSession.nickname}"</span> 님으로 참여 중이던 세션이 있습니다.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <Button
                    onClick={handleResumeSavedSession}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-1.5"
                  >
                    <span>바로 이어하기</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={handleDiscardSavedSession}
                    className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    새로운 게임 참여하기
                  </button>
                </div>
              </div>
            )}

            <h1 className="text-center text-slate-900 text-xl font-bold">게임 코드 입력</h1>
            <div className="space-y-2">
              {/* <label className="text-sm font-semibold text-slate-300">게임 코드 (6자리)</label> */}
              <input
                ref={pinInputRef}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={e => { setPinInput(e.target.value.replace(/\D/g, '')); setError('') }}
                onKeyDown={e => e.key === 'Enter' && handleCheckPin()}
                // placeholder="123456"
                autoFocus
                className="w-full bg-white border-2 border-black rounded-xl px-4 py-3 text-black text-center
                  text-3xl font-black tracking-[0.4em] placeholder-slate-400
                  focus:outline-none focus:border-black"
              />
            </div>
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <Button
              className="w-full flex items-center justify-center gap-2"
              onClick={handleCheckPin}
              disabled={loading || pinInput.length !== 6}
            >
              <LogIn className="w-4 h-4" />
              {loading ? '확인 중...' : '다음'}
            </Button>
          </div>
        )}

        {/* ── 닉네임 입력 단계 ── */}
        {step === 'nickname' && (
          <div className="space-y-5">
            <h1 className="text-center text-slate-900 text-xl font-bold">닉네임 입력</h1>

            {sessionStatus === 'in_progress' && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-800 leading-relaxed">
                {allowLateJoin
                  ? '⚡ 게임이 이미 진행 중입니다. 새 닉네임으로 바로 참여하거나, 기존 닉네임으로 재접속할 수 있습니다.'
                  : '⚡ 게임이 이미 진행 중입니다. 참여했던 본인의 닉네임을 입력하시면 기존 점수를 유지한 채 즉시 게임에 재접속합니다.'}
              </div>
            )}

            <div className="space-y-2">
              {/* <label className="text-sm font-semibold text-slate-300">나의 닉네임</label> */}
              <input
                ref={nicknameInputRef}
                type="text"
                maxLength={maxNicknameLength}
                value={nickname}
                onChange={e => {
                  const next = e.target.value.replace(/\s+/g, '').slice(0, maxNicknameLength)
                  if (e.target.value !== next) e.target.value = next
                  setNickname(next)
                  setError('')
                }}
                onCompositionEnd={e => {
                  const next = e.currentTarget.value.replace(/\s+/g, '').slice(0, maxNicknameLength)
                  if (e.currentTarget.value !== next) e.currentTarget.value = next
                  setNickname(next)
                }}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                placeholder="1307안중근"
                autoFocus
                className="w-full bg-white border-2 border-black rounded-xl px-4 py-3 text-black text-center
                  text-lg font-bold placeholder-slate-400 focus:outline-none focus:border-black"
              />
            </div>
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => { setStep('pin'); setError('') }}>
                뒤로
              </Button>
              <Button
                className="flex-1 flex items-center justify-center gap-2"
                onClick={handleJoin}
                disabled={loading || !nickname.trim()}
              >
                {loading ? '확인 중...' : '참여하기 →'}
              </Button>
            </div>
          </div>
        )}

        {/* ── 대기실 단계 ── */}
        {step === 'waiting' && (
          <div>
            <LobbyMiniActivities />
          </div>
        )}
      </div>
    </div>
  )
}
