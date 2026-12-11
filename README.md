# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계 저장점: 자료를 코드 밖으로

- 가상 메모 네 건은 학습용 Supabase 테이블 `public.notes`(owner_id uuid 칸 포함, RLS 켜짐, anon·authenticated 권한 없음)로 옮겼습니다.
- 화면(`public/index.html`)은 `/api/notes` 서버 함수(`api/notes.js`)를 통해 메모를 읽습니다. 서버 함수는 Vercel 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`만 쓰며 키는 코드·응답·로그에 없습니다.
- `data.json`과 `public/data.json`은 삭제했고, 빌드(`scripts/build-public.mjs`)는 더 이상 메모를 복사하지 않습니다. 배포의 `/aleph.json`은 계속 생성됩니다. `aleph.config.json`의 step은 2입니다.
- `vercel.json`에 `X-Content-Type-Options: nosniff` 등 보안 헤더를 넣었습니다.

### 남은 약점 (숨기지 않습니다)
- `/api/notes`는 3단계 로그인 전까지 **누구나** 부를 수 있습니다. 가상 메모만 있습니다.
- 1단계 때 공개했던 옛 커밋과 옛 배포(미리보기 주소)에는 메모가 남아 있습니다. 과거 노출이 해소됐다고 말할 수 없습니다.

### 확인 절차
1. 최신 배포에서 `/data.json`을 엽니다. 404여야 합니다.
2. GitHub 최신 파일에서 메모 문장(1단계 data.json에 있던 네 문장)을 `git grep`으로 검색합니다. 결과가 없어야 합니다.
3. `/api/notes`는 메모 네 건을 돌려줍니다(알려진 약점).

## 3단계 저장점: 진짜 로그인

- 화면(`public/index.html`)에 Supabase Auth 이메일·비밀번호 로그인·회원가입·로그아웃을 붙였습니다(공식 SDK). 화면에는 공개용 Project URL과 publishable key만 있습니다.
- 서버 함수(`api/notes.js`, `api/notes/[id].js`)는 `src/auth-guard.mjs`를 거쳐 틀의 `src/verify-login.mjs`로 요청 토큰을 검증합니다(도우미는 고치지 않았습니다). 브라우저가 보낸 userId·role은 쓰지 않습니다. 토큰이 없거나 검증에 실패하면 401과 JSON 오류(`{"error":"LOGIN_REQUIRED"}`)를 돌려주고 자료는 보내지 않습니다.
- 로그인한 사용자는 메모를 추가(POST, 서버가 확인한 사용자 ID를 owner_id로 저장)·조회(GET)·수정(PUT)·삭제(DELETE)할 수 있습니다. 허용 경로는 `aleph.config.json`의 `allowedRoutes`와 `identityProvider`에 적었습니다.
- `SUPABASE_SECRET_KEY`는 Vercel 서버 환경변수에만 있습니다.

### 남은 약점 (숨기지 않습니다)
- (3단계 기록) `/api/notes/:id`는 로그인만 확인하고 소유자는 확인하지 않았습니다. 4단계에서 고쳤습니다.
- 옛 공개 커밋·배포 이력에는 1단계 메모가 남아 있습니다.

## 4단계 저장점: 로그인해도 내 자료만 보이게

- `api/notes/[id].js`의 조회·수정·삭제는 서버가 검증한 사용자 ID(`identity.userId`)와 DB의 `owner_id`가 같은 행에만 적용합니다(`.eq('owner_id', 사용자ID)`). 남의 메모는 존재 여부도 알리지 않고 404로 거부합니다.
- 추가(POST)는 URL·본문의 owner_id를 무시하고 서버가 확인한 ID를 저장합니다. 수정 본문은 `{title, body}`만 받으므로 소유자를 바꿀 수 없습니다. 목록(GET)은 본인 메모만 돌려줍니다.
- DB: `public.notes`에 RLS를 켜고, PUBLIC·anon·authenticated 권한을 모두 회수한 뒤 authenticated에만 SELECT·INSERT·UPDATE·DELETE를 주고 `auth.uid() = owner_id` 정책을 걸었습니다(anon은 권한 없음). 서버 API는 service_role 키로 접속하므로 위 소유자 비교를 코드에서 직접 합니다.

### 남은 약점
- 서버 API가 service_role 키를 쓰므로 RLS 는 서버 코드 실수를 막는 2차 방어이며, 1차 방어는 코드의 소유자 비교입니다.
- (4단계 기록) 모든 요청을 서버 한곳으로 모으는 일은 5단계에서 했습니다. 옛 공개 이력의 가상 메모는 그대로 남아 있습니다.

## 5단계 저장점: 자료 요청을 서버 한곳으로

- 브라우저 코드(`public/index.html`)에서 Supabase를 직접 부르는 곳을 찾았고, Auth 호출 외에 메모 자료 호출은 없었습니다. 이번에는 Auth 호출까지 서버 함수(`/api/auth/login`, `/api/auth/signup`)로 옮겨 화면 코드에 Supabase 키가 하나도 없게 했습니다. 로그인 토큰은 탭의 sessionStorage에만 둡니다(탭을 닫으면 사라짐).
- 메모 읽기·추가·수정·삭제는 `/api/notes`, `/api/notes/:id` 서버 함수만 거칩니다. 서버 함수의 로그인 검증과 소유자 검사는 그대로입니다.
- DB 권한: `public.notes`에서 PUBLIC·anon·authenticated의 직접 권한을 모두 회수했습니다(service_role만 남음). 원본 자료 경로는 `aleph.config.json`의 `originalApiUrl`에 적었습니다(쿼리 없는 HTTPS 경로). 공개 키로 직접 불러도 권한 오류가 나야 합니다.
- Vercel 서버 환경변수: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`(로그인 전달용, 서버에서만 읽음).

