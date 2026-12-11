// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 6단계: 기기 등록 규칙. 요청 본문의 userId, role, 기기 키, 토큰은 읽지 않습니다.
export const RULE_IDS = Object.freeze(['device_registered']);

export async function decide(request) {
  // 계약(docs/DECIDER_REQUEST.md)에 있는 deviceRegistered 값만 봅니다.
  const registered = request && request.deviceRegistered === true;
  return {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: registered ? 'allow' : 'deny',
    reasonCode: registered ? 'approved' : 'device_not_registered',
    ruleIds: ['device_registered'],
  };
}
