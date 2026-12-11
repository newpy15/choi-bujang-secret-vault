import { audit, noteHash } from '../src/backup.mjs';
import { isUuid, readJson, requireLogin, sendError } from '../src/auth-guard.mjs';

// 10단계: POST /api/restore  본문 {"id": "<메모 UUID>"}
// 로그인한 본인의 메모 한 건만, 변조 전에 만든 비공개 사본에서 복원합니다.
// 사본의 ID·소유자·내용 해시를 다시 계산해 대조하고, 맞지 않으면 아무것도 바꾸지 않습니다.
// 다른 메모와 감사 기록(note_audit)은 건드리지 않고 한 줄을 더합니다.
export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendError(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const session = await requireLogin(request, response);
  if (!session) return undefined;
  const { identity, db } = session;
  const input = readJson(request);
  const id = typeof input?.id === 'string' ? input.id.toLowerCase() : '';
  if (!isUuid(id)) return sendError(response, 400, 'INVALID_ID');
  try {
    const { data: backup, error: backupError } = await db.from('note_backups')
      .select('note_id, owner_id, title, body, content_sha256')
      .eq('note_id', id).eq('owner_id', identity.userId).maybeSingle();
    if (backupError) throw new Error('DB_READ_FAILED');
    if (!backup) return sendError(response, 404, 'BACKUP_NOT_FOUND');
    const check = noteHash({ id: backup.note_id, owner_id: backup.owner_id, title: backup.title, body: backup.body });
    if (check !== backup.content_sha256) {
      await audit(db, { noteId: id, ownerId: identity.userId, action: 'restore_refused', detail: 'hash_mismatch' });
      return sendError(response, 409, 'BACKUP_HASH_MISMATCH');
    }
    const { data: current, error: currentError } = await db.from('notes').select('id, owner_id').eq('id', id).maybeSingle();
    if (currentError) throw new Error('DB_READ_FAILED');
    if (current && current.owner_id !== identity.userId) return sendError(response, 404, 'NOT_FOUND');
    const note = { title: backup.title, body: backup.body };
    const result = current
      ? await db.from('notes').update({ ...note, updated_at: new Date().toISOString() })
        .eq('id', id).eq('owner_id', identity.userId)
      : await db.from('notes').insert({ id, owner_id: identity.userId, ...note });
    if (result.error) throw new Error('DB_WRITE_FAILED');
    await audit(db, { noteId: id, ownerId: identity.userId, action: 'restore', detail: current ? 'overwrite' : 'recreate' });
    return response.status(200).json({ id, restored: true, contentSha256: backup.content_sha256 });
  } catch {
    return sendError(response, 502, 'RESTORE_UNAVAILABLE');
  }
}
