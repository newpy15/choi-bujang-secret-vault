// 9단계: 같은 사용자(identity.sub)의 GET 조회가 10분 안에 120건을 넘으면 회수를 제안합니다.
// 사건은 반 엔진이 검증해 전달한 것만 받습니다. 브라우저가 보낸 사용자 번호는 받지 않습니다.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 120;

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');
  const bySubject = new Map();
  for (const event of events) {
    if (!event || event.method !== 'GET') continue;
    const sub = event.identity && event.identity.sub;
    const time = Date.parse(event.at);
    if (typeof sub !== 'string' || !sub || !Number.isFinite(time)) continue;
    if (!bySubject.has(sub)) bySubject.set(sub, []);
    bySubject.get(sub).push(time);
  }
  for (const [sub, times] of bySubject) {
    times.sort((a, b) => a - b);
    let start = 0;
    for (let end = 0; end < times.length; end += 1) {
      while (times[end] - times[start] > WINDOW_MS) start += 1;
      if (end - start + 1 > LIMIT) {
        return { action: 'propose_revocation', reasonCode: 'burst_read', subject: sub };
      }
    }
  }
  return { action: 'observe' };
}
