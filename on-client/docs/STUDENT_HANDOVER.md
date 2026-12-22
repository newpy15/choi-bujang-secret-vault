# 케셰브 최종 인수인계 (STUDENT_HANDOVER)

시작 틀 제공 문서는 덮어쓰지 않았고, 이 문서와 `docs/STUDENT_RUNBOOK.md`만 학생이 새로 썼습니다. 실행 방법·구성도·함수 표는 `docs/STUDENT_RUNBOOK.md`에 있습니다.

## 1. 구분 표기

| 표기 | 뜻 |
|---|---|
| 원문 확인 | 저장소의 파일 내용을 읽어 대조한 것 |
| 서버 AI 판정 | ALEPH 서버의 AI가 제출한 커밋의 원문을 읽고 판정한 것. 코드를 실행한 결과가 아니며 실행 성공의 증명이 아님 |
| 학생 진술 | 제가 한 작업을 설명한 것 |
| 실제 실행 검증 | 이 문서를 쓴 시점에 **하지 않음** (아래 5절 미확인 목록 참고) |

## 2. 재현 기록

| 항목 | 내용 |
|---|---|
| 저장소 | https://github.com/newpy15/choi-bujang-secret-vault (브랜치 main) |
| 앱 위치 | 저장소 안의 `on-client/` 폴더 (1~12단계 프로젝트는 저장소 최상위에 그대로 있음) |
| 시작 틀 버전 | 0.2.22 (`on-client/package.json`, 원문 확인) |
| 기준 커밋 | 학생 화면 코드의 마지막 변경 커밋 a06b39d11df317f7b7953d28d812d05d00cb4d66 (20단계). 21단계 문서 커밋 56f6c0114819ff1eca3448a3cc66815dedba2e61. 이 문서는 그 다음 커밋에 들어가므로 자기 커밋 해시는 적지 않음 |
| 환경 | Windows + PowerShell, Node.js 24.19.0(검수 환경 기준, `engines.node`). 내 PC의 실제 Node 버전은 **미확인** |
| 절차 | 1) 저장소를 받음 2) `on-client`에서 `powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1` 3) 브라우저에서 http://127.0.0.1:5189 |
| 관찰 결과 | 서버 AI 판정: 13~21단계 통과(ALEPH 방어전 상황실 기준). 실제 화면 관찰 결과는 **없음(미확인)** |

## 3. 누적 일관성

- 실행 진입점은 `on-client/tools/start-alekov.ps1`(`src/server.mjs` 실행) 하나입니다. `npm start`도 같은 서버를 켜지만 'NATIVE_HOST_DISABLED'가 나올 수 있어 실행 도구를 권장합니다 (원문 확인).
- 학생 코드는 `on-client/student/extension.mjs`에만 있고, 13~20단계 함수 8개(renderIdentity, renderDecision, renderEvents, renderStatus, renderAiConnection, renderExplanation, renderAction, renderVulnerabilities)가 `createStudentView()`에 연결되어 있습니다 (원문 확인).
- 앞 단계 함수는 뒤 단계에서 고치지 않았습니다. 예외: 16단계에서 15단계 `renderEvents` 상세에 미지원 조치 안내(비활성 버튼)를 더했고, 15단계에서 시각 정렬을 `Date.parse` 기준으로 고쳤습니다.
- `on-client`의 외부 npm 의존성은 없습니다 (원문 확인).

## 4. 이동 가능한 구성

- 옮길 것: 저장소 전체(특히 `on-client/`). 비밀 없는 설정 예시는 `on-client/.env.example`입니다.
- **설정이 반영되는 방법 (원문 확인)**: 이 앱은 `.env` 파일을 읽지 않습니다. `src/server.mjs`는 `process.env`의 `ON_PORT`, `ON_ENGINE_ADAPTER`, `ON_PROJECT_DIRECTORY`, `ON_APPROVED_PUBLIC_PACKAGES`를 읽고, `.env.example`은 어떤 값이 있는지 보여 주는 견본일 뿐입니다. 실행 도구(`tools/start-alekov.ps1`)는 현재 PowerShell 창의 환경변수를 자식 프로세스로 넘기되, 이름에 TOKEN·SECRET·PASSWORD·API_KEY·`ON_AI_`로 시작하는 것 등은 지우고, `ON_PORT`는 `-Port` 값(기본 5189)으로 덮어씁니다.
- 새 환경에서 설정하는 절차(같은 PowerShell 창에서 순서대로):

  ```powershell
  cd <저장소를 받은 폴더>\on-client
  $env:ON_PROJECT_DIRECTORY = "<로컬 프로젝트 폴더의 절대경로>"        # 필요할 때만. 기본은 빈 값
  $env:ON_APPROVED_PUBLIC_PACKAGES = '[]'                              # 공개 패키지 허용 목록(JSON). 비어 있으면 외부 조회 안 함
  powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1 -Port 5189
  ```

  포트는 `ON_PORT` 환경변수가 아니라 `-Port`로 바꿉니다. `ON_ENGINE_ADAPTER`는 기본값(`./student/engine-adapter.mjs`)을 그대로 씁니다. `.env.example`의 `ON_AI_MODEL`은 실행 도구가 `ON_AI_` 환경변수를 지우므로 이 절차로는 적용되지 않으며, AI 연결은 앱 화면의 계정 연결·AI 연결 절차를 따릅니다.
