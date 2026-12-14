import { json } from '../../lib/http.js';
import { issueSeed } from '../../lib/howbout20/http.js';

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'Enter a real email to play.' }, 400);
  const result = await issueSeed(body);
  return json(result.body, result.status);
}
