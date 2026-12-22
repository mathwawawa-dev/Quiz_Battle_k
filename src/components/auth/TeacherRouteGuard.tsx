import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { isTeacherUnlocked } from '../../utils/teacherAuth'

interface TeacherRouteGuardProps {
  children: ReactNode
}

/** 교사 PIN 인증이 완료되지 않으면 홈 화면으로 이동 */
export default function TeacherRouteGuard({ children }: TeacherRouteGuardProps) {
  if (!isTeacherUnlocked()) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