### 남은 약점
- 로그인 토큰을 sessionStorage에 두므로 화면에 스크립트가 삽입되면(XSS) 탈취될 수 있습니다. 화면은 textContent만 쓰지만 CSP는 아직 없습니다. 토큰 갱신(refresh)은 구현하지 않아 약 1시간 뒤 다시 로그인해야 합니다.
- 로그인·가입 함수에는 자체 횟수 제한이 없습니다(Supabase Auth의 기본 제한에 의존).
- 서버 함수는 service_role 키로 DB에 접속하므로 소유자 비교 코드가 핵심 방어선입니다. 옛 공개 이력의 가상 메모는 남아 있습니다.

## 6~9단계 저장점: 판정기와 탐지기

- `src/decider.mjs`: 6단계 `device_registered`(등록 기기만 허용), 7단계 `step_up_required`(지역·네트워크·시각·위험 사건 중 둘 이상이 겹치고 다시 확인하지 않았으면 step_up), 8단계 `resource_scope`(메모 구역의 정해진 경로만 허용, 메모 전체 목록 `GET /notes`와 공지·관리 경로는 거부).
- `src/detect.mjs`: 9단계. 같은 `identity.sub`의 GET 조회가 10분 안에 120건을 넘을 때만 `propose_revocation`(`burst_read`)을 제안합니다. 120건 이하는 `observe`.
- 실행하지 않은 시험: `npm run decider:test`, `npm run detect:test`는 이 저장소 작성 환경에서 실행하지 못해 **미실행**입니다. 심판 판정이 통과 기준입니다.

## 10단계 저장점: 백업에서 되살리기

- 안전 정책 사본: `backup/policy.v1.json`(허용 경로·판정 규칙 이름·DB 접근 방침과 sha256). `src/policy-backup.mjs`가 해시를 다시 계산해 맞지 않으면 중단합니다.
- 시험: `node scripts/policy-restore.mjs`는 시험 사본에서 규칙 한 줄을 일부러 바꿔 차이만 보여 주고, `--apply`를 붙이면 시험 사본을 검증한 정책으로 되돌립니다. 실제 운영 정책은 건드리지 않습니다. (미실행)
- 메모 복구: `POST /api/restore` 본문 `{"id":"<메모 UUID>"}`. 메모를 만들 때(`POST /api/notes`) 처음 상태가 비공개 표 `note_backups`에 한 번만 저장됩니다(변조해도 덮어쓰지 않음). 복구는 로그인한 본인의 메모 한 건만 대상으로 사본의 ID·소유자·내용 해시를 다시 계산해 대조하고, 맞으면 그 한 건만 되돌립니다. 삭제된 메모는 다시 만듭니다. 다른 메모와 감사 기록(`note_audit`)은 보존하고 기록을 한 줄 더합니다. `aleph.config.json`의 `restoreRoute`에 경로를 적었습니다.
- 복원 대상: 시험 계정 B의 가상 메모 중 요청에 담긴 ID 한 건. 아직 특정 ID를 정하지 않았습니다.
- 복구 뒤 다시 실행할 순서(미실행): 1) 로그인 없이 `/api/notes` 요청 → 401, 2) 다른 사용자의 메모 ID로 GET/PUT/DELETE → 404, 3) `/api/restore`로 본인 메모 복구 → 200, 남의 메모 ID → 404, 4) 판정기 규칙 6~8단계 가상 요청 재확인, 5) 탐지기 10분 120건 경계 재확인.
- DB: `note_backups`, `note_audit`는 RLS를 켜고 PUBLIC·anon·authenticated 권한을 회수했습니다(service_role만).
