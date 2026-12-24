// Reads How Bout Wow's newest uploads from YouTube's public feeds. No API key, no quota.
// Episodes merge the long-form (UULF...), past-live (UULV...), and all-uploads (UU...)
// playlists, because a show posted as a livestream VOD can be missing from UULF alone.
// That gap once left the homepage jumbotron on a stale fallback episode. Shorts: UUSH....
// Everything plays through YouTube's own embedded player, so every play is a view on Gavin's channel.
const FEED = 'https://www.youtube.com/feeds/videos.xml?playlist_id=';

const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)); return m ? decode(m[1].trim()) : ''; };

export function parseFeed(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: tag(e, 'yt:videoId'),
    title: tag(e, 'title'),
    published: tag(e, 'published'),
    views: Number((e.match(/<media:statistics views="(\d+)"/) || [])[1] || 0),
  })).filter(v => /^[\w-]{11}$/.test(v.id));
}

async function getFeed(playlist, timeoutMs) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(FEED + playlist, { signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'Mozilla/5.0 (compatible; HowBoutWowSite/1.0)' } });
      if (!res.ok) throw new Error(`feed ${res.status}`);
      return parseFeed(await res.text());
    } catch (e) { lastError = e; }
  }
  throw lastError;
}

const byNewest = (a, b) => String(b.published).localeCompare(String(a.published));
const dedupe = list => [...new Map(list.map(v => [v.id, v])).values()].sort(byNewest);

export async function fetchChannelVideos(channelId, { timeoutMs = 5000 } = {}) {
  const id = channelId.replace(/^UC/, '');
  const [long, live, all, shorts] = await Promise.allSettled([
    getFeed('UULF' + id, timeoutMs),
    getFeed('UULV' + id, timeoutMs),
    getFeed('UU' + id, timeoutMs),
    getFeed('UUSH' + id, timeoutMs),
  ]);
  const settled = [long, live, all, shorts];
  if (settled.every(r => r.status === 'rejected')) throw long.reason;
  const shortList = dedupe(shorts.value || []);
  const shortIds = new Set(shortList.map(v => v.id));
  // All-uploads entries that are not Shorts are episodes too. This is the safety net
  // if the long-form or live playlist feed is empty, stale, or unavailable.
  // Only derive episodes from all-uploads when the Shorts feed succeeded.
  // Otherwise Shorts would leak into episodes and could top the homepage.
  const fromAll = shorts.status === 'fulfilled' ? (all.value || []).filter(v => !shortIds.has(v.id)) : [];
  const episodes = dedupe([...(long.value || []), ...(live.value || []), ...fromAll])
    .filter(v => !shortIds.has(v.id));
  return {
    episodes: episodes.map(v => ({ ...v, kind: 'episode' })),
    shorts: shortList.map(v => ({ ...v, kind: 'short' })),
  };
}
