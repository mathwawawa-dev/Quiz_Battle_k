| 버전 | 주요 변경 내역 |
|------|--------------|
| v1.11.249_20261230_2309_함정500G제거 | `PlayerGoldQuestPage` 보물상자 `TRAP` 고정 손실 항목에서 `-500G` 제거(`-5% / -10% / -50G / -100G / -200G`) |
| v1.11.248_20261230_1609_이름글자수기본10및호스트설정추가 | 닉네임 최대 글자 수 기본값을 `8` → **`10`글자**로 변경하고 호스트 게임 생성 모달에서 `2~20`글자 범위로 설정 가능하도록 `maxNicknameLength` 옵션 추가(`types/index.ts`, `firebase.ts`, `QuestionSetsPage.tsx`, `PlayerJoinPage.tsx`) |
| v1.11.247_20261230_1604_탭이탈패널티숫자크기및호스트옵션추가 | `TabPenaltyOverlay` 남은 초 숫자를 문구와 동일 크기(`text-lg font-extrabold`)로 조정, 호스트 게임 생성 옵션 `탭 이탈 시 10초 정지 패널티`(`tabLeavePenalty`, 기본 ON) 추가(`types/index.ts`, `firebase.ts`, `QuestionSetsPage.tsx`, `PlayerGoldQuestPage.tsx`, `PlayerGamePage.tsx`) |
| v1.11.246_20261230_1553_자동새로고침홈대기실제한 | `useAutoUpdate.ts` 자동 새로고침 대상을 홈(`/`)·대기실(`/play`) 화면으로만 제한(`isSafeReloadPath`)하여 게임 진행·연출 중 강제 새로고침 및 보상 누락 방지 |
| v1.11.245_20261230_1514_새배포자동새로고침감지및Vercel배포 | `vite.config.ts` 빌드 시 `version.json` 생성 및 `useAutoUpdate.ts` 훅(`App.tsx` 연결) 추가로 새 배포 감지 시 열린 탭 1회 자동 새로고침 지원(`30초` 주기·탭 복귀 시 체크, 무한 루프 방지 가드 포함) 및 `[skip ci]` 없이 푸시해 Vercel 배포 트리거 |
| v1.11.244_20261230_1509_탭이탈10초정지패널티및Vercel배포 | 게임 진행 중 탭 전환·다른 창 이동 감지 시 복귀 시점부터 **10초 화면·키보드 정지 패널티** 적용(`useTabLeavePenalty.ts`, `TabPenaltyOverlay.tsx` 추가 및 `PlayerGoldQuestPage`·`PlayerGamePage` 연동) 및 `[skip ci]` 없이 푸시해 Vercel 프로덕션 배포 트리거 |
| v1.11.243_20261230_1432_약탈확률감소및중급금화증가및Vercel배포 | `PlayerGoldQuestPage` 보물상자 확률 조정(`약탈` `10% → 5%`, `중급 금화` `22% → 27%`) 및 `[skip ci]` 없이 푸시해 Vercel 프로덕션 배포 트리거 |
| v1.11.242_20261230_1338_Vercel배포 | `[skip ci]` 없이 푸시하여 Vercel 프로덕션 배포 트리거 (`v1.11.235`~`v1.11.241` 일괄 반영: 대기실 헤더 좌측 정렬·환영 문구 펄스·규칙 미리보기 연습/OX 개편, 산타·흑화한 산타·약탈 통합 포물선 코인 엔진, 오답 패널티 C안 및 4회+ 대기시간) |
| v1.11.241_20261230_1216_대기실환영문구펄스및로고간격조정 | `PlayerJoinPage` 대기실 환영 문구에 기존 게임과 동일한 펄스 효과(`animate-continue-pulse`) 적용 및 `Quiz Battle K` 로고와의 간격 확대(`gap-1` → `gap-3`) |
| v1.11.240_20261230_1210_대기실헤더좌측정렬및규칙미리보기연습문구개선 | `PlayerJoinPage` 대기실 `Quiz Battle K` 로고를 실제 게임 헤더와 동일한 좌측 상단(`px-5 pt-3`)에 배치하고 환영 문구를 로고 바로 아래 좌측 정렬로 이동, `LobbyMiniActivities` 규칙 미리보기 상단 라벨을 `연습 N · 게임 시작 전 미리보기` / `연습 N / 2` / `보물상자 선택 (연습)` / `다음 연습으로 이동`으로 변경해 실제 게임 시작과의 혼동 방지 |
| v1.11.239_20261230_0039_오답패널티C안및4회대기시간반영 | `PlayerGoldQuestPage` 오답 패널티 개편: **1회 오답부터 보유 골드 차감(C안: `2→4→6→8→10%` 상한)**, **대기시간은 4회 연속 오답부터(`3→4→5초` 상한, 1~3회는 `1.0초` 최소 피드백 후 이동)**, 안내 문구 `보유 골드의 {pct}%를 잃었습니다.` / `4회 연속 오답부터 대기 시간이 생깁니다.` 반영 |
| v1.11.238_20261230_0027_산타흑화산타약탈통합코인이펙트반영 | 산타·흑화한 산타·약탈 3종 코인 이펙트를 단일 확정 규격(`5연발 · 85ms · 480ms · 상단 포물선 · 단일 rAF`)으로 통일, 헤더 `+XG` 팝인 타이밍 `560ms` 시작/`740ms` 완성(`-260ms`) 및 단일 키프레임(`origin-right`) 정렬, `DarkSantaBatchView` 추가(상위 7명 동시 회수 → `650ms` 대기 → 본인 포함 나머지 참가자 동시 분배, 배지 초록 `300ms`/헤더 `560ms` 분리), `SantaBatchView` 순차 `150ms` 및 문구 `산타가 n명의 골드를 m%씩 모아 {닉네임}님께 선물합니다.`, 약탈 배지→일러스트 포물선 및 C안 `-XG` 태그·비대상 디밍, `scrollbar-gutter: stable` 및 상자 `@keyframes shake` `scale(1.12)` 고정 |
| v1.11.237_20261229_2306_산타10to15프로및학생배지아크연출반영 | `산타`(`gift`) 비율 `7~10%` → `10~15%` 상향, 학생 시점 `SantaBatchView` 추가(4열 배지 순차 회수, C안 흰 배경+컬러 테두리 태그 `16px/800` `G` 세로선 일치, B-2 촘촘한 연속 아크 GPU `translate3d` 단일 rAF 스트림, 실시간 `+총액G` 타이틀, `산타가 n명의 골드를 m%씩 모아옵니다.` 코멘트, 완료 후 상단 헤더 골드 합산·흡수) |
| v1.11.236_20261229_1511_대기실상단배치및규칙미리보기흔들림제거 | 대기실(`PlayerJoinPage`) 상단 정렬 전환·좌측 상단 로고·`{닉네임}님 반갑습니다. 다른 학생들이 입장하면 시작하겠습니다.` 인사 문구 배치·탭 바 상단 고정, `LobbyMiniActivities` 규칙 미리보기 영역 높이(`min-h-[380px]`)·선지 영역(`min-h-[136px]`)·하단 안내/피드백 슬롯(`min-h-[46px]`) 고정으로 단계 전환 시 꿀렁거림 제거 |
| v1.11.235_20261229_1505_규칙미리보기2번OX퀴즈변경 | `LobbyMiniActivities` 규칙 미리보기 2번 문제를 OX 퀴즈(`지구는 태양의 둘레를 돈다.`)로 변경하고 `1` (O) · `2` (X) 키보드 단축키 안내 배너 및 입력 제한(`1~2`) 적용 |
| v1.11.234_20261229_1340_대기실탭바및외곽박스정리및Vercel배포 | `LobbyMiniActivities` 상단 탭 바 회색 배경·테두리 제거(글자형 + 활성 탭 검정 밑줄), 본문 외곽 박스 테두리·그림자 제거, 선지 ↔ 하단 파란 키보드 배너 간격 확대(`48px`) 및 Vercel 배포 |
| v1.11.233_20261229_1331_Vercel배포 | `[skip ci]` 없이 푸시하여 Vercel 배포 트리거 (`v1.11.231` 뒤늦은 입장 옵션, `v1.11.232` 순서배열 정답 누락·재게임 로딩 수정 반영) |
| v1.11.232_20261229_1239_순서배열정답누락및재게임로딩수정 | ① 엑셀 업로드(`excelImport.ts`) 순서배열(`ordering`) 문항의 `correctAnswer`(정답 ID 순서 JSON) 누락 수정 + `gameUtils.ts` `getOrderingCorrectOrder` fallback 추가(기 업로드 세트도 원본 순서로 정상 채점·힌트 표시), ② `useQuestions.ts` 빈 배열 캐시 차단·동시 요청 중복 제거(`inFlightSetRequests`), `PlayerGoldQuestPage.tsx` 문제 로딩 실패 시 오류 문구 및 `다시 불러오기` 버튼 표시 |
| v1.11.231_20261229_1235_게임중뒤늦은입장허용옵션추가 | 게임 진행 중 신규 학생 뒤늦은 입장을 기본 허용하고 옵션(`allowLateJoin`, 기본 ON)으로 차단 가능하도록 개선(`types/index.ts`, `firebase.ts`, `QuestionSetsPage.tsx` 체크박스, `PlayerJoinPage.tsx` 등록·즉시 진입 및 안내 문구 분기). 기존 동일 닉네임 재입장은 항상 허용 |
| v1.11.230_20261229_1155_대기실아바타비활성및상단테두리제거 | `LobbyMiniActivities` `아바타(준비중)` 탭 클릭 완전 비활성화(`disabled`, 기본 탭 `규칙 미리보기`), `PlayerJoinPage` 대기실 상단 `참여 완료` 영역 박스 테두리·그림자 제거 및 Vercel 배포 |
| v1.11.229_20261229_1150_대기실미니활동추가및Vercel배포 | 대기실(`PlayerJoinPage`)에 `LobbyMiniActivities` 추가(아바타 `준비중`·이름 옆 아바타 미표시, 키보드 체험형 `규칙 미리보기`(문제→오답 재도전→정답→상자 둥둥·흔들림·팝인→Space/Enter 다음 문제), `minesweeper.online` 스타일 9×9 `지뢰찾기`+B-2-2 스마일+좌우 동시클릭). `[skip ci]` 없이 푸시해 Vercel 배포 트리거(`v1.11.224`~`v1.11.229` 일괄 반영) |
| v1.11.228_20261229_0338_주관식복수정답인정기능추가 | `gameUtils.ts` `checkAnswer` 주관식(`short_answer`) 쉼표(`,`) 구분 복수 정답 인정 지원(`단군왕검, 단군할아버지, 단군` 등), `ChoiceList.tsx` 복수 정답 입력 안내 문구 추가 |
| v1.11.227_20261229_0336_선지순서섞기기본켬 | `QuestionSetsPage` 게임 생성 모달의 `선지 순서 섞기` 체크박스 기본값을 ON(`true`)으로 변경 |
| v1.11.226_20261229_0335_0골드시배수보상대체 | `PlayerGoldQuestPage` 보유 골드 `0G`일 때 `골드 2배`/`골드 3배` 가중치를 `0`으로 제외하고, 안전장치로 `medium_gold`/`big_gold`(+N골드)로 대체되도록 수정 |
| v1.11.225_20261229_0333_선지순서섞기옵션추가 | 게임 생성 옵션에 `선지 순서 섞기`(`shuffleChoices`) 체크박스 추가(`types/index.ts`, `firebase.ts`, `QuestionSetsPage.tsx`), `PlayerGoldQuestPage.tsx`에서 활성 시 문항별 선지 셔플(OX 고정, 숫자 단축키 동기화) |
| v1.11.224_20261229_0330_수식선지2열자동배치개선 | `gameUtils.ts` `shouldUseTwoColumnChoices`에 `estimateVisualWidth` 추가(`\frac`·`\sqrt`·기호 명령 등을 실제 화면 폭 기준으로 계산)해 짧은 분수·근호 수식 선지가 2열(`2×2`)로 배치되도록 개선 |
| v1.11.223_20261229_0308_지난결과수식적용및Vercel배포 | `ResultsHistoryPage` 문항별 정답률 문제 텍스트에 `MathText` 적용 및 `[skip ci]` 없이 푸시하여 Vercel 배포 트리거(`v1.11.204`~`v1.11.223` 일괄 반영) |
| v1.11.222_20261229_0306_결과화면문항별정답률수식적용 | `ResultPage` 호스트 `문항별 정답률` 탭 문제 텍스트에 `MathText`(KaTeX 캐시·메모이제이션 적용) 연동 |
| v1.11.221_20261229_0305_고정함정10배보유조건반영 | `PlayerGoldQuestPage` 고정 골드 함정(`-50G/-100G/-200G/-500G`) 등장 조건을 보유 골드 `10배 이상`(`currentGold >= o.value * 10`)으로 상향해 모든 함정 최대 손실을 `10%` 이하로 통일 |
| v1.11.220_20261229_0301_입장시각서버타임스탬프통일 | `firebase.ts` `addPlayer`의 `joinedAt`을 기기 로컬 시각 → `serverTimestamp()`로 변경(`mapPlayer`에서 숫자 타임스탬프 ISO 변환 하위 호환)하여 기기 시계 오차로 인한 대기실 입장순 뒤바뀜 해결 |
| v1.11.219_20261229_0254_Firebase서버시각기반타이머동기화 | 크롬북·호스트 기기 시계 오차(8초 등) 해결: `firebase.ts`에 `.info/serverTimeOffset` 구독(`subscribeServerTimeOffset`) 추가, `useGameSession` `startedAt` 및 `getServerNow()` 서버 시각 기준 통일, `HostGoldQuestPage`·`PlayerGoldQuestPage` 잔여시간 계산에 적용 |
| v1.11.218_20261229_0238_연속오답패널티및연빨강경고반영 | `PlayerGoldQuestPage` 연속 오답 패널티 반영(`1→2초`, `2→3초`, `3→4초`+연빨강 `#ef4444` 경고 `"4회 연속 오답 시 골드를 일부 잃습니다."`, `4+→5초`+골드 `1~5%` 랜덤 차감·`"{n}회 연속 오답! 골드의 {pct}%를 잃습니다."`, 정답 시 초기화) |
| v1.11.217_20261229_0233_KaTeX폰트선로딩및캐시최적화 | 크롬북 수식 지연(FOIT) 해결: `math.ts`에 핵심 KaTeX 폰트(`KaTeX_Main` 400/700, `KaTeX_Math` italic 400) 선로딩 및 `renderMath` 결과 캐시(`Map`) 추가, `MathText` `React.memo` 적용 |
| v1.11.216_20261229_0206_경기종료타이머즉시전환보완 | `PlayerGoldQuestPage` 메인 타이머 `0` 도달 시 `0.6초` 내 즉시 결과 화면 전환(호스트 백그라운드 탭 지연 대비) 및 종료 시 모핑 고스트·타이머 즉시 정리, `HostGoldQuestPage` `visibilitychange` 재계산 추가 |
| v1.11.215_20261229_0202_고정함정보유골드초과조건통일 | `PlayerGoldQuestPage` 고정 골드 함정(`-50G/-100G/-200G/-500G`)은 보유 골드가 해당 금액보다 클 때만 등장하도록 변경, `'보유 골드 전액 감소'` 문구 제거 |
| v1.11.214_20261229_0158_함정500G최소보유조건및표시개선 | `PlayerGoldQuestPage` 함정(`trap`) `-500G`는 보유 골드 `500G` 이상일 때만 등장하도록 제한, 고정 골드 함정 문구를 실제 차감 금액 기준(`-{actualLoss}G 손실` / 전액 감소 시 `보유 골드 전액 감소`)으로 표시 |
| v1.11.213_20261229_0153_함정고정골드손실항목추가 | `PlayerGoldQuestPage` 함정(`trap`) 손실 구성을 `-5% / -10% / -50G / -100G / -200G / -500G` 6종 랜덤으로 변경(이미지 매핑: `-5%·-50G` 고오스 / `-10%·-100G·-200G` 고우스트 / `-500G` 팬텀, 0G 하한 클램핑) |
| v1.11.212_20261229_0141_보물상자확률가중치93반영 | `PlayerGoldQuestPage` `CHEST_CONFIG` 가중치 반영(총합 `93`: `SMALL 27 / MEDIUM 22 / BIG 14 / DOUBLE 5 / TRIPLE 1 / STEAL 10 / GIFT 1 / DARK_SANTA 1 / TRAP 7 / SWAP 5 / NOTHING 0`) |
| v1.11.211_20261229_0117_산타흑화한산타및확률표재조정 | 2단계 완료: `PlayerGoldQuestPage` `CHEST_CONFIG` 100% 재조정(`NOTHING: 0`, `GIFT→산타: 1`, `DARK_SANTA→흑화한 산타: 1`, `SMALL 28 / MEDIUM 22 / BIG 12 / DOUBLE 6 / TRIPLE 1 / STEAL 16 / TRAP 7 / SWAP 6`), `산타`(15G 이상 1순위 랜덤 7명 7~10% 흡수·최소 1G) 및 `흑화한 산타`(10명 이상 등장·본인 제외 상위 7명 10% 걷어 본인·상위 7명 제외 전원 분배·동점 셔플·자투리 최하위부터 +1G) 즉시 발동 구현 |
| v1.11.210_20261229_0115_흑화한산타webp이미지추가 | 1단계 완료: `img/01/산타(암흑).png`(1.15MB)를 기존 `산타.webp`와 동일 규격(`512×341`, RGB, 20.1KB)의 `public/img/01/산타(암흑).webp`로 변환·추가 |
| v1.11.209_20261229_0042_닉네임띄어쓰기금지 | `PlayerJoinPage` 참가 닉네임 및 `HostLobbyPage` 닉네임 수정 입력·제출 시 모든 공백(`\s+`) 자동 제거 처리 |
| v1.11.208_20261228_2338_로비정렬버튼차분화및PIN3자리간격 | `HostLobbyPage` 정렬 토글 버튼(`입장순`/`오름차순`) 이동·그림자 효과 제거 및 차분한 플랫 스타일로 변경, 대기실 PIN 3자리씩 간격(`gap-8 sm:gap-12`) 분리 표시 |
| v1.11.207_20261228_2331_호스트정렬PIN결과탭무한대개선 | 호스트 대기실 디폴트 입장순+단일 토글 버튼(`입장순`/`오름차순`), 호스트 골드퀘스트 헤더 3분할(중앙 타이머·우측 `PIN` 태그 3자리씩 띄어쓰기+클릭 복사), 호스트 `게임 종료!` 상단 탭(`최종 순위`/`문항별 정답률`/`학생별 상세`), 호스트·플레이어 무제한 타이머 `Infinity` 아이콘 교체 |
| v1.11.206_20261228_2232_교사지난결과보기페이지추가 | 5단계 구현: 교사 전용 `ResultsHistoryPage.tsx`(`Drive _index.json` 목록 조회·삭제·문항별 정답률 정렬·학생별 상세 펼침·CSV 내보내기) 생성, `App.tsx` `/results` 라우트 추가(`TeacherRouteGuard`), `HomePage.tsx` 교사 모드 `'지난 결과 보기'` 버튼 추가 |
| v1.11.205_20261228_2223_Drive결과JSON저장연동 | 3·4단계 구현: `gas/Code.gs`에 `results/` 경기별 JSON + `_index.json` 목차(`save_result_detail`, `list_results`, `get_result`, `delete_result`) 추가(기존 `게임결과` 시트 유지), `src/lib/gas.ts` 클라이언트 함수 추가, `ResultPage.tsx` 호스트 진입 시 시트+Drive JSON 병행 자동 저장 |
| v1.11.204_20261228_2218_문항별정답통계Firebase기록 | 1·2단계 구현: `src/types/index.ts`에 `QuestionStat`·`DetailedResultPayload`·`ResultSummaryItem` 타입 추가, `src/lib/firebase.ts`에 별도 경로(`qStats/{sessionId}/{playerId}/{questionId}`) 누적·조회 함수(`recordQuestionAttempt`, `getSessionQuestionStats`) 추가, `PlayerGoldQuestPage` 채점 직후 비동기 누적 기록 연동 |
| v1.11.203_20261228_1350_Vercel배포 | `v1.11.202`까지의 변경 사항을 `[skip ci]` 없이 푸시하여 Vercel 배포 트리거 |
| v1.11.202_20261228_0009_타임아웃안내문구수정 | `PlayerGoldQuestPage` 타겟 선택 제한시간 안내 문구 `"카운트가 지나면 다음 문제로 넘어갑니다."` → `"시간이 지나면 다음 문제로 넘어갑니다."` 변경 |
| v1.11.201_20261227_2308_계속문구투명도펄스적용 | `index.css`에 `.animate-continue-pulse`(`opacity: 1 → 0.45`, `1.9s ease-in-out infinite`) 추가, `PlayerGoldQuestPage` 상자 공개 화면 및 타겟 결과 피드백 화면의 `"화면을 눌러 계속합니다."` 문구에 적용 |
| v1.11.200_20261227_2232_타겟남은시간10초변경 | `PlayerGoldQuestPage` 타겟 선택 카운트다운 `15초` → `10초` 변경 |
| v1.11.199_20261227_2227_상자둥둥시작점끊김수정 | `PlayerGoldQuestPage` `@keyframes chestFloat` 시작/종료 지점을 `translateY(2.25px)` → `translateY(0)`으로 변경(`0% → 25% -2.25px → 75% +2.25px → 100% 0`), `animation-delay`(`0s / 0.4s / 0.8s`) 대기 후 아래로 툭 떨어지던 끊김 현상 해결 |
| v1.11.198_20261227_2221_타겟모핑샘플13및간격확대 | `PlayerGoldQuestPage` 타겟 모핑을 `타겟전환_모핑_샘플13.html` 설정으로 반영(대기 `1250ms` · 이동 `380ms` · 투명도 `0.05→1.00` · 문구1+명단 `0/320ms` · 시간·경고 `3000ms` 및 등장 시 15초 카운트다운 시작), 안내 문구~남은 시간 상단 간격 `14px` → `22px` 확대 |
| v1.11.197_20261227_2139_타겟선택문구C안반영 | `PlayerGoldQuestPage` 타겟 선택 안내 문구를 C안(`"상대를 선택하여 ..."` 행동 유도형)으로 변경 |
| v1.11.196_20261227_2105_GPU성능최적화 | `PlayerGoldQuestPage` 상자→타겟 모핑을 `left/top/width/height`에서 GPU `transform: translate3d + scale`로 전환, `.chest-float-wrap` 상시 `will-change: transform` 제거, `HostGoldQuestPage` 헤더 `backdrop-blur` 제거(`bg-white/95 backdrop-blur` → `bg-white`) |
| v1.11.195_20261227_0424_타겟모핑샘플9타이밍반영 | `PlayerGoldQuestPage` 상자→타겟 PPT 모핑 타이밍을 `타겟전환_모핑_샘플9.html` 기준으로 갱신(대기 `1150ms` · 이동 `580ms` · 문구1 `700/220ms` · 문구2·3 동시 `1680ms` · 명단 `1820/260ms`) |
| v1.11.194_20261227_0401_타겟결과B안인플레이스피드백 | `PlayerGoldQuestPage` 타겟 선택 후 노란 카드(`reward`) 이동 제거 → B안 인플레이스 결과 피드백 전환 적용(우측 이미지 고정, 명단·기존 문구 `10ms` 제거 → 결과 수치 `32px`·코멘트 `16px` `160ms` 동시 페이드 → `400ms` 후 `"화면을 눌러 계속합니다."` `24px/700/0.02em/#000` 가운데·`pt-[28px]` 등장, 전체 화면 클릭·`Space`/`Enter` 계속, 중복 클릭 방지) |
| v1.11.193_20261227_0323_타겟전환PPT모핑및남은시간개편 | `PlayerGoldQuestPage` 상호작용 상자(`약탈`/`맞바꾸기`/`선물`) 개봉 후 PPT 모핑 전환 적용(대기 `1050ms` → 이동 `580ms` `cubic-bezier(0.4, 0, 0.2, 1)`, 문구1 `40/220ms` · 문구2 `960/220ms` · 문구3 `1040/200ms` · 명단 `1120/260ms` 페이드, 명단 등장 시 15초 카운트다운 시작), 카운트다운 표기 `"남은 시간: {n}초"`(동일 `16px`, 3초 이하 숫자만 빨강) 변경 |
| v1.11.192_20261227_0202_상호작용상자0_5초자동전환 | `PlayerGoldQuestPage` `맞바꾸기`/`약탈`/`선물` 상자 개봉 시 존버 방지용 `0.5초` 자동 타겟 선택 전환(`autoTargetTimerRef`) 및 안내 문구(`"잠시 후 대상을 선택합니다..."`) 추가 |
| v1.11.191_20261227_0158_타겟선택상자이미지좌우배치 | `PlayerGoldQuestPage` 타겟 선택 화면 이모지 제거 → 좌측 설명 1줄(질문 문구 제거)+카운트다운 / 우측 직전 상자 이미지(`194px`, `translateY(-4%) scale(1.58)`, `mix-blend-multiply`) 배치로 개편 (`타겟선택_상자이미지_샘플.html` 동기화) |
| v1.11.190_20261227_0140_약탈타겟문구수정 | `PlayerGoldQuestPage` 타겟 선택 문구 `"누구의 골드를 약탈할까요?"` → `"누구의 골드를 가져올까요?"` 변경 |
| v1.11.189_20261227_0120_상자타이틀중앙정렬및보상별코멘트 | `PlayerGoldQuestPage` 헤더의 `"화면을 눌러 계속"` 제거 → 상자 화면 타이틀 자리로 이동(`"화면을 눌러 계속합니다."`), 타이틀을 헤더~상자 세로 정중앙(`items-center`) 배치, 하단 문구를 개봉 후 보상별 한 줄 코멘트(`getRewardComment`)로 전환 |
| v1.11.188_20261227_0113_상자화면문구및세로중앙정렬반영 | `PlayerGoldQuestPage` 보물상자 화면 JSON 반영 (`정답 보너스`·상단 보조문구·보상 보조문구 숨김, 타이틀 `"상자를 선택하세요!"` `24px`/`700`/`0.02em`, 보상 문구 `24px`/`700`/`0.02em`, 하단 문구 `15px`/`500`/`#3c6eaf`), `grid-rows-[1fr_auto_1fr]`로 상자 3개를 헤더 아래 세로 정중앙 고정·타이틀 상단 배치 |
| v1.11.187_20261227_0050_상자공개후전체영역클릭확대 | `PlayerGoldQuestPage` 보물상자 공개(`"화면을 눌러 계속"`) 시 `max-w-[600px]`를 내부 컨테이너로 분리해 헤더 아래 전체 영역이 클릭되도록 수정 |
| v1.11.186_20261227_0046_클릭한상자코인샤워위치동기화 | `CoinShower`에 `origin` 좌표 prop 추가, `PlayerGoldQuestPage`에서 클릭한 상자 버튼 위치(`getBoundingClientRect`)에서 코인 샤워가 솟구치도록 수정 (타겟 선택 보상 결과는 기존 중앙 유지) |
| v1.11.185_20261227_0040_보물상자간격확대 | `PlayerGoldQuestPage` 보물상자 3개 영역 `max-w-[520px]` → `max-w-[600px]`, 상자 간격 `gap-[20px]` → `gap-[40px]` 확대 |
| v1.11.184_20261227_0029_보상이미지WebP압축및미사용정리 | `public/img/01/` 미사용 11종을 `img/미사용/`으로 이동, 사용 중인 39종(`닫힌상자`+보상 38종)을 `512px` 이하 WebP(품질 82)로 압축 변환(`57.42MB` → `0.75MB`, **98.7% 절감**), `PlayerGoldQuestPage` 확장자 `.webp` 갱신 |
| v1.11.183_20261226_2359_함정고오스고우스트다중이미지반영 | `public/img/01/` 신규 7종 복사(`포켓몬고오스2.png`, `포켓몬고우스트2~7.png`) 및 `PlayerGoldQuestPage` `trap_5`(2종)·`trap_10`(7종) 다중 랜덤 매핑 반영 |
| v1.11.182_20261226_2326_보상이미지다중랜덤매핑반영 | `public/img/01/` 신규 8종 복사(`황금열쇠2.png`, `네잎클로버2.png`, `포켓몬나옹2.png`, `포켓몬딜리버드2·3.png`, `포켓몬팬텀2·3.png`, `흙.png`), `PlayerGoldQuestPage` `REWARD_IMAGES` 다중 배열 랜덤 지원(`double`, `steal_25`, `steal_30`, `trap_15`, `nothing`) 및 상자 생성 시 1회 `imageFile` 확정 적용 |
| v1.11.181_20261226_2304_중형대형보물이미지4종교체 | `public/img/01/` 신규 4종 복사 및 `PlayerGoldQuestPage` `REWARD_IMAGES` 중형/대형 보물 이미지 교체 (`에메랄드3.png`, `루비3.png`, `지팡이1.webp`, `지팡이4.webp`) |
| v1.11.180_20261226_2233_보상이미지23종최종매핑반영 | `public/img/01/` 신규 10종 복사 및 `PlayerGoldQuestPage` `REWARD_IMAGES`·`getRewardImageUrl` 23종 매핑 반영 (`steal_5~30`, `trap_5~15`, 중형/대형 보물, 배수 보너스 이미지 교체) |
| v1.11.179_20261226_2227_함정15퍼센트추가및샘플갱신 | `PlayerGoldQuestPage` `CHEST_CONFIG.TRAP.losePcts`에 `15%` 추가 (`[5, 10, 15]`), `보상이미지_매핑_샘플.html`에 `포켓몬고우스트.png`·`포켓몬팬텀1~3.png`(총 55장) 및 `steal_5`·`steal_30`·`trap_15` 슬롯(총 23종) 반영 |
| v1.11.178_20261226_2220_약탈5_30퍼센트추가 | `PlayerGoldQuestPage` `CHEST_CONFIG.STEAL.pcts`에 `5%`, `30%` 추가 (`[5, 10, 15, 20, 25, 30]`) |
| v1.11.177_20261226_2214_보상이미지20종매핑및인플레이스개봉 | `public/img/01/` 보상 이미지 20종 반영, `PlayerGoldQuestPage` 상자 선택 시 `340ms` 흔들림·전체 둥둥 정지 후 같은 화면에서 보상 이미지 교체(`1.58x`/`-4%`, `mix-blend-mode: multiply` 상위 버튼 이동)·하단 문구 표시·상단 중앙 `"화면을 눌러 계속"` 안내 적용 (클릭/`Space`/`Enter` 진행, 함정 토스트 판별 보완) |
| v1.11.176_20261226_1836_닫힌상자무박스플로팅적용 | `PlayerGoldQuestPage` 보물상자 선택 화면을 무박스 투명 플로팅 이미지(`public/img/닫힌상자.png`, `4.5px`/`2.8s`/`0.4s`, `scale(1.58)`, `mix-blend-multiply`, 호버 시 부유 정지 및 `scale(1.1) rotate(-3deg)`, 라벨 숨김)로 변경 |
| v1.11.175_20261226_1820_플로팅샘플2제목클릭연동 | `닫힌상자_플로팅_샘플2.html`에서 `A·B·E·F`안 제목 클릭 시 해당 프리셋 설정으로 디버그 패널·LIVE 미리보기가 즉시 변경되도록 연동 |
| v1.11.174_20261226_1759_닫힌상자플로팅샘플2ABEF | `미세`·`보통` 사이 2단계(`약함 4.5px`, `살짝 5.5px`) 추가 및 `C`·`D`안 제외 `A`·`B`·`E`·`F`안 비교 샘플 HTML(`닫힌상자_플로팅_샘플2.html`) 제작 |
| v1.11.173_20261226_0444_닫힌상자플로팅모션디버그샘플제작 | 2안 기반 무박스 플로팅·상자 라벨 제거·호버/선택 배경 완전 투명 유지·상시 둥둥 모션 강도 디버그 샘플(`닫힌상자_플로팅_샘플.html`) 제작 |
| v1.11.172_20261226_0433_닫힌상자선택샘플제작 | `img/닫힌상자.png` 기반 보물상자 3개 선택 UI 비교 및 실시간 디버그 샘플 HTML(`닫힌상자_선택_샘플.html`) 제작 |
| v1.11.171_20261226_0256_골드이벤트의존성원시값분리 | `PlayerGoldQuestPage` 골드 변동 감지 `useEffect` 의존성을 `me?.lastGoldEvent` 객체에서 원시값(`lastEventType`, `lastEventAt`)으로 분리해 Firebase 스냅샷마다 발생하는 불필요한 재평가 제거 |
| v1.11.170_20261226_0241_함정토스트문구간소화 | `PlayerGoldQuestPage` 및 `토스트_문구정리.html` 함정 토스트 문구 `골드 {N}G를 잃었습니다...` → `{N}G를 잃었습니다` 변경 |
| v1.11.169_20261226_0239_토스트4종문구개정및맞바꾸기파란색 | `Player` `lastGoldEvent` 필드 추가(`firebase.ts`), `PlayerGoldQuestPage` 토스트 4종 문구 개정(`골드 {N}G를 잃었습니다...`, `{N}G를 도둑맞았습니다...`, `{N}G를 선물받았습니다.`, 맞바꾸기 `지갑이 바뀌었어요!` 파란색), `토스트_문구정리.html` 갱신 |
| v1.11.168_20261226_0226_토스트타이밍페이드적용 | `PlayerGoldQuestPage` 헤더 토스트 타이밍 적용(지속 `3000ms` → 페이드아웃 `400ms` → 공백 `300ms` → 잔여시간 페이드인 `400ms`) |
| v1.11.167_20261226_0207_함정5_10퍼센트및빈상자확률축소 | `PlayerGoldQuestPage` 및 `보물상자_효과정리.html` 함정 손실률 `[5, 10]%` 랜덤·확률 5%, 빈 상자 확률 5% 변경(소형 29%·중형 20%로 총 100% 유지) |
| v1.11.166_20261226_0202_타겟선택4열가로형균일너비적용 | `PlayerGoldQuestPage` 타겟 선택 박스를 JSON 설정(`max-w-[850px]`, 4열 가로 1줄형, `16px`, 이름 `#000000`/골드 `#0000ff`, `px-[16px] py-[14px]`, `gap-[10px]`, `rounded-[12px]`, `shadow-[1.5px]`, `w-full min-w-0` 균일 너비)으로 변경 |
| v1.11.165_20261226_0149_타겟선택카운트다운15초변경 | `PlayerGoldQuestPage` 및 `보물상자_효과정리.html` 타겟 선택 카운트다운 `10초` → `15초` 변경 |
| v1.11.164_20261226_0136_골드2배3배설명문구간소화 | `PlayerGoldQuestPage` 및 `보물상자_효과정리.html` 골드 2배/3배 설명에서 `(+150G)`/`(+300G)` 추가 문구 제거 |
| v1.11.163_20261226_0121_중형보물·3배·2배무상한·약탈4단계·카운트경고 | `PlayerGoldQuestPage` 순서 안내 문구 확대(`text-xs`→`text-[15px]`), 중형 보물(`50~80G`, 15%)·골드 3배(1%) 추가 및 확률 재조정(총 100%), 골드 2배 상한선 제거, 약탈 비율 `[10, 15, 20, 25]%` 고정, 타겟 선택 카운트다운 하단 경고 문구 추가 |
| v1.11.162_20261225_2049_다중선택유지색상200고정 | `PlayerGoldQuestPage`·`PlayerGamePage` 다중 선택(`multi_select`) 시 마우스를 치워도 오버 색상(`CHOICE_SELECTED_COLORS`, `bg-*-200`)이 유지되도록 수정 |
| v1.11.161_20261225_2046_선지색상50단계밝게적용 | `PlayerGoldQuestPage`·`PlayerGamePage` `CHOICE_COLORS` 기본 색상을 Tailwind `*-50` 단계로 밝게 조정 (오버/클릭 `*-200` 유지, 1안 적용) |
| v1.11.160_20261225_2042_순서안내검정및문제너비1_2배확대 | `PlayerGoldQuestPage` 순서 배열 안내 문구 회색 → `text-black` 변경, `PlayerGoldQuestPage`·`PlayerGamePage` 문제/선지/제출 영역 너비를 `max-w-lg`(`512px`) → `max-w-[614px]`(1.2배)로 확대 |
| v1.11.159_20261225_2038_짧은선지2열자동배열 | `gameUtils.ts` `shouldUseTwoColumnChoices` 추가, `PlayerGoldQuestPage`(객관식·다지선다·순서배열) 및 `PlayerGamePage`(객관식·다지선다)에서 모든 선지가 짧으면 2열(`grid-cols-2`), 하나라도 길면 1열(`grid-cols-1`)로 자동 배열 |
| v1.11.158_20261225_2036_순서배열제출단축키추가 | `PlayerGoldQuestPage` 순서 배열 문제에서도 모든 선지 선택 후 `Space`/`Enter`/`NumpadEnter`로 제출되도록 단축키 확장 |
| v1.11.157_20261225_2031_토스트헤더중앙이동및재접속골드초기화 | `PlayerGoldQuestPage` 빨강 배경 고정 토스트 제거 → 헤더 중앙에서 잔여시간을 잠시 대체하도록 변경(손실 빨강/증가 초록 텍스트), `playersLoading` 대기 및 최초 로드 시 최종 골드 즉시 표시(0→N 카운트업·토스트 방지) |
| v1.11.156_20261225_2023_G단위복원및헤더E6흡수이펙트적용 | 전체 골드 단위를 `Gold` → `G`로 복원(간격 `ml-[0.12em]` 유지), `PlayerGoldQuestPage` 헤더 배치 변경(좌 아이디 · 중 잔여시간 · 우 보유골드), `G` 포함 E6 흡수 이펙트(`pop 180ms → 정지 650ms → 흡수 420ms → 카운트 460ms`, 흰 외곽선) 적용, 좌측 하단 스피커 테두리 제거 및 아이디 좌측선 정렬 |
| v1.11.155_20261225_1941_헤더아이디검정및하단선1_5px | `PlayerGoldQuestPage` 상단 헤더 닉네임 색상 `text-black`, 하단 구분선 `border-b-[1.5px] border-black` 변경 |
| v1.11.154_20261225_1939_음소거버튼좌측하단이동 | `PlayerGoldQuestPage` 음소거(스피커) 버튼을 상단 헤더에서 좌측 하단 고정 위치(`fixed bottom-5 left-5 z-20`)로 이동 |
| v1.11.153_20261225_1934_Gold단위통일및플레이어헤더F안적용 | 전체 골드 단위를 `G` → `Gold`로 통일(`PlayerGoldQuestPage`, `HostGoldQuestPage`, `ResultPage`), 플레이어 상단 헤더를 F안(타이포 강조·투명 스피커/타이머·`grid` 겹침 방지)으로 변경, 무한대(`∞`) 기호 크기 확대 |
| v1.11.152_20261225_1914_전체앰버버튼호버반전1안적용 | `Button`(primary) 및 전체 앰버 버튼(`게임 참여`, `문제 세트 만들기`, `게임 시작`, `새 문제 세트`, `만들기`, `대기실 생성하기`, `다음 문제 풀기`, `제출`, `첫 화면으로`, `적용`)을 1안(`bg-amber-300 hover:bg-amber-400`)으로 통일 |
| v1.11.151_20261225_1906_순서배열선택색상blue200적용 | `PlayerGoldQuestPage` 순서 배열 선지 선택/마우스 다운 색상을 OX X 버튼 호버 색상(`bg-blue-200`)으로 변경 (B안 적용) |
| v1.11.150_20261225_1855_순서배열4안하늘색적용 | `PlayerGoldQuestPage` 순서 배열 선지에 4안 적용(미선택 `bg-white hover:bg-sky-50` → 선택 `bg-sky-100 border-black`, 검정 배지·눌림 효과) |
| v1.11.149_20261225_1846_순서배열선지색상통일 | `PlayerGoldQuestPage` 순서 배열 선지 색상을 미선택 `bg-white border-black` / 선택 `bg-amber-50 border-black`으로 통일 |
| v1.11.148_20261225_1842_순서배열선지스타일통일및제출버튼문구 | `PlayerGoldQuestPage` 순서 배열 선지에 선택 시 눌림 효과(`shadow-none translate-x/y`) 적용, 크기·간격·색상(`CHOICE_COLORS`, `py-4 px-5`, `w-7 h-7 rounded-lg`)을 다중선택 선지와 통일, `순서 제출하기 ✓` → `제출` 변경 |
| v1.11.147_20261225_1837_보상카드그림자제거및다음문제버튼통일 | `PlayerGoldQuestPage` 보상 공개 카드의 그림자 제거(`border-2 border-black` 유지), `다음 문제 풀기` 버튼에 메인 버튼 스타일(`border-2 border-black shadow-[3px_3px_0_#000000]` + hover/active 눌림 효과) 적용 |
| v1.11.146_20261225_1827_게임모드설명요약및체크표시제거 | `QuestionSetsPage` 골드 퀘스트 모드 설명 문구 요약 및 골드 퀘스트·클래식 퀴즈 하단 요약의 `✓` 표시 제거 |
| v1.11.145_20261225_0543_결과화면배지가로폭복원 | `ResultPage` 순위 배지 목록·정답률 박스·하단 영역 가로 폭을 `max-w-md` → `max-w-xl`로 원상복구 |
| v1.11.144_20261225_0539_결과화면로고크기복원및배지폭축소 | `ResultPage` 1줄 고정 상단바·검정 줄 제거, `Quiz Battle K` 크기(`text-xl`) 및 중앙 순위 문구(`text-3xl`) 복원, 순위 배지 목록·정답률 박스·하단 폭을 `max-w-xl` → `max-w-md`로 축소 (`첫 화면으로` 버튼 유지) |
| v1.11.143_20261225_0534_결과화면상단바정중앙및첫화면으로버튼 | `ResultPage` 상단바 순위 문구 가로 정중앙 고정(`absolute left-1/2 -translate-x-1/2`), 홈 아이콘을 `첫 화면으로` 텍스트 버튼으로 변경, `Quiz Battle K` 로고 크기를 버튼 폭에 맞춰 축소(`text-[11px] sm:text-[11.5px]`) |
| v1.11.142_20261225_0531_결과화면1줄고정상단바적용 | `ResultPage` 상단바를 추천 1(`sticky top-0 z-20 bg-white border-b-2 border-black`, 좌측 `Quiz Battle K` · 중앙 순위 문구 · 우측 홈 버튼 1줄 고정)로 변경 |
| v1.11.141_20261225_0528_결과화면상단바고정샘플제작 | 결과 화면 상단바 고정(1줄/2줄·불투명/블러/투명·하단 검정 선) 비교 샘플 HTML(`결과화면_상단바고정_샘플.html`) 제작 |
| v1.11.140_20261225_0512_결과화면홈버튼shimmer및섀도우보정 | `ResultPage` 우측 상단 홈 아이콘 버튼에 `btn-shimmer-soft` 추가 및 버튼 크기 비율에 맞춰 섀도우 `3px` → `2px` 보정 |
| v1.11.139_20261225_0508_결과화면우상단홈아이콘버튼적용 | `ResultPage` 하단 `홈으로` 버튼을 제거하고 우측 상단에 추천 2(앰버 정사각 `Home` 아이콘 + `게임 참여` 버튼과 동일한 `border-2 border-black shadow-[3px_3px_0_#000000]`) 적용 |
| v1.11.138_20261225_0500_최종순위제목삭제및홈버튼샘플제작 | `ResultPage` `최종 순위` / `최종 골드 순위` 제목 및 여백 제거(`pb-8`→`pb-4`, `py-6`→`pt-2 pb-6`), 우측 상단 홈 아이콘 버튼 샘플 HTML(`결과화면_홈버튼우상단_샘플.html`, 6종) 제작 |
| v1.11.137_20261225_0445_나머지순위보기텍스트링크꺾쇠적용 | `ResultPage` 호스트 `나머지 순위 보기` 버튼을 추천 1(텍스트 링크 + 회전 `ChevronDown` 꺾쇠) 디자인으로 변경 |
| v1.11.136_20261225_0442_공동순위계산및나머지보기샘플제작 | `ResultPage` 동점자 공동 순위(`1, 1, 3`) 적용 및 3등 이내 전원 기본 노출(공동 1등 3명 초과 시 모두 표시), `나머지 순위 보기` 버튼 디자인 샘플 HTML(`나머지순위보기_샘플.html`, 8종) 제작 |
| v1.11.135_20261225_0437_결과화면내배지검정테두리제거 | `ResultPage` 내 순위 배지 테두리를 타 순위와 동일한 `border-[1.5px] border-slate-400`으로 변경 (스카이 블루 배경 + shimmer 유지) |
| v1.11.134_20261225_0435_골드퀘스트게임종료확인모달추가 | `HostGoldQuestPage` `게임 종료` 버튼 클릭 시 확인 경고 모달 추가 (`HostGamePage`와 동일 디자인, 타이머 자동 종료는 즉시 실행 유지) |
| v1.11.133_20261225_0433_대기실닉네임안내문구주석처리 | `HostLobbyPage`의 `— 닉네임 클릭 시 수정/추방` 안내 문구 주석 처리 |
| v1.11.132_20261225_0421_호스트종료버튼우하단이동및타이머투명화 | `HostGoldQuestPage` `게임 종료` 버튼을 우측 하단(`fixed bottom-6 right-6`)으로 이동하고, 헤더 타이머 박스 배경·테두리를 투명(`bg-transparent border-transparent`)으로 변경 |
| v1.11.131_20261225_0418_호스트실시간순위A안전원배지형적용 | `HostGoldQuestPage` 포디움·게이지 바 제거하고 A안(1열 전원 결과표 배지형, `1st/2nd/3rd` 공식 위첨자, `border-[1.5px] border-slate-400`) 적용 |
| v1.11.130_20261225_0358_호스트실시간순위전원배지샘플제작 | 1·2·3위 포함 전원 결과표 배지형으로 구성한 호스트 실시간 순위표 샘플 HTML(`호스트실시간순위_배지샘플.html`, A~D안) 제작 |
| v1.11.129_20261225_0356_호스트실시간순위배지샘플제작 | 호스트 실시간 순위표 4위 이하를 게이지 바 없는 결과표 배지 스타일로 구성한 비교 샘플 HTML(`호스트실시간순위_샘플.html`, 1열/2열/3열) 제작 |
| v1.11.128_20261225_0337_호스트타이머종료버튼높이및섀도우통일 | `HostGoldQuestPage` 헤더 타이머 박스와 `게임 종료` 버튼 높이를 `h-12`로 동일화하고, `게임 종료` 버튼에 검정 테두리 및 하드 섀도우(`border-2 border-black shadow-[3px_3px_0_#000000]`) 적용 |
| v1.11.127_20261225_0327_게임중및호스트골드폰트결과화면통일 | `PlayerGoldQuestPage`(상단 보유골드·보상 패널) 및 `HostGoldQuestPage`(헤더 총 누적·1~3위 포디움·실시간 랭킹)의 골드 수치 폰트를 결과 화면(`font-bold text-black tabular-nums tracking-tight leading-none inline-flex items-baseline` + `ml-[0.12em]` `G`)과 통일 |
| v1.11.126_20261225_0315_호스트3위접기자동저장및GASNo열추가 | `ResultPage` 호스트 화면 기본 3등까지 표시 + `나머지 순위 보기` 토글 버튼, 종료 진입 시 Google Sheets 자동 저장(세션당 1회), `gas/Code.gs` `게임결과` 시트 A열 `No` 추가(기존 열 우측 1칸 이동, 첫 참가자 행에만 경기 번호 기록) |
| v1.11.125_20261225_0301_결과화면호스트세트명숨김및랜덤문구 | `ResultPage` 호스트 화면 문제 세트명 숨김(주석 처리), 순위별 랜덤 축하/격려 문구(`RANK1_MESSAGES` 9종 / `TOP3_MESSAGES` 11종 / `OTHER_MESSAGES` 3종) 적용 |
| v1.11.124_20261225_0246_내순위스카이블루및정답전체라벨변경 | `ResultPage` 내 순위 행 색상을 추천 4(스카이 블루 `bg-sky-100`)로 변경, 요약 박스 좌측 라벨 `정답` → `정답 / 전체`로 변경 |
| v1.11.123_20261225_0242_내순위소프트블루및정답라벨변경 | `ResultPage` 내 순위 행 색상을 추천 3(소프트 블루 `bg-blue-100`)으로 변경하고, 요약 박스 좌측 라벨 `정답 개수` → `정답`으로 간결화 |
| v1.11.122_20261225_0236_내순위색상홈버튼조화샘플제작 | 주황색 `홈으로` 버튼(`#fbbf24`)과 어울리는 내 순위 행 색상 15종(S1 shimmer 포함) 비교 샘플 HTML(`내순위색상_홈버튼조화샘플.html`) 제작 |
| v1.11.121_20261225_0230_내순위앰버크림S1shimmer적용 | `ResultPage` 내 순위 행에 2번(앰버 크림 `bg-amber-100 border-2 border-black`) 및 S1 부드러운 빛 스윕(`.rank-shimmer-soft`, `index.css`) 적용 |
| v1.11.120_20261225_0223_내순위shimmer샘플HTML제작 | 2번(앰버 크림 + 검정 테두리) 베이스에 shimmer 효과 6종 비교 샘플 HTML(`내순위강조_shimmer샘플.html`) 제작 |
| v1.11.119_20261225_0219_1등문구변경및내순위색상샘플제작 | `ResultPage` 1위 헤더 문구 `우승! 1등!` → `1등! 대단해요!`로 변경, 내 순위 행 색상 강조 비교 샘플 HTML(`내순위강조_색상샘플.html`, 12종) 제작 |
| v1.11.118_20261225_0217_결과화면우승문구및정답률간격확대 | `ResultPage` 1위 헤더 문구 `우승! (1등)` → `우승! 1등!`으로 변경, 정답 개수/정답률 요약 박스 상단 간격을 `mt-8` → `mt-14`(`56px`)로 확대해 헤더~최종 순위 간격(`pb-8 + py-6`)과 일치 |
| v1.11.117_20261225_0214_결과화면순위별문구및정답률박스간격조정 | `ResultPage` 학생 헤더 문구를 순위별 분기(1위 `우승! (1등)` / 2~3위 `{n}등! 축하해요` / 4위 이하 `{n}등! 수고했어요`)로 변경하고, 정답 개수/정답률 요약 박스 상단 간격을 `mt-4` → `mt-8`로 확대 |
| v1.11.116_20261225_0211_서수위첨자공식3적용 | `ResultPage` 순위 서수(`OrdinalBadge`) 접미사에 공식 3(`fontVariantPosition: 'super'`) 적용 |
| v1.11.115_20261225_0204_서수위첨자공식표현디버그샘플제작 | 서수 위첨자(`st/nd/rd/th`) 공식 표준 3종(`<sup>`, `items-start`, `font-variant-position: super`) 및 실시간 디버그 슬라이더 샘플 HTML(`서수위첨자_디버그샘플.html`) 제작 |
| v1.11.114_20261225_0201_결과화면헤더등수표시및서수높이보정 | `ResultPage` 학생 화면 상단 제목을 `게임 종료!` 대신 `{myRank}등!`으로 표시, 순위 서수(`st/nd/rd/th`)의 과도한 위첨자 높이를 `inline-flex items-baseline` + `-translate-y-[0.28em]`으로 보정 |
| v1.11.113_20261225_0156_결과화면정답률테두리선투명및서수좌측정렬 | `ResultPage` 정답 개수/정답률 박스 테두리·구분선 `border-slate-400`/`bg-slate-400` 통일, 헤더 하단 선 투명화(`border-transparent`), 순위 서수(`1st`/`2nd` 등) 좌측 정렬 + 작은 위첨자(`sup`) 복원 |
| v1.11.112_20261225_0154_결과화면순위행테두리선명화 | `ResultPage` 일반 순위 행 테두리 색상을 `border-slate-200`에서 `border-slate-400`으로 선명하게 변경 (`OrdinalBadge` 투명 유지) |
| v1.11.111_20261225_0151_결과화면순위행700굵기및이름자간조정 | `ResultPage` 순위 행(순위·닉네임·골드) 굵기를 `font-bold`(700)로 상향하고, 닉네임에 미세 자간(`tracking-[0.03em]`) 추가 |
| v1.11.110_20261225_0147_결과화면굵기디버그샘플제작 | 순위 행·정답 개수(`3 / 4`)·정답률 굵기/크기 조절용 디버그 샘플 HTML(`결과화면_굵기_디버그샘플.html`) 제작 |
| v1.11.109_20261225_0145_결과화면순위행굵기미디엄통일 | `ResultPage` 순위 행(순위·닉네임·골드 숫자) 굵기를 모두 `font-medium`(500)으로 통일 |
| v1.11.108_20261225_0142_결과화면순위배지볼드제거 | `ResultPage` 순위 배지(`OrdinalBadge`, 내·타인 공통) 굵기를 `font-black`에서 `font-normal`로 변경 |
| v1.11.107_20261225_0140_순위행2안동일크기중앙정렬적용 | `ResultPage` 순위 행(`1st/2nd`·이름·골드)을 2안(`items-center`, 동일 `text-lg`/`18px`, `leading-none`)으로 통일해 시각적 정렬 개선 |
| v1.11.106_20261225_0137_프리텐다드기준선비교샘플제작 | Pretendard Variable 동일 크기 기준 영문/숫자 vs 한글 baseline 비교 샘플 HTML(`순위행_프리텐다드_기준선비교.html`) 제작 |
| v1.11.105_20261225_0132_순위행기준선정렬샘플제작 | 순위·이름·골드 하단 기준선(`items-baseline`) 및 동일 글자 크기(`16/17/18/20px`) 비교용 샘플 HTML(`순위행_기준선샘플.html`) 제작 |
| v1.11.104_20261225_0130_결과화면순위배지테두리투명화 | `ResultPage` 순위 배지(`1st`, `2nd` 등) 박스 테두리를 `border-transparent`로 투명화 |
| v1.11.103_20261225_0127_결과화면배지스타일및정답률라벨수정 | `ResultPage` 순위 서수(`1st`/`2nd` 등) 위첨자 제거, 내 배지 채움 색상 제거(투명 배경), 각 배지 테두리 강화(`border-slate-400` / 내 배지 `border-slate-900`), `정답 개수`/`정답률` 라벨 검정색(`text-black`)으로 변경 |
| v1.11.102_20261225_0121_결과화면C5블랙라인및정답률적용 | `ResultPage`에 C-5(`slate` 블랙 라인 강조) 적용: `1st/2nd/3rd` 서수 배지(타 순위 무채색, 내 행 검정 테두리·내 배지 다크), 학생 화면 상위 3등 + `⋮`(`3px`) + 내 등수, `(나)` 제거, `rounded-xl` 버튼 둥글기 통일, 하단 `정답 개수`/`정답률` 분할 요약 박스 추가 |
| v1.11.101_20261225_0109_결과화면C안디버그샘플제작 | 타 순위 배지 무채색 + 내 배지만 강조한 C안 변형 6종 및 실시간 디버그 패널 샘플 HTML(`결과화면_C안_조절샘플.html`) 제작 |
| v1.11.100_20261225_0102_내최종순위카드숨김및정확도샘플제작 | `ResultPage` 상단 `내 최종 순위` 카드 주석 처리, `1st/2nd/3rd` 서수 표기 + 상위 3등 + `⋮` + 내 등수 + 정확도(정답률) 샘플 HTML(`결과화면_정확도샘플.html`, A/B/C안) 제작 |
| v1.11.99_20261225_0053_최종순위카드샘플HTML제작 | `내 최종 순위` 카드 디자인 비교용 샘플 HTML(`최종순위카드_샘플.html`, 게임 사이트 참고 10종) 제작 |
| v1.11.98_20261225_0048_프리텐다드웹폰트적용 | `index.html`에 Pretendard Variable CDN 로드 및 `index.css` `@theme` `--font-sans`에 적용 (`Quiz Battle K` 타이틀 `Archivo Black` 유지, 숫자·한글 가독성 개선) |
| v1.11.97_20261225_0043_결과화면G폰트스타일상단헤더통일 | `ResultPage`의 `내 최종 순위` 및 최종 순위 목록 `G` 표기 폰트/색상을 게임 중 상단 헤더(`text-lg font-black text-black tabular-nums tracking-tight leading-none inline-flex items-baseline`)와 동일하게 통일 |
| v1.11.96_20261225_0041_결과화면레이아웃및G표기통일 | `ResultPage`에서 학생 화면 문제 세트명 숨김, `Quiz Battle K` 제목 좌측 상단 배치, `내 최종 순위` 카드 그림자 제거, 클래식 모드 하단 `골드` 중복 줄 숨김 및 점수/골드 표기를 `G`(`ml-[0.12em]` 간격)로 통일 |
| v1.11.95_20261225_0037_결과화면주황배경제거가독성개선 | `ResultPage` 상단 헤더의 주황 그라데이션 배경을 흰 배경(`bg-white border-b border-slate-200`)으로 변경하고, 텍스트·`내 최종 순위` 카드를 라이트 테마(검정 테두리·하드 섀도우·고대비 텍스트)로 개선 |
| v1.11.94_20261225_0009_호스트대기실문제미리불러오기 | `HostLobbyPage` 진입 시 `preloadQuestionSet` 호출로 호스트 대기실에서도 문제 세트를 사전 캐시하여 클래식 퀴즈 시작 직후 로딩 지연 제거 |
| v1.11.93_20261225_0006_닉네임입력창회색링제거 | `PlayerJoinPage` 닉네임 입력창 포커스 외곽 연한 회색 테두리(`focus:ring-2 focus:ring-slate-300`) 제거 |
| v1.11.92_20261224_2350_로딩점웹표준0에서3개적용 | `index.css` `.loading-dots` 애니메이션을 웹 표준(`0→1→2→3개`, 단계당 `0.4s`, 총 `1.6s`)으로 변경 (`불러오는 중`·`로딩중` 공통 적용) |
| v1.11.91_20261224_2344_로딩점디버그샘플HTML제작 | `.loading-dots` 점 0~4개 및 속도 조절용 디버그 샘플 HTML(`로딩점_조절샘플.html`) 제작 |
| v1.11.90_20261224_2331_클래식퀴즈타이머바스크롤오버플로우수정 | `PlayerGamePage` 타이머 바 너비(`timePct`) `0~100%` 클램프, `overflow-hidden`·`overflow-x-hidden` 추가로 문제 전환·새로고침 시 가로/세로 스크롤 및 화면 흔들림 방지 |
| v1.11.89_20261224_2327_참여화면입력창포커스유지 | `PlayerJoinPage`(`/play`) 게임 코드·닉네임 입력 단계에서 바깥 흰 배경 클릭 시에도 입력창 포커스가 유지되도록 개선 (버튼 클릭 정상 동작) |
| v1.11.88_20261224_2320_클래식퀴즈강제종료버튼추가 | `HostGamePage`(클래식 퀴즈) 헤더에 `강제 종료` 버튼 및 확인 경고 모달 추가 |
| v1.11.87_20261224_2244_대기실문제세트미리불러오기 | `useQuestions`에 `preloadQuestionSet` 및 `sessionStorage` 캐시 옵션(`useCache`) 추가, `PlayerJoinPage` 대기실 진입 시 문제 세트 사전 로딩하여 게임 시작 시 즉시 표시 |
| v1.11.86_20261224_2240_게임중새로고침뒤로가기방지 | `usePreventGameExit` 훅 추가 및 `PlayerGoldQuestPage`·`PlayerGamePage` 적용: 게임 중 `F5`/`Ctrl+R`/뒤로가기 차단 및 닫기 확인창 표시 (`Ctrl+Shift+R` 테스트용 예외 허용) |
| v1.11.85_20261224_2226_클래식퀴즈즉시제출및라이트테마통일 | `PlayerGamePage`(클래식 퀴즈) 객관식·OX 클릭 시 즉시 제출(`handleSelectAndSubmit`) 버그 수정, 골드 퀘스트와 동일한 라이트/파스텔 테마(검정 테두리·하드 섀도우·`✓` 배지·투명 정답/오답 문구·회색 포커스 링 제거) 통일 |
| v1.11.84_20261224_2216_주관식회색링제거및순서배열정답유추방지 | `PlayerGoldQuestPage` 주관식 입력창 포커스 회색 링(`focus:ring-2 focus:ring-slate-300`) 제거, 순서 배열 오답 시 `showCorrectAnswer` 꺼짐 상태면 모든 선지를 동일 회색(`bg-slate-100`)으로 처리해 정답 유추 방지 |
| v1.11.83_20261224_2212_다지선다엔터스페이스제출지원 | `PlayerGoldQuestPage` 다지선다(`multi_select`)에서 1개 이상 선택 후 `Enter`/`NumpadEnter`/`Space` 입력 시 `선택 완료` 제출되도록 추가 |
| v1.11.82_20261224_2210_결과중복점수숨김및무제한옵션추가 | `ResultPage` 골드 퀘스트 순위에서 중복 `점` 표기 주석 처리, `HostLobbyPage` 참가자 관리 닉네임 입력창 포커스 회색 링 제거, `QuestionSetsPage`·`HostLobbyPage`·`HostGoldQuestPage`·`PlayerGoldQuestPage`에 `∞ 무제한`(`timeLimitSeconds: 0`) 옵션 추가 |
| v1.11.81_20261224_1458_게임코드입력창회색링제거 | `PlayerJoinPage` 게임 코드 입력창의 포커스 외곽 연한 회색 테두리(`focus:ring-2 focus:ring-slate-300`) 제거 |
| v1.11.80_20261224_1450_불러오는중하단선정렬 | `QuestionSetsPage` `내 문제 세트`와 `불러오는 중` 정렬을 `items-center`에서 `items-baseline`으로 변경해 글자 하단선(베이스라인) 일치 |
| v1.11.79_20261224_1445_문제세트새로고침UI및아이콘변경 | `QuestionSetsPage` 새로고침 시 기존 목록이 밀리지 않도록 `내 문제 세트` 우측에 `불러오는 중`(`.loading-dots`) 표시, 새로고침 아이콘을 `crossword` SVG로 교체 |
| v1.11.78_20261224_1441_로컬서버실행배치파일추가 | 프로젝트 루트에 호스트+손님(`--host --port 5173`) 개발 서버 원클릭 실행 파일 `서버실행.bat` 추가 |
| v1.11.77_20261224_0047_문제세트세션캐시및새로고침버튼 | `useQuestionSets` `sessionStorage` 캐시 적용(최초 1회만 Drive 조회, 생성/수정/삭제 및 `useQuestions` 저장 시 캐시 자동 동기화), `QuestionSetsPage` 수동 `새로고침` 버튼 추가 |
| v1.11.76_20261223_2206_다지선다선택UI정리및움직임제거 | `PlayerGoldQuestPage` 다지선다 선택 시 우측 `선택됨` 배지·진한 노란색 배경 제거(기존 파스텔+검정 `✓`+눌림 상태 유지), 테두리 두께를 `border-[1.7px]`로 고정해 하단 선지 위치 흔들림 제거 |
| v1.11.75_20261223_2126_코인샤워이펙트최종수치적용 | `CoinShower` 이펙트를 디버그 샘플 확정 수치(`originY 39%`, `count 18`, `speed 1.5~4`, `upwardBoost 9`, `gravity 0.8`, `drag 0.94`, `radius 4.5~9`, `duration 700ms`, `sparkle 45%`, `spread 15×5`)로 적용 |
| v1.11.74_20261223_2114_코인샤워세로위치슬라이더및중간프리셋 | `코인샤워_조절샘플.html`에 `중간(미니멀~차분함)` 프리셋 기본 적용 및 `발생 세로 위치(%)` 슬라이더(기본 `36%`, 보물주머니 상단) 추가 |
| v1.11.73_20261223_1633_깃허브매회푸시Vercel배포분리 | `AGENTS.md`·`DECISIONS.md` 규칙 변경: 매 요청마다 `[skip ci]`로 GitHub 즉시 푸시·백업하고, 배포 요청 시에만 `[skip ci]` 없이 푸시해 Vercel 1회 배포 |
| v1.11.72_20261223_1623_정답선지검정테두리통일 | `PlayerGoldQuestPage` 정답 선지 테두리를 초록(`border-green-600`)에서 검정(`border-black`)으로 통일 |
| v1.11.71_20261223_1618_코인샤워디버그샘플HTML제작 | 보물 획득 `CoinShower` 이펙트(별·코인 확산 반경/속도/크기/개수/중력/감속/지속시간) 디버그 조절 샘플 HTML(`코인샤워_조절샘플.html`) 제작 및 버전 로컬 기록 (푸시 대기) |
| v1.11.70_20261223_1514_대상선택UI및10초카운트다운개선 | `PlayerGoldQuestPage` 타겟 선택 제한 시간 `7초`→`10초` 통일, 카운트다운 원형 테두리 제거(3초 이하 숫자 빨간색), 회색 안내 문구 검정 전환, 카드 닉네임·골드 폰트 `12px`→`14px` 확대, 골드 우측 정렬 및 숫자-`G` 간격(`ml-[0.12em]`) 추가 |
| v1.11.69_20261223_1511_오답정답표시옵션및객관식체크표시 | `GameSession`·`firebase.ts`·`QuestionSetsPage`에 `틀렸을 때 정답 표시` 옵션(기본 해제) 추가, `PlayerGoldQuestPage` 오답 시 옵션이 켜진 경우에만 정답 표시 및 일반 객관식 선택 시에도 `✓` 배지 표시 |
| v1.11.68_20261223_1507_주관식빈칸제출방지 | `PlayerGoldQuestPage` 주관식(`short_answer`)에서 빈칸(공백 포함)일 때 Enter 키 및 `handleSubmitAnswer` 제출을 차단 |
| v1.11.67_20261223_1505_다지선다선택표시강화 | `PlayerGoldQuestPage` 다지선다(`multi_select`) 선택 시 선지를 진한 노랑(`bg-amber-300`)·눌림 상태(섀도우 제거·`2.2px` 테두리)·검정 `✓` 번호 배지·우측 `선택됨` 배지로 명확히 구분 |
| v1.11.66_20261223_1503_한글IME닉네임8자즉시제한 | `PlayerJoinPage`·`HostLobbyPage` 한글 IME 조합 중에도 9번째 글자가 입력되지 않도록 `onChange`·`onCompositionEnd`에서 즉시 8자로 절삭 및 DOM 값 동기화 |
| v1.11.65_20261223_1459_닉네임최대8자제한 | `PlayerJoinPage`·`HostLobbyPage` 게임 아이디(닉네임) 최대 입력 글자수를 `12자`에서 `8자`(`maxLength={8}`)로 변경 |
| v1.11.64_20261223_1451_보유골드투명배지및G간격조정 | `PlayerGoldQuestPage` 상단 `보유골드` 배지 배경·테두리를 투명하게 변경하고 숫자-`G` 사이 미세 간격(`ml-[0.12em]`) 추가 |
| v1.11.63_20261223_1448_보유골드플랫배지변경 | `PlayerGoldQuestPage` 상단 골드 배지를 섀도우 없는 플랫 라벨(`bg-[#fef9c3] border-[1.5px] border-black`)로 변경, `Coins` 아이콘 제거 및 `보유골드 350G`(동일 크기 `G`) 표기로 수정 |
| v1.11.62_20261223_1445_대상선택제한시간7초통일 | `PlayerGoldQuestPage` 타겟 선택 제한 시간(약탈 `5초`·맞바꾸기 `5초`·선물 `10초`)을 모두 `7초`로 통일 |
| v1.11.61_20261223_1443_주관식입력포커스상시유지 | `PlayerGoldQuestPage` 주관식 문제(`short_answer`)에서 `onBlur`·`window focus`·`visibilitychange`·`requestAnimationFrame`으로 정답 입력창 포커스 상시 유지 |
| v1.11.60_20261223_1428_문제테두리2.2px선지섀도우1.5px | `PlayerGoldQuestPage` 문제 박스 테두리 `1.7px`→`2.2px`, 선지 박스 섀도우 `2px`→`1.5px`(눌림 이동량도 `1.5px` 동기화) |
| v1.11.59_20261223_1427_선물선택제한시간10초 | `PlayerGoldQuestPage` 선물(`gift`) 타겟 선택 제한 시간을 기존 5초에서 10초로 변경 (약탈/맞바꾸기 5초 유지) |
| v1.11.58_20261223_1425_선지박스검정테두리적용 | `PlayerGoldQuestPage` `CHOICE_COLORS` 선지 박스 테두리를 검정(`border-black`)으로 통일 |
| v1.11.57_20261223_1422_대기실참여코드확대및간격정리 | `HostLobbyPage` `접속: 이 사이트 주소 → "게임 참여"` 안내 문구 삭제, 참여코드 상단 여백 축소·폰트 확대(`text-8xl sm:text-9xl`), 참여코드-참가자 간격 확대(`gap-14`), `참가자를 기다리는 중...` 점선 테두리 투명화 |
| v1.11.56_20261223_1421_새문제세트버튼스타일통일 | `QuestionSetsPage` `+ 새 문제 세트` 버튼에 `게임 시작` 버튼과 동일한 검정 테두리·하드 섀도우(`border-2 border-black shadow-[3px_3px_0_#000000]`, hover/active 효과) 적용 |
| v1.11.55_20261223_1410_문제박스섀도우제거및선지섀도우추가 | `PlayerGoldQuestPage` 문제 박스 하드 섀도우 제거, 선지 박스(객관식/OX/다지선다/순서 배열)에 `shadow-[2px_2px_0_#000000]` 및 클릭 눌림 효과 추가 |
| v1.11.54_20261223_1408_대기실게임시작버튼번개제거및섀도우통일 | `HostLobbyPage` `게임 시작 (N명)` 버튼의 번개(`Zap`) 아이콘 제거 및 `시스템 건의`·`게임 참여`와 동일한 테두리·하드 섀도우(`border-2 border-black shadow-[3px_3px_0_#000000]`, hover/active 효과) 적용 |
| v1.11.53_20261223_1407_추방문구및드래그차단 | `HostLobbyPage` `내쫓기` 문구를 `추방`으로 변경, `index.css` 전역 마우스 드래그(텍스트 선택) 차단(`input`/`textarea` 등 입력 요소 제외) |
| v1.11.52_20261223_1405_대기실게임시작버튼섀도우추가 | `HostLobbyPage` 헤더의 `게임 시작 (N명)` 버튼에 검정 테두리·하드 섀도우(`border-[1.7px] border-black shadow-[2px_2px_0_#000000]`) 및 클릭 눌림 효과 추가 |
| v1.11.51_20261223_1356_참가자관리모달디자인개선 | `HostLobbyPage` 참가자 관리 모달을 라이트 테마(`닉네임` 검정 라벨, 흰색 입력창+검정 테두리, 연한 구분선, 검정 테두리·하드 섀도우 버튼)로 개선 |
| v1.11.50_20261223_1354_선물대상직접선택 | `PlayerGoldQuestPage` 선물(`gift`) 상자 보상 시 `target_select` 화면으로 분기해 선물할 대상을 직접 선택하도록 변경 및 타겟 선택 UI 라이트 테마 반영 |
| v1.11.49_20261223_1351_보물아이콘4회감쇠바운스 | `index.css`·`PlayerGoldQuestPage` 보물 획득 아이콘 바운스를 4회 감쇠 바운스(`animate-bounce-four`, `-19.8%`→`-13%`→`-7.5%`→`-3.2%`→정지)로 변경 |
| v1.11.48_20261223_1350_로딩중점애니메이션적용 | `HostGoldQuestPage`·`PlayerGoldQuestPage` 로딩 문구를 `로딩중.`→`..`→`...`→`....` 순으로 반복되는 CSS 애니메이션(`.loading-dots`)으로 변경 |
| v1.11.47_20261223_1349_참여코드클릭복사및상단확대 | `HostLobbyPage` 별도 복사 버튼 및 안내 문구("학생들에게 아래 코드를 알려주세요") 삭제, 참여코드 박스 클릭 시 자동 복사(`복사됨!` 배지 표시) 및 상단 정렬·확대(`text-7xl sm:text-8xl`) |
| v1.11.46_20261223_1345_정답오답간단텍스트표시 | `PlayerGoldQuestPage` 정답/오답 결과 배너의 배경·테두리를 제거(투명)하고 파란색 `정답!` / 빨간색 `오답!` 간단 텍스트로 변경 |
| v1.11.45_20261223_1341_보물아이콘2회감쇠바운스 | `index.css`·`PlayerGoldQuestPage` 보물 획득 아이콘 바운스를 2회 감쇠 바운스(`animate-bounce-twice`, 기존 높이 90% `-19.8%` → `-11%` → 자연스럽게 정지)로 변경 |
| v1.11.44_20261223_1335_주관식포커스및상단바정렬음소거기본 | `soundEffects.ts` 기본값을 음소거(`muted = true`)로 변경, `PlayerGoldQuestPage` 주관식 입력창 자동 포커스(`shortAnswerInputRef`), 상단 골드 배지 정중앙 고정(`absolute left-1/2 -translate-x-1/2`), 음소거·잔여시간 박스 높이 `h-8` 통일 |
| v1.11.43_20261223_1331_골드배지가독성개선 | `PlayerGoldQuestPage` 상단 헤더 골드 배지를 `bg-amber-300` + `border-[1.7px] border-black` + `text-black` + `tabular-nums`로 변경해 가독성·대비 개선 (사선 0 제거) |
| v1.11.42_20261223_1329_다음문제엔터넘버패드지원 | `PlayerGoldQuestPage` 보상 단계(`reward`)에서 `다음 문제 풀기` 단축키에 `NumpadEnter` 및 `e.key === 'Enter'` 추가 (메인·넘버패드 엔터 모두 동작) |
| v1.11.41_20261223_1321_남색박스제거및검정글씨전환 | 전역 남은 `#1D293D`(`slate-800`) 계열 박스 배경(`Editor`, `ExcelImportModal`, `HostLobby`, `HostGame`, `HostGoldQuest`, `PlayerJoin`, `PlayerGame`, `PlayerGoldQuest` 보상/제출) 제거 및 내부 텍스트를 검정(`text-black`)으로 전환 |
| v1.11.40_20261223_1318_보물아이콘1회바운스 | `PlayerGoldQuestPage` 보물 획득 결과 화면의 아이콘(주머니 등) 무한 바운스(`animate-bounce`)를 1회 바운스 후 정지(`animate-bounce-once`)로 변경 |
| v1.11.39_20261223_1315_보물상자숫자키선택지원 | `PlayerGoldQuestPage` 보물상자 선택 단계(`phase === 'chest'`)에서 상단 숫자키(`1`~`3`) 및 넘버패드(`Numpad1`~`Numpad3`)로 상자 선택 지원 |
| v1.11.38_20261223_1313_함정토스트문구및바운스제거 | `PlayerGoldQuestPage` 함정으로 골드를 잃었을 때 "훔쳐갔습니다" 대신 "함정으로 골드 ~G를 잃었습니다!"로 토스트 문구 분기 및 토스트 `animate-bounce` 제거 |
| v1.11.37_20261223_1312_정답배너검정글씨고정 | `PlayerGoldQuestPage` 정답 결과 배너의 바운스 애니메이션·아이콘을 제거하고 검정 글씨(`text-black`)·연한 초록 배경(`bg-green-100`)으로 고정 |
| v1.11.36_20261223_1311_선지숫자키응답지원 | `PlayerGoldQuestPage`에서 상단 숫자키(`1`~`6`) 및 넘버패드(`Numpad1`~`Numpad6`)로 선지 선택·응답 지원 (객관식·OX 즉시 제출, 다지선다·순서배열 토글, 주관식·입력창 포커스 시 무시) |
| v1.11.35_20261223_1309_보물상자즉시결과화면전환 | `PlayerGoldQuestPage` 상자 선택 시 흔들림(350ms)·열린 상자 대기(700ms)를 제거하고 즉시 결과(`reward`) 또는 대상 선택(`target_select`) 화면으로 전환 |
| v1.11.34_20261223_1307_문제상단정렬및선지파스텔톤변경 | `PlayerGoldQuestPage` 문제 풀이 화면을 세로 상단 정렬(`justify-start pt-6`)로 변경, 문제 박스를 흰 배경·검정 글씨·검정 테두리로 전환, 선지 박스를 연한 파스텔 톤(`100` 계열)+검정 글씨로 변경 |
| v1.11.33_20261223_1306_보물상자선택화면가독성개선 | `PlayerGoldQuestPage` 보물상자 선택 단계의 흰색 제목(`text-white` → `text-black`)·어두운 그라데이션 상자 카드를 밝은 톤(`bg-amber-50` + 검정 테두리·하드 섀도우·`text-black`)으로 개선 |
| v1.11.32_20261223_1303_문제편집모달화이트가독성개선 | `QuestionEditorModal`·`MathEditor`·`ChoiceList`·`ImageUploader`의 남색 입력창·미리보기·연한 라벨을 흰색 배경·검정 글씨·연회색 테두리 라이트 톤으로 전환 |
| v1.11.31_20261223_1301_모달닫기mousedown및텍스트대비수정 | `Modal` 바깥 클릭 닫기 이벤트를 `onClick` → `onMouseDown`으로 변경(내부 드래그 후 바깥 mouseup 시 닫힘 방지), `QuestionSetsPage` 생성/수정/삭제 모달의 텍스트·입력창을 라이트 톤으로 수정 |
| v1.11.30_20261223_1249_모달및게임모드선택라이트전환 | 공용 `Modal` 및 `QuestionSetsPage` 게임 시작(모드 선택·제한 시간) 모달을 흰색 배경·검정 테두리·라이트 톤 텍스트 스타일로 전환, 긴 모달 제목 1줄(`truncate`) 처리 |
| v1.11.29_20261223_1220_세트카드테두리1.7px변경 | `QuestionSetsPage` 문제 세트 카드 테두리 두께를 `1.5px` → `1.7px`로 변경 |
| v1.11.28_20261223_1211_세트카드테두리섀도우두께조정 | `QuestionSetsPage` 문제 세트 카드(테두리 `1.5px` / 섀도우 `2px`) 및 카드 내 버튼(테두리 `1.5px` / 섀도우 `1.5px` / 클릭 눌림 `1.5px`) 두께 조정 |
| v1.11.27_20261223_1157_세트카드1줄고정및굵기완화 | `QuestionSetsPage` 카드 내 제목·배지·버튼 글자 굵기를 `font-medium`으로 완화, 제목·설명을 1줄(`truncate`) 고정하고 설명이 없어도 1줄 높이(`h-5`)를 유지해 카드 높이 정렬 |
| v1.11.26_20261223_1153_문제세트카드네오브루탈적용 | `QuestionSetsPage` 문제 세트 카드에 1번 네오 브루탈리즘 디자인(2줄 제목·검정 배지·점선 구분선·하드 섀도우 1줄 버튼) 적용, 기존 Lucide 아이콘(`Play`, `Pencil`, `Settings2`, `FileSpreadsheet`, `Trash2`) 유지 |
| v1.11.25_20261223_1139_세트카드버튼높이및문항수배지개선 | `QuestionSetsPage` 카드 내 `게임 시작`·`편집`·설정·시트저장·삭제 버튼 높이를 `h-9`로 통일, 문항수 배지를 고대비(`bg-slate-900 text-white font-bold`)로 변경 |
| v1.11.24_20261223_1138_문제세트만들기버튼통일 | 첫 화면 `문제 세트 만들기` 버튼에 `게임 참여` 버튼과 동일한 검정 테두리·하드 섀도우·`rounded-lg`·클릭 눌림·부드러운 쉬머 효과 적용 |
| v1.11.23_20261223_1136_타이틀폰트로컬번들프리로드 | `Archivo Black` `latin` woff2(18KB)를 `public/fonts/`에 로컬 내장하고 `<link rel="preload">` + `@font-face` 적용, `body` 기본 배경을 `bg-white text-slate-900`으로 변경해 새로고침 시 타이틀 지연 노출·배경 깜빡임 제거 |
| v1.11.22_20261223_1130_폰트깜빡임방지및버튼라운드통일 | `Archivo Black` Google Fonts 옵션을 `display=swap`에서 `display=block`으로 변경해 새로고침 시 폰트 크기·모양 점프 현상 완화, `게임 참여` 버튼 모서리를 `시스템 건의`와 동일한 `rounded-lg`로 통일 |
| v1.11.21_20261223_1127_게임코드입력창포커스테두리보정 | `PlayerJoinPage` 게임 코드 입력 단계 진입 시 `pinInputRef`로 항상 자동 포커스 적용, 포커스 시 눈부신 노란 테두리(`focus:border-amber-500`)를 검정 테두리+은은한 회색 링(`focus:border-black focus:ring-2 focus:ring-slate-300`)으로 변경 |
| v1.11.20_20261223_1126_문제세트카드및버튼라이트전환 | `QuestionSetsPage` 문제 세트 카드 및 공용 `Button`(`secondary`/`ghost`)의 남색 배경·흰 글씨를 흰 배경·검정 글씨·검정 테두리 스타일로 전환, `시트저장`/`구글 시트에 저장` 텍스트 대비(`text-emerald-700`) 보정 |
| v1.11.19_20261223_1125_게임코드입력창화이트스타일 | `PlayerJoinPage` 게임 코드(PIN) 입력창을 흰색 배경(`bg-white`)·검정 테두리(`border-2 border-black`)·검정 텍스트(`text-black`)로 변경 |
| v1.11.18_20261223_1124_게임참여버튼부드러운쉬머 | `src/index.css`에 눈이 편안한 은은한 쉬머(`.btn-shimmer-soft`, 3.2초 주기·투명도 35%) 추가 및 `게임 참여` 버튼에 적용 (`prefers-reduced-motion` 대응) |
| v1.11.17_20261223_1122_전체화면화이트배경및타이틀통일 | 전 페이지(`PlayerJoin`, `QuestionSets`, `Editor`, `HostLobby`, `HostGame`, `HostGoldQuest`, `PlayerGame`, `PlayerGoldQuest`, `Result`)의 남색 배경을 `bg-white`로 전환하고 헤더·텍스트 대비 보정, 모든 `Quiz Battle K` 타이틀을 검정 `Archivo Black` 폰트로 통일 |
| v1.11.16_20261223_1120_게임참여버튼테두리섀도우 | 첫 화면 `게임 참여` 버튼에 `시스템 건의` 버튼과 동일한 검정 테두리·하드 섀도우·호버/클릭 눌림 효과 적용 |
| v1.11.15_20261223_1119_타이틀ArchivoBlack폰트적용 | Google Fonts `Archivo Black`(OFL 1.1, 상업적 무료) 로드 및 첫 화면 `Quiz Battle K` 타이틀 적용 |
| v1.11.14_20261223_1116_타이틀검정색상변경 | 첫 화면 `Quiz Battle K` 타이틀 폰트 색상을 검정(`text-black`)으로 변경 |
| v1.11.13_20261223_1114_홈화이트배경검정섀도우 | 첫 화면 배경을 흰색(`bg-white`)으로 변경하고 `시스템 건의` 버튼 테두리·하드 섀도우를 검정(`#000000`)으로 복원, 로고·잠금 호버·버전 텍스트 가독성 보정 |
| v1.11.12_20261223_1044_골드퀘스트문제랜덤출제 | `PlayerGoldQuestPage`에 Fisher-Yates 셔플(`createShuffledOrder`)을 적용해 학생별 랜덤 순서로 문제 출제 및 한 바퀴 완료 시 직전 문제 중복 없이 재셔플 |
| v1.11.11_20261223_1039_시스템건의그림자보정 | 남색 배경(`#0f172a`)에 묻히던 `시스템 건의` 버튼 하드 섀도우(`#1b2433`)를 고대비 `#94a3b8`로 변경해 우측 하단 테두리 선명도 확보 |
| v1.11.10_20261223_1037_코인샤워1회만재생수정 | `CoinShower`의 `onComplete`를 `useRef`로 분리해 부모 리렌더링(타이머·상태 전환·Firebase 갱신) 시 파티클 폭발이 재시작되던 버그 수정 (1회만 재생) |
| v1.11.9_20261223_1036_게임참여버튼제출스타일 | 첫 화면 `게임 참여` 버튼의 글로우·쉬머(`.btn-shimmer-amber`) 제거 후 `제출하기` 버튼 스타일(`bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl`)로 통일 |
| v1.11.8_20261223_1034_게임참여버튼클릭효과 | `.btn-shimmer-amber:active`에 `시스템 건의` 버튼과 동일한 눌림 효과(`translate(3px, 3px)`, `box-shadow: none`) 추가 |
| v1.11.7_20261223_1033_시스템건의대문03디자인 | 첫 화면 `시스템 건의` 버튼에 `대문03/entry01_배포용 (2).html`의 화이트 배경·`#1b2433` 테두리·하드 섀도우 디자인 적용 |
| v1.11.6_20261223_1032_게임참여버튼웜허니색상 | `.btn-shimmer-amber` 배경색을 차분한 웜 허니(`#f3c86b → #e9b957 → #eab354`)로 변경하고 쉬머·최소 글로우 색상 동기화 |
| v1.11.5_20261223_1024_게임참여버튼글로우최소화 | `.btn-shimmer-amber`의 하단 치우친 그림자(`0 10px 28px`)를 중앙 정렬된 최소 글로우(`0 0 12px`, hover `0 0 16px`)로 축소 |
| v1.11.4_20261223_1021_게임참여버튼쉬머적용 | 첫 화면 `게임 참여` 버튼에 앰버~오렌지 빛 스윕(Shimmer) 스타일(`.btn-shimmer-amber`) 적용, 번개(`Zap`) 아이콘 및 hover 들림 효과 제거 |
| v1.11.3_20261223_0440_개발자도구차단추가 | `대문03/entry01_배포용 (2).html` 참고하여 `index.html`에 우클릭 방지·개발자 도구 단축키(`F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`) 차단·`debugger` 시간차 감지 차단 화면 추가 |
| v1.11.2_20261223_0434_문제카드펼치기전체펼치기 | `EditorPage` 문제 카드 클릭 시 아래로 펼치기/접기(전체 본문·전체 선택지·주관식 정답·원본 비율 이미지) 및 목록 상단 `전체 펼치기/전체 접기` 버튼 추가 |
| v1.11.1_20261223_0428_참여화면문구정리 | `PlayerJoinPage` 문구 정리: 제목 `게임 참여`→`게임 코드 입력`, `게임 코드 (6자리)`·`나의 닉네임` 라벨 및 `123456` placeholder 주석 처리, 닉네임 placeholder `예: 수학왕김철수`→`1307안중근` |
| v1.11.0_20261223_0424_참가자닉네임수정및내쫓기 | 호스트 대기실(`HostLobbyPage`)에서 참가자 클릭 시 닉네임 수정·내쫓기 모달 추가, `firebase.ts`에 `renamePlayer`·`kickPlayer`·`subscribePlayer` 추가, 대기실 학생(`PlayerJoinPage`) 닉네임 변경 실시간 반영 및 내쫓기 시 첫 화면(`/`) 자동 이동 |
| v1.10.11_20261223_0421_건의메일줄바꿈추가 | `시스템 건의` Gmail 기본 본문 끝을 `\n\n`으로 변경해 안내 문구 아래 빈 줄 추가 |
| v1.10.10_20261223_0420_건의버튼색상및기본본문 | 첫 화면 `시스템 건의` 버튼 박스 색상을 고대비 앰버(`bg-amber-400`)로 선명하게 변경, Gmail 기본 본문(`안녕하세요? 건의사항이 있어 메일을 보냅니다.\n`) 포함 |
| v1.10.9_20261223_0413_건의사항메일버튼추가 | `대문03` 참고하여 첫 화면 우측 상단에 `시스템 건의` Gmail 작성 링크 버튼 추가 (`blessed258@seojong.ms.kr`, 제목 `[Quiz Battle K 건의사항]`) |
| v1.10.8_20261223_0411_트로피아이콘전체숨김 | 전체 페이지(`EditorPage`, `HostGamePage`, `HostGoldQuestPage`, `HostLobbyPage`, `PlayerGamePage`, `PlayerGoldQuestPage`, `PlayerJoinPage`, `QuestionSetsPage`, `ResultPage`)의 `Trophy` SVG 아이콘 주석 처리 |
| v1.10.7_20261223_0408_문제세트문항수표시 | `QuestionSet` 타입에 `questionCount` 추가, `useQuestionSets`에서 매핑, `QuestionSetsPage` 카드 상단에 `{n}문항` 배지 표시 |
| v1.10.6_20261223_0406_세트제목설명수정 | `QuestionSetsPage` 카드에 세트 제목·설명 수정 버튼(`Settings2`) 및 수정 모달 추가 (`useQuestionSets.updateSet` 연결, Drive JSON 파일명 자동 갱신) |
| v1.10.5_20261223_0400_JSON파일명및엑셀다운로드 | Google Drive JSON 파일명을 `세트이름_YYMMDD_HHmm.json`으로 변경(`gas/Code.gs`, 기존 `{id}.json` 하위 호환 조회/삭제 지원), 문제 편집기 `엑셀 다운로드` 버튼 및 `exportQuestionsToExcel` 추가(`QuizBattleK_문제템플릿.xlsx` 파일명 정리 포함) |
| v1.10.4_20261223_0348_홈UI정리 | 홈 화면 부제목(`수식·이미지 특화 실시간 교육 퀴즈 플랫폼`) 주석 처리, 제목 앞 `Trophy` SVG 아이콘 숨김, 버전 표기 화면 하단 20px(`bottom-5`) 고정 |
| v1.10.3_20261223_0343_홈특징카드삭제 | 홈 화면 특징 카드 3종(`수식 지원`, `이미지 삽입`, `30인 동시 플레이`) 삭제 및 `UI_IDENTIFIERS.md` 항목 정리, 버전 표기 하단 유지 |
| v1.10.2_20261223_0338_투명교사PIN입력창 | `Ctrl + Space` 교사 PIN 모달 UI(배경·카드·문구·버튼) 제거 → 완전 투명 입력창으로 변경(`Enter` 제출 시 GAS 검증, 실패/Esc/포커스 해제 시 조용히 닫힘), `UI_IDENTIFIERS.md` 갱신 |
| v1.10.1_20261223_0333_교사PIN인증잠금 | 교사 전용 접근 제어 추가: 기본 홈 화면 `게임 참여`만 노출, `Ctrl + Space` 숨김 교사 PIN 모달 및 GAS `verify_teacher_pin` 서버 검증(스크립트 속성 `TEACHER_PIN`), 인증 시에만 `문제 세트 만들기`/`교사 모드 잠그기` 표시, `/sets`·`/editor/:setId` 직접 URL 접근 차단(`TeacherRouteGuard`) |
| v1.10.0_20261223_0322_문제편집일괄저장적용 | 문제 편집 일괄 저장 전환: `useQuestions`의 추가/수정/삭제/엑셀 일괄 추가를 로컬 즉시 반영(`isDirty`)으로 변경하고 `saveAll()` 추가, `EditorPage` 헤더에 `드라이브 저장` 버튼·`미저장` 배지·오류 안내·`beforeunload`/뒤로가기 이탈 경고 추가, `UI_IDENTIFIERS.md`/`DECISIONS.md` 갱신 |
| v1.9.9_20261223_0318_문제편집기입력지연개선 | 문제 추가/편집 모달 타이핑 끊김 개선: `MathEditor` KaTeX 렌더링 `useDeferredValue`+`useMemo` 지연/캐싱(미리보기 숨김 시 미렌더), `MathEditor`·`ChoiceList`·`ImageUploader` `React.memo` 적용, `Modal` `backdrop-blur-sm` 제거, `isDirty` `JSON.stringify` 비교 제거 |
| v1.9.8_20261223_0258_QuizBattleK리브랜딩 | `Gold Quest` → `Quiz Battle K` 전체 리브랜딩(`package.json`, `index.html`, UI 6개 페이지) 및 문서 현행화(`AGENTS.md`, `ARCHITECTURE.md`, `UI_IDENTIFIERS.md` — React 19/Vite 8/Firebase RTDB/Google Drive JSON/30인 기준) |
| v1.9.7_20261223_0256_FirebaseRTDB전환 | Supabase 완전 제거(`@supabase/supabase-js` 삭제, `src/lib/supabase.ts` 삭제) 및 Firebase Realtime DB 전환(`src/lib/firebase.ts` 신규, `useGameSession`/`usePlayers`/`QuestionSetsPage`/`PlayerJoinPage`/`PlayerGamePage`/`PlayerGoldQuestPage`/`ResultPage` 마이그레이션, `runTransaction` 경합 방지, `.env.example` 갱신, 홈 카드 `30인 동시 플레이` / `Firebase Realtime DB 기반` 갱신) |
| v1.9.6_20261223_0238_구글드라이브JSON연동 | 문제 세트 CRUD(`useQuestionSets`), 문제 CRUD(`useQuestions`), 이미지 업로드(`ImageUploader`), `EditorPage`, `QuestionSetsPage`(시트백업), `ResultPage` 세트 조회를 Google Drive(GAS) JSON 구조로 전환 및 새 GAS 엔드포인트 적용 |
| v1.9.5_20261223_0228_구글드라이브GAS스크립트추가 | Google Drive JSON 문제 세트(`sets/`)·이미지(`images/`) 업로드 및 기존 Sheets 연동을 통합한 `gas/Code.gs` 추가 |
| v1.9.4_20261223_0218_타워디펜스삭제 | 타워디펜스 1·2 모드 및 미니게임 관련 전체 삭제(페이지 4종·TowerDefenseCanvas·public/games/tower-defense2·라우트·효과음 4종·GameMode 분기·홈 링크·UI_IDENTIFIERS 항목 정리), 모드 선택 모달 2열 그리드로 조정 |
| v1.9.3_20261025_1756_적분열무한루프버그수정 | TD2 적 캐릭터 죽지 않는 버그 수정: ①애벌레 die()→번데기 스폰 시 _isSpawned 플래그로 재분열 방지(무한루프) ②거미→작은거미 분열몹도 동일 가드 ③분열몹 엘리트변이(regen/kamikaze) 제거 |
| v1.9.2_20261025_1740_문제세트GAS연동 | 내 문제 세트 구글 스프레드시트(GAS) 내보내기/저장 기능 추가(목록 및 편집기 내 시트저장 버튼 구현, 문제·선지·정답·수식 데이터 전송) |
| v1.9.1_20261025_1734_GAS결과연동 | 구글 스프레드시트(GAS) Web App 엔드포인트 연동(.env 및 gas.ts 기본값 설정, 모드별 골드/점수/정답 페이로드 보강) |
| v1.9.0_20261018_1335_디자인2순위개선 | HUD 재설계(하트 시각화/웨이브 진행바/코인범프 애니메이션/콤보그룹 표시) + 퀴즈패널 업그레이드(문제번호/콤보배너/타이머urgent) + 타워샵 잠금표시(CSS ::after 뱃지) |
| v1.8.0_20261018_0958_디자인1순위개선 | ①피해숫자팝업: phys(흰)/crit(빨강크게펑)/burn(🔥주황)/poison(☠초록)/ice(❄)/thunder(⚡) 타입별 애니메이션 ②HP바 5단계색상(초록→연초록→노랑→주황→빨강깜빡임)+보스HP% 표시 ③보스등장 화면흔들림+붉은플래시 오버레이 |
| v1.7.6_20261018_0132_적사망체력회복버그수정 | ①cleanLists: dead=true면 hp 무관하게 즉시 제거(hp regen으로 부활하던 버그) ②regenPct: hp>0인 경우에만 회복 ③Wizard heal 대상도 hp>0 가드 추가 |
| v1.7.5_20261018_0116_독탑DOT피해버그수정 | 독안개탑 DOT 3가지 버그 수정: ①pd*0.5→pd로 피해량 정상화 ②DOT에도 defDebuff(방어력감소) 증폭 적용 ③구름 탈출 후 poisonCloud 플래그 초기화 |
| v1.7.4_20261018_0110_TD2문제로드버그수정 | choices.isCorrect 문자열 "true" 케이스 처리 추가, order_index→created_at 정렬 변경(컬럼 없음 대비), 변환 실패 시 choices 구조 샘플 표시 강화 |
| v1.7.3_20261018_0108_TD2KaTeX수식렌더링추가 | HTML 게임 퀴즈 패널에 KaTeX 수식 렌더링 추가 — head에 CDN CSS, body 끝에 KaTeX JS + auto-render + renderMathInQuiz(), renderQuiz() 완료 후 setTimeout으로 수식 렌더링 호출 |
| v1.7.2_20261018_0103_TD2문제로드디버그강화 | convertQuestion 강화(isCorrect/is_correct 둘 다 시도, select * 변경), 실패 시 _sbLastError 화면 표시 |
| v1.7.1_20261018_0100_TD2테이블명오타수정 | HTML 게임 Supabase 쿼리: 'sessions' → 'game_sessions' 테이블명 오타 수정 |
| v1.7.0_20261018_0055_타워디펜스2세션연동 | PlayerTowerDefense2Page: 퀴즈 UI 제거 → HTML 게임으로 리다이렉트(sessionId/playerId/supabaseUrl/Key URL 파라미터 전달). HTML 게임: Supabase CDN 동적 로드, 세션 문제 로드, 30초 점수 동기화, Realtime 세션 종료 감지, 세션 모드 자동 게임 시작 |
| v1.6.3_20261018_0036_TD2즉시전멸버그수정 | PlayerJoinPage: tower_defense2 모드 플레이어 등록 시 gold(라이프) 초기값을 0→20으로 수정 — 즉시 전멸 처리되던 버그 수정 |
| v1.6.2_20261018_0034_타워디펜스2명칭통일 | QuestionSetsPage: 문제 세트 만들기 > 게임 시작에서 "타워 가디언"으로 표시되던 tower_defense2 모드 카드 이름을 "타워디펜스2"로 통일 |
| v1.6.1_20261018_0032_다지선다오답버그수정 | PlayerTowerDefensePage·PlayerTowerDefense2Page: multi_select 문제 선택지 클릭 시 즉시 오답 처리되던 버그 수정 — 복수선택 토글+제출버튼 방식으로 변경 |
| v1.6.0_20261018_0025_타워가디언게임모드추가 | 게임 시작 모달에 🏰 타워 가디언(tower_defense2) 모드 추가: GameMode 타입 확장, QuestionSetsPage 4열 카드 그리드, HostTowerDefense2Page(코인·라이프 순위), PlayerTowerDefense2Page(정답+30코인/오답-1라이프-10코인), App.tsx 라우트 등록, 로비·참여 페이지 라우팅 분기 |
| v1.5.2_20261018_0015_웨이브데이터버그수정 | WD 배열 25개 미만 버그 수정: 웨이브20(스톰드래곤+거미+좀비+유령) 추가, 웨이브16~25 인덱스 주석 정렬 |
| v1.5.1_20261018_0010_Phase6점검핫픽스 | showBsDetail null guard + ghost 투명주기·wizard 치유·windspirit 디버프 수치 표시, applyPendingLoadout 중복 배치 방지 + G null guard |
| v1.5.0_20261018_0002_Phase6로드아웃도감웨이브예고 | 📦 로드아웃 시스템(localStorage 3슬롯, 타워 배치+레벨 저장/불러오기/초기화, 게임 시작 시 자동 배치), 📖 몬스터 도감(14종 카드+상세패널: HP·속도·특수능력·태그), 📋 웨이브 예고(준비시간 오버레이에 다음 웨이브 적 구성 칩 표시), 도움말 웨이브 목표 15→25 수정 |
| v1.4.1_20261017_2356_Phase5점검핫픽스 | 점검 중 발견 버그 수정: Tower 생성자 _windDebuffT 미초기화(NaN 방지), 맵1 함정타일 water 좌표 충돌(c:4,r:3→c:4,r:2), 맵2 함정타일 경로 외 좌표(c:11,r:2→c:9,r:5) |
| v1.4.0_20261017_2350_Phase5신규적지형웨이브 | 🦎카멜레온(피격 속성별 40% 저항 누적, 🛡아이콘 표시), 💨돌풍정령(주변 타워 공속 25% 디버프 3초, 💨아이콘+파란 후광), 🕳️함정 타일(경로 위 암흑타일, maxHp 10% 피해·타일당 5초 쿨다운), 맵 3종 각 함정 타일 2개 배치, 웨이브 20→25웨이브(카멜레온·돌풍정령·보스 조합 21~25), HUD /25 반영 |
| v1.3.0_20261017_2342_Phase4전투완성 | 보스 고유 능력(👹숲의 군주 HP 75/50/25% 잡몹 소환+3초 무적, 🐉드래곤 10s마다 타워 기절+30% 이하 속도×2), 🏹연발 사수 2발 동시 발사 구현, 🪞메아리 2연발+mirror_gambler 시너지 최소배율 적용, 🌈혼돈형 엘리트 변이(웨이브 15+, 변이 2개 동시+무지개 외곽선+라벨), 무적 ✨ 아이콘·황금 후광, 드래곤 분노 보라 불꽃 |
| v1.2.0_20261017_2332_Phase3분기진화시너지지형 | 3단계 분기 진화 팝업(12종 타워×2갈래 24가지), 시너지 5종(연결선+보너스), 패시브 버프 실제 공속 반영, blizzardAura 오라·stormCloud 젖음·timeStop 10s·worldTree 공격력 버프·repulse 밀어내기 구현, thunder 젖음×2·chainBonus 시너지, 지형 효과 시스템(🌊물웅덩이·⛰️언덕·🔮마나), wet 아이콘 표시 |
| v1.1.0_20261017_2315_타워디펜스Phase2 | 타워 6→12종 확장(독안개·중력·거울·도박사·치유나무·시간탑), 웨이브 15→20, 엘리트 변이 5종(⚡가속/🪨강철/💎보석/🔁재생/💥자폭) 시스템, 거미 분열·주술사 힐 신규 적, 시간탑 오라·힐러 웨이브 코인보너스·독구름 렌더링, 키보드 1-9/0/-/= 12종 선택, 시간탑 최대2기 제한 |
| v1.0.0_20261017_2300_타워디펜스게임추가 | 퀴즈 타워 가디언(타워디펜스2) 게임 추가: public/games/tower-defense2/index.html 생성(6타워·10적·15웨이브·3맵·순수 JS 단일파일), 홈페이지에 미니게임 링크 카드 추가, selDiff 변수-함수 충돌 버그 및 cleanLists 이중필터 버그 수정 |
| v0.9.9_20261017_2154_다음문제풀기키보드단축키 | reward 단계에서 Space/Enter 키로 '다음 문제 풀기' 버튼 동작 — phase가 reward일 때만 window keydown 리스너 등록, 다른 단계에서는 자동 해제 |
| v0.9.8_20261017_2147_타겟선택5열반응형 | 타겟 선택 그리드 고정 5열 반응형: <360px→3열, 360~479px→4열, 480px↑→5열(기본). 동적 열 계산 로직 제거, 카드 p-2/text-xs 소형화 |
| v0.9.7_20261017_2127_타겟선택전체노출그리드 | 타겟 선택 그리드 동적 열 수: ≤6명→2열, ≤12명→3열, 13명 이상→4열. max-h/overflow 제거로 스크롤 없이 전체 노출, 카드 소형화(p-2.5, text-sm) |
| v0.9.6_20261017_2113_타겟선택그리드카드 | 약탈/맞바꾸기 타겟 선택 UI 개선: 세로 리스트→2열 그리드 카드, hover:scale 제거(스크롤바 방지), 이름+골드만 간결 표시, hover 시 배경색 변환 |
| v0.9.5_20261017_2105_타겟선택카운트다운 | 약탈/맞바꾸기 타겟 선택 화면에 5초 카운트다운 추가 — 숫자 원형 배지(5→노랑, 3→주황, 2이하→빨강), 시간 초과 시 자동으로 다음 문제로 이동 |
| v0.9.4_20261017_2100_순서배열문제구현 | ordering 문제 유형 완전 구현: 편집기 안내문구, correctAnswer 자동 JSON 저장, 게임 화면 클릭 순서 번호 UI, 채점 로직, 오답 시 정답 순서 힌트 표시 |
| v0.9.3_20261017_1943_약탈수동화_점수골드통합 | 약탈(steal) 자동→수동으로 변경(타겟 선택 UI 추가, 빨간 테마), 점수=골드 통합(gold 업데이트 시 score 항상 동기화, 정답 시 별도 score 적립 제거) |
| v0.9.2_20261017_1824_골드퀘스트상자시스템개편 | 보물상자 보상 8종 시스템 전면 개편: CHEST_CONFIG 상수 분리, 3개 상자 미리 생성(정답 시 generateThreeChests), 최소 1개 이득 보장, steal(약탈)/gift(선물)/trap(함정) 자동 처리, swap(맞바꾸기)만 타겟 선택 UI 유지, 상자 클릭 시 흔들림 350ms 애니메이션 추가 |
| v0.9.1_20261017_0219_골드퀘스트보물상자전환수정 | 객관식/OX 클릭 즉시 자동 제출 + 보물상자 화면 전환 버그 수정 |
| v0.9_20261017_0015_타워디펜스모드추가 | 타워 디펜스 게임 모드 추가: Canvas 기반 타워/적 시각화(TowerDefenseCanvas), 학생 개별 HP 방어 방식(정답 시 HP 회복·오답 시 적 전진·함락 연출), 교사 실시간 타워 HP 순위 대시보드(HostTowerDefensePage), Web Audio API 타워 전용 효과음 4종(발사/피해/함락/회복), 게임 모드 선택 3열 UI로 확장 |
| v0.8_20261016_0848_골드애니메이션효과음 | 골드 획득 시각/청각 효과 구현: Web Audio API 기반 효과음 엔진(정답/오답/상자오픈/코인샤워/잭팟/훔치기/맞바꾸기 7종), 캔버스 코인 샤워 파티클 애니메이션, 골드 카운트업 AnimatedCounter, 헤더 음소거 토글 버튼 |
| v0.7_20261016_0330_골드퀘스트게임모드추가 | 블루킷 스타일 '골드 퀘스트' 게임 모드 추가: 방 생성 시 모드(클래식 vs 골드퀘스트) 및 시간 제한 설정, 학생 개별 페이스 풀이 + 정답 시 보물상자 3개 선택 (골드 획득/배수/차감/상대 골드 훔치기/맞바꾸기), 교사용 실시간 골드 랭킹 LIVE 중계 화면 |
| v0.6_20261016_0315_재접속복구강화 | 게임 재접속 복구 기능 강화: localStorage 백업 연동 원클릭 이어하기, 진행 중 게임 닉네임 재진입 허용, 재접속 시 이전 문제 제출 답안 및 피드백 자동 복원 |
| v0.5_20261016_0310_실시간게임세션 | 실시간 게임 세션 전체 구현: 호스트 로비/게임 화면, 학생 PIN 입력/닉네임/대기실/게임 플레이 화면, 타이머, 정답 판별, 점수 실시간 집계, 최종 리더보드, Google Sheets 저장 |
| v0.4_20261016_0306_비저장변경감지 | 편집기 unsaved changes 감지 — 닫기 시 저장/버리기/취소 3가지 선택 다이얼로그 |
| v0.3_20261016_0222_엑셀일괄업로드 | 엑셀 템플릿 다운로드, 파일 드롭/업로드, 파싱 미리보기, 오류 행 표시, 일괄 저장 |
| v0.2_20261016_0125_문제편집기 | 문제 세트 CRUD, 문제 편집기(5가지 유형), KaTeX 실시간 수식 미리보기, 드래그앤드롭 이미지 업로드, Supabase Storage 연동 |
| v0.1_20261016_0006_프로젝트셋업 | 프로젝트 초기 셋업: Vite+React+TS, Tailwind v4, Supabase, KaTeX, React Router, GAS 연동 구조, 홈 화면 |
