import { randomUUID } from 'node:crypto';
import { audit, saveBackup } from '../src/backup.mjs';
import { cleanNote, isUuid, readJson, requireLogin, sendError } from '../src/auth-guard.mjs';

// 3단계: 목록 GET · 추가 POST. 로그인(서버가 토큰 검증)이 필요합니다.
// 알려진 약점(4단계에서 고침): /api/notes/:id 는 아직 소유자 검사를 하지 않습니다.
export default async function handler(request, response) {
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST');
    return sendError(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const session = await requireLogin(request, response);
  if (!session) return undefined;
  const { identity, db } = session;
  try {
    if (request.method === 'GET') {
      const { data, error } = await db.from('notes').select('id, title, body')
        .eq('owner_id', identity.userId).order('created_at', { ascending: true });
      if (error) throw new Error('DB_READ_FAILED');
      return response.status(200).json(data ?? []);
    }
    const input = readJson(request);
    const note = cleanNote(input);
    if (!note) return sendError(response, 400, 'INVALID_NOTE');
    let id = randomUUID();
    if (input.id !== undefined) {
      if (!isUuid(input.id)) return sendError(response, 400, 'INVALID_ID');
      id = input.id.toLowerCase();
    }
    const { error } = await db.from('notes').insert({ id, owner_id: identity.userId, ...note });
    if (error) {
      if (error.code === '23505') return sendError(response, 409, 'ID_EXISTS');
      throw new Error('DB_WRITE_FAILED');
    }
    // 10단계: 처음 만든 상태를 비공개 사본으로 보관합니다. 사본 저장에 실패해도 메모 작성은 유지합니다.
    try {
      await saveBackup(db, { id, owner_id: identity.userId, ...note });
      await audit(db, { noteId: id, ownerId: identity.userId, action: 'create', detail: 'backup_saved' });
    } catch { /* 사본 실패는 복구 시 BACKUP_NOT_FOUND 로 드러납니다 */ }
    return response.status(201).json({ id });
  } catch {
    return sendError(response, 502, 'NOTES_UNAVAILABLE');
  }
}
