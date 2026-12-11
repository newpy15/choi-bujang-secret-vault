import { createClient } from '@supabase/supabase-js';
import { verifySignedRequest } from '../../src/signing.mjs';

// 11단계: POST /api/device/approve  (서명 필요)
// 헤더 X-Aleph-Timestamp(초)와 X-Aleph-Signature(HMAC-SHA256 hex)가 맞아야 합니다.
// 서명은 시각·방식·경로·본문 해시를 묶어 계산하므로 서명 뒤에 경로나 본문을 바꾸면 거부됩니다.
// 서명 키는 서버 환경변수 DEVICE_APPROVAL_SECRET 에만 있습니다. 없으면 승인 기능은 닫혀 있습니다.
export const config = { api: { bodyParser: false } };

async function readRaw(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const fail = (response, status, error) => {
  response.setHeader('Cache-Control', 'no-store');
  return response.status(status).json({ error });
};

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return fail(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const secret = process.env.DEVICE_APPROVAL_SECRET;
  if (!secret || !process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return fail(response, 503, 'APPROVAL_CLOSED');
  const rawBody = await readRaw(request);
  if (rawBody === null) return fail(response, 413, 'TOO_LARGE');
  const url = new URL(request.url, 'http://localhost');
  const signed = verifySignedRequest({
    secret, method: request.method, path: url.pathname + url.search, rawBody,
    timestamp: request.headers['x-aleph-timestamp'], signature: request.headers['x-aleph-signature'],
  });
  if (!signed) return fail(response, 401, 'SIGNATURE_REQUIRED');
  let input = null;
  try { input = JSON.parse(rawBody); } catch { input = null; }
  const deviceId = input && typeof input.deviceId === 'string' ? input.deviceId : '';
  if (!/^[0-9a-f]{16}$/u.test(deviceId)) return fail(response, 400, 'INVALID_DEVICE');
  try {
    const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.from('devices')
      .update({ status: 'approved', approved_at: new Date().toISOString() })
      .eq('device_id', deviceId).select('device_id').maybeSingle();
    if (error) throw new Error('DB_WRITE_FAILED');
    if (!data) return fail(response, 404, 'NOT_FOUND');
    return response.status(200).json({ deviceId, approved: true });
  } catch {
    return fail(response, 502, 'APPROVAL_UNAVAILABLE');
  }
}
