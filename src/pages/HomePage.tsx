import { useEffect, useState, type FormEvent } from 'react'
import { Trophy, Zap, BookOpen, Lock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { verifyTeacherPin } from '../lib/gas'
import { isTeacherUnlocked, setTeacherUnlocked } from '../utils/teacherAuth'

/**
 * 홈 페이지 — 스타팅 화면
 * - 기본: 학생용 '게임 참여' 버튼만 표시
 * - Ctrl + Space: 숨김 교사 PIN 입력창 호출 → GAS 검증 통과 시 '문제 세트 만들기' 표시
 */
export default function HomePage() {
  const navigate = useNavigate()
  const [teacherMode, setTeacherMode] = useState(() => isTeacherUnlocked())
  const [pinActive, setPinActive] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.altKey && !e.metaKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault()
        setPinInput('')
        setPinActive(prev => !prev)
      } else if (e.key === 'Escape' && pinActive) {
        setPinInput('')
        setPinActive(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pinActive])

  const handleVerifyPin = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = pinInput.trim()
    if (!trimmed || verifying) return
    setVerifying(true)
    setPinInput('')
    try {
      const result = await verifyTeacherPin(trimmed)
      if (result.ok) {
        setTeacherUnlocked(true)
        setTeacherMode(true)
      }
    } catch {
      // 화면(프로젝터) 노출 방지를 위해 오류 메시지는 표시하지 않음
    } finally {
      setVerifying(false)
      setPinActive(false)
    }
  }

  const handleLockTeacherMode = () => {
    setTeacherUnlocked(false)
    setTeacherMode(false)
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6">
      {/* 로고 */}
      <div className="flex items-center gap-3 mb-4">
        <Trophy className="w-12 h-12 text-amber-400" />
        <h1 className="text-5xl font-black text-amber-400 tracking-tight">Quiz Battle K</h1>
      </div>
      <p className="text-slate-400 text-lg mb-12">수식·이미지 특화 실시간 교육 퀴즈 플랫폼</p>

      {/* 메인 액션 버튼 */}
      <div className="flex flex-col sm:flex-row gap-4 mb-16">
        {teacherMode && (
          <button
            className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-lg px-8 py-4 rounded-2xl transition-colors cursor-pointer"
            onClick={() => navigate('/sets')}
          >
            <BookOpen className="w-5 h-5" />
            문제 세트 만들기
          </button>
        )}
        <button
          className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-bold text-lg px-8 py-4 rounded-2xl transition-colors cursor-pointer"
          onClick={() => navigate('/play')}
        >
          <Zap className="w-5 h-5" />
          게임 참여
        </button>
      </div>

      {/* 특징 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {[
          { icon: '∑', title: '수식 지원', desc: 'LaTeX/KaTeX 실시간 렌더링' },
          { icon: '🖼️', title: '이미지 삽입', desc: '드래그&드롭 / 클립보드 붙여넣기' },
          { icon: '👥', title: '30인 동시 플레이', desc: 'Firebase Realtime DB 기반' },
        ].map((feat) => (
          <div key={feat.title} className="bg-slate-800 rounded-xl p-4 text-center">
            <div className="text-3xl mb-2">{feat.icon}</div>
            <div className="font-bold text-white mb-1">{feat.title}</div>
            <div className="text-slate-400 text-sm">{feat.desc}</div>
          </div>
        ))}
      </div>

      {/* 교사 모드 잠금 버튼 (인증된 경우에만 표시) */}
      {teacherMode && (
        <button
          type="button"
          onClick={handleLockTeacherMode}
          className="mt-6 flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          교사 모드 잠그기
        </button>
      )}

      {/* 버전 표기 */}
      <p className="mt-8 text-slate-600 text-xs">
        v1.10.2_20261223_0338_투명교사PIN입력창
      </p>

      {/* 완전 투명 교사 PIN 입력 (Ctrl + Space 호출, Enter 제출, Esc/포커스 해제 취소) */}
      {pinActive && (
        <form
          onSubmit={handleVerifyPin}
          className="fixed top-0 left-0 w-px h-px overflow-hidden opacity-0"
          aria-hidden="true"
        >
          <input
            type="password"
            value={pinInput}
            onChange={e => setPinInput(e.target.value)}
            onBlur={() => {
              if (!verifying) {
                setPinInput('')
                setPinActive(false)
              }
            }}
            autoComplete="off"
            autoFocus
            tabIndex={-1}
          />
        </form>
      )}
    </div>
  )
}
