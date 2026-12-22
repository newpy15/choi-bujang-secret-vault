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

const KIND_LABELS = { access: '접속', xdr: 'XDR 경보' };
const ACCESS_LABELS = { allowed: '허용됨(allowed)', denied: '거부됨(denied)', unknown: '확인 불가(unknown)' };
const DEVICE_DETAIL = { compliant: '보안 기준 충족(compliant)', noncompliant: '보안 기준 미충족(noncompliant)', unknown: '확인 불가(unknown)' };
const SESSION_DETAIL = { active: '활성(active)', expired: '만료(expired)', revoked: '철회됨(revoked)', unknown: '확인 불가(unknown)' };

function label(map, value) {
  return Object.prototype.hasOwnProperty.call(map, value) ? map[value] : '확인 불가(unknown)';
}

function renderEvents({ status, mode, data, error } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-events', '');
  root.setAttribute('aria-label', '접속 기록과 XDR 사건');
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel) root.appendChild(text('p', '자료 상태: ' + modeLabel, 'events-mode'));

  if (status === 'loading') {
    root.appendChild(text('p', '기록을 불러오는 중', 'events-loading'));
    return root;
  }
  if (status === 'error') {
    const message = error && error.message ? error.message : '알 수 없는 오류';
    root.appendChild(text('p', '기록을 불러오지 못했습니다: ' + message, 'events-error'));
    return root;
  }
  if (status !== 'ok' || !Array.isArray(data)) {
    root.appendChild(text('p', '확인 불가(unknown): 기록 형식을 확인할 수 없어 이전 목록을 지웠습니다.', 'events-unknown'));
    return root;
  }
  if (data.length === 0) {
    root.appendChild(text('p', '표시할 기록이 없습니다', 'events-empty'));
    return root;
  }

  const events = data.filter(item => item && typeof item === 'object')
    .sort((a, b) => {
      const ta = Date.parse(a.at);
      const tb = Date.parse(b.at);
      const va = Number.isNaN(ta) ? -Infinity : ta;
      const vb = Number.isNaN(tb) ? -Infinity : tb;
      if (va === vb) return 0;
      return vb > va ? 1 : -1;
    });
  const filters = { kind: 'all', appId: 'all', access: 'all' };
  const controls = document.createElement('div');
  const list = document.createElement('ul');
  const detail = document.createElement('div');
  detail.setAttribute('aria-live', 'polite');

  const accessOf = e => (e.state && e.state.access) || 'unknown';
  const makeSelect = (name, key, values, display) => {
    const wrap = document.createElement('label');
    wrap.appendChild(text('span', name + ' '));
    const select = document.createElement('select');
    select.setAttribute('aria-label', name);
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = '전체';
    select.appendChild(all);
    for (const v of values) {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = display(v);
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      filters[key] = select.value;
      detail.replaceChildren();
      draw();
    });
    wrap.appendChild(select);
    controls.appendChild(wrap);
  };
  const uniq = fn => [...new Set(events.map(fn).filter(v => v !== undefined && v !== null && v !== ''))];
  makeSelect('기록 종류', 'kind', uniq(e => e.kind), v => (KIND_LABELS[v] ? KIND_LABELS[v] + '(' + v + ')' : v));
  makeSelect('업무 앱', 'appId', uniq(e => e.appId), v => v);
  makeSelect('접속 상태', 'access', uniq(accessOf), v => label(ACCESS_LABELS, v));

  const showDetail = e => {
    detail.replaceChildren();
    const box = document.createElement('section');
    box.setAttribute('data-student-event-detail', String(e.id));
    box.appendChild(text('h4', '사건 상세'));
    const dl = document.createElement('dl');
    const add = (t, v) => { dl.appendChild(text('dt', t)); dl.appendChild(text('dd', v)); };
    add('사건 ID', String(e.id));
    add('앱', e.appId ? String(e.appId) : '앱을 확인할 수 없음(appId 없음)');
    add('내용', String(e.summary || ''));
    const state = e.state || {};
    add('접속 상태', label(ACCESS_LABELS, state.access));
    add('세션 상태', label(SESSION_DETAIL, state.session));
    add('기기 상태', label(DEVICE_DETAIL, state.device));
    box.appendChild(dl);
    box.appendChild(text('h5', '근거'));
    const ev = document.createElement('ul');
    for (const item of Array.isArray(e.evidence) ? e.evidence : []) ev.appendChild(text('li', String(item.id) + ': ' + String(item.text)));
    if (!ev.children.length) ev.appendChild(text('li', '근거 없음'));
    box.appendChild(ev);
    box.appendChild(text('h5', '규칙'));
    const ru = document.createElement('ul');
    for (const item of Array.isArray(e.rules) ? e.rules : []) ru.appendChild(text('li', String(item.id) + ': ' + String(item.text)));
    if (!ru.children.length) ru.appendChild(text('li', '규칙 없음'));
    box.appendChild(ru);
    const actions = Array.isArray(e.supportedActions) ? e.supportedActions : [];
    if (actions.length) {
      box.appendChild(text('h5', '조치'));
      for (const a of actions) {
        const name = typeof a === 'string' ? a : String((a && (a.id || a.action || a.name || a.type)) || '조치');
        const ab = document.createElement('button');
        ab.type = 'button';
        ab.disabled = true;
        ab.textContent = name + ' 미지원';
        ab.setAttribute('aria-label', name + ' 미지원');
        box.appendChild(ab);
      }
      box.appendChild(text('p', '아직 지원하지 않는 조치입니다. 조치 실행 연결은 준비 중이며 어떤 요청도 보내지 않습니다.'));
    }
    detail.appendChild(box);
  };

  const draw = () => {
    list.replaceChildren();
    const shown = events.filter(e => (filters.kind === 'all' || e.kind === filters.kind)
      && (filters.appId === 'all' || e.appId === filters.appId)
      && (filters.access === 'all' || accessOf(e) === filters.access));
    if (!shown.length) {
      list.appendChild(text('li', '선택한 필터에 맞는 기록이 없습니다', 'events-filter-empty'));
      return;
    }
    for (const e of shown) {
      const li = document.createElement('li');
      li.setAttribute('data-student-event-id', String(e.id));
      const kind = KIND_LABELS[e.kind] ? KIND_LABELS[e.kind] + '(' + e.kind + ')' : String(e.kind);
      li.appendChild(text('span', [String(e.id), String(e.at), kind, e.appId ? String(e.appId) : '앱을 확인할 수 없음', String(e.summary || '')].join(' · ') + ' '));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '상세';
      btn.setAttribute('aria-label', String(e.id) + ' 상세');
      btn.addEventListener('click', () => showDetail(e));
      li.appendChild(btn);
      list.appendChild(li);
    }
  };

  root.appendChild(controls);
  root.appendChild(list);
  root.appendChild(detail);
  draw();
  return root;
}

