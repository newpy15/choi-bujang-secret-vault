import { randomBytes } from 'node:crypto';
import { readJson, requireLogin, sendError } from '../src/auth-guard.mjs';

// 11단계: 기기 승인 요청과 상태 확인. 승인은 서명된 운영 요청(api/device/approve.js)만 할 수 있습니다.
// 브라우저는 승인 버튼으로 권한을 얻지 못하고, 서버가 DB에서 승인된 기기로 확인한 뒤에만 자료를 엽니다.
// 기기 키·토큰은 브라우저 저장소에 넣지 않습니다(기기 번호는 공개해도 되는 16자리 식별자입니다).
const DEVICE_ID = /^[0-9a-f]{16}$/u;

export default async function handler(request, response) {
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST');
    return sendError(response, 405, 'METHOD_NOT_ALLOWED');
  }
  const session = await requireLogin(request, response);
  if (!session) return undefined;
  const { identity, db } = session;
  try {
    if (request.method === 'POST') {
      const deviceId = randomBytes(8).toString('hex');
      const { error } = await db.from('devices').insert({ owner_id: identity.userId, device_id: deviceId, status: 'pending' });
      if (error) throw new Error('DB_WRITE_FAILED');
      return response.status(201).json({ deviceId, approved: false, status: 'pending' });
    }
    const deviceId = Array.isArray(request.query?.deviceId) ? request.query.deviceId[0] : request.query?.deviceId;
    if (!DEVICE_ID.test(deviceId ?? '')) return sendError(response, 400, 'INVALID_DEVICE');
    const { data, error } = await db.from('devices').select('status')
      .eq('device_id', deviceId).eq('owner_id', identity.userId).maybeSingle();
    if (error) throw new Error('DB_READ_FAILED');
    if (!data) return sendError(response, 404, 'NOT_FOUND');
    return response.status(200).json({ deviceId, approved: data.status === 'approved', status: data.status });
  } catch {
    return sendError(response, 502, 'DEVICE_UNAVAILABLE');
  }
}
