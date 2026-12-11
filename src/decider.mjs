// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 본문의 userId, role, 기기 키, 토큰은 읽지 않고 docs/DECIDER_REQUEST.md의 값만 씁니다.
export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required', 'resource_scope']);

// 8단계: 자료 구역 나누기. 학생 메모 구역(notes)의 정해진 경로만 지나갈 수 있습니다. 메모 전체 목록(GET /notes)은 여러 사람의 자료를 한꺼번에 열 수 있어 허용하지 않습니다.
// 강사 공지·다른 구역·관리용 경로는 이름이 같아 보여도 허용 목록에 없으면 거부합니다.
const ALLOWED_ROUTES = new Set([
  'POST /notes',
  'GET /notes/:id', 'PUT /notes/:id', 'DELETE /notes/:id',
]);

const RISK_EVENT_LIMIT = 5;

function reply(request, decision, reasonCode, ruleIds) {
  return { schema: 'aleph.decision.v1', requestId: request.requestId, decision, reasonCode, ruleIds };
}

// 평소와 다른 신호가 두 가지 이상 겹칠 때만 위험으로 봅니다. 지역 하나만으로는 막지 않습니다.
function riskCount(request) {
  const signals = request.signals || {};
  let count = 0;
  if (signals.region === 'foreign') count += 1;
  if (signals.network === 'unusual') count += 1;
  if (Number.isInteger(signals.hour) && (signals.hour < 6 || signals.hour >= 23)) count += 1;
  const events = Array.isArray(request.recentEvents) ? request.recentEvents : [];
  const burst = events.some(e => e && e.kind === 'risk_signal' && Number(e.count) >= RISK_EVENT_LIMIT);
  if (burst) count += 1;
  return count;
}

function normalize(value) {
  return typeof value === 'string' ? value.replace(/^(\w+ )\/api\//u, '$1/').replace(/^\/api\//u, '/') : '';
}

function inScope(request) {
  if (request.service !== 'notes') return false;
  const route = normalize(request.route);
  if (!ALLOWED_ROUTES.has(route)) return false;
  const [method, shape] = route.split(' ');
  if (request.method !== method) return false;
  const path = normalize(request.path);
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'notes' || path.includes('..') || path.includes('//')) return false;
  if (shape === '/notes') return parts.length === 1 && request.queryLength === 0;
  return parts.length === 2 && request.queryLength === 0 && /^[A-Za-z0-9_-]{1,64}$/u.test(parts[1]);
}

export async function decide(request) {
  // 6단계: 등록한 기기만 허용합니다.
  if (!request || request.deviceRegistered !== true) {
    return reply(request || {}, 'deny', 'device_not_registered', ['device_registered']);
  }
  // 8단계: 허용된 자료 구역과 경로만 통과합니다. 소유자 확인은 자료 API(/api/notes)에서도 합니다.
  if (!inScope(request)) {
    return reply(request, 'deny', 'resource_not_allowed', ['device_registered', 'resource_scope']);
  }
  // 7단계: 평소와 다른 신호가 겹치면 다시 확인합니다.
  const step = request.stepUp || {};
  const verified = step.verified === true && Number.isInteger(step.authAgeSeconds)
    && step.authAgeSeconds >= 0 && step.authAgeSeconds <= 900;
  if (riskCount(request) >= 2 && !verified) {
    return reply(request, 'step_up', 'step_up_required', ['device_registered', 'step_up_required']);
  }
  return reply(request, 'allow', 'approved', ['device_registered']);
}
