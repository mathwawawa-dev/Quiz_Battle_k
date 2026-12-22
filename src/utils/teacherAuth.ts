const TEACHER_UNLOCK_KEY = 'qbk_teacher_unlocked'

/** 현재 탭에서 교사 PIN 인증이 완료되었는지 확인 */
export function isTeacherUnlocked(): boolean {
  try {
    return sessionStorage.getItem(TEACHER_UNLOCK_KEY) === 'true'
  } catch {
    return false
  }
}

/** 현재 탭의 교사 모드 잠금/해제 상태 저장 */
export function setTeacherUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(TEACHER_UNLOCK_KEY, 'true')
    } else {
      sessionStorage.removeItem(TEACHER_UNLOCK_KEY)
    }
  } catch {
    // sessionStorage 사용 불가 환경 무시
  }
}