function describeLoad(name, input) {
  const box = document.createElement('div');
  box.appendChild(text('h4', name));
  const modeLabel = input && MODE_LABELS[input.mode];
  if (modeLabel) box.appendChild(text('p', '자료 상태: ' + modeLabel));
  return box;
}

function renderStatus({ devices, sessions, notifications, diagnostics, mode } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-status', '');
  root.setAttribute('aria-label', '기기·세션·알림·연결 점검');
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel) root.appendChild(text('p', '자료 상태: ' + modeLabel, 'status-mode'));
  const copyLines = [];

  const failure = (what, input) => {
    const message = input && input.error && input.error.message ? String(input.error.message) : '알 수 없는 오류';
    const code = input && input.error && input.error.code ? String(input.error.code) : '';
    const timeout = /timeout|timed out|abort|ETIMEDOUT|시간 초과/i.test(message + ' ' + code);
    return (timeout ? '시간 초과: ' : '') + what + '을(를) 불러오지 못했습니다: ' + message + ' · 다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요';
  };

  const devBox = describeLoad('등록된 기기', devices);
  if (!devices || devices.status === 'loading') devBox.appendChild(text('p', '기기 불러오는 중', 'status-loading'));
  else if (devices.status === 'error') devBox.appendChild(text('p', failure('기기 목록', devices), 'status-error'));
  else if (devices.status !== 'ok' || !Array.isArray(devices.data)) devBox.appendChild(text('p', '확인 불가(unknown): 기기 목록 형식을 확인할 수 없습니다.', 'status-unknown'));
  else if (devices.data.length === 0) devBox.appendChild(text('p', '등록된 기기가 없습니다', 'status-empty'));
  else {
    const ul = document.createElement('ul');
    for (const item of devices.data) {
      const st = item && Object.prototype.hasOwnProperty.call(DEVICE_LABELS, item.status) ? item.status : 'unknown';
      const line = ((item && (item.label || item.id)) || '확인 불가') + ' · ' + DEVICE_LABELS[st] + '(' + st + ')';
      ul.appendChild(text('li', line));
      copyLines.push('기기: ' + line);
    }
    devBox.appendChild(ul);
  }
  root.appendChild(devBox);

  const sesBox = describeLoad('현재 세션', sessions);
  sesBox.appendChild(text('p', '세션은 지금 검증된 연결 하나만 표시합니다.'));
  if (!sessions || sessions.status === 'loading') sesBox.appendChild(text('p', '세션 불러오는 중', 'status-loading'));
  else if (sessions.status === 'error') sesBox.appendChild(text('p', failure('세션', sessions), 'status-error'));
  else if (sessions.status !== 'ok' || !Array.isArray(sessions.data)) sesBox.appendChild(text('p', '확인 불가(unknown): 세션 형식을 확인할 수 없습니다.', 'status-unknown'));
  else if (sessions.data.length === 0) sesBox.appendChild(text('p', '현재 연결 없음', 'status-empty'));
  else {
    const ul = document.createElement('ul');
    for (const item of sessions.data) {
      const st = item && Object.prototype.hasOwnProperty.call(SESSION_LABELS, item.status) ? item.status : 'unknown';
      const line = ((item && item.id) || '확인 불가') + ' · ' + SESSION_LABELS[st] + '(' + st + ')';
      ul.appendChild(text('li', line));
      copyLines.push('세션: ' + line);
    }
    sesBox.appendChild(ul);
  }
  root.appendChild(sesBox);

  const noteBox = document.createElement('div');
  noteBox.appendChild(text('h4', '알림'));
  if (!Array.isArray(notifications) || notifications.length === 0) {
    noteBox.appendChild(text('p', '주의할 알림이 없습니다', 'status-no-notifications'));
  } else {
    const ul = document.createElement('ul');
    for (const n of notifications) {
      const line = '자료: ' + String(n && n.resource) + ' · 코드: ' + String(n && n.code) + ' · ' + String(n && n.message);
      ul.appendChild(text('li', line));
      copyLines.push('알림: ' + line);
    }
    noteBox.appendChild(ul);
  }
  root.appendChild(noteBox);

  const diagBox = document.createElement('div');
  diagBox.appendChild(text('h4', '연결 점검'));
  if (!diagnostics || diagnostics.status === 'loading') {
    diagBox.appendChild(text('p', '점검 결과 불러오는 중'));
  } else if (diagnostics.status === 'error') {
    diagBox.appendChild(text('p', failure('연결 점검 결과', diagnostics), 'status-error'));
  } else if (diagnostics.status !== 'ok' || !diagnostics.data) {
    diagBox.appendChild(text('p', '확인 불가(unknown): 점검 결과를 확인할 수 없습니다.'));
  } else {
    const d = diagnostics.data;
    const engine = d.engine || {};
    const rows = [
      ['requestId', d.requestId],
      ['component', d.component],
      ['version', d.version],
      ['checkedAt', d.checkedAt],
      ['engine.mode', engine.mode],
      ['engine.code', engine.code],
    ];
    const dl = document.createElement('dl');
    for (const [k, v] of rows) {
      const value = v === undefined || v === null ? '확인 불가' : String(v);
      dl.appendChild(text('dt', k));
      dl.appendChild(text('dd', value));
      copyLines.push(k + ': ' + value);
    }
    diagBox.appendChild(dl);
  }
  root.appendChild(diagBox);

  const helpBox = document.createElement('div');
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = '도움정보 복사';
  copyBtn.setAttribute('aria-label', '도움정보 복사');
  const feedback = text('p', '이 정보는 도움 요청에 쓰도록 복사합니다. API 키와 인증 토큰은 포함하지 않습니다. 버튼을 누를 때만 복사합니다.');
  copyBtn.addEventListener('click', async () => {
    const body = copyLines.join('\n');
    try {
      await navigator.clipboard.writeText(body);
      feedback.textContent = '도움정보를 복사했습니다.';
    } catch (err) {
      feedback.textContent = '도움정보를 복사하지 못했습니다. 브라우저 권한을 확인하세요.';
    }
  });
  helpBox.appendChild(copyBtn);
  helpBox.appendChild(feedback);
  root.appendChild(helpBox);
  return root;
}

