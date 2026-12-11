import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// 10단계: 안전 정책(허용 경로, 판정 규칙 이름, DB 접근 방침)의 검증된 사본을 다룹니다.
// 정책 사본은 backup/policy.v1.json 에 있고, 해시가 맞지 않으면 복원하지 않고 멈춥니다.
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export const policyHash = (policy) => createHash('sha256').update(canonical(policy)).digest('hex');

export async function loadVerifiedBackup(file = new URL('../backup/policy.v1.json', import.meta.url)) {
  const saved = JSON.parse(await readFile(file, 'utf8'));
  if (!saved || !saved.policy || policyHash(saved.policy) !== saved.sha256) {
    throw new Error('정책 사본이 없거나 해시가 맞지 않아 중단합니다.');
  }
  return saved.policy;
}

// 검증한 사본과 시험 정책의 차이만 돌려줍니다.
export function diffPolicy(verified, current) {
  const changes = [];
  for (const key of Object.keys({ ...verified, ...current })) {
    if (canonical(verified[key]) !== canonical(current[key])) {
      changes.push({ item: key, verified: verified[key], current: current[key] });
    }
  }
  return changes;
}

// 복원: 바뀐 항목만 검증한 값으로 되돌리고, 사본에 없는 다른 항목은 그대로 둡니다.
export function restorePolicy(verified, current) {
  const restored = { ...current };
  for (const change of diffPolicy(verified, current)) {
    if (change.item in verified) restored[change.item] = verified[change.item];
  }
  return restored;
}
