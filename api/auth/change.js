import {
  getSessionFromReq,
  changeCredentialsRequest,
} from '../../lib/storageAdapter.js';
import { sendJson, readJsonBody } from '../../lib/httpHelpers.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  const session = getSessionFromReq(req);
  if (!session) {
    return sendJson(res, 401, { ok: false, error: 'Authentication required' });
  }
  try {
    const payload = await readJsonBody(req);
    const result = await changeCredentialsRequest(req, payload || {});
    if (!result.ok) {
      return sendJson(res, 400, { ok: false, error: result.error });
    }
    return sendJson(res, 200, { ok: true, username: result.username }, result.cookies || []);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }
}
