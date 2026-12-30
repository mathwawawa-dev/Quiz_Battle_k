import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import QuestionSetsPage from './pages/QuestionSetsPage'
import EditorPage from './pages/EditorPage'
import HostLobbyPage from './pages/HostLobbyPage'
import HostGamePage from './pages/HostGamePage'
import HostGoldQuestPage from './pages/HostGoldQuestPage'
import PlayerJoinPage from './pages/PlayerJoinPage'
import PlayerGamePage from './pages/PlayerGamePage'
import PlayerGoldQuestPage from './pages/PlayerGoldQuestPage'
import ResultPage from './pages/ResultPage'
import ResultsHistoryPage from './pages/ResultsHistoryPage'
import TeacherRouteGuard from './components/auth/TeacherRouteGuard'
import { useAutoUpdate } from './hooks/useAutoUpdate'

function App() {
  useAutoUpdate()
  return (
    <BrowserRouter>
      <Routes>
        {/* 메인 */}
        <Route path="/"                         element={<HomePage />} />
        <Route
          path="/sets"
          element={
            <TeacherRouteGuard>
              <QuestionSetsPage />
            </TeacherRouteGuard>
          }
        />
        <Route
          path="/editor/:setId"
          element={
            <TeacherRouteGuard>
              <EditorPage />
            </TeacherRouteGuard>
          }
        />

        {/* 선생님 (호스트) 게임 */}
        <Route path="/host/lobby/:sessionId"    element={<HostLobbyPage />} />
        <Route path="/host/game/:sessionId"     element={<HostGamePage />} />
        <Route path="/host/goldquest/:sessionId" element={<HostGoldQuestPage />} />

        {/* 학생 (플레이어) 게임 */}
        <Route path="/play"                     element={<PlayerJoinPage />} />
        <Route path="/play/game/:sessionId"     element={<PlayerGamePage />} />
        <Route path="/play/goldquest/:sessionId" element={<PlayerGoldQuestPage />} />


        {/* 결과 */}
        <Route path="/result/:sessionId"        element={<ResultPage />} />
        <Route
          path="/results"
          element={
            <TeacherRouteGuard>
              <ResultsHistoryPage />
            </TeacherRouteGuard>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
