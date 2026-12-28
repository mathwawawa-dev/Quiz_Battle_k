import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Users, Coins, UserX, ArrowUpDown, ArrowUpAZ } from 'lucide-react' // Trophy 아이콘 임시 숨김
import { usePlayers } from '../hooks/usePlayers'
import { useGameSession } from '../hooks/useGameSession'
import { preloadQuestionSet } from '../hooks/useQuestions'
import { renamePlayer, kickPlayer } from '../lib/firebase'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import type { Player } from '../types'

export default function HostLobbyPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const pin = sessionStorage.getItem('gq_host_pin') ?? '------'
  const { players } = usePlayers(sessionId!)
  const { session, startGame } = useGameSession(sessionId!)
  const [copied, setCopied] = useState(false)
  const [starting, setStarting] = useState(false)
  const [sortMode, setSortMode] = useState<'joined' | 'asc'>('joined')

  // 참가자 관리(닉네임 수정 / 내쫓기) 모달
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [editNickname, setEditNickname] = useState('')
  const [manageError, setManageError] = useState('')
  const [managing, setManaging] = useState(false)

  const isGoldQuest = session?.gameMode === 'gold_quest'

  // 대기실 참가자 정렬 (디폴트: 입장순, 토글: 닉네임 오름차순)
  const sortedPlayers = [...players].sort((a, b) => {
    if (sortMode === 'asc') {
      return a.nickname.localeCompare(b.nickname, 'ko', { numeric: true })
    }
    const ta = a.joinedAt ? new Date(a.joinedAt).getTime() : 0
    const tb = b.joinedAt ? new Date(b.joinedAt).getTime() : 0
    return ta - tb
  })

  // 호스트 대기실에서 문제 세트를 미리 내려받아 게임 시작 시 즉시 표시
  useEffect(() => {
    if (!session?.questionSetId) return
    void preloadQuestionSet(session.questionSetId)
  }, [session?.questionSetId])

  const handleOpenPlayerModal = (player: Player) => {
    setSelectedPlayer(player)
    setEditNickname(player.nickname)
    setManageError('')
  }

  const handleClosePlayerModal = () => {
    if (managing) return
    setSelectedPlayer(null)
    setEditNickname('')
    setManageError('')
  }

  const handleRenamePlayer = async () => {
    if (!sessionId || !selectedPlayer) return
    const nextName = editNickname.replace(/\s+/g, '')
    if (!nextName) { setManageError('닉네임을 입력해주세요.'); return }
    if (nextName === selectedPlayer.nickname) { handleClosePlayerModal(); return }
    const duplicate = players.some(p => p.id !== selectedPlayer.id && p.nickname === nextName)
    if (duplicate) { setManageError('이미 사용 중인 닉네임입니다.'); return }

    setManaging(true)
    setManageError('')
    try {
      await renamePlayer(sessionId, selectedPlayer.id, nextName)
      setSelectedPlayer(null)
      setEditNickname('')
    } catch {
      setManageError('닉네임 수정에 실패했습니다.')
    } finally {
      setManaging(false)
    }
  }

  const handleKickPlayer = async () => {
    if (!sessionId || !selectedPlayer) return
    setManaging(true)
    setManageError('')
    try {
      await kickPlayer(sessionId, selectedPlayer.id)
      setSelectedPlayer(null)
      setEditNickname('')
    } catch {
      setManageError('추방에 실패했습니다.')
    } finally {
      setManaging(false)
    }
  }

  const handleCopyPin = () => {
    navigator.clipboard.writeText(pin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStart = async () => {
    if (players.length === 0) return
    setStarting(true)
    await startGame()
    if (isGoldQuest) {
      navigate(`/host/goldquest/${sessionId}`)
    } else {
      navigate(`/host/game/${sessionId}`)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 헤더 */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {/* <Trophy className="w-6 h-6 text-amber-400" /> */}
            <span className="text-xl font-['Archivo_Black',sans-serif] font-normal text-black tracking-tight">Quiz Battle K</span>
          </div>
          {session && (
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
              isGoldQuest
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-slate-100 text-slate-700 border border-slate-300'
            }`}>
              {isGoldQuest ? (
                <>
                  <Coins className="w-3.5 h-3.5" />
                  골드 퀘스트 ({session.timeLimitSeconds === 0 ? '무제한 ∞' : `${Math.round((session.timeLimitSeconds || 300) / 60)}분`})
                </>
              ) : (
                <>클래식 퀴즈</>
              )}
            </span>
          )}
        </div>
        <Button
          onClick={handleStart}
          disabled={players.length === 0 || starting}
          className="flex items-center gap-2 rounded-lg border-2 border-black shadow-[3px_3px_0_#000000] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#000000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          {starting ? '시작 중...' : `게임 시작 (${players.length}명)`}
        </Button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start pt-6 gap-14 p-6">
        {/* PIN 안내 */}
        <div className="text-center">
          {/* PIN 크게 표시 — 박스 클릭 시 자동 복사 */}
          <button
            type="button"
            onClick={handleCopyPin}
            title="클릭하여 참여코드 복사"
            className="relative bg-white hover:bg-amber-50 border-2 border-black shadow-[4px_4px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#000000] rounded-2xl px-10 sm:px-14 py-6 sm:py-7 transition-all cursor-pointer"
          >
            <p className="text-8xl sm:text-9xl font-black text-black tracking-[0.14em] pl-[0.14em] tabular-nums leading-none">
              {pin.length === 6 ? (
                <span className="inline-flex items-center gap-8 sm:gap-12">
                  <span>{pin.slice(0, 3)}</span>
                  <span>{pin.slice(3)}</span>
                </span>
              ) : (
                pin
              )}
            </p>
            {copied && (
              <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-black text-white text-xs font-bold px-3 py-0.5 rounded-full whitespace-nowrap">
                복사됨!
              </span>
            )}
          </button>
        </div>

        {/* 참가자 목록 */}
        <div className="w-full max-w-2xl">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-500" />
              <h2 className="text-slate-900 font-bold">참가자 ({players.length}명)</h2>
              {players.length === 0 && (
                <span className="text-slate-500 text-sm ml-1">— 학생들이 참여하기를 기다리는 중...</span>
              )}
              {/* <span className="text-slate-500 text-xs ml-1">— 닉네임 클릭 시 수정/추방</span> */}
            </div>
            {players.length > 1 && (
              <button
                type="button"
                onClick={() => setSortMode(prev => (prev === 'joined' ? 'asc' : 'joined'))}
                title={sortMode === 'joined' ? '클릭하여 오름차순 정렬' : '클릭하여 입장순 정렬'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer select-none ${
                  sortMode === 'asc'
                    ? 'bg-amber-200/80 border-amber-400 text-slate-950 hover:bg-amber-200'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400'
                }`}
              >
                {sortMode === 'asc' ? (
                  <ArrowUpAZ className="w-3.5 h-3.5" />
                ) : (
                  <ArrowUpDown className="w-3.5 h-3.5" />
                )}
                <span>{sortMode === 'asc' ? '오름차순' : '입장순'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {sortedPlayers.map(player => (
              <button
                key={player.id}
                type="button"
                onClick={() => handleOpenPlayerModal(player)}
                title="클릭하여 닉네임 수정 또는 추방"
                className="bg-white hover:bg-amber-50 border-[1.5px] border-black hover:border-amber-500 rounded-xl px-4 py-2 text-black text-sm font-semibold
                  transition-colors cursor-pointer animate-[fadeIn_0.3s_ease]"
              >
                {player.nickname}
              </button>
            ))}
          </div>

          {players.length === 0 && (
            <div className="mt-6 border-2 border-dashed border-transparent rounded-2xl p-10 text-center">
              <div className="flex justify-center gap-1 mb-3">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
              <p className="text-slate-400">참가자를 기다리는 중...</p>
            </div>
          )}
        </div>
      </main>

      {/* 참가자 관리 모달 (닉네임 수정 / 내쫓기) */}
      {selectedPlayer && (
        <Modal title="참가자 관리" onClose={handleClosePlayerModal} size="md">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-black">닉네임</label>
              <input
                type="text"
                maxLength={8}
                value={editNickname}
                onChange={e => {
                  const next = e.target.value.replace(/\s+/g, '').slice(0, 8)
                  if (e.target.value !== next) e.target.value = next
                  setEditNickname(next)
                  setManageError('')
                }}
                onCompositionEnd={e => {
                  const next = e.currentTarget.value.replace(/\s+/g, '').slice(0, 8)
                  if (e.currentTarget.value !== next) e.currentTarget.value = next
                  setEditNickname(next)
                }}
                onKeyDown={e => e.key === 'Enter' && handleRenamePlayer()}
                autoFocus
                placeholder="닉네임 입력"
                className="w-full bg-white border-[1.7px] border-black rounded-xl px-4 py-2.5 text-black
                  font-semibold placeholder:text-slate-400 focus:outline-none focus:border-black"
              />
            </div>
            {manageError && <p className="text-red-600 text-xs font-medium">{manageError}</p>}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
              <Button
                variant="danger"
                size="sm"
                onClick={handleKickPlayer}
                disabled={managing}
                className="flex items-center gap-1.5 border-[1.5px] border-black shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
              >
                <UserX className="w-4 h-4" />
                추방
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClosePlayerModal}
                  disabled={managing}
                  className="border-[1.5px] border-black text-black hover:bg-slate-100 shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
                >
                  취소
                </Button>
                <Button
                  size="sm"
                  onClick={handleRenamePlayer}
                  disabled={managing || !editNickname.trim()}
                  className="border-[1.5px] border-black shadow-[1.5px_1.5px_0_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none"
                >
                  {managing ? '처리 중...' : '닉네임 저장'}
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
