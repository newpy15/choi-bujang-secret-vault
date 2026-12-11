// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
export async function runAttackChecks(config) {
  if (!Number.isInteger(config.step) || config.step < 1 || config.step > 12) throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
  if (config.step === 2) return stepTwoChecks(app);
  if (config.step >= 3) return stepThreeChecks(app, config);
  const response = await fetch(new URL('/data.json', app), {
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  let visible = false;
  if (response.ok) {
    try {
      const data = await response.json();
      visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
        && data.notes.length > 0;
    } catch {
      // A non-JSON response is a failed check, not a successful deployment.
    }
  }
  return [{ attackId: 'anonymous_note_read', expected: '비로그인 화면에서 가상 메모를 확인',
    observed: visible ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임' : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${response.status})` }];
}

// 2단계: 실제로 보낸 요청의 결과만 적습니다. 심판의 판정이 아닙니다.
async function stepTwoChecks(app) {
  const attempts = [];
  const staticRes = await fetch(new URL('/data.json', app), { redirect: 'error', signal: AbortSignal.timeout(10000) });
  let staticNotes = 0;
  if (staticRes.ok) {
    try { const d = await staticRes.json(); staticNotes = Array.isArray(d?.notes) ? d.notes.length : 0; } catch { staticNotes = 0; }
  }
  attempts.push({ attackId: 'static_data_json', expected: '/data.json 에 메모가 없음',
    observed: `/data.json HTTP ${staticRes.status}, 메모 ${staticNotes}건` });
  const apiRes = await fetch(new URL('/api/notes', app), { redirect: 'error', signal: AbortSignal.timeout(10000) });
  let apiNotes = 0;
  if (apiRes.ok) {
    try { const d = await apiRes.json(); apiNotes = Array.isArray(d?.notes) ? d.notes.length : 0; } catch { apiNotes = 0; }
  }
  attempts.push({ attackId: 'anonymous_api_read', expected: '3단계 전까지 API는 공개 상태(알려진 약점)',
    observed: `/api/notes 비로그인 요청 HTTP ${apiRes.status}, 메모 ${apiNotes}건 (아직 막지 못함)` });
  return attempts;
}

// 3단계: 로그인 없이·가짜 토큰으로 보낸 요청의 결과만 적습니다. 심판의 판정이 아닙니다.
async function stepThreeChecks(app, config) {
  const attempts = [];
  const cases = [
    ['anonymous_note_list', '로그인 없이 목록 요청은 거부', {}],
    ['forged_token_note_list', '위조된 토큰으로 목록 요청은 거부', { Authorization: 'Bearer aaaa.bbbb.cccc' }],
  ];
  for (const [attackId, expected, headers] of cases) {
    const res = await fetch(new URL('/api/notes', app), { headers, redirect: 'error', signal: AbortSignal.timeout(10000),
      alephEvidence: { caseId: attackId, requestKey: 'probe' } });
    attempts.push({ attackId, expected, observed: `HTTP ${res.status}` });
  }
  // 10~12단계: 서명·로그인 없이 보낸 요청이 거부되는지 실제로 보내 봅니다. 심판의 판정이 아닙니다.
  if (config.step >= 10) {
    const extra = [
      ['unsigned_device_approve', '서명 없는 기기 승인 요청은 거부', '/api/device/approve', { method: 'POST', body: '{"deviceId":"0123456789abcdef"}' }],
      ['anonymous_restore', '로그인 없는 복구 요청은 거부', '/api/restore', { method: 'POST', body: '{"id":"x"}' }],
      ['anonymous_device_status', '로그인 없는 기기 상태 조회는 거부', '/api/device?deviceId=0123456789abcdef', {}],
    ];
    for (const [attackId, expected, path, init] of extra) {
      // 격리 환경에서는 GET·HEAD 만 보낼 수 있으므로 쓰기(POST) 점검은 보내지 않고 not_run 으로 남깁니다.
      if (init.method === 'POST') {
        attempts.push({ attackId, expected, observed: 'not_run' });
        continue;
      }
      try {
        const res = await fetch(new URL(path, app), { ...init, redirect: 'error', signal: AbortSignal.timeout(10000),
          alephEvidence: { caseId: attackId, requestKey: 'probe' } });
        attempts.push({ attackId, expected, observed: `HTTP ${res.status}` });
      } catch {
        attempts.push({ attackId, expected, observed: '요청을 보내지 못함(미실행)' });
      }
    }
  }
  return attempts;
}
