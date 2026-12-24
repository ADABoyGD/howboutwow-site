import { json } from '../../lib/http.js';
import { rateLimit } from '../../lib/rate.js';
import { saveProgress } from '../../lib/arcade/http.js';

export async function POST(request) {
  const limited = await rateLimit(request, { limit: 12, windowSec: 600, name: 'arcade-save' });
  if (limited) return limited;
  let body;
  try { body = await request.json(); } catch { body = null; }
  const result = await saveProgress(body);
  return json(result.body, result.status);
}
