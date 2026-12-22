import { Trophy, Zap, BookOpen } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/**
 * 홈 페이지 — 스타팅 화면
 * 버전: v0.1_20261016_0006_프로젝트셋업
 */
export default function HomePage() {
  const navigate = useNavigate()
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
        <button
          className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-lg px-8 py-4 rounded-2xl transition-colors cursor-pointer"
          onClick={() => navigate('/sets')}
        >
          <BookOpen className="w-5 h-5" />
          문제 세트 만들기
        </button>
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

      {/* 버전 표기 */}
      <p className="mt-8 text-slate-600 text-xs">
        v1.9.8_20261223_0258_QuizBattleK리브랜딩
      </p>
    </div>
  )
}
