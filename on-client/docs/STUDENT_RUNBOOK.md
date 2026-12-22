# 케셰브 학생용 실행 설명서 (STUDENT_RUNBOOK)

이 문서는 학생(저)이 직접 쓴 문서입니다. 시작 틀이 제공한 문서(README.md, docs/ 아래 다른 파일)는 덮어쓰지 않았습니다.
**확인 상태 표기**: `코드로 확인`은 파일 내용을 읽어 대조한 것, `미확인`은 이 문서를 쓴 시점에 실제로 실행해 보지 않은 것입니다. 실행하지 않은 동작을 확인했다고 적지 않았습니다.

## 1. 목적과 기능

- 목적: 회사 직원이 자기 로그인 사용자·기기·세션, 업무 앱 접속 판정, 최근 접속 기록과 XDR 경보, AI 사건 설명을 한 화면에서 보는 보안 Agent(이름: 케셰브)입니다.
- 이 앱은 악성코드 검사나 치료 기능이 아닙니다. 기기 보안 상태는 서버가 알려 준 값을 표시만 합니다.
- 학생이 만든 화면 함수는 `on-client/student/extension.mjs` 한 파일에 있습니다.

## 2. 지원 환경과 버전

| 항목 | 값 | 근거 |
|---|---|---|
| 시작 틀 버전 | 0.2.22 | `on-client/package.json`의 `version` (코드로 확인) |
| Node.js | 24.19.0 (검수 환경) | `on-client/package.json`의 `engines.node` (코드로 확인). 내 PC의 Node 버전은 `node --version`으로 확인해야 하며 이 문서에서는 **미확인** |
| 외부 npm 의존성 | 없음 | `on-client/package.json`에 dependencies 항목 없음 (코드로 확인) |
| 운영체제 | Windows + PowerShell | `tools/start-alekov.ps1`이 PowerShell 스크립트 (코드로 확인). macOS·Linux는 **지원하지 않으며 미확인** |
| 브라우저 | PC 브라우저, 1280px 이상 화면 | 과제 안내 기준. 모바일은 **미확인** |

## 3. 폴더 구조

```text
(저장소 최상위)           1~12단계 프로젝트 (api/, src/, public/, scripts/ ...)
└─ on-client/             13~22단계 앱 폴더. 앱 관련 명령은 모두 여기서 실행
   ├─ package.json        scripts: start / demo / check / package-app
   ├─ .env.example        비밀 없는 설정 예시 (ON_PORT=5189 등)
   ├─ src/server.mjs      제공 코드: 로컬 앱 서버
   ├─ public/             제공 코드: 화면 (app.js, index.html, style.css ...)
   ├─ student/
   │  ├─ extension.mjs    학생 작성: 화면 함수 (아래 6절)
   │  └─ engine-adapter.mjs  제공 어댑터 (수정하지 않음)
   ├─ tools/start-alekov.ps1  실행 도구
   └─ docs/               제공 문서 + 이 문서(STUDENT_RUNBOOK.md)
```

## 4. 시스템 구성도 (글로 쓴 구성도)

```mermaid
flowchart LR
  B[브라우저 http://127.0.0.1:5189] -->|화면 요청| S[로컬 앱 서버 on-client/src/server.mjs]
  S -->|public/app.js 제공| B
  B -->|/api/me /api/devices /api/sessions /api/apps /api/events /api/access| S
  S -->|엔진 어댑터 student/engine-adapter.mjs| E[접근 제어·XDR 시스템 SDP]
  B -->|/api/ai/check /api/ai/explain| S
  S -->|앱 서버를 통해서만| G[수업용 AI 게이트웨이]
  B -->|학생 함수 호출| X[student/extension.mjs]
```

글로 쓴 같은 내용:

| 순서 | 구간 | 설명 |
|---|---|---|
| 1 | 브라우저 → 로컬 앱 서버 | 브라우저가 `http://127.0.0.1:5189`(기본 포트 `ON_PORT=5189`)로 접속합니다. |
| 2 | 로컬 앱 서버 → 접근 제어·XDR 시스템 | 서버가 `student/engine-adapter.mjs`의 엔진 어댑터로 본인 범위의 로그인·기기·세션·앱·기록 조회를 전달합니다. 연결되지 않으면 `evidenceMode: 'disconnected'`(연결 없음)입니다. |
| 3 | 로컬 앱 서버 → AI 게이트웨이 | AI 점검·사건 설명은 앱 서버를 거쳐서만 요청합니다. 브라우저에 주소나 열쇠를 입력하는 칸은 없습니다. |
| 4 | 화면 → 학생 함수 | 제공 화면이 받은 자료를 `createStudentView()`가 돌려주는 함수들에 전달하고, 함수는 DOM 요소를 반환합니다. |

연결 성공 여부는 이 문서를 쓴 시점에 실제로 확인하지 않았습니다(**미확인**).

## 5. 실행 절차

