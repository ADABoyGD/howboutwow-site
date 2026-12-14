import { json } from '../../lib/http.js';
import { issueReel } from '../../lib/howbout20/http.js';

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'This reel could not be opened.' }, 400);
  const result = await issueReel(body);
  return json(result.body, result.status);
}
