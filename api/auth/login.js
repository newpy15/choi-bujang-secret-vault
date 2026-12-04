import { createClient } from '@supabase/supabase-js';

// 5단계 가점: 로그인도 서버 함수를 거칩니다. 브라우저 코드에는 Supabase 키가 없습니다.
// 공개용 키(SUPABASE_PUBLISHABLE_KEY)는 서버 환경변수에서만 읽고, 응답에 내보내지 않습니다.
// 비밀번호는 저장·로그하지 않고 Supabase Auth 에만 전달합니다.
function respond(response, status, body) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  return response.status(status).json(body);
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return respond(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return respond(response, 500, { error: 'SERVER_NOT_CONFIGURED' });
  let input = request.body;
  if (typeof input === 'string') {
    try { input = JSON.parse(input); } catch { input = null; }
  }
  const email = input?.email;
  const password = input?.password;
  if (typeof email !== 'string' || typeof password !== 'string'
      || email.length > 254 || password.length < 8 || password.length > 200) {
    return respond(response, 400, { error: 'INVALID_INPUT' });
  }
  try {
    const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
    const { data, error } = await auth.signInWithPassword({ email, password });
    if (error || !data?.session) return respond(response, 401, { error: 'LOGIN_FAILED' });
    return respond(response, 200, {
      access_token: data.session.access_token,
      expires_in: data.session.expires_in,
      email: data.user?.email ?? email,
    });
  } catch {
    return respond(response, 502, { error: 'AUTH_UNAVAILABLE' });
  }
}
