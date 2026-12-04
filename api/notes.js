import { createClient } from '@supabase/supabase-js';

// 2단계: 메모는 코드·정적 파일이 아니라 학습용 Supabase 테이블에 있습니다.
// 이 함수는 서버 환경변수(SUPABASE_URL, SUPABASE_SECRET_KEY)만 사용하고 키를 응답·로그에 내보내지 않습니다.
// 알려진 약점: 3단계 로그인 전까지 이 주소는 누구나 부를 수 있습니다. 가상 메모만 둡니다.
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    return response.status(500).json({ error: 'SERVER_NOT_CONFIGURED' });
  }
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase
      .from('notes')
      .select('title, content')
      .order('id', { ascending: true });
    if (error) throw new Error('DB_READ_FAILED');
    return response.status(200).json({ notes: data ?? [] });
  } catch {
    return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}
