## 2026-10-16
- 기술 스택: React+TypeScript+Vite 채택 → 컴포넌트 재사용성과 타입 안전성 확보 (Vue는 팀 경험 부족, Next.js는 SSR 불필요)
- 백엔드: Supabase 무료 티어 단독 채택 → Realtime+DB+Storage 올인원, Redis(Upstash) 별도 추가 불필요
- 결과 저장: GAS(Google Apps Script) + Google Sheets 채택 → 선생님이 별도 앱 없이 스프레드시트로 바로 열람 가능
- CSS: Tailwind CSS v4(@tailwindcss/vite) 채택 → 별도 PostCSS 설정 불필요, 빌드 속도 향상 (v3 대비)
- 수식: KaTeX 채택 → MathJax 대비 경량, 실시간 렌더링에 최적화

## 2026-10-17
- 보물상자 보상: 기존 6종 → 8종으로 확장 (gift/trap 신규, multiplier→double·gold→small_gold/big_gold 세분화) → 스펙 요구사항 충족 및 게임 다양성 증가
- 상자 3개 미리 생성 방식 채택(generateThreeChests): 클릭 시점 생성 방식에서 정답 처리 시 미리 생성으로 변경 → "최소 1개 이득 보장" 검사를 결과 확정 후 적용 가능 (클릭 시점이면 3개를 모두 보기 전에 결정 불가)
- steal/gift 자동 처리 결정: 기존 steal은 타겟 선택 UI를 요구했으나, 스펙대로 자동 랜덤 타겟 선택으로 변경 → swap(맞바꾸기)만 타겟 선택 UI 유지 (swap은 골드 차이가 크므로 사용자 판단이 의미 있음)
- CHEST_CONFIG 파일 상단 상수 분리: 매직 넘버 제거 및 확률·골드 범위 커스터마이징 용이성 확보

## 2026-12-23
- 타워디펜스(1·2) 모드 및 미니게임 삭제: Quiz Battle K 전환 및 유지보수 단순화를 위해 사용자 요청으로 제거 → 클래식/골드 퀘스트 2개 모드에 집중
- 문제 세트·이미지 영구 저장: Google Drive(GAS Web App) 채택 — `sets/{setId}.json`과 `images/` 분리 저장 → Base64 JSON 내장은 파일 크기/로딩 저하 우려, Supabase Storage/DB는 7일 일시정지로 제거 예정
- 실시간 게임 백엔드: Firebase Realtime Database(Spark 무료, `asia-southeast1`) 전환 및 Supabase 완전 제거 → Supabase 무료 티어 7일 미사용 자동 일시정지 해소, 30명 실시간 동시 접속(한도 100명) 여유 확보, 약탈/선물/맞바꾸기 경합 방지를 위해 `runTransaction` 적용
- 문제 편집 저장 방식: 매 문제 추가/수정/삭제마다 GAS 호출 대신 로컬 즉시 반영 + `[드라이브 저장]` 버튼 1회 일괄 저장 채택 → GAS 호출 횟수·`LockService` 경합 대폭 감소, 미저장 배지 및 `beforeunload`/뒤로가기 경고로 유실 방지
- 교사 권한 잠금: `Ctrl + Space` 숨김 PIN 모달 + GAS 스크립트 속성(`TEACHER_PIN`) 서버 검증(`verify_teacher_pin`) + `/sets`, `/editor/:setId` 라우트 가드(`TeacherRouteGuard`) 채택 → Vite `VITE_*` 환경변수는 JS 번들에 노출되므로 서버 검증으로 전환, `sessionStorage`로 탭 닫을 시 자동 잠금
- Drive JSON 파일명 규칙: `세트이름_YYMMDD_HHmm.json`(Asia/Seoul 기준) 채택, 내부 `id`는 유지하고 `findSetFile_`/`deleteSet_`는 기존 `{id}.json`과 JSON 내부 `id` 매칭 모두 지원 → 가독성 확보 및 기존 세션/URL 하위 호환 유지
- 배포/푸시 전략: 매 요청마다 `git push` 대신 **로컬 커밋·태그만 수행하고, `git push`는 사용자가 요청할 때 1회만 일괄 실행** → Vercel 무료(Hobby) 플랜 일일 배포 한도(하루 100회) 초과 방지
- 배포/푸시 전략 변경: 매 요청마다 **`[skip ci]`를 붙여 GitHub에 즉시 푸시·백업**하고, **Vercel 배포가 필요할 때만 `[skip ci]` 없는 커밋으로 푸시**하여 배포 → GitHub 원격 백업과 Vercel 일일 배포 한도(100회) 절약을 동시에 달성 (대안: `deploy` 별도 브랜치 운영은 Vercel 대시보드 설정 변경이 필요해 미채택)
