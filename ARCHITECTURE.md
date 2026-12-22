# 아키텍처 문서 — Quiz Battle K

## 전체 구조 개요

```
[교사 PC (유선 LAN)]  ←── Firebase Realtime DB ──→  [학생 크롬북 × 30 (학생 Wi-Fi)]
                              (/pins, /sessions, /players)
                                       │
                        문제 세트/이미지 CRUD (GAS)
                                       │
                             [Google Drive (Quiz_Battle_K)]
                          (sets/{setId}.json, images/*)
                                       │
                       게임 종료/백업 시 GAS API 호출
                                       │
                                [Google Sheets]
                             (게임결과, 문제세트백업)
```

## 핵심 파일 역할

| 파일 | 역할 |
|------|------|
| `src/lib/firebase.ts` | Firebase RTDB 클라이언트 및 세션·PIN·플레이어 CRUD/트랜잭션 |
| `src/lib/gas.ts` | GAS API 호출 → Drive JSON/이미지 CRUD 및 Sheets 결과/백업 저장 |
| `gas/Code.gs` | Google Apps Script Web App 통합 스크립트 |
| `src/types/index.ts` | 전역 TypeScript 타입 정의 |
| `src/utils/math.ts` | KaTeX 수식 렌더링 유틸 |
| `src/components/ui/MathText.tsx` | 수식 렌더링 공통 컴포넌트 |
| `src/pages/HomePage.tsx` | 홈 / 스타팅 화면 |
| `src/App.tsx` | 라우터 설정 |

## 상태 관리
- **게임 세션/플레이어 실시간 상태:** Firebase Realtime Database (`onValue` 구독 + `runTransaction` 경합 방지)
- **문제 세트/문제/이미지:** Google Drive JSON(`sets/`) · 이미지(`images/`) via GAS
- **로컬 UI 상태:** React useState / useReducer
- **세션 복구:** `sessionStorage` + `localStorage` 백업 (`src/utils/gameUtils.ts`)

## 게임 모드 (`GameMode`)
- `classic` — 교사 제어 동시 풀이 클래식 퀴즈
- `gold_quest` — 학생 개별 페이스 풀이 + 보물상자 3개 선택(약탈/맞바꾸기/선물/함정 등)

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