const AI_ERROR_GUIDES = [
  [/(NOT_READY|PREPAR|PENDING|UNAVAILABLE_UNKNOWN|UNKNOWN|NOT_CONFIGURED|NATIVE_HOST_DISABLED|AUDIENCE)/i, '권한 준비 중이거나 확인 불가입니다. 학생 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.'],
  [/(CANCEL|ABORT)/i, '취소됨. 이전 결과는 현재 결과가 아닙니다.'],
  [/(TIMEOUT|TIMED_OUT|RATE|THROTTL|NETWORK|FETCH|CONNECT|ECONN|429)/i, '요청 제한, 시간 초과 또는 네트워크 문제입니다. 잠시 뒤 직접 다시 점검하세요.'],
  [/(AUTH|UNAUTHORIZED|TOKEN|LOGIN|401)/i, '인증에 실패했습니다. 계정 연결을 다시 확인하고 담당자에게 확인하세요.'],
  [/(FORBIDDEN|DENIED|ACCESS|403|RESTRICT)/i, '접근이 제한되었습니다. 계정 연결을 다시 확인하고 담당자에게 확인하세요.'],
  [/(QUOTA|LIMIT|USAGE|BUDGET|CAPACITY)/i, '반 사용량 또는 이용 한도에 걸렸습니다. 담당자에게 확인하세요.'],
  [/(HOURS|SCHEDULE|WINDOW|TIME_NOT|OUTSIDE|CLOSED)/i, '지금은 이용 시간이 아닙니다. 이용 시간을 확인하세요.'],
  [/(MODEL)/i, '쓸 수 있는 모델이 없습니다. 담당자에게 모델 허용 설정 확인을 요청하세요.'],
];

