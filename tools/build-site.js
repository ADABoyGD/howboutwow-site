#!/usr/bin/env node
// Builds the How Bout Wow site into public/ from content/. No dependencies.  npm run build
// content/site.json        hosts, socials, about, sponsor
// content/posts/*.md       blog posts (frontmatter + markdown); episode recaps carry a `video` id
// content/headlines/*.json the daily headlines, newest file wins the ticker
// content/reels/*.json     reel picks: YouTube start/end on Gavin's own episodes
// content/videos.json      fallback video list when YouTube can't be reached at build time
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchChannelVideos } from '../lib/youtube.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const C = p => join(root, 'content', p);
const OUT = join(root, 'public');
const site = JSON.parse(readFileSync(C('site.json'), 'utf8'));
const read = p => readFileSync(p, 'utf8');

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtDate = d => {
  const t = new Date(d.length === 10 ? d + 'T12:00:00Z' : d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
};
const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const absUrl = u => !u ? u : /^https?:\/\//.test(u) ? u : site.url.replace(/\/$/, '') + (u.startsWith('/') ? u : '/' + u);
const ORIGIN = site.url.replace(/\/$/, '');
const brandOg = site.og_image ? absUrl(site.og_image) : ORIGIN + '/img/hbw-og.png';
const localOgPath = u => {
  if (!u) return '';
  const raw = String(u).split('?')[0];
  if (raw.startsWith(ORIGIN)) return raw.slice(ORIGIN.length);
  if (raw.startsWith('/')) return raw;
  return '';
};
const ogFileExists = u => {
  const p = localOgPath(u);
  return p && existsSync(join(OUT, p.replace(/^\//, '')));
};
const safeOg = u => ogFileExists(u) ? absUrl(localOgPath(u) || u) : brandOg;
const postOg = p => safeOg(p.og_image || p.image || brandOg);
const isoDay = d => {
  const v = String(d || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date().toISOString().slice(0, 10);
};
const ld = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const orgLd = {
  '@type': 'Organization',
  '@id': ORIGIN + '/#organization',
  name: 'How Bout Wow',
  url: ORIGIN + '/',
  logo: absUrl(site.logo),
  sameAs: (site.socials || []).map(s => s.url),
};
const publisherLd = { '@type': 'Organization', name: 'How Bout Wow', url: ORIGIN + '/' };
const freeOffer = { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' };
const videoGameLd = ({ name, description, path, genre, image }) => ({
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name, description, url: ORIGIN + path, genre,
  gamePlatform: 'Web Browser',
  applicationCategory: 'Game',
  operatingSystem: 'Any',
  image: absUrl(image),
  publisher: publisherLd,
  offers: freeOffer,
  isAccessibleForFree: true,
});
const write = (path, html) => { const f = join(OUT, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const k = line.slice(0, i).trim(); let v = line.slice(i + 1).trim();
    try { v = JSON.parse(v); } catch { v = v.replace(/^["']|["']$/g, ''); }
    meta[k] = v;
  }
  return { meta, body: text.slice(m[0].length) };
}

// Small markdown: headings, paragraphs, lists, blockquotes, images, links, bold, italic, code, hr.
function inline(s) {
  let out = esc(s);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => `<img src="${u}" alt="${a}" loading="lazy">`);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const ext = /^https?:/.test(u) && !u.includes('howboutwow.com');
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\\([*_#\[\]])/g, '$1');
  return out;
}
function markdown(md) {
  const blocks = md.replace(/\r/g, '').split(/\n{2,}/);
  const html = [];
  for (let b of blocks) {
    b = b.trim(); if (!b) continue;
    const lines = b.split('\n');
    let m;
    if ((m = b.match(/^(#{1,6})\s+(.*)$/)) && lines.length === 1) { const n = Math.min(6, m[1].length + 1); html.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^(-{3,}|\*{3,})$/.test(b)) { html.push('<hr>'); continue; }
    if (lines.every(l => /^\s*[-*+]\s+/.test(l))) { html.push('<ul>' + lines.map(l => `<li>${inline(l.replace(/^\s*[-*+]\s+/, ''))}</li>`).join('') + '</ul>'); continue; }
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) { html.push('<ol>' + lines.map(l => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>'); continue; }
    if (lines.every(l => /^>\s?/.test(l))) { html.push(`<blockquote>${inline(lines.map(l => l.replace(/^>\s?/, '')).join(' '))}</blockquote>`); continue; }
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(b)) { html.push(`<figure>${inline(b)}</figure>`); continue; }
    if (/^\(\s*\[?[^)]{0,80}\)$/.test(b) && b.length < 90) { html.push(`<p class="credit">${inline(b)}</p>`); continue; }
    html.push(`<p>${lines.map(inline).join('<br>')}</p>`);
  }
  return html.join('\n');
}

// ---------- content ----------
const postTime = p => { const v = String(p.published || p.date || ''); const t = Date.parse(v.length === 10 ? v + 'T06:00:00Z' : v); return isNaN(t) ? 0 : t; };
const posts = readdirSync(C('posts')).filter(f => f.endsWith('.md')).map(f => {
  const { meta, body } = frontmatter(read(C('posts/' + f)));
  const slug = meta.slug || f.replace(/\.md$/, '');
  return { ...meta, slug, body, html: markdown(body), category: meta.category || 'news', date: String(meta.date || '') };
}).filter(p => p.title && !p.draft).sort((a, b) => postTime(b) - postTime(a) || a.title.localeCompare(b.title));
const newestDay = isoDay(posts[0]?.published || posts[0]?.date || new Date().toISOString());

const dated = dir => existsSync(C(dir)) ? readdirSync(C(dir)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse() : [];
const headlineDays = dated('headlines').map(f => JSON.parse(read(C('headlines/' + f))));
const headlines = headlineDays[0]?.headlines || [];
const top10 = existsSync(C('top10.json')) ? (JSON.parse(read(C('top10.json'))).tweets || []) : [];
const reels = dated('reels').flatMap(f => (JSON.parse(read(C('reels/' + f))).reels || []).map(r => ({ ...r, day: f.slice(0, 10) })))
  .filter(r => r.videoId && r.status !== 'skip');

let videos = { episodes: [], shorts: [], source: 'fallback' };
try {
  const live = await fetchChannelVideos(site.youtube.channel_id, { timeoutMs: 6000 });
  if (live.episodes.length) videos = { ...live, source: 'youtube' };
} catch (e) { console.log('YouTube feed not reachable at build time, using content/videos.json:', e.message); }
if (!videos.episodes.length) videos.episodes = JSON.parse(read(C('videos.json'))).videos;
const latest = videos.episodes[0];

// ---------- layout ----------
const NAV = [['/watch/', 'Watch'], ['/news/', 'News'], ['/features/', 'Features'], ['/blog/', 'Blog'], ['/reels/', 'Show Highlights'], ['/shorts/', 'Shorts'], ['/arcade/', 'Arcade'], ['/store/', 'Store'], ['/talent/', 'Talent'], ['/howbouthoward/', 'Howard Boutwow']];
const ticker = items => items.length ? `<div class="ribbon" aria-label="Today's headlines"><div class="ribbon-track">${
  items.map(h => `<a href="${esc(h.link || '/headlines/')}"><b>${esc(h.tag || 'Wow')}</b> ${esc(h.title)}</a>`).join('<span class="dot" aria-hidden="true">★</span>')
}</div></div>` : '';

// Howard, the HowBoutHoward voice agent (ElevenLabs). Set voice_agent.agent_id in content/site.json; remove it to turn Howard off.
// The talk panel is ours (public/js/howard.js): one Talk to Howard button, a status line, a transcript and a typing box.
// The home page gets it as a small corner window; /howbouthoward/ shows it big on the page.
const HOWARD_ID = site.voice_agent?.agent_id || '';
const MIC_SVG = '<svg class="hp-mic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
// Howard's 20 expressions. Drop Muse's art into public/howbouthoward/art/expressions/ named like neutral.png
// (any of .png, .webp, .gif, .jpg, .mp4, .webm). The panel swaps faces with what Howard is doing; a missing face shows a placeholder.
// The Muse prompts for these are in agent/muse-howard-expressions.md.
const HOWARD_FACES = ['neutral', 'hello', 'listening', 'thinking', 'talking', 'talking-2', 'storytelling', 'pointing', 'excited', 'touchdown',
  'laughing', 'shocked', 'skeptical', 'disappointed', 'proud', 'serious', 'wink', 'cheering', 'confused', 'goodbye'];
const howardFaceFiles = Object.fromEntries(HOWARD_FACES.flatMap(n => {
  const ext = ['webp', 'png', 'gif', 'jpg', 'mp4', 'webm'].find(e => existsSync(join(OUT, `howbouthoward/art/expressions/${n}.${e}`)));
  return ext ? [[n, `/howbouthoward/art/expressions/${n}.${ext}`]] : [];
}));
const howardFace = `<div class="hp-face" data-faces="${esc(JSON.stringify(howardFaceFiles))}" aria-hidden="true"><span class="hp-face-ph">${MIC_SVG}<span class="hp-face-name">neutral</span></span></div>`;
const howardPanel = (id, big = false) => HOWARD_ID ? `<section class="howard-panel${big ? ' hp-big' : ''}" data-howard data-agent="${esc(HOWARD_ID)}" data-state="idle" aria-label="Talk to Howard Boutwow">
${howardFace}
<button class="hp-talk" type="button" aria-pressed="false">${MIC_SVG}<span class="hp-talk-label">Talk to Howard</span></button>
<p class="hp-status" role="status" aria-live="polite">Tap the button, allow your microphone, and start talking.</p>
<ol class="hp-log" hidden></ol>
<form class="hp-type"><label class="sr" for="${id}">Or type to Howard Boutwow</label><input id="${id}" type="text" autocomplete="off" maxlength="500" placeholder="Or type to Howard Boutwow"><button type="submit">Send</button></form>
</section>` : '';
const howardDock = HOWARD_ID ? `<div class="howard-dock">
<button class="hp-open" type="button" aria-label="Talk to Howard">${MIC_SVG}<span>Talk to Howard</span></button>
<div class="hp-window" hidden role="dialog" aria-label="Howard Boutwow"><div class="hp-bar"><a href="/howbouthoward/">Howard Boutwow</a><button class="hp-close" type="button" aria-label="Close and hang up">&times;</button></div>
${howardPanel('hp-dock-input')}
</div></div>` : '';
const howardScript = HOWARD_ID ? '<script src="/js/howard.js" defer></script>' : '';

function page({ title, desc, path, body, og, icon, bodyClass = '', extraHead = '', fine, voice = false, robots = 'index, follow', canonical, ogType = 'website', ogAlt, schema }) {
  const full = title ? `${title} | How Bout Wow` : 'How Bout Wow | Dallas Cowboys Podcast with Gavin Dawson';
  const url = canonical || (ORIGIN + path);
  const description = desc || site.tagline;
  const ogImage = safeOg(og || brandOg);
  const imageAlt = ogAlt || full;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-7ZVR6LL5JE"></script>
<script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-7ZVR6LL5JE');</script>
<!-- AdSense auto ads OFF Dec 17, 2026 per Gavin until traffic reaches thousands of visitors per day. ads.txt stays. Do not re-enable without Gavin approval. -->
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${esc(robots)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${esc(ogType)}"><meta property="og:site_name" content="How Bout Wow">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(ogImage)}"><meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(full)}">
<meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(ogImage)}">
${schema ? ld(schema) : ''}
<link rel="icon" href="${esc(icon || site.logo)}">
<link rel="alternate" type="application/rss+xml" title="How Bout Wow" href="/feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css"><link rel="stylesheet" href="/css/embeds.css">${extraHead}
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<div class="sky" aria-hidden="true"><span class="beam b1"></span><span class="beam b2"></span><span class="beam b3"></span><span class="beam b4"></span></div>
<header class="top">
  <a class="brand" href="/" aria-label="How Bout Wow home"><img src="${esc(site.logo)}" alt="How Bout Wow" width="92" height="92"></a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav">${NAV.map(([h, t]) => `<a href="${h}"${path.startsWith(h) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
  <a class="sub" href="${esc(site.youtube.subscribe_url)}" target="_blank" rel="noopener">Subscribe</a></nav>
</header>
${ticker([{tag:'RSS',title:'Podcast RSS',link:site.podcast?.rss||'/feed.xml'},{tag:'♪ TikTok',title:'@howboutwowcowboys',link:'https://www.tiktok.com/@howboutwowcowboys'},{tag:'𝕏',title:'@howboutwow',link:'https://x.com/howboutwow'}])}
<main id="main">${body}</main>
<footer class="bottom">
  <div class="crowd" aria-hidden="true"></div>
  <div class="foot">
    <div><a class="brand" href="/"><img src="${esc(site.logo)}" alt="" width="36" height="36"><span>HOW BOUT <em>WOW</em></span></a>
    <p>${esc(site.tagline)}</p></div>
    <form class="signup" data-signup><label for="foot-email">Get the daily Wow in your inbox</label>
      <div><input id="foot-email" type="email" name="email" placeholder="you@email.com" required autocomplete="email"><button type="submit">Sign up</button></div>
      <p class="signup-msg" role="status"></p></form>
    <ul class="socials">${site.socials.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul>
  </div>
  <p class="fine">${esc(fine || `© ${new Date().getFullYear()} How Bout Wow. Independent fan show, not affiliated with the Dallas Cowboys or the NFL.`)}</p>
</footer>
<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script><script src="/js/embeds.js" defer></script><script src="/js/site.js" defer></script>${voice === 'dock' ? howardDock : ''}${voice ? howardScript : ''}
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
</body></html>`;
}

// ---------- pieces ----------
const player = (v, { big = false, start, end } = {}) => {
  const q = [start ? `start=${start}` : '', end ? `end=${end}` : ''].filter(Boolean).join('&');
  return `<div class="screen${big ? ' jumbo' : ''}"><button class="yt" type="button" data-yt="${esc(v.id)}"${q ? ` data-q="${q}"` : ''} aria-label="Play ${esc(v.title)}">
  <img src="${thumb(v.id)}" alt="" loading="${big ? 'eager' : 'lazy'}" width="480" height="360"><span class="play" aria-hidden="true"></span></button></div>`;
};
const wallTile = v => `<li class="tile">${player(v)}<p class="tile-title">${esc(v.title)}</p><p class="tile-date">${esc(fmtDate(v.published || ''))}</p></li>`;
const postCard = p => `<li class="card" data-news-kind="site" data-date="${esc(p.published || p.date)}"><a href="/blog/${p.slug}/">
  ${(p.og_image || p.image) ? `<img src="${esc(absUrl(p.og_image || p.image))}" alt="" loading="lazy">` : p.category === 'episode' && p.video ? `<img src="${thumb(p.video)}" alt="" loading="lazy" width="480" height="360">` : `<span class="card-mark" aria-hidden="true">WOW</span>`}
  <span class="card-cat">${p.category === 'episode' ? 'Episode' : p.category === 'feature' ? 'Feature' : 'News'}</span>
  <span class="card-title">${esc(p.title)}</span>
  <span class="card-meta">${esc(p.author)} · ${esc(fmtDate(p.date))}</span></a></li>`;
const headlineList = hs => `<ol class="heads">${hs.map(h => `<li><span class="tag">${esc(h.tag || 'Wow')}</span><a href="${esc(h.link || '#')}"><strong>${esc(h.title)}</strong></a><p>${esc(h.blurb || '')}</p></li>`).join('')}</ol>`;
const reelTile = r => `<li class="reel">${player({ id: r.videoId, title: r.title }, { start: r.start, end: r.end })}
  <p class="tile-title">${esc(r.title)}</p>${r.selectedBy ? `<p class="reel-cap">Show highlight selected by ${esc(r.selectedBy)}. Clip from the show, not writing by ${esc(r.host || 'the host')}.</p>` : ''}<p class="reel-cap">${esc(r.caption || '')}</p></li>`;
const newbearHighlights = reels.filter(r => r.host === 'Newbear' && r.kind === 'show-highlight');
const tweetEmbed = (url, text='') => `<blockquote class="twitter-tweet" data-theme="dark" data-dnt="true"><p>${esc(text)}</p><a href="${esc(url)}">View on X</a></blockquote>`;
const ytId = v => {
  if (!v) return '';
  if (v.youtube_id && /^[\w-]{11}$/.test(v.youtube_id)) return v.youtube_id;
  const raw = String(v.url || v.youtube_id || '');
  const m = raw.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(raw) ? raw : '');
};
const renderEmbeds = embeds => {
  const tweets = (embeds && embeds.tweets) || [];
  const videos = (embeds && embeds.videos) || [];
  if (!tweets.length && !videos.length) return '';
  const videoHtml = videos.map(v => {
    const id = ytId(v);
    if (!id) return '';
    return `<figure class="hbw-embed hbw-video"><button type="button" class="hbw-yt" data-yt="${esc(id)}" aria-label="Play ${esc(v.title || 'highlight video')}"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span class="hbw-yt-play" aria-hidden="true"></span></button><figcaption>${esc(v.title || 'Highlight video')}${v.channel ? ' · ' + esc(v.channel) : ''}</figcaption></figure>`;
  }).join('');
  const tweetHtml = tweets.map(t => {
    const url = t.url || '';
    if (!/^https:\/\/(x|twitter)\.com\/[^/]+\/status\/\d+/.test(url)) return '';
    return `<div class="hbw-embed hbw-tweet">${t.caption ? `<p class="hbw-embed-cap">${esc(t.caption)}</p>` : ''}<blockquote class="twitter-tweet" data-theme="dark"><a href="${esc(url)}">${esc(t.author || 'View post on X')}</a></blockquote><div class="hbw-tweet-fallback" hidden><a href="${esc(url)}" target="_blank" rel="noopener"><b>${esc(t.author || 'Post on X')}</b><span>Open this post on X</span></a></div></div>`;
  }).join('');
  return `<div class="hbw-embeds">${videoHtml}${tweetHtml}</div>`;
};
const embedTweetsInHtml = html => html.replace(/<p><a href="(https:\/\/(?:x|twitter)\.com\/[^"]+\/status\/\d+[^"]*)"[^>]*>[^<]*<\/a><\/p>/g, (m,url)=>tweetEmbed(url));
const section = (cls, title, inner, more) => `<section class="band ${cls}"><div class="band-head"><h2>${title}</h2>${more ? `<a class="more" href="${more[0]}">${more[1]}</a>` : ''}</div>${inner}</section>`;
const wallJson = `<script type="application/json" id="wall-seed">${JSON.stringify({ episodes: videos.episodes.slice(0, 24), shorts: videos.shorts.slice(0, 12) }).replace(/</g, '\\u003c')}</script>`;

// ---------- pages ----------
rmSync(join(OUT, 'blog'), { recursive: true, force: true });
const ep = posts.filter(p => p.category === 'episode'), news = posts.filter(p => p.category === 'news'), features = posts.filter(p => p.category === 'feature');

// Homepage order Dec 17, 2026 per Gavin: Cowboys Twitter Top 10 above Newbear's Den, keep it there until Newbear starts writing regularly.
write('index.html', page({
  title: '',
  path: '/',
  desc: 'How Bout Wow is the daily Dallas Cowboys podcast with Gavin Dawson and Newbear Lesniewski. Watch episodes, read Cowboys news, and play DraftCaster plus the How Bout Wow arcade.',
  bodyClass: 'home',
  voice: 'dock',
  extraHead: '<script src="/js/newbair-mix.js" defer></script>',
  og: '/img/hbw-og.png',
  ogAlt: 'How Bout Wow Dallas Cowboys podcast',
  schema: {
    '@context': 'https://schema.org',
    '@graph': [
      orgLd,
      { '@type': 'WebSite', '@id': ORIGIN + '/#website', name: 'How Bout Wow', url: ORIGIN + '/', description: site.tagline, publisher: { '@id': ORIGIN + '/#organization' } },
      { '@type': 'PodcastSeries', '@id': ORIGIN + '/#podcast', name: 'How Bout Wow', url: ORIGIN + '/', description: 'Dallas Cowboys podcast hosted by Gavin Dawson.', author: { '@type': 'Person', name: 'Gavin Dawson' }, publisher: { '@id': ORIGIN + '/#organization' }, webFeed: ORIGIN + '/feed.xml' },
    ],
  },
  body: `
<section class="band draftcaster-band"><a class="draftcaster-banner" href="/draftcaster/" aria-label="Play DraftCaster: The Ultimate NFL Draft Simulator"><img src="/img/draftcaster-banner.jpg" srcset="/img/draftcaster-banner-800.jpg 800w, /img/draftcaster-banner-1200.jpg 1200w, /img/draftcaster-banner.jpg 1920w" sizes="(max-width:700px) 100vw, 1200px" alt="DraftCaster: The Ultimate NFL Draft Simulator" width="1920" height="640" fetchpriority="high"></a></section>
<section class="stadium">
  <div class="jumbotron"><div class="bezel"><p class="live"><span></span> Newest episode</p>
    ${latest ? player(latest, { big: true }) : ''}
    <h1 class="now">${esc(latest?.title || 'How Bout Wow')}</h1><p><a class="btn" href="${esc(site.youtube.subscribe_url)}" target="_blank" rel="noopener">Subscribe on YouTube</a></p></div>
    <div class="legs" aria-hidden="true"></div></div>
  <div class="hero-copy hero-news" data-feed-tabs>
    <div class="feed-tabs" role="tablist" aria-label="News feeds" aria-orientation="horizontal">
      <button type="button" class="feed-tab" role="tab" id="tab-cowboys" data-feed="cowboys" aria-selected="true" aria-controls="panel-cowboys" tabindex="0">Cowboys News Feed</button>
      <button type="button" class="feed-tab" role="tab" id="tab-draft" data-feed="draft" aria-selected="false" aria-controls="panel-draft" tabindex="-1">NFL Draft Central</button>
    </div>
    <div class="feed-panel" role="tabpanel" id="panel-cowboys" aria-labelledby="tab-cowboys">
      <ul class="heads feed-scroll">${news.slice(0,5).map(h=>`<li data-news-kind="site" data-date="${esc(h.published || h.date)}"><span class="tag">News</span><a href="/blog/${h.slug}/"><strong>${esc(h.title)}</strong></a><p>${esc((h.summary||'').slice(0,90))}</p></li>`).join('')}</ul>
      <p><a class="btn" href="/news/">All news</a></p>
    </div>
    <div class="feed-panel" role="tabpanel" id="panel-draft" aria-labelledby="tab-draft" hidden>
      <ul class="heads feed-scroll" data-news-mix="draft"></ul>
      <p class="feed-status" data-draft-status aria-live="polite">Loading NFL Draft stories.</p>
      <p><a class="btn" href="/draftcaster/#news">Open News Central</a></p>
    </div>
    <script>
    (function () {
      var hash = (location.hash || '').replace(/^#/, '').toLowerCase();
      var feed = '';
      try { feed = (new URLSearchParams(location.search).get('feed') || '').toLowerCase(); } catch (e) { feed = ''; }
      if (hash !== 'draft-central' && feed !== 'draft' && feed !== 'draft-central') return;
      var cowboysTab = document.getElementById('tab-cowboys');
      var draftTab = document.getElementById('tab-draft');
      var cowboysPanel = document.getElementById('panel-cowboys');
      var draftPanel = document.getElementById('panel-draft');
      if (!cowboysTab || !draftTab || !cowboysPanel || !draftPanel) return;
      cowboysTab.setAttribute('aria-selected', 'false');
      cowboysTab.tabIndex = -1;
      draftTab.setAttribute('aria-selected', 'true');
      draftTab.tabIndex = 0;
      cowboysPanel.hidden = true;
      draftPanel.hidden = false;
    })();
    </script>
  </div>
</section>
${top10.length ? `<section class="band"><aside class="top10-box" aria-label="Cowboys Twitter Top 10"><div class="top10-head"><h2>Cowboys Twitter Live Top 10</h2></div><div class="top10-scroll"><ol class="top10-list">${top10.map(t=>`<li><span class="top10-rank">${t.rank}</span>${tweetEmbed(t.url,t.text)}<div class="top10-meta">@${esc(t.handle)} · ${t.engagement} engagement</div></li>`).join('')}</ol></div></aside></section>` : ''}
${section('cards-band', "Newbear's Den", `<ul class="cards">${posts.filter(p=>p.author==='Newbear Lesniewski' && p.category!=='episode').slice(0,6).map(postCard).join('')}</ul>${newbearHighlights.length ? `<div class="band-head"><h3>Newbear top moments</h3><a class="more" href="/reels/">All show highlights</a></div><ul class="reels">${newbearHighlights.slice(0,4).map(reelTile).join('')}</ul>` : ''}`, ['/features/', 'All features'])}
${section('cards-band', 'Blog', `<ul class="cards">${ep.slice(0,6).map(postCard).join('')}</ul>`, ['/blog/', 'All show blogs'])}
<section class="band game-band"><a class="game-promo" href="/howbout20-0/" aria-label="Play HOWBOUT 20-0">
  <img src="/img/howbout20-logo.webp?v=official1" alt="HOWBOUT 20-0 official logo" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Draft 8 Cowboys. Chase 20-0.</strong><span>Simulate the season, faceoff with legendary playoff opponents and see if you can return this franchise to glory.</span><span class="btn">Start the draft</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/jerry-genie/" aria-label="Play Jerry Genie">
  <img src="/img/jerry-genie.webp" alt="Jerry Genie cartoon art" width="240" height="300" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Think of a Cowboy. Jerry Genie will guess him.</strong><span>Answer a few questions and see if Jerry Genie can name your player from 826 Cowboys starters going back to 1960, or try Deep Cut with all 1,300 Cowboys who ever played a game.</span><span class="btn">Play Jerry Genie</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/mike-irvin-punchout/" aria-label="Play Mike Irvin's Punchout">
  <img src="/img/mike-irvin-punchout.webp" alt="Coach Jimmy cartoon art" width="240" height="305" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Mike Irvin's Punchout. Fight thru historic Cowboys villains all the way to the final boss.</strong><span>Play as 88 against 13 Cowboys rivals with Coach Jimmy in your corner, then face Jerry Jones for the title.</span><span class="btn">Play Punchout</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/draftcaster/" aria-label="Play DraftCaster: The Ultimate NFL Draft Simulator">
  <img class="wide-art" src="/img/draftcaster-card.jpg" alt="DraftCaster: The Ultimate NFL Draft Simulator" width="1200" height="500" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">DraftCaster</span><strong>DraftCaster: The Ultimate NFL Draft Simulator. Be the GM.</strong><span>300 prospects, team needs, GM tendencies, trade offers with real chart math and historical comps, grades and shareable results.</span><span class="btn">Start DraftCaster</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/howbout-runner/" aria-label="Play HOWBOUT RUNNER">
  <img src="/img/howbout-runner.svg" alt="HOWBOUT RUNNER art" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Speed game</span><strong>HOWBOUT RUNNER. Dodge the NFC East.</strong><span>Jump ground tacklers, slide under divers, collect stars, and score a touchdown every 100 yards.</span><span class="btn">Kick off</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/howbout-word/" aria-label="Play HOWBOUT WORD">
  <img src="/img/howbout-word.svg" alt="HOWBOUT WORD letter tiles" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Daily game</span><strong>HOWBOUT WORD. One Cowboys word. Six guesses.</strong><span>A new 5-letter Cowboys word every day, with a category clue. Blue means right spot, gold means wrong spot. Keep your streak alive and share your grid.</span><span class="btn">Play today</span></span>
</a></section>
${section('listen-band','Listen to the podcast',`<p><a class="btn" href="${esc(site.podcast?.spotify||'#')}" target="_blank" rel="noopener">Spotify</a> <a class="btn ghost" href="${esc(site.podcast?.rss||'/feed.xml')}">RSS Feed</a></p>`)}
${section('wall-band', 'The Video Wall', `<ul class="wall" data-wall="episodes" data-limit="8">${videos.episodes.slice(1, 9).map(wallTile).join('')}</ul>`, ['/watch/', 'Every episode'])}
${reels.length ? section('reels-band', 'Show Highlights', `<ul class="reels">${reels.slice(0, 4).map(reelTile).join('')}</ul>`, ['/reels/', 'All show highlights']) : ''}
<section class="band shop-band"><div class="shop-promo"><p class="kicker">The Store</p><h2>Game day gear for the How Bout Wow crew.</h2><p>Original designs, printed to order.</p><a class="btn" href="/store/">Shop the drop</a></div></section>
${section('hosts-band', 'The Crew', `<ul class="hosts">${site.hosts.map(h => `<li><a href="/talent/#${h.slug}"><img src="${esc(h.photo)}" alt="${esc(h.name)}" loading="lazy" width="240" height="240"><strong>${esc(h.name)}</strong><span>${esc(h.line)}</span></a></li>`).join('')}</ul>`, ['/talent/', 'Meet them'])}
${site.sponsor ? `<section class="band sponsor"><p class="kicker">Brought to you by</p><p><strong>${esc(site.sponsor.name)}</strong>. ${esc(site.sponsor.line)} <a href="${esc(site.sponsor.url)}">${esc(site.sponsor.cta)}</a></p></section>` : ''}
${wallJson}` }));

write('watch/index.html', page({ title: 'Watch the Dallas Cowboys Podcast', path: '/watch/', desc: 'Watch every How Bout Wow episode on one wall, straight from the Dallas Cowboys podcast YouTube channel.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Watch How Bout Wow', url: ORIGIN + '/watch/', description: 'Every How Bout Wow Dallas Cowboys podcast episode.', isPartOf: { '@id': ORIGIN + '/#website' } }, body: `
<header class="page-head"><p class="kicker">The Video Wall</p><h1>Every episode. Fresh off YouTube.</h1><p>New uploads land here on their own. Every play counts as a view on the How Bout Wow channel.</p></header>
<section class="band"><ul class="wall big" data-wall="episodes" data-limit="24">${videos.episodes.slice(0, 24).map(wallTile).join('')}</ul></section>
<section class="band"><div class="band-head"><h2>Shorts</h2><a class="more" href="${esc(site.youtube.url)}/shorts" target="_blank" rel="noopener">On YouTube</a></div>
<ul class="wall shorts" data-wall="shorts" data-limit="12">${videos.shorts.slice(0, 12).map(wallTile).join('')}</ul></section>
${wallJson}` }));

const listPage = (path, title, kicker, intro, list, extra = {}) => write(path.slice(1) + 'index.html', page({ title, path, desc: extra.desc || intro, extraHead: extra.extraHead || '', og: '/img/hbw-og.png', schema: extra.schema, body: `
<header class="page-head"><p class="kicker">${kicker}</p><h1>${title}</h1><p>${esc(intro)}</p></header>
<section class="band"><ul class="cards"${extra.mix ? ` data-news-mix="${extra.mix}"` : ''}>${list.map(postCard).join('')}</ul></section>` }));
listPage('/news/', 'Dallas Cowboys News', 'Cowboys News Feed', 'Cowboys news stories and Newbair NFL Draft News Central stories, newest first.', news, { mix: 'list', extraHead: '<script src="/js/newbair-mix.js" defer></script>', desc: 'Daily Dallas Cowboys news and NFL Draft Central stories from How Bout Wow, newest first.', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Dallas Cowboys News', url: ORIGIN + '/news/', description: 'Daily Dallas Cowboys news from How Bout Wow.' } });
listPage('/features/', 'Cowboys Features', 'Long reads', 'The deep dives. Contracts, film, history and the moments in the making.', features, { desc: 'Long-read Dallas Cowboys features from How Bout Wow: contracts, film, history and the moments in the making.', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'How Bout Wow Features', url: ORIGIN + '/features/' } });
const blogBody = `<header class="page-head"><p class="kicker">Show blogs</p><h1>Blog</h1><p>Staff recaps from every How Bout Wow show, newest first. This blog is a recap of the recent episode of How Bout Wow, summarizing Gavin and Newbear viewpoints. Nothing here is credited to Newbear unless he personally wrote it.</p></header>
<section class="band"><ul class="cards">${ep.map(postCard).join('')}</ul></section>
${section('heads-band', 'Latest show blogs', `<ol class="heads">${ep.slice(0,12).map(h=>`<li><span class="tag">Episode</span><a href="/blog/${h.slug}/"><strong>${esc(h.title)}</strong></a><p>${esc(h.author)} · ${esc(fmtDate(h.date))}. This blog is a recap of the recent episode of How Bout Wow.</p></li>`).join('')}</ol>`)}`;
write('blog/index.html', page({ title: 'Show Blogs', path: '/blog/', desc: 'Staff recaps from every How Bout Wow Dallas Cowboys podcast episode, newest first.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'How Bout Wow Blog', url: ORIGIN + '/blog/' }, body: blogBody }));

for (const p of posts) {
  const idx = posts.indexOf(p);
  const more = posts.filter(x => x !== p && x.category === p.category).slice(0, 3);
  write(`blog/${p.slug}/index.html`, page({ title: p.title, path: `/blog/${p.slug}/`, desc: p.summary || p.title, og: postOg(p), ogType: 'article', ogAlt: p.title, schema: { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.summary || p.title, datePublished: p.published || p.date, author: { '@type': 'Person', name: p.author || 'How Bout Wow Staff' }, publisher: publisherLd, image: postOg(p), mainEntityOfPage: ORIGIN + `/blog/${p.slug}/`, url: ORIGIN + `/blog/${p.slug}/` }, body: `
<article class="post">
  <header><p class="kicker">${p.category === 'episode' ? 'Episode recap' : p.category === 'feature' ? 'Feature' : 'News'}</p><h1>${esc(p.title)}</h1>
  <p class="byline">${esc(p.author)} · ${esc(fmtDate(p.date))}</p></header>
  ${p.video ? player({ id: p.video, title: p.title }, { big: true }) : ''}
  <div class="prose">${embedTweetsInHtml(p.html)}${p.tweet ? tweetEmbed(p.tweet) : ''}${renderEmbeds(p.embeds)}</div>
  <p class="share"><a href="https://x.com/intent/post?url=${encodeURIComponent(site.url + '/blog/' + p.slug + '/')}&text=${encodeURIComponent(p.title)}" target="_blank" rel="noopener">Share on X</a>
  <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(site.url + '/blog/' + p.slug + '/')}" target="_blank" rel="noopener">Share on Facebook</a></p>
</article>
${more.length ? section('cards-band', 'Keep reading', `<ul class="cards">${more.map(postCard).join('')}</ul>`) : ''}` }));
  void idx;
}

// Legacy /headlines/ URL now shows the Blog, per Gavin Dec 16, 2026.
write('headlines/index.html', page({ title: 'Show Blogs', path: '/headlines/', canonical: ORIGIN + '/blog/', robots: 'noindex, follow', desc: 'Staff recaps from every How Bout Wow Dallas Cowboys podcast episode, newest first.', og: '/img/hbw-og.png', body: blogBody }));

write('reels/index.html', page({ title: 'Show Highlights', path: '/reels/', desc: 'The best moments from How Bout Wow Dallas Cowboys podcast episodes.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'How Bout Wow Show Highlights', url: ORIGIN + '/reels/' }, body: `
<header class="page-head"><p class="kicker">Clips</p><h1>Show Highlights</h1><p>The hottest takes from each episode. Tap to play the moment. Show highlights are staff selected clips, not shorts and not credited as host writing.</p></header>
<section class="band"><ul class="reels">${reels.map(reelTile).join('')}</ul></section>
<section class="band"><div class="band-head"><h2>Latest Shorts</h2></div><ul class="wall shorts" data-wall="shorts" data-limit="12">${videos.shorts.slice(0, 12).map(wallTile).join('')}</ul></section>
${wallJson}` }));

write('shorts/index.html', page({ title: 'Cowboys Podcast Shorts', path: '/shorts/', desc: 'How Bout Wow vertical Shorts from the Dallas Cowboys podcast.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'How Bout Wow Shorts', url: ORIGIN + '/shorts/' }, body: `
<header class="page-head"><p class="kicker">Vertical</p><h1>Shorts</h1><p>The 9:16 cuts from the show. Tap to play.</p></header>
<section class="band"><ul class="wall shorts" data-wall="shorts" data-limit="24">${videos.shorts.slice(0, 24).map(wallTile).join('')}</ul></section>
${wallJson}` }));

write('82-0-leaderboard/index.html', page({ title: '82-0 Leaderboard', path: '/82-0-leaderboard/', desc: 'HowBout 82-0 top 10 leaderboard for the How Bout Wow Cowboys games.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'WebPage', name: '82-0 Leaderboard', url: ORIGIN + '/82-0-leaderboard/', description: 'HowBout 82-0 top 10 leaderboard.' }, body: `
<header class="page-head"><p class="kicker">HowBout82-0</p><h1>82-0 Leaderboard</h1><p>Top 10 coming soon.</p></header>
<section class="band"><ol class="heads">${Array.from({length:10},(_,i)=>`<li><span class="tag">${i+1}</span><strong>Coming soon</strong></li>`).join('')}</ol></section>` }));

write('arcade/index.html', page({
  title: 'Cowboys Arcade Games',
  path: '/arcade/',
  desc: 'The How Bout Wow Arcade. Mike Irvin Punchout, HOWBOUT 20-0, Jerry Genie, DraftCaster NFL Draft Simulator, HOWBOUT RUNNER, and HOWBOUT WORD, all in one place.',
  og: '/img/hbw-og.png',
  schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'How Bout Wow Arcade', url: ORIGIN + '/arcade/', description: 'Free Dallas Cowboys fan games from How Bout Wow.' },
  body: `
<header class="page-head"><p class="kicker">How Bout Wow Arcade</p><h1>Pick your game.</h1><p>Six games, one tab. Fight thru the villains with Mike Irvin, draft a perfect season, stump Jerry Genie, run DraftCaster, run thru the NFC East, or keep your daily word streak alive.</p></header>
<section class="band game-band"><a class="game-promo" href="/mike-irvin-punchout/" aria-label="Play Mike Irvin's Punchout">
  <img src="/img/mike-irvin-punchout.webp" alt="Coach Jimmy cartoon art" width="240" height="305" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Mike Irvin's Punchout. Fight thru historic Cowboys villains all the way to the final boss.</strong><span>Play as 88 against 13 Cowboys rivals with Coach Jimmy in your corner, then face Jerry Jones for the title.</span><span class="btn">Play Punchout</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/howbout20-0/" aria-label="Play HOWBOUT 20-0">
  <img src="/img/howbout20-logo.webp?v=official1" alt="HOWBOUT 20-0 official logo" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Draft 8 Cowboys. Chase 20-0.</strong><span>Simulate the season, faceoff with legendary playoff opponents and see if you can return this franchise to glory.</span><span class="btn">Start the draft</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/jerry-genie/" aria-label="Play Jerry Genie">
  <img src="/img/jerry-genie.webp" alt="Jerry Genie cartoon art" width="240" height="300" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Play the game</span><strong>Think of a Cowboy. Jerry Genie will guess him.</strong><span>Answer a few questions and see if Jerry Genie can name your player from 826 Cowboys starters going back to 1960, or try Deep Cut with all 1,300 Cowboys who ever played a game.</span><span class="btn">Play Jerry Genie</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/draftcaster/" aria-label="Play DraftCaster: The Ultimate NFL Draft Simulator">
  <img class="wide-art" src="/img/draftcaster-card.jpg" alt="DraftCaster: The Ultimate NFL Draft Simulator" width="1200" height="500" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">DraftCaster</span><strong>DraftCaster: The Ultimate NFL Draft Simulator. Be the GM.</strong><span>300 prospects, team needs, GM tendencies, trade offers with real chart math and historical comps, grades and shareable results.</span><span class="btn">Start DraftCaster</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/howbout-runner/" aria-label="Play HOWBOUT RUNNER">
  <img src="/img/howbout-runner.svg" alt="HOWBOUT RUNNER art" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Speed game</span><strong>HOWBOUT RUNNER. Dodge the NFC East.</strong><span>Jump ground tacklers, slide under divers, collect stars, and score a touchdown every 100 yards.</span><span class="btn">Kick off</span></span>
</a></section>
<section class="band game-band"><a class="game-promo" href="/howbout-word/" aria-label="Play HOWBOUT WORD">
  <img src="/img/howbout-word.svg" alt="HOWBOUT WORD letter tiles" width="240" height="240" loading="lazy">
  <span class="game-promo-copy"><span class="kicker">Daily game</span><strong>HOWBOUT WORD. One Cowboys word. Six guesses.</strong><span>A new 5-letter Cowboys word every day, with a category clue. Blue means right spot, gold means wrong spot.</span><span class="btn">Play today</span></span>
</a></section>`,
}));

write('howbout20-0/index.html', page({
  title: 'HOWBOUT 20-0 Cowboys Roster Game',
  path: '/howbout20-0/',
  desc: 'HOWBOUT 20-0 is the free Cowboys-only roster game. Draft 8 slots, chase a perfect 20-0 season, and hit the weekly board.',
  bodyClass: 'howbout20',
  og: '/img/og/howbout20.png',
  ogAlt: 'HOWBOUT 20-0 Cowboys roster game',
  icon: '/img/howbout20-logo.png?v=official1',
  extraHead: '<link rel="stylesheet" href="/css/howbout20.css?v=8">',
  schema: videoGameLd({ name: 'HOWBOUT 20-0', description: 'Cowboys-only 20-0 roster game. Draft 8 slots and chase a perfect season.', path: '/howbout20-0/', genre: 'Sports simulation', image: '/img/og/howbout20.png' }),
  fine: `© ${new Date().getFullYear()} How Bout Wow. howbout20-0 is an unofficial fan game, not affiliated with the Dallas Cowboys or the NFL.`,
  body: `<h1 class="sr-only">HOWBOUT 20-0. Draft 8 Cowboys and chase a perfect season.</h1>
<p class="sr-only">HOWBOUT 20-0 is a free browser game from How Bout Wow. Draft a Cowboys-only roster across 8 slots, simulate the season, and try to finish 20-0.</p>
<div id="howbout20" class="game" data-cards="/data/howbout20/cards.json"><p class="meta">Loading the 1966 to 2025 card book...</p></div>
<script type="module" src="/js/howbout20.js?v=17"></script>`,
}));


const jerryGeniePage = (path, extra = {}) => write(path.slice(1) + 'index.html', page({
  title: 'Jerry Genie Cowboys Guessing Game',
  path,
  desc: 'Think of a Cowboys player and answer a few questions. The How Bout Wow Jerry Genie will try to guess him from franchise history.',
  bodyClass: 'jerry-genie',
  og: '/img/og/jerry-genie.png',
  ogAlt: 'Jerry Genie cartoon art',
  canonical: extra.canonical,
  robots: extra.robots,
  schema: extra.schema,
  fine: `© ${new Date().getFullYear()} How Bout Wow. Jerry Genie is an unofficial fan game with original cartoon art, not affiliated with or endorsed by Jerry Jones, the Dallas Cowboys or the NFL.`,
  body: `<header class="page-head"><p class="kicker">Jerry Genie</p><h1>Think of a Cowboy.</h1><p>Answer Jerry Genie and see if he can guess your player from 826 Cowboys starters going back to 1960, or try Deep Cut with every Cowboy who ever played a game.</p></header>
<section class="band"><iframe title="How Bout Wow Jerry Genie game" src="/player-genie/game.html" style="display:block;width:100%;max-width:640px;height:980px;margin:0 auto;border:0;border-radius:18px;background:#eef1f4" loading="lazy"></iframe></section>`,
}));
jerryGeniePage('/jerry-genie/', { schema: videoGameLd({ name: 'Jerry Genie', description: 'Think of a Cowboys player and answer a few questions. Jerry Genie will try to guess him.', path: '/jerry-genie/', genre: 'Trivia', image: '/img/og/jerry-genie.png' }) });
jerryGeniePage('/player-genie/', { canonical: ORIGIN + '/jerry-genie/', robots: 'noindex, follow' });

write('mike-irvin-punchout/index.html', page({
  title: "Mike Irvin's Punchout Cowboys Boxing Game",
  path: '/mike-irvin-punchout/',
  desc: "Play as 88 in Mike Irvin's Punchout. Fight thru historic Cowboys villains all the way to the final boss, with Coach Jimmy in your corner.",
  bodyClass: 'mike-irvin-punchout',
  og: '/img/og/punchout.png',
  ogAlt: "Mike Irvin's Punchout",
  schema: videoGameLd({ name: "Mike Irvin's Punchout", description: "Play as 88 in Mike Irvin's Punchout and fight thru historic Cowboys villains.", path: '/mike-irvin-punchout/', genre: 'Arcade boxing', image: '/img/og/punchout.png' }),
  extraHead: `<style>
body.mike-irvin-punchout{background:#070d1a;overscroll-behavior:none}
body.mike-irvin-punchout .top,body.mike-irvin-punchout .ribbon,body.mike-irvin-punchout .sky{display:none!important}
body.mike-irvin-punchout main{max-width:none;margin:0;padding:0}
.punchout-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.punchout-frame{display:block;width:100%;height:100vh;height:100svh;height:100dvh;border:0;background:#101b33}
.punchout-below{padding:14px 18px 22px;text-align:center;color:var(--muted);font-size:.92rem}
.punchout-below a{font-weight:700}
@media(max-width:699px){
html,body.mike-irvin-punchout{height:100%;height:100dvh;overflow:hidden}
body.mike-irvin-punchout footer.bottom,body.mike-irvin-punchout .skip,body.mike-irvin-punchout .punchout-below{display:none!important}
body.mike-irvin-punchout main{height:100dvh}
.punchout-frame{height:100%;height:100dvh}
}
@media(min-width:700px){.punchout-frame{max-width:600px;height:min(940px,100dvh);margin:0 auto}}
</style>`,
  fine: `© ${new Date().getFullYear()} How Bout Wow. Mike Irvin's Punchout is an unofficial fan game with original cartoon art, not affiliated with or endorsed by Michael Irvin, Jerry Jones, the Dallas Cowboys or the NFL.`,
  body: `<h1 class="punchout-sr sr-only">Mike Irvin's Punchout. Fight thru historic Cowboys villains all the way to the final boss.</h1>
<p class="punchout-sr sr-only">Play as 88 in this free browser boxing game from How Bout Wow. Coach Jimmy works your corner through a 14-fight Cowboys villain ladder.</p>
<iframe class="punchout-frame" title="How Bout Wow Mike Irvin's Punchout game" src="/mike-irvin-punchout/game.html" loading="eager"></iframe>
<div class="punchout-below"><a href="/">Back to How Bout Wow</a><p>13 rivals stand between 88 and the title fight. Coach Jimmy has your corner. Unofficial fan game, not affiliated with or endorsed by Michael Irvin, Jerry Jones, the Dallas Cowboys or the NFL.</p></div>`,
}));

write('howbout-word/index.html', page({
  title: 'HOWBOUT WORD Daily Cowboys Word Game',
  path: '/howbout-word/',
  desc: 'HOWBOUT WORD is the daily 5-letter Cowboys word game. Six guesses, a category clue, a streak to protect, and a share grid.',
  bodyClass: 'howbout-word',
  og: '/img/og/word.png',
  ogAlt: 'HOWBOUT WORD daily Cowboys word game',
  schema: videoGameLd({ name: 'HOWBOUT WORD', description: 'Daily 5-letter Cowboys word game. Six guesses and a category clue.', path: '/howbout-word/', genre: 'Word puzzle', image: '/img/og/word.png' }),
  extraHead: `<style>
body.howbout-word{background:#070d1a;overscroll-behavior:none}
body.howbout-word .top,body.howbout-word .ribbon,body.howbout-word .sky{display:none!important}
body.howbout-word main{max-width:none;margin:0;padding:0}
.word-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.word-frame{display:block;width:100%;height:100vh;height:100svh;height:100dvh;border:0;background:#0b1b38}
.word-below{padding:14px 18px 22px;text-align:center;color:var(--muted);font-size:.92rem}
.word-below a{font-weight:700}
@media(min-width:700px){.word-frame{max-width:560px;height:min(920px,100dvh);margin:0 auto}}
</style>`,
  fine: `© ${new Date().getFullYear()} How Bout Wow. HOWBOUT WORD is an unofficial fan game, not affiliated with or endorsed by the Dallas Cowboys or the NFL.`,
  body: `<h1 class="word-sr sr-only">HOWBOUT WORD. Guess the daily 5-letter Cowboys word in six tries.</h1>
<p class="word-sr sr-only">HOWBOUT WORD is a free daily browser game from How Bout Wow. One 5-letter Cowboys word, six guesses, and a category clue.</p>
<iframe class="word-frame" title="How Bout Wow HOWBOUT WORD daily game" src="/howbout-word/game.html" loading="eager"></iframe>
<div class="word-below"><a href="/">Back to How Bout Wow</a><p>One 5-letter Cowboys word a day, six guesses, and a category clue to get you started. Unofficial fan game, not affiliated with or endorsed by the Dallas Cowboys or the NFL.</p></div>`,
}));


write('howbout-runner/index.html', page({
  title: 'HOWBOUT RUNNER Cowboys Speed Game',
  path: '/howbout-runner/',
  desc: 'HOWBOUT RUNNER is the How Bout Wow speed game. Jump and slide past NFC East tacklers, collect stars, and score every 100 yards.',
  bodyClass: 'howbout-runner',
  og: '/img/og/runner.png',
  ogAlt: 'HOWBOUT RUNNER Cowboys speed game',
  schema: videoGameLd({ name: 'HOWBOUT RUNNER', description: 'Jump and slide past NFC East tacklers, collect stars, and score every 100 yards.', path: '/howbout-runner/', genre: 'Endless runner', image: '/img/og/runner.png' }),
  extraHead: `<style>
html,body.howbout-runner{height:100%;height:100dvh;overflow:hidden;background:#070d1a;overscroll-behavior:none}
body.howbout-runner .top,body.howbout-runner .ribbon,body.howbout-runner .sky,body.howbout-runner footer.bottom,body.howbout-runner .skip,body.howbout-runner .runner-below{display:none!important}
body.howbout-runner main{max-width:none;margin:0;padding:0;height:100dvh}
.runner-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.runner-frame{display:block;width:100%;height:100%;height:100dvh;border:0;background:#07142e}
.runner-below{padding:14px 18px 22px;text-align:center;color:var(--muted);font-size:.92rem}
.runner-below a{font-weight:700}
</style>`,
  fine: `© ${new Date().getFullYear()} How Bout Wow. HOWBOUT RUNNER is an unofficial fan game, not affiliated with or endorsed by the Dallas Cowboys or the NFL.`,
  body: `<h1 class="runner-sr sr-only">HOWBOUT RUNNER. Dodge NFC East tacklers and score every 100 yards.</h1>
<p class="runner-sr sr-only">HOWBOUT RUNNER is a free browser speed game from How Bout Wow. Jump ground tacklers, slide under divers, collect stars, and score a touchdown every 100 yards.</p>
<iframe class="runner-frame" title="How Bout Wow HOWBOUT RUNNER game" src="/howbout-runner/game.html" loading="eager"></iframe>
<div class="runner-below"><a href="/arcade/">Back to Arcade</a><p>Jump ground tacklers, slide under divers, collect stars, and score every 100 yards. Unofficial fan game, not affiliated with or endorsed by the Dallas Cowboys or the NFL.</p></div>`,
}));


const draftCasterPage = (path, extra = {}) => page({
  title: 'DraftCaster: The Ultimate NFL Draft Simulator',
  path,
  desc: 'DraftCaster is the free How Bout Wow NFL Draft simulator and consensus big board. 300 prospects, team needs, GM tendencies, real trade charts, historical comps, grades and shareable results.',
  bodyClass: 'mock-draft',
  og: '/img/og/draftcaster.png',
  ogAlt: 'DraftCaster: The Ultimate NFL Draft Simulator',
  canonical: extra.canonical,
  robots: extra.robots,
  schema: extra.schema,
  extraHead: `<style>.mock-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}body.mock-draft .ribbon,body.mock-draft footer.bottom,body.mock-draft .mock-below{display:none}body.mock-draft .top{padding:2px clamp(10px,2vw,20px)}body.mock-draft .top .brand img{width:44px;height:44px}body.mock-draft .top nav a{padding:4px 8px;font-size:.92rem}body.mock-draft main{max-width:none;margin:0;padding:0}.mock-frame{display:block;width:100%;max-width:100%;height:calc(100dvh + 315px);min-height:0;border:0;background:#071324}@media(max-width:900px){html,body.mock-draft{height:100dvh;min-height:0;overflow:hidden;display:flex;flex-direction:column}body.mock-draft .top{flex:none;padding:2px 8px}body.mock-draft .top .brand img{width:40px;height:40px}body.mock-draft .top nav a{padding:3px 6px;font-size:.82rem}body.mock-draft main{flex:1;min-height:0;height:auto}.mock-frame{width:100%;height:100%;min-height:0}}@media(max-width:768px){html,body.mock-draft{height:100dvh;min-height:0;overflow:hidden;display:flex;flex-direction:column}body.mock-draft .top{flex:none;padding:2px 8px}body.mock-draft .top .brand img{width:40px;height:40px}body.mock-draft main{flex:1;min-height:0;height:auto}.mock-frame{width:100%;height:100%;min-height:0}}</style><script>addEventListener('message',function(e){if(e.origin!==location.origin||!e.data)return;var f=document.querySelector('.mock-frame');if(!f)return;if(e.data.type==='draftcaster-scroll-to'){var y=+e.data.offset;if(y>=0&&y<6000){var top=f.getBoundingClientRect().top+scrollY;scrollTo({top:top+y,behavior:'smooth'});}return;}if(e.data.type!=='draftcaster-workspace-offset')return;var off=+e.data.offset;if(off>0&&off<1200&&innerWidth>900){f.dataset.dcOffset=off;f.style.height=(off+innerHeight)+'px';}});addEventListener('resize',function(){var f=document.querySelector('.mock-frame');if(f&&innerWidth>900&&f.dataset.dcOffset)f.style.height=(+f.dataset.dcOffset+innerHeight)+'px';});(function(){function apply(){var f=document.querySelector('.mock-frame');if(!f)return;var h=location.hash||'';var base='/mock-draft/game.html';var next=base+h;if(f.getAttribute('src')!==next)f.src=next;}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();addEventListener('hashchange',apply);})();</script>`,
  fine: `© ${new Date().getFullYear()} How Bout Wow. DraftCaster is an unofficial fan tool, not affiliated with or endorsed by the Dallas Cowboys or the NFL.`,
  body: `<h1 class="mock-sr sr-only">DraftCaster: The Ultimate NFL Draft Simulator</h1>
<p class="mock-sr sr-only">DraftCaster is a free web app from How Bout Wow. Run a full NFL mock draft with 300 prospects, team needs, GM tendencies, trade offers, grades, and a consensus big board.</p>
<iframe class="mock-frame" title="DraftCaster: The Ultimate NFL Draft Simulator" src="/mock-draft/game.html" loading="eager"></iframe><div class="mock-below"><a href="/arcade/">Back to Arcade</a><p>DraftCaster projected 2027 order and compensatory picks are projections. Unofficial fan tool.</p></div>`,
});
write('draftcaster/index.html', draftCasterPage('/draftcaster/', { schema: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'DraftCaster: The Ultimate NFL Draft Simulator', url: ORIGIN + '/draftcaster/', description: 'Free NFL Draft simulator and consensus big board from How Bout Wow.', applicationCategory: 'GameApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: freeOffer, publisher: publisherLd, image: ORIGIN + '/img/og/draftcaster.png', isAccessibleForFree: true } }));
write('mock-draft/index.html', draftCasterPage('/mock-draft/', { canonical: ORIGIN + '/draftcaster/', robots: 'noindex, follow' }));

write('talent/index.html', page({ title: 'Talent', path: '/talent/', desc: 'Meet How Bout Wow hosts Gavin Dawson and Newbear Lesniewski, the voices of the Dallas Cowboys podcast.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'How Bout Wow Talent', url: ORIGIN + '/talent/' }, body: `
<header class="page-head"><p class="kicker">The Crew</p><h1>Talent</h1></header>
<section class="band">${site.hosts.map(h => `<article class="bio" id="${h.slug}"><img src="${esc(h.photo)}" alt="${esc(h.name)}" loading="lazy" width="320" height="320">
<div><h2>${esc(h.name)}</h2><p class="line">${esc(h.line)}</p><p>${esc(h.bio)}</p>
<ul class="socials">${h.links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a></li>`).join('')}</ul></div></article>`).join('')}</section>` }));

write('about/index.html', page({ title: 'About How Bout Wow', path: '/about/', desc: 'How Bout Wow is the Dallas Cowboys podcast from Gavin Dawson and Newbear Lesniewski. Their era was an aura. We are here to talk about how they get it back.', og: '/img/hbw-og.png', schema: { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About How Bout Wow', url: ORIGIN + '/about/', description: site.about.paragraphs[0] }, body: `
<section class="about"><img src="${esc(site.hero_image)}" alt="Emmitt Smith, Troy Aikman and Michael Irvin" loading="eager">
<div><p class="kicker">About</p><h1>${esc(site.about.title)}</h1>${site.about.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
<p><a class="btn" href="/talent/">Meet the crew</a></p></div></section>` }));


// ---------- HowBoutHoward ----------
// Art slots for Howard's page. Drop Muse's animated art into public/howbouthoward/art/ using these names
// (any of .mp4, .webm, .gif, .webp, .png, .jpg). A slot with no file shows a plain placeholder.
const HOWARD_ART = [
  ['hero', 'Howard Boutwow in the broadcast booth'],
  ['scene-1', 'Scene one'],
  ['scene-2', 'Scene two'],
  ['scene-3', 'Scene three'],
];
const howardArt = (name, label) => {
  const ext = ['mp4', 'webm', 'gif', 'webp', 'png', 'jpg'].find(e => existsSync(join(OUT, `howbouthoward/art/${name}.${e}`)));
  if (!ext) return `<div class="howard-slot howard-ph" role="img" aria-label="${esc(label)}, art coming soon"><span>${esc(label)}</span></div>`;
  const src = `/howbouthoward/art/${name}.${ext}`;
  return /^(mp4|webm)$/.test(ext)
    ? `<video class="howard-slot" src="${src}" autoplay muted loop playsinline aria-label="${esc(label)}"></video>`
    : `<img class="howard-slot" src="${src}" alt="${esc(label)}">`;
};
write('howbouthoward/index.html', page({ title: 'Howard Boutwow', path: '/howbouthoward/', bodyClass: 'howard', voice: 'page',
  desc: 'Talk Cowboys out loud with Howard Boutwow, Site Host And News Reporter for How Bout Wow.', og: '/img/og/howard.png', ogAlt: 'Howard Boutwow in the broadcast booth', schema: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Howard Boutwow', url: ORIGIN + '/howbouthoward/', description: 'Talk Cowboys out loud with Howard Boutwow.' }, body: `
<header class="page-head"><p class="kicker">Site Host And News Reporter</p><h1>Talk Cowboys with Howard Boutwow.</h1>
<p>Tap <strong>Talk to Howard Boutwow</strong> and ask him anything. Rather type? Use the box under the button.</p></header>
<section class="band howard-stage">${howardArt(...HOWARD_ART[0])}${howardPanel('hp-page-input', true)}</section>
<p class="band fine">Got a take so hot it has to reach the show? For $100, Howard Boutwow will pass your message to Gavin and Newbear within 3 business days. No guarantee it is read on air or answered. Say it how you want to say it: abusive or profane messages are fine and will be passed on as paid. Only truly illegal or threatening content may be handled for safety or legal reasons if required. <a href="https://buy.stripe.com/dRm3cv9BN3QT6tS2L714400" target="_blank" rel="noopener">Howard Boutwow Message Pass, $100</a></p>
<p class="band fine">Howard Boutwow is an AI voice, not a real person. How Bout Wow is an independent fan show, not affiliated with the Dallas Cowboys or the NFL.</p>` }));

write('404.html', page({ title: 'Not found', path: '/404', robots: 'noindex, follow', desc: 'That How Bout Wow page fumbled. Head back to the Dallas Cowboys podcast home page.', og: '/img/hbw-og.png', body: `<header class="page-head"><p class="kicker">Flag on the play</p><h1>That page fumbled.</h1><p><a class="btn" href="/">Back to the 50</a> <a class="btn ghost" href="/watch/">Watch the wall</a></p></header>` }));

// ---------- feeds and data ----------
mkdirSync(join(OUT, 'data'), { recursive: true });
mkdirSync(join(OUT, 'data', 'howbout20'), { recursive: true });
writeFileSync(join(OUT, 'data', 'howbout20', 'cards.json'), readFileSync(join(root, 'data', 'howbout20', 'cards.json')));
writeFileSync(join(OUT, 'data/videos.json'), JSON.stringify({ ...videos, built: new Date().toISOString() }));
// Live brief for the voice agent: the newest headlines, posts and episodes in one small file.
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/\s+/g, ' ').trim();
writeFileSync(join(OUT, 'data/wow-brief.json'), JSON.stringify({
  built: new Date().toISOString(),
  note: 'How Bout Wow site feed. Newest first. Headlines are from the most recent headlines day.',
  headlines_date: headlineDays[0]?.date || null,
  headlines: headlines.slice(0, 8).map(h => ({ title: h.title, blurb: h.blurb || '', tag: h.tag || '' })),
  posts: posts.slice(0, 10).map((p, i) => ({
    title: p.title, date: p.date, author: p.author || '', summary: p.summary || '', url: `${site.url}/blog/${p.slug}/`,
    ...(i < 6 ? { gist: plain(p.html).slice(0, 1500) } : {}),
  })),
  episodes: videos.episodes.slice(0, 8).map(v => ({ title: v.title, published: v.published || '', url: `https://www.youtube.com/watch?v=${v.id}` })),
}));
const rfc = d => new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toUTCString();
writeFileSync(join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>How Bout Wow</title><link>${site.url}</link><description>${esc(site.tagline)}</description>
${posts.slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${site.url}/blog/${p.slug}/</link><guid>${site.url}/blog/${p.slug}/</guid><pubDate>${rfc(String(p.published || p.date))}</pubDate><description>${esc(p.summary || '')}</description></item>`).join('\n')}
</channel></rss>`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /api/
Disallow: /store/api/
Disallow: /store/admin/
Disallow: /store/buy/
Disallow: /store/ship/
Disallow: /store/unsubscribe
Disallow: /store/cart/
Disallow: /store/confirmation/

Sitemap: ${ORIGIN}/sitemap.xml
`);
const catalog = existsSync(join(root, 'store', 'catalog.json')) ? JSON.parse(readFileSync(join(root, 'store', 'catalog.json'), 'utf8')) : { products: [] };
const productUrls = (catalog.products || []).filter(p => p.id && !p.hidden).map(p => ({ loc: `/store/product/${p.id}/`, lastmod: newestDay, changefreq: 'weekly', priority: '0.6' }));
const pages = [
  { loc: '/', lastmod: newestDay, changefreq: 'daily', priority: '1.0' },
  { loc: '/watch/', lastmod: newestDay, changefreq: 'daily', priority: '0.9' },
  { loc: '/news/', lastmod: newestDay, changefreq: 'daily', priority: '0.9' },
  { loc: '/blog/', lastmod: newestDay, changefreq: 'daily', priority: '0.8' },
  { loc: '/features/', lastmod: newestDay, changefreq: 'weekly', priority: '0.7' },
  { loc: '/reels/', lastmod: newestDay, changefreq: 'daily', priority: '0.7' },
  { loc: '/shorts/', lastmod: newestDay, changefreq: 'daily', priority: '0.7' },
  { loc: '/arcade/', lastmod: newestDay, changefreq: 'weekly', priority: '0.8' },
  { loc: '/draftcaster/', lastmod: newestDay, changefreq: 'weekly', priority: '0.9' },
  { loc: '/mike-irvin-punchout/', lastmod: newestDay, changefreq: 'weekly', priority: '0.8' },
  { loc: '/howbout-runner/', lastmod: newestDay, changefreq: 'weekly', priority: '0.8' },
  { loc: '/howbout20-0/', lastmod: newestDay, changefreq: 'weekly', priority: '0.8' },
  { loc: '/howbout-word/', lastmod: newestDay, changefreq: 'daily', priority: '0.8' },
  { loc: '/jerry-genie/', lastmod: newestDay, changefreq: 'weekly', priority: '0.7' },
  { loc: '/store/', lastmod: newestDay, changefreq: 'weekly', priority: '0.8' },
  { loc: '/howbouthoward/', lastmod: newestDay, changefreq: 'monthly', priority: '0.6' },
  { loc: '/talent/', lastmod: newestDay, changefreq: 'monthly', priority: '0.5' },
  { loc: '/about/', lastmod: newestDay, changefreq: 'monthly', priority: '0.5' },
  { loc: '/82-0-leaderboard/', lastmod: newestDay, changefreq: 'weekly', priority: '0.4' },
  ...posts.map(p => ({ loc: `/blog/${p.slug}/`, lastmod: isoDay(p.published || p.date), changefreq: 'weekly', priority: p.category === 'news' ? '0.7' : '0.6' })),
  ...productUrls,
];
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(u => `  <url><loc>${ORIGIN}${u.loc}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`);

console.log(`Built ${posts.length} posts, ${headlines.length} headlines today, ${reels.length} reels, ${videos.episodes.length} episodes (${videos.source}).`);
