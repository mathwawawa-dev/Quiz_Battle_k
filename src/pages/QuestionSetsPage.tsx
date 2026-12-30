import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Play, Coins, Clock, Sparkles, FileSpreadsheet, Settings2 } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { nanoid } from 'nanoid'
import { useQuestionSets } from '../hooks/useQuestionSets'
import { createGameSession } from '../lib/firebase'
import { getSetFromDrive, saveQuestionSetToSheets, type QuestionSetExportItem } from '../lib/gas'
import { generatePin } from '../utils/gameUtils'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import type { GameMode } from '../types'

export default function QuestionSetsPage() {
  const navigate = useNavigate()
  const { sets, loading, error, createSet, updateSet, deleteSet, refetch } = useQuestionSets()
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  // 세트 제목·설명 수정 모달 관련
  const [editTarget, setEditTarget] = useState<{ id: string; title: string; description?: string } | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [updating, setUpdating] = useState(false)

  // 게임 시작 모달 관련
  const [modeModalTarget, setModeModalTarget] = useState<{ id: string; title: string } | null>(null)
  const [chosenMode, setChosenMode] = useState<GameMode>('gold_quest')
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(5)
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false)
  const [shuffleChoices, setShuffleChoices] = useState(true)
  const [allowLateJoin, setAllowLateJoin] = useState(true)
  const [tabLeavePenalty, setTabLeavePenalty] = useState(true)
  const [maxNicknameLength, setMaxNicknameLength] = useState(10)
  const [startingGame, setStartingGame] = useState(false)

  const handleOpenModeModal = (setId: string, setTitle: string) => {
    setModeModalTarget({ id: setId, title: setTitle })
    setChosenMode('gold_quest')
    setTimeLimitMinutes(5)
    setShowCorrectAnswer(false)
    setShuffleChoices(true)
    setAllowLateJoin(true)
    setTabLeavePenalty(true)
    setMaxNicknameLength(10)
  }

  const handleConfirmStartGame = async () => {
    if (!modeModalTarget) return
    setStartingGame(true)
    try {
      const pin = generatePin()
      const sessionId = nanoid(16)
      const session = await createGameSession({
        id: sessionId,
        pin,
        questionSetId: modeModalTarget.id,
        gameMode: chosenMode,
        timeLimitSeconds: timeLimitMinutes * 60,
        showCorrectAnswer,
        shuffleChoices,
        allowLateJoin,
        tabLeavePenalty,
        maxNicknameLength,
      })
      sessionStorage.setItem('gq_host_pin', pin)
      setModeModalTarget(null)
      navigate(`/host/lobby/${session.id}`)
    } catch (err) {
      console.error(err)
      alert('게임 세션 생성에 실패했습니다.')
    } finally {
      setStartingGame(false)
    }
  }

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null)
  const [savingSetId, setSavingSetId]   = useState<string | null>(null)
  const [savedSetId, setSavedSetId]     = useState<string | null>(null)

  const handleSaveSetToSheets = async (set: { id: string; title: string; description?: string }) => {
    setSavingSetId(set.id)
    try {
      const driveSet = await getSetFromDrive(set.id)

      const typeLabels: Record<string, string> = {
        multiple_choice: '객관식',
        multi_select:    '다지선다',
        short_answer:    '주관식',
        ox:              'OX',
        ordering:        '순서 배열',
      }

      const exportQuestions: QuestionSetExportItem[] = (driveSet.questions || []).map((q, idx) => {
        const choices = q.choices || []
        const correctChoices = choices.filter(c => c.isCorrect).map(c => c.text)
        const correctAns = q.correctAnswer || correctChoices.join(', ')
        return {
          orderIndex: idx + 1,
          type: typeLabels[q.type] || q.type,
          content: q.content || '',
          timeLimit: q.timeLimit || 20,
          points: q.points || 100,
          choices: choices.map(c => c.text),
          correctAnswer: correctAns,
          imageUrl: q.imageUrl || '',
        }
      })

      await saveQuestionSetToSheets({
        setId: set.id,
        title: set.title,
        description: set.description,
        questions: exportQuestions,
      })

      setSavedSetId(set.id)
      setTimeout(() => setSavedSetId(null), 3000)
    } catch (err) {
      console.error(err)
      alert('스프레드시트 저장 중 오류가 발생했습니다.')
    } finally {
      setSavingSetId(null)
    }
  }

  const handleCreate = async () => {
    if (!title.trim()) return
    setSaving(true)
    const newSet = await createSet(title.trim(), description.trim() || undefined)
    setSaving(false)
    if (newSet) {
      setCreating(false)
      setTitle('')
      setDescription('')
      navigate(`/editor/${newSet.id}`)
    }
  }

  const handleOpenEditModal = (set: { id: string; title: string; description?: string }) => {
    setEditTarget(set)
    setEditTitle(set.title)
    setEditDescription(set.description ?? '')
  }

  const handleUpdateSet = async () => {
    if (!editTarget || !editTitle.trim()) return
    setUpdating(true)
    const ok = await updateSet(editTarget.id, editTitle.trim(), editDescription.trim() || undefined)
    setUpdating(false)
    if (ok) {
      setEditTarget(null)
      setEditTitle('')
      setEditDescription('')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await deleteSet(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* 상단 헤더 */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 cursor-pointer">
          {/* <Trophy className="w-6 h-6 text-amber-400" /> */}
          <span className="text-xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight">Quiz Battle K</span>
        </button>
        <Button
          onClick={() => setCreating(true)}
          className="rounded-lg border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          <span className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> 새 문제 세트</span>
        </Button>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="text-2xl font-black text-slate-900 whitespace-nowrap">내 문제 세트</h1>
            {loading && (
              <span className="text-sm font-medium text-slate-500 whitespace-nowrap">
                불러오는 중<span className="loading-dots" />
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={loading}
            title="Google Drive에서 문제 세트 목록 새로고침"
            className="h-[36px] px-3 bg-white hover:bg-slate-100 disabled:opacity-60 text-black border-[1.5px] border-black rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 16 16"
              width="14"
              height="14"
              aria-hidden="true"
              className={loading ? 'animate-spin' : ''}
            >
              <path
                fill="currentColor"
                fillRule="evenodd"
                d="M13.197 5H11.5a.5.5 0 0 0 0 1h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-1 0v1.893A7 7 0 1 0 14.694 10.047a.5.5 0 0 0-.956-.293A6 6 0 1 1 13.197 5Z"
              />
            </svg>
            새로고침
          </button>
        </div>

        {loading && sets.length === 0 && (
          <div className="text-slate-500 text-center py-16">
            불러오는 중<span className="loading-dots" />
          </div>
        )}
        {error && (
          <div className="text-red-600 text-center py-8 bg-red-50 rounded-xl border border-red-200">
            불러오기 실패: {error}
          </div>
        )}

        {!loading && !error && sets.length === 0 && (
          <div className="text-center py-16">
            <p className="text-slate-500 text-lg mb-4">아직 만든 문제 세트가 없습니다.</p>
            <Button onClick={() => setCreating(true)}>
              <span className="flex items-center gap-1.5"><Plus className="w-4 h-4" /> 첫 문제 세트 만들기</span>
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {sets.map(set => (
            <div
              key={set.id}
              className="bg-white rounded-[10px] p-5 border-[1.7px] border-black shadow-[2px_2px_0_#000000] flex flex-col gap-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2.5">
                  <h2 className="min-w-0 flex-1 text-lg font-medium text-black truncate">
                    {set.title}
                  </h2>
                  <span className="shrink-0 text-xs font-medium px-2.5 py-1 rounded-md bg-black text-white whitespace-nowrap">
                    {set.questionCount ?? 0}문항
                  </span>
                </div>
                <p className="text-slate-600 text-sm mt-1 h-5 truncate">
                  {set.description || '\u00A0'}
                </p>
              </div>
              <p className="text-slate-500 text-xs">
                수정: {new Date(set.updatedAt).toLocaleDateString('ko-KR')}
              </p>
              <div className="border-t-[1.5px] border-dashed border-slate-300" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenModeModal(set.id, set.title)}
                  className="flex-1 h-[38px] bg-amber-300 hover:bg-amber-400 text-black border-[1.5px] border-black rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-1.5 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  게임 시작
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/editor/${set.id}`)}
                  className="h-[38px] px-3 bg-white hover:bg-slate-100 text-black border-[1.5px] border-black rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-1.5 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  편집
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(set)}
                  className="h-[38px] w-[38px] bg-white hover:bg-slate-100 text-black border-[1.5px] border-black rounded-lg inline-flex items-center justify-center shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer"
                  title="세트 제목·설명 수정"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveSetToSheets(set)}
                  disabled={savingSetId === set.id}
                  className="h-[38px] w-[38px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-[1.5px] border-black rounded-lg inline-flex items-center justify-center shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer disabled:opacity-50"
                  title={savingSetId === set.id ? '시트 저장 중...' : (savedSetId === set.id ? '시트 저장 완료!' : 'Google Sheets에 백업/저장')}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ id: set.id, title: set.title })}
                  className="h-[38px] w-[38px] bg-red-500 hover:bg-red-600 text-white border-[1.5px] border-black rounded-lg inline-flex items-center justify-center shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all cursor-pointer"
                  title="문제 세트 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* 새 문제 세트 생성 모달 */}
      {creating && (
        <Modal title="새 문제 세트 만들기" onClose={() => { setCreating(false); setTitle(''); setDescription('') }}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">세트 이름 *</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                placeholder="예: 중3 이차방정식 단원평가"
                autoFocus
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-black
                  placeholder-slate-400 focus:outline-none focus:border-black"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">설명 (선택)</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="세트에 대한 간단한 설명"
                rows={2}
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-black
                  placeholder-slate-400 resize-none focus:outline-none focus:border-black text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => { setCreating(false); setTitle(''); setDescription('') }}>취소</Button>
              <Button onClick={handleCreate} disabled={!title.trim() || saving}>
                {saving ? '생성 중...' : '만들기 →'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* 문제 세트 제목·설명 수정 모달 */}
      {editTarget && (
        <Modal
          title="문제 세트 정보 수정"
          onClose={() => { setEditTarget(null); setEditTitle(''); setEditDescription('') }}
        >
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">세트 이름 *</label>
              <input
                type="text"
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleUpdateSet()}
                placeholder="예: 중3 이차방정식 단원평가"
                autoFocus
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-black
                  placeholder-slate-400 focus:outline-none focus:border-black"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">설명 (선택)</label>
              <textarea
                value={editDescription}
                onChange={e => setEditDescription(e.target.value)}
                placeholder="세트에 대한 간단한 설명"
                rows={2}
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-black
                  placeholder-slate-400 resize-none focus:outline-none focus:border-black text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="ghost"
                onClick={() => { setEditTarget(null); setEditTitle(''); setEditDescription('') }}
              >
                취소
              </Button>
              <Button onClick={handleUpdateSet} disabled={!editTitle.trim() || updating}>
                {updating ? '저장 중...' : '저장'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* 삭제 확인 모달 */}
      {deleteTarget && (
        <Modal title="문제 세트 삭제" onClose={() => setDeleteTarget(null)} size="md">
          <div className="space-y-4">
            <p className="text-slate-700">
              <span className="font-bold text-black">"{deleteTarget.title}"</span>을 삭제하면
              모든 문제가 함께 삭제됩니다. 되돌릴 수 없습니다.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setDeleteTarget(null)}>취소</Button>
              <Button variant="danger" onClick={handleDelete}>삭제</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* 게임 모드 선택 모달 */}
      {modeModalTarget && (
        <Modal title={`게임 시작 — ${modeModalTarget.title}`} onClose={() => setModeModalTarget(null)} size="lg">
          <div className="space-y-6">
            <p className="text-slate-600 text-sm">진행할 게임 모드를 선택해주세요.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 골드 퀘스트 모드 카드 */}
              <button
                type="button"
                onClick={() => setChosenMode('gold_quest')}
                className={`text-left p-5 rounded-xl border-[1.7px] transition-all cursor-pointer flex flex-col justify-between ${
                  chosenMode === 'gold_quest'
                    ? 'border-black bg-amber-50 shadow-[2px_2px_0_#000000]'
                    : 'border-slate-300 bg-white hover:border-slate-500'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Coins className="w-6 h-6" />
                    </div>
                    <span className="bg-amber-400 text-black text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-black/20">
                      <Sparkles className="w-3 h-3" /> 인기 모드
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-black mb-1">골드 퀘스트</h3>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    각자 속도로 문제를 풀고, 상자를 열어 골드를 모으거나 빼앗아요!
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-amber-200 text-xs text-amber-800 font-semibold">
                  개별 페이스 · 상자 뽑기 · 훔치기/교환
                </div>
              </button>

              {/* 클래식 퀴즈 모드 카드 */}
              <button
                type="button"
                onClick={() => setChosenMode('classic')}
                className={`text-left p-5 rounded-xl border-[1.7px] transition-all cursor-pointer flex flex-col justify-between ${
                  chosenMode === 'classic'
                    ? 'border-black bg-slate-100 shadow-[2px_2px_0_#000000]'
                    : 'border-slate-300 bg-white hover:border-slate-500'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center">
                      {/* <Trophy className="w-6 h-6" /> */}
                    </div>
                    <span className="bg-slate-200 text-slate-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                      기본형
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-black mb-1">클래식 퀴즈</h3>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    선생님이 한 문제씩 넘기며 모든 학생이 같은 문제를 동시에 풀고 실시간 정답 통계와 순위를 확인합니다.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600 font-semibold">
                  교사 제어 + 전원 동시 풀이 + 정통 퀴즈 쇼
                </div>
              </button>
            </div>

            {/* 골드 퀘스트 선택 시 시간 제한 설정 */}
            {chosenMode === 'gold_quest' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>게임 제한 시간 설정</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[3, 5, 7, 10, 0].map(mins => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setTimeLimitMinutes(mins)}
                      className={`py-2 px-2 rounded-lg text-sm font-bold transition-colors cursor-pointer border whitespace-nowrap ${
                        timeLimitMinutes === mins
                          ? 'bg-amber-400 text-black border-black'
                          : 'bg-white text-slate-600 border-slate-300 hover:text-black hover:border-slate-500'
                      }`}
                    >
                      {mins === 0 ? '∞ 무제한' : `${mins}분`}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500">
                  {timeLimitMinutes === 0
                    ? '제한 시간 없이 진행되며, 선생님이 직접 게임을 종료할 수 있습니다.'
                    : '지정된 시간이 지나면 게임이 자동으로 종료되고 최종 순위가 공개됩니다.'}
                </p>
                <label className="flex items-center gap-2.5 pt-2 border-t border-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showCorrectAnswer}
                    onChange={e => setShowCorrectAnswer(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-slate-800">틀렸을 때 정답 표시</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shuffleChoices}
                    onChange={e => setShuffleChoices(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-slate-800">선지 순서 섞기</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowLateJoin}
                    onChange={e => setAllowLateJoin(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-slate-800">게임 중 뒤늦은 입장 허용</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={tabLeavePenalty}
                    onChange={e => setTabLeavePenalty(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-slate-800">탭 이탈 시 10초 정지 패널티</span>
                </label>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-sm font-semibold text-slate-800">이름 최대 글자 수</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={maxNicknameLength}
                      onChange={e => setMaxNicknameLength(Math.max(2, Math.min(20, Number(e.target.value) || 2)))}
                      className="w-16 px-2 py-1 text-center text-sm font-bold border-[1.5px] border-black rounded-lg bg-white"
                    />
                    <span className="text-sm font-semibold text-slate-700">글자</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
              <Button variant="ghost" onClick={() => setModeModalTarget(null)}>취소</Button>
              <Button
                onClick={handleConfirmStartGame}
                disabled={startingGame}
                className="flex items-center gap-2 border-[1.5px] border-black shadow-[1.5px_1.5px_0_#000000]"
              >
                <Play className="w-4 h-4" />
                {startingGame ? '방 생성 중...' : '대기실 생성하기 →'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
