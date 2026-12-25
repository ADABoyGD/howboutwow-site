import { json } from '../../lib/http.js';
import { rateLimit } from '../../lib/rate.js';
import { submitScore } from '../../lib/arcade/http.js';

export async function POST(request) {
  const limited = await rateLimit(request, { limit: 40, windowSec: 600, name: 'arcade-score' });
  if (limited) return limited;
  let body;
  try { body = await request.json(); } catch { body = null; }
  const result = await submitScore(body);
  return json(result.body, result.status);
}
