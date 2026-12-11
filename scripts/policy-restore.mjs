import { writeFile } from 'node:fs/promises';
import { diffPolicy, loadVerifiedBackup, restorePolicy } from '../src/policy-backup.mjs';

// 시험용 사본에서만 규칙을 일부러 바꿔 침공을 흉내 냅니다. 실제 운영 정책은 건드리지 않습니다.
// 사용: node scripts/policy-restore.mjs         (차이만 보여 줍니다)
//       node scripts/policy-restore.mjs --apply (시험 사본을 검증한 정책으로 되돌립니다)
try {
  const verified = await loadVerifiedBackup();
  const tampered = structuredClone(verified);
  tampered.ruleIds = tampered.ruleIds.filter(id => id !== 'resource_scope');
  tampered.allowedRoutes.push('GET /api/notes/all');
  const changes = diffPolicy(verified, tampered);
  process.stdout.write('복원할 버전: v' + verified.version + '\n');
  for (const change of changes) process.stdout.write('바뀐 항목: ' + change.item + '\n');
  if (process.argv.includes('--apply')) {
    const restored = restorePolicy(verified, tampered);
    const left = diffPolicy(verified, restored);
    await writeFile(new URL('../backup/test-policy.restored.json', import.meta.url), JSON.stringify(restored, null, 2) + '\n');
    process.stdout.write(left.length ? '복원 뒤에도 차이가 남았습니다.\n' : '복원 완료: 검증한 사본과 같습니다.\n');
    if (left.length) process.exitCode = 1;
  } else {
    process.stdout.write('실행하지 않았습니다. 되돌리려면 --apply 를 붙이세요.\n');
  }
} catch (error) {
  process.stderr.write('정책 복원 첫 오류: ' + error.message + '\n');
  process.exitCode = 1;
}
