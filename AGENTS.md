# 프로젝트 규칙 — Quiz Battle K

## 기술 스택
- **프레임워크:** React 19 + TypeScript (Vite 8)
- **스타일링:** Tailwind CSS v4 (@tailwindcss/vite)
- **실시간 동기화:** Firebase Realtime Database (PIN, 세션, 플레이어, 트랜잭션)
- **문제 세트/이미지 저장:** Google Drive JSON(`sets/`) · 이미지(`images/`) via GAS
- **수식 렌더링:** KaTeX
- **라우팅:** React Router DOM v7
- **아이콘:** Lucide React
- **결과 저장/백업:** Google Apps Script (GAS) → Google Sheets

## 폴더 구조
```
src/
├── components/       # 재사용 UI 컴포넌트
│   ├── editor/       # 문제 편집기 관련 컴포넌트
│   ├── game/         # 게임 진행 화면 컴포넌트
│   └── ui/           # 공통 UI (Button, Modal 등)
├── pages/            # 라우트별 페이지 컴포넌트
├── hooks/            # 커스텀 React 훅
├── lib/              # 외부 서비스 클라이언트 (firebase.ts, gas.ts)
├── types/            # TypeScript 타입 정의
├── utils/            # 순수 유틸 함수
└── styles/           # 전역 스타일
gas/
└── Code.gs           # Google Drive/Sheets 통합 GAS Web App 스크립트
```

## 네이밍 컨벤션
- 컴포넌트 파일: PascalCase (`QuestionEditorModal.tsx`)
- 훅 파일: camelCase with `use` prefix (`useGameSession.ts`)
- 유틸 파일: camelCase (`gameUtils.ts`)
- 타입 파일: camelCase (`index.ts`)
- CSS 클래스: Tailwind 유틸리티 우선, 커스텀 필요 시 kebab-case

## 주의사항
- `.env`(`VITE_FIREBASE_*`, `VITE_GAS_ENDPOINT`)는 절대 커밋하지 않음
- 한글 UI 텍스트는 터미널로 절대 수정하지 말 것 (인코딩 깨짐)
- Firebase RTDB `onValue` 구독은 컴포넌트 unmount 시 반드시 unsubscribe
- KaTeX 렌더링 오류는 try-catch로 반드시 처리 (오류 시 원문 표시)
- **Git 푸시 / Vercel 배포 규칙:** 매 요청마다 버전 개정·커밋·태그 후 **`[skip ci]`**를 포함해 `origin main --follow-tags`로 GitHub에 즉시 백업 푸시(Vercel 배포 건너뜀). Vercel 배포가 필요할 때만 `[skip ci]` 없는 커밋으로 푸시해 1회 배포할 것.
