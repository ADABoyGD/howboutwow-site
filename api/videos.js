// GET /api/videos -> { episodes: [...], shorts: [...] } newest first, straight from YouTube's public feeds.
// Cached at the edge for 10 minutes so a new upload shows on the wall within minutes of going live.
import { readFileSync } from 'node:fs';
import { fetchChannelVideos } from '../lib/youtube.js';

const site = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));
const json = (body, status = 200, cache = 's-maxage=600, stale-while-revalidate=3600') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

export async function GET() {
  try {
    const v = await fetchChannelVideos(site.youtube.channel_id, { timeoutMs: 5000 });
    if (!v.episodes.length && !v.shorts.length) throw new Error('empty feed');
    return json({ ...v, source: 'youtube', fetched: new Date().toISOString() });
  } catch (e) {
    return json({ error: 'YouTube feed unavailable right now', episodes: [], shorts: [] }, 502, 'no-store');
  }
}
