import { createHash } from 'node:crypto';

// 10단계: 메모 한 건의 ID·소유자·제목·본문을 묶은 내용 해시입니다.
// 변조 전에 만든 사본(note_backups)과 복구 직전에 다시 대조합니다.
export function noteHash({ id, owner_id: ownerId, title, body }) {
  return createHash('sha256').update(JSON.stringify([id, ownerId, title, body ?? ''])).digest('hex');
}

// 처음 만들 때의 검증된 사본만 보관합니다(note_id 가 유일하므로 이후 변조가 사본을 덮어쓰지 못합니다).
export async function saveBackup(db, row) {
  const copy = { note_id: row.id, owner_id: row.owner_id, title: row.title, body: row.body ?? '',
    content_sha256: noteHash(row) };
  const { error } = await db.from('note_backups').upsert(copy, { onConflict: 'note_id', ignoreDuplicates: true });
  if (error) throw new Error('BACKUP_FAILED');
}

export async function audit(db, entry) {
  await db.from('note_audit').insert({ note_id: entry.noteId ?? null, owner_id: entry.ownerId ?? null,
    action: entry.action, detail: entry.detail ?? null });
}
