import { createClient } from '@supabase/supabase-js';
import config from '../aleph.config.json' with { type: 'json' };
import { createLoginVerifier } from './verify-login.mjs';

// 3단계: 서버가 요청 토큰으로 신원을 직접 확인합니다.
// 브라우저가 보낸 userId·role 값은 어디에서도 믿지 않습니다. 도우미(src/verify-login.mjs)는 고치지 않고 그대로 씁니다.
let verifier;
let db;

function ready() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return false;
  if (!verifier) {
    verifier = createLoginVerifier({ config, supabaseSecretKey: key });
    db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return true;
}

export function sendError(response, status, error) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (status === 401) response.setHeader('WWW-Authenticate', 'Bearer realm="aleph-notes"');
  return response.status(status).json({ error });
}

// 로그인한 사용자만 통과합니다. 실패하면 자료 없이 JSON 오류를 돌려주고 null 을 반환합니다.
export async function requireLogin(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (!ready()) {
    sendError(response, 500, 'SERVER_NOT_CONFIGURED');
    return null;
  }
  let identity = null;
  try {
    identity = await verifier(request.headers.authorization);
  } catch {
    identity = null;
  }
  if (!identity) {
    sendError(response, 401, 'LOGIN_REQUIRED');
    return null;
  }
  return { identity, db };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
export const isUuid = (value) => typeof value === 'string' && UUID.test(value);

export function readJson(request) {
  const raw = request.body;
  if (raw && typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  if (typeof raw === 'string' && raw.length < 20000) {
    try { return JSON.parse(raw); } catch { return null; }
  }
  return null;
}

export function cleanNote(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out = {};
  if (input.title !== undefined || !partial) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200) return null;
    out.title = input.title.trim();
  }
  if (input.body !== undefined || !partial) {
    const body = input.body ?? '';
    if (typeof body !== 'string' || body.length > 5000) return null;
    out.body = body;
  }
  return out;
}