- 설치 절차: Node.js 설치 → 저장소 받기 → 위 절차. 추가 npm 설치 단계는 없습니다 (의존성 없음, 원문 확인). 이 절차를 새 환경에서 실제로 실행해 본 적은 없습니다 (미확인).
- 이 문서와 코드에는 내 PC의 로컬 절대경로나 비밀값을 쓰지 않았습니다. 위 `<...>` 자리는 새 환경에서 채울 값입니다.

## 5. 미확인·누락·미해결

- 내 PC와 새 환경에서 실제로 앱을 켜 본 결과 (미확인)
- 브라우저 화면 동작, 키보드(Tab·Enter) 조작, 필터·상세·복사 버튼 동작 (미확인)
- 실제 회사 시스템(SDP) 연결, 실제 AI 연결, 조치 집행기 연결 (연결하지 않음). 조치 처리 결과는 기다리는 상태입니다.
- 22단계 이후 완성본 PC 앱 패키징(`npm run package-app`)은 하지 않았습니다 (미확인).
- 지원 범위: Windows + PowerShell, PC 브라우저. 그 밖의 환경은 지원하지 않으며 확인하지 않았습니다.

## 6. 데이터 보존·백업·복원

- 학생 화면 함수(`student/extension.mjs`)는 데이터를 저장하지 않습니다. 서버가 준 값을 표시만 하며 `localStorage`·`sessionStorage`·쿠키에 쓰지 않습니다 (원문 확인).
- 보존해야 하는 학생 자산은 Git 저장소의 코드와 문서입니다. 백업은 `git push`, 복원은 `git clone`입니다.
- **저장되는 조치 기록 (원문 확인)**: 제공 코드 `src/actions/store.mjs`는 조치 요청 기록(`alekov_action_intents`, `alekov_action_state`, `alekov_action_audit` 테이블)을 **이미 존재하는 SQLite 파일을 명시적으로 지정했을 때만** 그 파일에 추가합니다. 파일을 자동으로 만들거나 찾지 않고, 지정하지 않으면 조치는 지원되지 않음(`ACTION_UNSUPPORTED`)입니다. 이 프로젝트는 그런 SQLite 파일을 지정하지 않았고, 현재 지원 조치도 없으므로 조치 기록은 저장되지 않습니다.
- 조치 기록을 쓰게 될 경우의 보존·복구 범위: 기록 테이블은 수정·삭제가 트리거로 막히는 추가 전용(`ACTION_HISTORY_IMMUTABLE`)입니다. 보존은 그 SQLite 파일 자체를 앱을 끈 상태에서 복사해 두는 것이고, 복구는 그 사본을 같은 절대경로(또는 새 설정 파일의 `databasePath`)에 되돌려 놓는 것입니다. 이 파일은 저장소에 포함되지 않으므로 `git clone`으로는 복구되지 않습니다. 복사·복구 절차는 실행해 본 적 없습니다 (미확인).
- 1~12단계 프로젝트의 정책 백업 `backup/policy.v1.json`과 복원 스크립트 `scripts/policy-restore.mjs`는 저장소 최상위에 있으며 이 단계에서 바꾸지 않았습니다 (원문 확인). 복원을 새로 실행해 본 적은 없습니다 (미확인).
- 계정 연결 정보는 시작 도구가 사용자 홈의 개인 폴더에 따로 보관하며 저장소에 포함되지 않습니다. 새 환경에서는 계정 연결을 다시 해야 합니다.
- 제한: 서버 쪽 기록(접속 기록, XDR 경보)은 이 앱이 보관하거나 복원하지 않으며 위 절차로 복구되지 않습니다.
