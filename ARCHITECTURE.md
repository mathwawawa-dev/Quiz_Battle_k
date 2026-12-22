# 아키텍처 문서 — Gold Quest

## 전체 구조 개요

```
[교사 화면]  ←── Supabase Realtime ──→  [학생 화면 × 40+]
                        │
               [Supabase PostgreSQL]
           (문제 세트, 게임 세션, 플레이어)
                        │
               [Supabase Storage]
                  (문제 이미지)
                        │
             게임 종료 시 GAS API 호출
                        │
               [Google Sheets]
            (결과 기록 — 선생님 열람)
```

## 핵심 파일 역할

| 파일 | 역할 |
|------|------|
| `src/lib/supabase.ts` | Supabase 클라이언트 싱글톤 |
| `src/lib/gas.ts` | GAS API 호출 → Google Sheets 결과 저장 |
| `src/types/index.ts` | 전역 TypeScript 타입 정의 |
| `src/utils/math.ts` | KaTeX 수식 렌더링 유틸 |
| `src/components/ui/MathText.tsx` | 수식 렌더링 공통 컴포넌트 |
| `src/pages/HomePage.tsx` | 홈 / 스타팅 화면 |
| `src/App.tsx` | 라우터 설정 |

## 상태 관리
- **게임 세션 상태:** Supabase Realtime (DB 변경사항 실시간 구독)
- **로컬 UI 상태:** React useState / useReducer
- **전역 상태:** 필요 시 React Context 사용 (Zustand 도입은 복잡도 증가 시 검토)

## 주요 데이터 모델 (src/types/index.ts)

- `QuestionSet` — 문제 세트 (title, questions[])
- `Question` — 문제 단일 항목 (type, content, choices, timeLimit, points)
- `Choice` — 선택지 (text: LaTeX/이미지 지원, isCorrect)
- `GameSession` — 게임 세션 (pin, status, currentQuestionIndex)
- `Player` — 플레이어 (nickname, score, gold, answers)

## 문제 유형
| 유형 | 설명 |
|------|------|
| `multiple_choice` | 객관식 (1개 정답 선택) |
| `multi_select` | 다지선다 (복수 정답 선택) |
| `short_answer` | 주관식 (텍스트 직접 입력) |
| `ox` | OX 퀴즈 |
| `ordering` | 순서 배열 |

## 결과 저장 흐름 (GAS 연동)
1. 게임 종료 → `src/lib/gas.ts`의 `saveResultToSheets()` 호출
2. GAS Web App이 데이터 수신 → Google Sheets에 행 추가
3. 선생님이 Google Sheets에서 결과 열람 / CSV 다운로드
