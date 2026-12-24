// GET /api/videos -> { episodes: [...], shorts: [...] } newest first, straight from YouTube's public feeds.
// Cached at the edge for 10 minutes so a new upload shows on the wall within minutes of going live.
// If the episode feeds come back empty while Shorts work, serve the refreshed fallback
// episode list instead of an empty list, so the homepage jumbotron never goes stale.
import { fetchChannelVideos } from '../lib/youtube.js';
import site from '../content/site.json' with { type: 'json' };
import fallback from '../content/videos.json' with { type: 'json' };
const json = (body, status = 200, cache = 's-maxage=600, stale-while-revalidate=3600') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

export async function GET() {
  try {
    const v = await fetchChannelVideos(site.youtube.channel_id, { timeoutMs: 5000 });
    if (!v.episodes.length && !v.shorts.length) throw new Error('empty feed');
    const episodes = v.episodes.length ? v.episodes : fallback.videos;
    return json({ episodes, shorts: v.shorts, source: v.episodes.length ? 'youtube' : 'youtube-shorts+fallback-episodes', fetched: new Date().toISOString() });
  } catch (e) {
    return json({ error: 'YouTube feed unavailable right now', episodes: fallback.videos, shorts: [], source: 'fallback' }, 200, 'no-store');
  }
}
