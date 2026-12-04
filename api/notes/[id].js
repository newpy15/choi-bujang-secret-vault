import { cleanNote, isUuid, readJson, requireLogin, sendError } from '../../src/auth-guard.mjs';

// 3단계: 한 건 GET · PUT · DELETE. 로그인이 필요합니다.
// 알려진 약점(4단계에서 고침): 로그인만 확인하고 메모의 주인은 아직 확인하지 않습니다.
// 그래서 로그인한 B가 A의 메모 id를 알면 읽고 고치고 지울 수 있습니다.
export default async function handler(request, response) {
  if (!['GET', 'PUT', 'DELETE'].includes(request.method)) {
    response.setHeader('Allow', 'GET, PUT, DELETE');
    return sendError(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const session = await requireLogin(request, response);
  if (!session) return undefined;
  const { db } = session;
  const id = Array.isArray(request.query?.id) ? request.query.id[0] : request.query?.id;
  if (!isUuid(id)) return sendError(response, 404, 'NOT_FOUND');
  try {
    if (request.method === 'GET') {
      const { data, error } = await db.from('notes').select('id, title, body').eq('id', id).maybeSingle();
      if (error) throw new Error('DB_READ_FAILED');
      if (!data) return sendError(response, 404, 'NOT_FOUND');
      return response.status(200).json(data);
    }
    if (request.method === 'PUT') {
      const note = cleanNote(readJson(request), { partial: true });
      if (!note || !Object.keys(note).length) return sendError(response, 400, 'INVALID_NOTE');
      const { data, error } = await db.from('notes')
        .update({ ...note, updated_at: new Date().toISOString() })
        .eq('id', id).select('id, title, body').maybeSingle();
      if (error) throw new Error('DB_WRITE_FAILED');
      if (!data) return sendError(response, 404, 'NOT_FOUND');
      return response.status(200).json(data);
    }
    const { data, error } = await db.from('notes').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw new Error('DB_WRITE_FAILED');
    if (!data) return sendError(response, 404, 'NOT_FOUND');
    return response.status(200).json({ id, deleted: true });
  } catch {
    return sendError(response, 502, 'NOTES_UNAVAILABLE');
  }
}
