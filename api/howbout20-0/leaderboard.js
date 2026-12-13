import { json } from '../../lib/http.js';
import { publicBoard } from '../../lib/howbout20/http.js';

export async function GET(request) {
  const week = new URL(request.url).searchParams.get('week') ?? 'current';
  return json(await publicBoard(week));
}
