import { json } from '../../lib/http.js';
import { submitRun } from '../../lib/howbout20/http.js';

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'This run is missing a seed or a roster.' }, 400);
  const result = await submitRun(body);
  return json(result.body, result.status);
}
