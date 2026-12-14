import { json } from '../../../lib/http.js';
import { adminExport } from '../../../lib/howbout20/http.js';

export async function GET(request) {
  const url = new URL(request.url);
  const result = await adminExport(request.headers.get('x-howbout20-admin-secret'), url.searchParams.get('week') ?? 'current');
  return json(result.body, result.status);
}
