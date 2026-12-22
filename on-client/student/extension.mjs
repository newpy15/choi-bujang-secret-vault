// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
const DEVICE_LABELS = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족', unknown: '확인 불가' };
const SESSION_LABELS = { active: '활성', expired: '만료', revoked: '철회됨', unknown: '확인 불가' };
const MODE_LABELS = { demo: '예제 자료', disconnected: '연결 없음', unknown: '확인 불가' };

function text(tag, value, className) {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  return el;
}

function renderIdentity({ me, devices, sessions } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-identity', '');
  root.setAttribute('aria-label', '로그인 사용자·기기·세션');
  const inputs = [me, devices, sessions];
  const notices = [];
  for (const input of inputs) {
    const label = input && MODE_LABELS[input.mode];
    if (label && !notices.includes(label)) notices.push(label);
  }
  if (notices.length) root.appendChild(text('p', '자료 상태: ' + notices.join(', '), 'identity-mode'));

  const failed = inputs.find(input => input && input.status === 'error');
  if (failed) {
    const message = failed.error && failed.error.message ? failed.error.message : '확인 불가';
    root.appendChild(text('p', '연결 실패: ' + message, 'identity-error'));
    root.appendChild(text('p', '사용자·기기·세션 정보를 확인할 수 없습니다.', 'identity-unknown'));
    return root;
  }
  if (inputs.some(input => !input || input.status === 'loading')) {
    root.appendChild(text('p', '불러오는 중', 'identity-loading'));
    return root;
  }
  if (me.status !== 'ok' || !me.data) {
    root.appendChild(text('p', '확인 불가: 로그인 사용자 정보를 받지 못했습니다.', 'identity-unknown'));
    return root;
  }

  const { user, device, session } = me.data;
  const list = document.createElement('dl');
  const add = (term, value, cls) => {
    list.appendChild(text('dt', term));
    list.appendChild(text('dd', value, cls));
  };
  add('사용자', (user && user.label) || '확인 불가');
  add('사용자 ID', (user && user.id) || '확인 불가');
  const deviceStatus = device && DEVICE_LABELS[device.status] ? device.status : 'unknown';
  add('현재 기기', (device && device.label) || '확인 불가');
  add('기기 상태', DEVICE_LABELS[deviceStatus] + (deviceStatus === 'noncompliant' ? ' (주의)' : ''), 'device-' + deviceStatus);
  const sessionStatus = session && SESSION_LABELS[session.status] ? session.status : 'unknown';
  add('세션 상태', SESSION_LABELS[sessionStatus] + (sessionStatus === 'expired' || sessionStatus === 'revoked' ? ' (사용할 수 없음)' : ''), 'session-' + sessionStatus);
  root.appendChild(list);

  if (devices.status === 'ok' && Array.isArray(devices.data)) {
    root.appendChild(text('h4', '등록된 기기'));
    const ul = document.createElement('ul');
    for (const item of devices.data) {
      const st = item && DEVICE_LABELS[item.status] ? item.status : 'unknown';
      ul.appendChild(text('li', ((item && (item.label || item.id)) || '확인 불가') + ' · ' + DEVICE_LABELS[st]));
    }
    root.appendChild(ul);
  }
  if (sessions.status === 'ok' && Array.isArray(sessions.data)) {
    root.appendChild(text('h4', '로그인 세션'));
    const ul = document.createElement('ul');
    for (const item of sessions.data) {
      const st = item && SESSION_LABELS[item.status] ? item.status : 'unknown';
      ul.appendChild(text('li', ((item && item.id) || '확인 불가') + ' · ' + SESSION_LABELS[st]));
    }
    root.appendChild(ul);
  }
  return root;
}

const DECISION_LABELS = { allow: '허용(allow)', deny: '거부(deny)', challenge: '추가 확인 필요(challenge)' };

function renderDecision({ status, mode, data, error, appId } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-decision', '');
  root.setAttribute('aria-label', '업무 앱 접속 판정');
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel) root.appendChild(text('p', '자료 상태: ' + modeLabel, 'decision-mode'));

  if (status === 'idle' || status === undefined || status === null) {
    root.appendChild(text('p', '앱을 고르고 접속을 요청하세요', 'decision-idle'));
    return root;
  }
  if (status === 'loading') {
    root.appendChild(text('p', '판정 확인 중' + (appId ? ' (앱: ' + appId + ')' : ''), 'decision-loading'));
    return root;
  }
  if (status === 'error') {
    const message = error && error.message ? error.message : '알 수 없는 오류';
    root.appendChild(text('p', '요청 실패: ' + message, 'decision-error'));
    root.appendChild(text('p', '이것은 거부 판정이 아니며, 접속 여부를 확인하지 못했습니다.', 'decision-error-note'));
    return root;
  }
  if (status !== 'ok' || !data) {
    root.appendChild(text('p', '확인 불가(unknown): 허용되지 않았습니다.', 'decision-unknown'));
    return root;
  }

  const raw = typeof data.decision === 'string' ? data.decision : 'unknown';
  const known = Object.prototype.hasOwnProperty.call(DECISION_LABELS, raw);
  const list = document.createElement('dl');
  const add = (term, value, cls) => {
    list.appendChild(text('dt', term));
    list.appendChild(text('dd', value, cls));
  };
  add('앱', data.appId || appId || '확인 불가');
  if (known) {
    add('판정', DECISION_LABELS[raw], 'decision-' + raw);
  } else {
    add('판정', '확인 불가(unknown) · 허용되지 않았습니다', 'decision-unknown');
  }
  add('이유', data.reason ? String(data.reason) : '이유 없음');
  add('판정 시각', data.checkedAt ? String(data.checkedAt) : '확인 불가');
  root.appendChild(list);
  if (raw === 'challenge') {
    root.appendChild(text('p', '추가 확인이 필요합니다. 이 앱이 확인 절차를 대신하지 않습니다.', 'decision-note'));
  }
  return root;
}

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