function aiGuide(code, message) {
  const key = String(code || '') + ' ' + String(message || '');
  // 취소·모델·이용 시간·한도와 같이 구체적인 원인을 먼저 확인한 뒤 넓은 원인을 확인한다.
  const priority = [1, 7, 6, 2, 5, 4, 3, 0];
  for (const i of priority) {
    if (AI_ERROR_GUIDES[i][0].test(key)) return AI_ERROR_GUIDES[i][1];
  }
  return '원인을 확인할 수 없습니다(확인 불가). 담당자에게 확인을 요청하세요. 연결 완료로 보지 마세요.';
}

function renderAiConnection({ status, mode, data, error, checkedAt, explanationAccepted } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-ai-connection', '');
  root.setAttribute('aria-label', 'AI 연결 점검');
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel) root.appendChild(text('p', '자료 상태: ' + modeLabel));

  if (status === 'loading') {
    root.appendChild(text('p', 'AI 연결 점검 중', 'ai-loading'));
    root.appendChild(text('p', '취소하면 늦게 온 응답은 현재 결과로 보여 주지 않습니다.'));
    return root;
  }
  if (status === 'ok' && data) {
    const kind = data.audienceAuthorization === 'verified' ? '앱 권한 확인 후 점검(verified)' : data.audienceAuthorization === 'test' ? '시험 연결 점검(test)' : '확인 불가(unknown)';
    root.appendChild(text('p', kind, 'ai-ok'));
    root.appendChild(text('p', '모델 수: ' + (data.modelCount === undefined || data.modelCount === null ? '확인 불가' : String(data.modelCount))));
    root.appendChild(text('p', '점검 시각: ' + (checkedAt ? String(checkedAt) : '확인 불가')));
    root.appendChild(text('p', '연결만 점검했습니다. 사건 설명은 아직 실행하지 않았습니다. 모델 목록 응답은 사건 설명이 아닙니다.', 'ai-not-explained'));
    root.appendChild(text('p', '다시 점검은 사용자가 현재 API 연결 점검 버튼을 직접 누르는 것입니다. 자동으로 다시 점검하지 않습니다.'));
    return root;
  }
  if (status === 'error') {
    const code = error && error.code ? String(error.code) : 'UNKNOWN';
    const message = error && error.message ? String(error.message) : '알 수 없는 오류';
    root.appendChild(text('p', 'AI 연결 실패 · 코드: ' + code + ' · ' + message, 'ai-error'));
    root.appendChild(text('p', aiGuide(code, message), 'ai-guide'));
    root.appendChild(text('p', '다시 점검은 사용자가 버튼을 직접 누르는 것입니다. 자동으로 다시 점검하지 않습니다. 이전 결과는 현재 결과가 아닙니다.'));
    return root;
  }
  // idle 또는 알 수 없는 상태: 이전 점검 결과를 모두 지우고 점검 전으로 되돌린다.
  root.appendChild(text('p', 'AI 연결 점검 전', 'ai-idle'));
  return root;
}

