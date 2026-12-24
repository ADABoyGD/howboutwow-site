import { json } from '../../lib/http.js';
import { readProfile } from '../../lib/arcade/http.js';

export async function GET(request) {
  const playerId = new URL(request.url).searchParams.get('playerId') || '';
  const result = await readProfile(playerId);
  return json(result.body, result.status);
}
