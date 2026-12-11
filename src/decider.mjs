// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 본문의 userId, role, 기기 키, 토큰은 읽지 않고 docs/DECIDER_REQUEST.md의 값만 씁니다.
export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required']);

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

export async function decide(request) {
  // 6단계: 등록한 기기만 허용합니다.
  if (!request || request.deviceRegistered !== true) {
    return reply(request || {}, 'deny', 'device_not_registered', ['device_registered']);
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