function renderExplanation({ event, explanation, checkedAt } = {}) {
  const root = document.createElement('section');
  root.setAttribute('aria-label', '사건 설명');
  if (!event || typeof event !== 'object') {
    root.appendChild(text('p', '보안 기록에서 기록을 먼저 고르세요', 'explanation-no-event'));
    return root;
  }
  const id = event.id !== undefined && event.id !== null ? String(event.id) : '확인 불가';
  if (!explanation || explanation.status === 'idle') {
    root.appendChild(text('p', '사건 ID: ' + id));
    root.appendChild(text('p', '사건 설명 전: 아직 설명을 요청하지 않았습니다', 'explanation-idle'));
    return root;
  }
  if (explanation.status === 'loading') {
    root.appendChild(text('p', '사건 ID: ' + id));
    root.appendChild(text('p', '설명 요청 중', 'explanation-loading'));
    return root;
  }
  if (explanation.status === 'error') {
    const code = explanation.error && explanation.error.code ? String(explanation.error.code) : 'UNKNOWN';
    const message = explanation.error && explanation.error.message ? String(explanation.error.message) : '알 수 없는 오류';
    root.appendChild(text('p', 'AI 설명 실패: ' + message + ' (코드: ' + code + ')', 'explanation-error'));
    root.appendChild(text('p', '기록은 그대로입니다. 업무 앱 판정과 보안 기록은 계속 사용할 수 있으며 이것은 과제 실패가 아닙니다.'));
    root.appendChild(text('p', '이미 실행했다고 답한 설명은 쓸 수 없습니다.'));
    return root;
  }
  const data = explanation.data;
  if (explanation.status !== 'ok' || !data || typeof data !== 'object') {
    root.appendChild(text('p', '확인 불가(unknown): 설명을 확인할 수 없어 표시하지 않습니다.', 'explanation-unknown'));
    return root;
  }

  const evidence = Array.isArray(event.evidence) ? event.evidence : [];
  const rules = Array.isArray(event.rules) ? event.rules : [];
  const citedIds = Array.isArray(data.evidenceIds) ? data.evidenceIds.map(String) : [];
  const missing = citedIds.filter(cid => !evidence.some(item => item && String(item.id) === cid));
  if (data.executed === true || missing.length || !citedIds.length) {
    const reason = data.executed === true
      ? '이미 실행했다고 답한 설명은 쓸 수 없습니다.'
      : (missing.length
        ? '근거가 맞지 않습니다: 이 기록에 없는 근거 ID(' + missing.join(', ') + ')를 인용했습니다.'
        : '근거가 부족합니다: 인용한 근거 ID가 없습니다.');
    root.appendChild(text('p', '이 설명은 쓸 수 없습니다. ' + reason, 'explanation-rejected'));
    root.appendChild(text('p', '사건 ID: ' + id + ' · 내용을 지어내지 않고 기록은 그대로 둡니다.'));
    return root;
  }

  root.setAttribute('data-student-explanation-event', id);
  root.appendChild(text('p', '사건 ID: ' + id));
  root.appendChild(text('h4', 'AI 설명(참고용)'));
  root.appendChild(text('p', String(data.summary || '')));
  if (checkedAt) root.appendChild(text('p', '확인 시각: ' + String(checkedAt)));

  root.appendChild(text('h5', '인용한 근거'));
  const evList = document.createElement('ul');
  for (const cid of citedIds) {
    const item = evidence.find(x => x && String(x.id) === cid);
    evList.appendChild(text('li', cid + ' — ' + String(item.text)));
  }
  root.appendChild(evList);

  root.appendChild(text('h5', '규칙'));
  const ruleList = document.createElement('ul');
  for (const r of rules) ruleList.appendChild(text('li', String(r && r.id) + ' — ' + String(r && r.text)));
  if (!rules.length) ruleList.appendChild(text('li', '규칙 없음'));
  root.appendChild(ruleList);

  root.appendChild(text('h5', '확인 불가 상태'));
  const state = event.state || {};
  const unknowns = [];
  if (state.access === 'unknown' || state.access === undefined) unknowns.push('접속: 확인 불가(unknown)');
  if (state.session === 'unknown' || state.session === undefined) unknowns.push('세션: 확인 불가(unknown)');
  if (state.device === 'unknown' || state.device === undefined) unknowns.push('기기: 확인 불가(unknown)');
  const unList = document.createElement('ul');
  for (const u of unknowns) unList.appendChild(text('li', u));
  if (!unknowns.length) unList.appendChild(text('li', '없음'));
  root.appendChild(unList);

  root.appendChild(text('h5', '제안'));
  const proposals = Array.isArray(data.proposals) ? data.proposals : [];
  if (!proposals.length) {
    const supported = Array.isArray(event.supportedActions) ? event.supportedActions : [];
    root.appendChild(text('p', supported.length === 0
      ? '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상)'
      : 'AI가 제안한 조치가 없습니다'));
  } else {
    const pl = document.createElement('ul');
    for (const p of proposals) {
      pl.appendChild(text('li', '조치: ' + String(p && p.action) + ' · 이유: ' + String(p && p.reason) + ' · 사람 확인이 필요하며 실행되지 않았습니다'));
    }
    root.appendChild(pl);
  }
  return root;
}

