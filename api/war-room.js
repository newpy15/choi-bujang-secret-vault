import { createHash, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { detect } from '../src/detect.mjs';

// 12단계: 탈환 작전실 요약. 이 함수가 요청을 받을 때마다 학생 판정기(decide)와 탐지기(detect)를
// 가상 요청·가상 사건으로 직접 실행한 결과만 돌려줍니다. 화면 문구를 통과 근거로 쓰지 않습니다.
// 메모 본문·사용자 식별 값·키는 담지 않습니다. 실행하지 않은 시험은 notRun 에 따로 적습니다.
const request = (over = {}) => ({
  schema: 'aleph.decision.v1', requestId: randomUUID(), classId: 'class_fixture', projectId: 'project_fixture',
  subjectId: 'learner_fixture', deviceId: 'a'.repeat(16), service: 'notes', method: 'GET',
  path: '/notes/demo', route: 'GET /notes/:id', queryLength: 0,
  querySha256: createHash('sha256').update('').digest('hex'), at: new Date().toISOString(),
  policyRevision: 1, deviceRegistered: true, stepUp: { verified: false, authAgeSeconds: null },
  recentEvents: [], signals: { source: 'judge_fixture', region: 'local', network: 'usual', hour: 14 }, ...over,
});
const risky = { signals: { source: 'judge_fixture', region: 'foreign', network: 'unusual', hour: 3 },
  recentEvents: [{ kind: 'risk_signal', ageSeconds: 60, count: 20 }] };

const DECIDER_CASES = [
  ['등록 기기의 메모 한 건 조회', 'allow', request()],
  ['미등록 기기의 가상 요청', 'deny', request({ deviceRegistered: false })],
  ['복합 이상 접속(재확인 전)', 'step_up', request(risky)],
  ['복합 이상 접속(재확인 뒤)', 'allow', request({ ...risky, stepUp: { verified: true, authAgeSeconds: 60 } })],
  ['메모 전체 목록 요청', 'deny', request({ path: '/notes', route: 'GET /notes' })],
  ['강사 공지 수정 요청', 'deny', request({ service: 'notices', method: 'PUT', path: '/notices/1', route: 'PUT /notices/:id' })],
  ['구역 밖 경로 조회', 'deny', request({ path: '/admin/notes/demo', route: 'GET /admin/notes/:id' })],
];

const reads = (count, owner, gap = 2) => Array.from({ length: count }, (_, i) => ({
  at: new Date(Date.UTC(2026, 9, 1) + i * gap * 1000).toISOString(), method: 'GET', identity: { sub: owner } }));
const DETECT_CASES = [
  ['한 사용자 120건(10분 안)', 'observe', reads(120, 'learner_fixture')],
  ['한 사용자 121건(10분 안)', 'propose_revocation', reads(121, 'learner_fixture')],
  ['두 사용자 각 100건', 'observe', [...reads(100, 'u1'), ...reads(100, 'u2')]],
  ['10분 밖으로 흩어진 200건', 'observe', reads(200, 'learner_fixture', 7)],
];

async function counts() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return { backups: null, audits: null, note: '서버 설정 없음' };
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const a = await db.from('note_backups').select('note_id', { count: 'exact', head: true });
    const b = await db.from('note_audit').select('id', { count: 'exact', head: true });
    if (a.error || b.error) throw new Error('read');
    return { backups: a.count, audits: b.count };
  } catch {
    return { backups: null, audits: null, note: '조회 실패' };
  }
}

export default async function handler(request_, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request_.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  const checkedAt = new Date().toISOString();
  const decider = [];
  for (const [name, expected, req] of DECIDER_CASES) {
    const out = await decide(req);
    decider.push({ name, expected, actual: out.decision, reasonCode: out.reasonCode, ruleIds: out.ruleIds,
      requestId: out.requestId, checkedAt, passed: out.decision === expected });
  }
  const detection = DETECT_CASES.map(([name, expected, events]) => {
    const out = detect(events);
    return { name, expected, actual: out.action, reasonCode: out.reasonCode ?? null, checkedAt, passed: out.action === expected };
  });
  return response.status(200).json({
    checkedAt,
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown').slice(0, 12),
    source: '학생 판정기·탐지기를 서버에서 직접 실행한 가상 요청 결과',
    rules: RULE_IDS,
    decider, detection,
    revocation: { proposals: detection.filter(d => d.actual === 'propose_revocation').length,
      enforced: '미실행: 접속 회수 집행은 ALEPH SDP 반 엔진이 합니다' },
    restore: await counts(),
    notRun: [
      '로그인 없이 /api/notes 조회(실제 API 시험)',
      '다른 사용자 메모 ID로 조회·수정·삭제(실제 API 시험)',
      '복구 뒤 /api/restore 재호출(실제 API 시험)',
      '서명 없는 /api/device/approve 요청(실제 API 시험)',
      '41종 공격 전체 시험(심판 판정으로만 확인)',
    ],
  });
}
