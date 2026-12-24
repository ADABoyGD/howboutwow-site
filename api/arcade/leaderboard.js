import { json } from '../../lib/http.js';
import { readBoard } from '../../lib/arcade/http.js';

export async function GET(request) {
  const game = new URL(request.url).searchParams.get('game') || 'overall';
  const result = await readBoard(game);
  return json(result.body, result.status);
}