필요 프로그램: Node.js(위 표 참고), PowerShell. Git은 커밋·제출에만 필요합니다.

1. 저장소 최상위 폴더에서 `on-client` 폴더로 이동합니다. PowerShell은 **`on-client` 폴더에서** 엽니다.
2. 실행 명령(제공 도구):

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1
   ```

   `npm start`로 켜면 'NATIVE_HOST_DISABLED'가 나올 수 있어 위 실행 도구를 씁니다. 예제 자료만 보려면 `-Demo` 또는 `npm run demo`를 쓰지만 실제 연결이 아닙니다.
3. 브라우저에서 `http://127.0.0.1:5189`를 엽니다. 포트를 바꾸려면 `-Port 5190`처럼 지정합니다.
4. 정상 시작 신호: 실행 도구가 열 주소를 알려 주고, 브라우저에 '보호 현황·업무 앱·보안 기록' 세 메뉴가 보이는 것입니다. (이 문장은 `tools/start-alekov.ps1` 주석과 README를 읽은 내용이며, 실제 실행 결과는 **미확인**)
5. 종료: 실행 중인 PowerShell 창에서 Ctrl+C. 다시 켜기: 같은 명령을 다시 실행합니다. 이미 포트를 쓰는 다른 프로그램은 도구가 종료하지 않습니다.
6. 문법 검사: `npm run check` (`node --check student/extension.mjs`만 실행하며 동작 검증이 아님).

## 6. 구현한 함수와 제공 코드 경계

| 함수 (student/extension.mjs) | 단계 | 한 일 | 확인 상태 |
|---|---|---|---|
| renderIdentity | 13 | 사용자·기기·세션 표시, 상태별 한국어 표기, 오류 시 이전 값 제거 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderDecision | 14 | allow/deny/challenge/unknown과 요청 실패 구분 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderEvents | 15 | 최신순 목록, 필터 3개, 상세, 빈 목록·오류 구분 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderStatus | 16 | 기기·세션·알림·점검 결과, 도움정보 복사, 미지원 조치 안내 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderAiConnection | 17 | 연결 점검 결과와 오류 원인별 안내 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderExplanation | 17~18 | 근거 ID 대조, unknown 상태 나열, 제안 미실행 표시 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderAction | 19 | 조치 상태별 문장, 효과 확인 조건 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |
| renderVulnerabilities | 20 | 설치 버전·OSV 조회 결과, 실패와 '없음' 구분 | 서버 AI 코드 판정 통과. 실제 화면은 미확인 |

- 제공 코드(수정하지 않음): `src/`, `public/`, `tools/`, `vendor/`, `student/engine-adapter.mjs`.
- 판정은 서버의 AI가 커밋된 코드를 읽고 한 것이며 코드를 실행한 결과가 아닙니다.
- 실제 회사 시스템(SDP) 연결, 실제 AI 연결, 조치 집행기 연결은 이 프로젝트에서 **미확인(연결하지 않음)** 입니다. 조치 처리 결과는 기다리는 상태입니다.

## 7. 오류별 확인 순서

| 증상 | 확인 순서 |
|---|---|
| `NATIVE_HOST_DISABLED` | 1) `npm start`가 아니라 `tools\start-alekov.ps1`로 켰는지 확인 2) `-Demo`·`-NoNativeHost`를 붙이지 않았는지 확인 3) 시작 틀이 0.2.22인지 `package.json`에서 확인 |
| 화면에 '연결 없음'(disconnected) | 실제 회사 시스템에 연결되지 않은 기본 상태입니다. 담당자 안내 없이는 정상입니다 |
| AI 점검의 '권한 준비 중'·'확인 불가' | 학생 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 확인을 요청합니다. 연결 완료로 적지 않습니다 |
| 요청 제한·시간 초과·네트워크 | 잠시 뒤 사용자가 버튼을 직접 눌러 다시 점검합니다. 앱은 자동으로 다시 요청하지 않습니다 |
| 포트 사용 중 | 도구가 다른 프로그램을 끄지 않습니다. `-Port 5190`처럼 다른 포트로 켭니다 |
| 취약점 조회가 '조회 준비 미완료'(not_configured) | `ON_APPROVED_PUBLIC_PACKAGES`가 비어 있으면 정상입니다. 취약점이 없다는 뜻이 아닙니다 |
| 자세한 오류 코드 | 제공 문서 `docs/CONNECTION_TROUBLESHOOT.md` |

## 8. 확인하지 않은 항목 (미확인 목록)

- 내 PC에서 위 실행 명령을 실제로 실행해 본 결과
- 브라우저 화면에서의 메뉴 이동, Tab·Enter 키보드 조작, 필터 동작
- SDP 연결, AI 연결, 조치 집행
- Windows 이외 운영체제, 모바일 브라우저

## 9. 비밀 정보

키·토큰·비밀번호는 이 문서와 커밋에 적지 않았습니다. 설정 예시는 비밀 없는 `.env.example`만 사용합니다.
