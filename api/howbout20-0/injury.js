import { json } from '../../lib/http.js';
import { issueInjury } from '../../lib/howbout20/http.js';
export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'This injury check could not run.' }, 400);
  const result = await issueInjury(body);
  return json(result.body, result.status);
}
