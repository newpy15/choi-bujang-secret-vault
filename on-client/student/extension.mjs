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

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents,
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
