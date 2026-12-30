import { useEffect, useState, type FormEvent } from 'react'
import { BarChart3, BookOpen, Lock, MessageCircle } from 'lucide-react' // Trophy·Zap 아이콘 임시 숨김
import { useNavigate } from 'react-router-dom'
import { verifyTeacherPin } from '../lib/gas'
import { isTeacherUnlocked, setTeacherUnlocked } from '../utils/teacherAuth'

const SUGGEST_MAIL_URL =
  'https://mail.google.com/mail/?view=cm&fs=1' +
  '&to=' + encodeURIComponent('blessed258@seojong.ms.kr') +
  '&su=' + encodeURIComponent('[Quiz Battle K 건의사항]') +
  '&body=' + encodeURIComponent('안녕하세요? 건의사항이 있어 메일을 보냅니다.\n\n')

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
    <div className="relative min-h-screen bg-white flex flex-col items-center justify-center p-6">
      {/* 시스템 건의 메일 버튼 (대문03 디자인 — 검정 하드 섀도우) */}
      <a
        href={SUGGEST_MAIL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute top-5 right-5 px-2 py-1.5 sm:px-3 sm:py-2 md:px-4 md:py-2 border-2 border-black bg-white text-gray-900 rounded-lg inline-flex items-center gap-1.5 md:gap-2 text-[9px] min-[380px]:text-[10px] sm:text-xs md:text-sm font-bold shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] transition-all cursor-pointer font-sans active:translate-x-[3px] active:translate-y-[3px] active:shadow-none whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 text-gray-900" />
        시스템 건의
      </a>

      {/* 로고 */}
      <div className="flex items-center gap-3 mb-12">
        {/* <Trophy className="w-12 h-12 text-amber-400" /> */}
        <h1 className="text-5xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight">Quiz Battle K</h1>
      </div>
      {/* <p className="text-slate-400 text-lg mb-12">수식·이미지 특화 실시간 교육 퀴즈 플랫폼</p> */}

      {/* 메인 액션 버튼 */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        {teacherMode && (
          <>
            <button
              className="btn-shimmer-soft flex items-center gap-2 bg-amber-300 hover:bg-amber-400 text-slate-950 font-black text-lg px-8 py-4 rounded-lg border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
              onClick={() => navigate('/sets')}
            >
              <BookOpen className="w-5 h-5" />
              문제 세트 만들기
            </button>
            <button
              className="btn-shimmer-soft flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-950 font-black text-lg px-8 py-4 rounded-lg border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
              onClick={() => navigate('/results')}
            >
              <BarChart3 className="w-5 h-5" />
              지난 결과 보기
            </button>
          </>
        )}
        <button
          className="btn-shimmer-soft bg-amber-300 hover:bg-amber-400 text-slate-950 font-black px-10 py-4 rounded-lg text-lg border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
          onClick={() => navigate('/play')}
        >
          게임 참여
        </button>
      </div>

      {/* 교사 모드 잠금 버튼 (인증된 경우에만 표시) */}
      {teacherMode && (
        <button
          type="button"
          onClick={handleLockTeacherMode}
          className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          교사 모드 잠그기
        </button>
      )}

      {/* 버전 표기 */}
      <p className="absolute bottom-5 text-slate-400 text-xs">
        v1.11.240_20261230_1210_대기실헤더좌측정렬및규칙미리보기연습문구개선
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
