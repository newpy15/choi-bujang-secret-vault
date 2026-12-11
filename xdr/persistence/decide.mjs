// 몰래 심은 프로그램: Wazuh 모양 경보 하나를 받아 block / alert / record 를 돌려줍니다.
// 이 파일은 import 없이 혼자 계산합니다(파일·네트워크를 쓰지 않음). 패턴은 파일 맨 위 상수입니다.
const TEMP_PATH = /\\temp\\/i; // 임시 폴더의 실행 파일
const STAY_CUES = /서명 없는|서명이 없|목록에 없|다시 켜도|임의 문자열|바뀌었고|가리킵니다/;
const LEVEL_BLOCK = 10; // 이 수준 이상은 명확한 공격으로 봅니다.
const LEVEL_NOISE = 4;  // 이 수준 이하는 평소 이벤트로 봅니다.

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

function strong(alert) {
  const data = (alert && alert.data) || {};
  const text = String((alert && alert.rule && alert.rule.description) || '');
  return TEMP_PATH.test(String(data.path || '')) && STAY_CUES.test(text);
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
