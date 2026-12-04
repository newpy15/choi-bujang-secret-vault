import { cleanNote, isUuid, readJson, requireLogin, sendError } from '../../src/auth-guard.mjs';

// 4단계: 한 건 GET · PUT · DELETE. 로그인 + 메모 소유자 검사가 필요합니다.
// 서버가 검증한 사용자 ID(identity.userId)와 DB의 owner_id가 같은 행만 읽고 고치고 지웁니다.
// URL·본문에 담긴 owner_id 는 쓰지 않습니다. 남의 메모는 존재 여부도 알리지 않고 404 로 거부합니다.
export default async function handler(request, response) {
  if (!['GET', 'PUT', 'DELETE'].includes(request.method)) {
    response.setHeader('Allow', 'GET, PUT, DELETE');
    return sendError(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const session = await requireLogin(request, response);
  if (!session) return undefined;
  const { db, identity } = session;
  const ownerId = identity.userId;
  const id = Array.isArray(request.query?.id) ? request.query.id[0] : request.query?.id;
  if (!isUuid(id)) return sendError(response, 404, 'NOT_FOUND');
  try {
    if (request.method === 'GET') {
      const { data, error } = await db.from('notes').select('id, title, body').eq('id', id).eq('owner_id', ownerId).maybeSingle();
      if (error) throw new Error('DB_READ_FAILED');
      if (!data) return sendError(response, 404, 'NOT_FOUND');
      return response.status(200).json(data);
    }
    if (request.method === 'PUT') {
      const note = cleanNote(readJson(request), { partial: true });
      if (!note || !Object.keys(note).length) return sendError(response, 400, 'INVALID_NOTE');
      const { data, error } = await db.from('notes')
        .update({ ...note, updated_at: new Date().toISOString() })
        .eq('id', id).eq('owner_id', ownerId).select('id, title, body').maybeSingle();
      if (error) throw new Error('DB_WRITE_FAILED');
      if (!data) return sendError(response, 404, 'NOT_FOUND');
      return response.status(200).json(data);
    }
    const { data, error } = await db.from('notes').delete().eq('id', id).eq('owner_id', ownerId).select('id').maybeSingle();
    if (error) throw new Error('DB_WRITE_FAILED');
    if (!data) return sendError(response, 404, 'NOT_FOUND');
    return response.status(200).json({ id, deleted: true });
  } catch {
    return sendError(response, 502, 'NOTES_UNAVAILABLE');
  }
}