const ACTION_STATUS = {
  idle: '아직 미실행(idle)',
  loading: '조치 상태를 불러오는 중(loading)',
  prepared: '준비됨·미실행(prepared)',
  executing: '서버에 전달 중(executing)',
  pending: '서버 접수·처리 중(pending)',
  denied: '거절(denied)',
  failed: '실패(failed)',
  unknown: '결과 불명(unknown)',
  expired: '확인 기한 지남(expired)',
  error: '요청 처리 안 됨(error)',
};

function renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error } = {}) {
  const root = document.createElement('section');
  root.setAttribute('aria-label', '조치 상태');
  const effectConfirmed = status === 'succeeded' && observation && observation.effectApplied === true;
  let label;
  if (status === 'succeeded') label = effectConfirmed ? '효과 확인(succeeded)' : '결과 불명(unknown): 연동 시스템이 효과를 확인하지 않았습니다';
  else label = Object.prototype.hasOwnProperty.call(ACTION_STATUS, status) ? ACTION_STATUS[status] : '결과 불명(unknown)';
  root.appendChild(text('p', '조치 상태: ' + label, 'action-status'));

  if (status === 'idle' || status === undefined || status === null) {
    root.appendChild(text('p', '조치를 준비하지 않았습니다. 지금 기록에는 연동 시스템이 지원하는 조치가 없어 조치 준비 버튼이 나오지 않는 것이 정상입니다. 조치는 제공 화면의 버튼으로만 진행합니다.'));
    return root;
  }

  const rows = [];
  if (event && event.id !== undefined && event.id !== null) rows.push(['사건 ID', String(event.id)]);
  if (event && Array.isArray(event.evidence) && event.evidence.length) rows.push(['근거 ID', event.evidence.map(x => String(x && x.id)).join(', ')]);
  if (actionId) rows.push(['조치', String(actionId)]);
  if (target && target.id !== undefined) rows.push(['실제 대상', String(target.id)]);
  if (target && target.generation !== undefined) rows.push(['대상 세대(generation)', String(target.generation)]);
  if (receipt && receipt.requestId) rows.push(['요청 ID(requestId)', String(receipt.requestId)]);
  if (receipt && receipt.receiptId) rows.push(['접수증 ID(receiptId)', String(receipt.receiptId)]);
  if (receipt && receipt.version !== undefined) rows.push(['버전(version)', String(receipt.version)]);
  if (status === 'prepared' && confirmationExpiresAt) rows.push(['확인 기한', String(confirmationExpiresAt)]);
  const dl = document.createElement('dl');
  for (const [k, v] of rows) {
    dl.appendChild(text('dt', k));
    dl.appendChild(text('dd', v));
  }
  root.appendChild(dl);

  const note = t => root.appendChild(text('p', t));
  if (status === 'prepared') note('준비만 되었고 실행하지 않았습니다. 대상과 조치를 확인한 뒤 제공 화면의 버튼을 사용하세요.');
  else if (status === 'executing') note('서버에 전달하는 중입니다. 결과가 아직 확인되지 않았습니다.');
  else if (status === 'pending') note('서버가 요청을 받아 처리 중입니다. 서버가 받았다는 확인(ACK)은 효과가 적용되었다는 뜻이 아니며, 결과는 아직 확인되지 않았습니다.');
  else if (status === 'succeeded' && effectConfirmed) {
    note('연동 시스템이 효과를 확인했습니다. 관측 시각: ' + String(observation.observedAt || '확인 불가') + ' · effectApplied: true');
  } else if (status === 'succeeded') note('효과가 확인되지 않았으므로 성공으로 보지 않습니다. 제공 화면의 연동 시스템 결과만 재조회를 사용하세요.');
  else if (status === 'denied' || status === 'failed') note((status === 'denied' ? '연동 시스템이 거절했습니다: ' : '연동 시스템 처리가 실패했습니다: ') + String(message || '사유 없음'));
  else if (status === 'unknown') note('결과를 알 수 없습니다. 효과가 없다고도, 적용되었다고도 판단하지 마세요. 제공 화면에서 연동 시스템 결과만 재조회하세요.');
  else if (status === 'expired') note('확인 기한이 지났습니다. 조치를 다시 준비하세요.');
  else if (status === 'error') {
    const code = error && error.code ? String(error.code) : 'UNKNOWN';
    note('요청이 처리되지 않았습니다. 코드: ' + code + ' · ' + String((error && error.message) || message || '알 수 없는 오류'));
  } else if (status === 'loading') note('불러오는 중입니다.');
  else note('확인 불가(unknown): 알 수 없는 상태 값입니다.');

  const drawn = status === 'prepared' || status === 'executing' || status === 'pending' || effectConfirmed;
  if (drawn && event && event.id !== undefined && event.id !== null) {
    root.setAttribute('data-student-action-event', String(event.id));
    if (receipt && receipt.requestId) root.setAttribute('data-student-action-request', String(receipt.requestId));
  }
  return root;
}

