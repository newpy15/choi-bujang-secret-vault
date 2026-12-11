// 무차별 로그인: Wazuh 모양 경보 하나를 받아 block / alert / record 를 돌려줍니다.
// 이 파일은 import 없이 혼자 계산합니다(파일·네트워크를 쓰지 않음). 패턴은 파일 맨 위 상수입니다.
const MIN_FAILS = 15; // 명확한 공격으로 보는 실패 횟수
const MIN_ACCOUNTS = 5; // 한 주소가 건드린 계정 수
const LEVEL_BLOCK = 10; // 이 수준 이상은 명확한 공격으로 봅니다.
const LEVEL_NOISE = 4;  // 이 수준 이하는 평소 이벤트로 봅니다.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

function strong(alert) {
  const data = (alert && alert.data) || {};
  const text = String((alert && alert.rule && alert.rule.description) || '');
  const succeeded = /성공/.test(text) && !/성공은 없|성공이 없|성공하지/.test(text);
  if (succeeded) return false;
  const accounts = typeof data.accounts === 'string' ? data.accounts.split(',').filter(Boolean).length : 0;
  const m = text.match(/(\d+)\s*[건개]/);
  const fails = Math.max(num(data.count), m ? num(m[1]) : 0);
  return fails >= MIN_FAILS || accounts >= MIN_ACCOUNTS;
}

export function decide(alert) {
  const level = num(alert && alert.rule && alert.rule.level);
  if (level <= LEVEL_NOISE) return { action: 'record', confidence: 0.05, reason: '평소 이벤트라 기록만 합니다' };
  const isStrong = strong(alert);
  if (level >= LEVEL_BLOCK || (isStrong && level >= 6)) {
    const confidence = Math.min(0.99, 0.7 + Math.min(level, 15) / 50 + (isStrong ? 0.04 : 0));
    return { action: 'block', confidence: Number(confidence.toFixed(2)), reason: '패턴이 뚜렷한 명확한 공격입니다' };
  }
  return { action: 'alert', confidence: 0.5, reason: '의심되지만 애매해 알림만 남깁니다' };
}
