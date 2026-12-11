// Reads How Bout Wow's newest uploads from YouTube's public feeds. No API key, no quota.
// Long episodes come from the channel's "videos" playlist (UULF...), Shorts from UUSH....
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
  const res = await fetch(FEED + playlist, { signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'Mozilla/5.0 (compatible; HowBoutWowSite/1.0)' } });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  return parseFeed(await res.text());
}

export async function fetchChannelVideos(channelId, { timeoutMs = 5000 } = {}) {
  const id = channelId.replace(/^UC/, '');
  const [long, shorts] = await Promise.allSettled([getFeed('UULF' + id, timeoutMs), getFeed('UUSH' + id, timeoutMs)]);
  if (long.status === 'rejected' && shorts.status === 'rejected') throw long.reason;
  return {
    episodes: (long.value || []).map(v => ({ ...v, kind: 'episode' })),
    shorts: (shorts.value || []).map(v => ({ ...v, kind: 'short' })),
  };
}