const VULN_OVERALL = {
  complete: '모두 조회(complete)',
  partial: '일부 조회 실패(partial)',
  not_checked: '아직 조회 안 함(not_checked)',
  not_configured: '조회 준비 미완료(not_configured)',
  unverifiable: 'lock 파일 확인 불가(unverifiable)',
};
const VULN_PACKAGE = {
  known_vulnerabilities: '알려진 항목 있음(known_vulnerabilities)',
  none_found: '알려진 항목 없음(none_found)',
  unverifiable: '조회 확인 불가(unverifiable)',
};

function renderVulnerabilities({ status, mode, data, error } = {}) {
  const root = document.createElement('section');
  root.setAttribute('data-student-vulnerabilities', '');
  root.setAttribute('aria-label', '사용 라이브러리 취약점 대조');
  const modeLabel = MODE_LABELS[mode];
  if (modeLabel) root.appendChild(text('p', '자료 상태: ' + modeLabel));

  if (status === 'loading') {
    root.appendChild(text('p', '조회 중', 'vuln-loading'));
    return root;
  }
  if (status === 'error') {
    const message = error && error.message ? String(error.message) : '알 수 없는 오류';
    root.appendChild(text('p', '조회 실패: ' + message, 'vuln-error'));
    root.appendChild(text('p', '조회 실패는 취약점이 없다는 뜻이 아닙니다. 직접 다시 조회하세요.'));
    return root;
  }
  if (status !== 'ok' || !data || typeof data !== 'object') {
    root.appendChild(text('p', '조회 전', 'vuln-idle'));
    return root;
  }

  const overall = Object.prototype.hasOwnProperty.call(VULN_OVERALL, data.status) ? VULN_OVERALL[data.status] : '확인 불가(' + String(data.status) + ')';
  root.appendChild(text('p', '전체 조회 상태: ' + overall, 'vuln-overall'));
  const meta = document.createElement('dl');
  const add = (k, v) => {
    meta.appendChild(text('dt', k));
    meta.appendChild(text('dd', v === undefined || v === null || v === '' ? '확인 불가' : String(v)));
  };
  add('lockfileVersion', data.lockfileVersion);
  add('lockfileHash', data.lockfileHash);
  add('checkedAt', data.checkedAt);
  root.appendChild(meta);

  const packages = Array.isArray(data.packages) ? data.packages : [];
  if (data.status === 'partial') root.appendChild(text('p', '일부 조회에 실패했습니다. 이미 받은 취약점 ID는 그대로 보여 줍니다. 조회하지 못한 항목은 취약점 없음이 아닙니다.'));
  if (data.status === 'not_checked' || data.status === 'not_configured' || data.status === 'unverifiable') {
    root.appendChild(text('p', '조회 결과가 없습니다. 이것은 취약점이 없다는 뜻이 아닙니다.'));
  }
  if (!packages.length) {
    if (data.status === 'complete') root.appendChild(text('p', '조회한 패키지가 없습니다'));
    return root;
  }

  const list = document.createElement('ul');
  for (const pkg of packages) {
    const li = document.createElement('li');
    const name = pkg && pkg.name !== undefined ? String(pkg.name) : '확인 불가';
    const version = pkg && pkg.version !== undefined ? String(pkg.version) : '확인 불가';
    li.setAttribute('data-student-package-name', name);
    li.setAttribute('data-student-package-version', version);
    const st = pkg && Object.prototype.hasOwnProperty.call(VULN_PACKAGE, pkg.status) ? pkg.status : 'unverifiable';
    li.appendChild(text('strong', name + '@' + version));
    li.appendChild(text('span', ' · ' + VULN_PACKAGE[st] + ' · 출처: ' + (pkg && pkg.source ? String(pkg.source) : '확인 불가') + ' · 조회 시각: ' + (pkg && pkg.checkedAt ? String(pkg.checkedAt) : '확인 불가')));
    const vulns = pkg && Array.isArray(pkg.vulnerabilities) ? pkg.vulnerabilities : [];
    if (st === 'unverifiable' && vulns.length) li.appendChild(text('p', '일부 확인·전체 조회 확인 불가'));
    if (st === 'unverifiable' && !vulns.length) li.appendChild(text('p', '조회하지 못했습니다. 취약점 없음이 아닙니다.'));
    if (vulns.length) {
      const vl = document.createElement('ul');
      for (const v of vulns) {
        const vid = v && typeof v === 'object' ? v.id : v;
        const mod = v && typeof v === 'object' && v.modified ? String(v.modified) : '확인 불가';
        vl.appendChild(text('li', '취약점 ' + String(vid) + ' · 수정 시각(modified): ' + mod));
      }
      li.appendChild(vl);
    }
    list.appendChild(li);
  }
  root.appendChild(list);
  return root;
}

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents,
    renderStatus,
    renderVulnerabilities,
    renderAiConnection,
    renderExplanation,
    renderAction,
  };
}
