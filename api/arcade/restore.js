import { json } from '../../lib/http.js';
import { rateLimit } from '../../lib/rate.js';
import { restoreProgress } from '../../lib/arcade/http.js';

export async function POST(request) {
  const limited = await rateLimit(request, { limit: 8, windowSec: 600, name: 'arcade-restore' });
  if (limited) return limited;
  let body;
  try { body = await request.json(); } catch { body = null; }
  const result = await restoreProgress(body);
  return json(result.body, result.status);
}
