import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

// 11단계: 서명한 요청만 믿습니다. 서명은 시각·방식·경로·본문 해시를 하나로 묶어 계산하므로
// 서명이 없거나, 서명 뒤 경로를 바꾸거나, 서명 뒤 본문을 바꾸면 모두 맞지 않습니다.
// 비밀 값(서명 키)은 서버 환경변수에만 있고 브라우저 저장소나 저장소 코드에 없습니다.
export const MAX_AGE_SECONDS = 300;

export const bodyDigest = (rawBody) => createHash('sha256').update(rawBody ?? '').digest('hex');

export function signRequest({ secret, method, path, rawBody, timestamp }) {
  const text = [timestamp, String(method).toUpperCase(), path, bodyDigest(rawBody)].join('\n');
  return createHmac('sha256', secret).update(text).digest('hex');
}

export function verifySignedRequest({ secret, method, path, rawBody, timestamp, signature, now = Date.now() }) {
  if (!secret || typeof signature !== 'string' || !/^[0-9a-f]{64}$/u.test(signature)) return false;
  const seconds = Number(timestamp);
  if (!Number.isInteger(seconds) || Math.abs(now / 1000 - seconds) > MAX_AGE_SECONDS) return false;
  const expected = signRequest({ secret, method, path, rawBody, timestamp: String(seconds) });
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}
