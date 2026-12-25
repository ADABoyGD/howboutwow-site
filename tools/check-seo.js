#!/usr/bin/env node
// SEO verification for the built How Bout Wow site. npm run build && node tools/check-seo.js
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(root, 'public');
const ORIGIN = 'https://howboutwow.com';
const errors = [];
const fail = m => errors.push(m);

const robotsPath = join(PUB, 'robots.txt');
const sitemapPath = join(PUB, 'sitemap.xml');
if (!existsSync(robotsPath)) fail('public/robots.txt is missing');
if (!existsSync(sitemapPath)) fail('public/sitemap.xml is missing');

const robots = existsSync(robotsPath) ? readFileSync(robotsPath, 'utf8') : '';
if (robots) {
  if (!/User-agent:\s*\*/i.test(robots)) fail('robots.txt missing User-agent: *');
  if (!/Allow:\s*\//i.test(robots)) fail('robots.txt missing Allow: /');
  if (!/Disallow:\s*\/api\//i.test(robots)) fail('robots.txt missing Disallow: /api/');
  if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) fail('robots.txt missing Sitemap line for https://howboutwow.com/sitemap.xml');
}

const sitemap = existsSync(sitemapPath) ? readFileSync(sitemapPath, 'utf8') : '';
if (sitemap) {
  if (!sitemap.startsWith('<?xml')) fail('sitemap.xml is not XML');
  if (!sitemap.includes('<urlset')) fail('sitemap.xml missing urlset');
  if (sitemap.includes('www.howboutwow.com')) fail('sitemap.xml still uses www.howboutwow.com');
  if (/game\.html/.test(sitemap)) fail('sitemap.xml includes a raw game.html iframe target');
  if (/\/api\//.test(sitemap)) fail('sitemap.xml includes /api/');
  if (/\/draftcaster\/?/.test(sitemap) || /\/mock-draft\/?/.test(sitemap)) fail('sitemap.xml still lists a DraftCaster route hosted on howboutwow.com');
}

const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (sitemap && !locs.length) fail('sitemap.xml has no loc entries');
for (const loc of locs) {
  if (!loc.startsWith(ORIGIN + '/')) fail(`sitemap loc is not on ${ORIGIN}: ${loc}`);
  if (!/<lastmod>/.test(sitemap) || !/<changefreq>/.test(sitemap) || !/<priority>/.test(sitemap)) {
    fail('sitemap.xml missing lastmod, changefreq, or priority');
    break;
  }
  const path = loc.slice(ORIGIN.length);
  if (path.startsWith('/store/product/')) {
    const id = path.replace(/^\/store\/product\//, '').replace(/\/$/, '');
    const catalog = JSON.parse(readFileSync(join(root, 'store', 'catalog.json'), 'utf8'));
    if (!catalog.products.some(p => p.id === id)) fail(`sitemap product ${id} is not in store/catalog.json`);
    continue;
  }
  const file = path === '/' ? join(PUB, 'index.html') : join(PUB, path.replace(/\/$/, ''), 'index.html');
  if (!existsSync(file)) fail(`sitemap URL has no built HTML page: ${loc} -> ${file}`);
}

const requiredHome = ['/', '/watch/', '/news/', '/blog/', '/arcade/', '/mike-irvin-punchout/', '/howbout-runner/', '/howbout20-0/', '/store/', '/howbout-word/', '/jerry-genie/'];
for (const p of requiredHome) {
  if (!locs.includes(ORIGIN + p) && !(p === '/' && locs.includes(ORIGIN + '/'))) fail(`sitemap missing ${p}`);
}

const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const draftcasterRedirects = [
  '/draftcaster',
  '/draftcaster/',
  '/draftcaster/:path*',
  '/mock-draft',
  '/mock-draft/',
  '/mock-draft/index.html',
  '/mock-draft/game.html',
];
for (const source of draftcasterRedirects) {
  const hit = (vercel.redirects || []).find(r => r.source === source);
  if (!hit) fail(`vercel.json missing 301 redirect for ${source}`);
  else {
    if (hit.destination !== 'https://nfldraftcaster.com/?from=howboutwow') fail(`vercel.json ${source} does not 301 to https://nfldraftcaster.com/?from=howboutwow`);
    if (hit.statusCode !== 301 && hit.permanent !== true) fail(`vercel.json ${source} is not a permanent redirect`);
  }
}

const draftcasterLinkRe = /<a\b[^>]*href="https:\/\/nfldraftcaster\.com\/[^"]*"[^>]*>/g;
const assertDraftcasterLinks = (file, html) => {
  const rel = file.slice(PUB.length) || file;
  if (/href="\/draftcaster\/?"/.test(html) || /href="\/mock-draft\/?"/.test(html)) fail(`${rel} still links to a howboutwow.com DraftCaster route`);
  const links = html.match(draftcasterLinkRe) || [];
  if ((rel === '/index.html' || rel === '/arcade/index.html') && !links.length) fail(`${rel} missing DraftCaster link to https://nfldraftcaster.com/?from=howboutwow`);
  if (rel === '/index.html') {
    if (!/<nav id="nav">[\s\S]*href="https:\/\/nfldraftcaster\.com\/\?from=howboutwow"[^>]*>DraftCaster<\/a>/.test(html)) fail('/index.html nav missing a top-level DraftCaster slot');
    if (!/class="feed-tab feed-tab-link"[^>]*href="https:\/\/nfldraftcaster\.com\/\?from=howboutwow"/.test(html) && !/href="https:\/\/nfldraftcaster\.com\/\?from=howboutwow"[^>]*class="feed-tab feed-tab-link"/.test(html)) fail('/index.html homepage tabs missing DraftCaster');
  }
  if (rel === '/arcade/index.html') {
    const main = (html.match(/<main[\s\S]*<\/main>/) || [''])[0];
    if (/nfldraftcaster\.com/.test(main) || /DraftCaster/.test(main)) fail('/arcade/index.html still lists DraftCaster inside Arcade');
  }
  for (const tag of links) {
    const href = (tag.match(/\bhref="([^"]+)"/) || [])[1] || '';
    if (!/[?&]from=howboutwow(?:&|#|$)/.test(href)) fail(`${rel} DraftCaster link missing ?from=howboutwow: ${tag}`);
    if (!/\btarget="_blank"/.test(tag)) fail(`${rel} DraftCaster link missing target="_blank": ${tag}`);
    if (!/\brel="noopener"/.test(tag)) fail(`${rel} DraftCaster link missing rel="noopener": ${tag}`);
    if (/\bnoreferrer\b/.test(tag)) fail(`${rel} DraftCaster link must not use noreferrer: ${tag}`);
  }
};

const newbairMixPath = join(PUB, 'js', 'newbair-mix.js');
if (!existsSync(newbairMixPath)) fail('public/js/newbair-mix.js is missing');
else {
  const mix = readFileSync(newbairMixPath, 'utf8');
  if (!mix.includes('https://nfldraftcaster.com/?from=howboutwow#news/')) fail('public/js/newbair-mix.js DraftCaster story links missing ?from=howboutwow');
  if (/https:\/\/nfldraftcaster\.com\/#news\//.test(mix)) fail('public/js/newbair-mix.js still links to nfldraftcaster.com without ?from=howboutwow');
  if (!/target="_blank" rel="noopener"/.test(mix)) fail('public/js/newbair-mix.js DraftCaster links missing target="_blank" rel="noopener"');
  if (/\bnoreferrer\b/.test(mix)) fail('public/js/newbair-mix.js DraftCaster links must not use noreferrer');
}

const walk = dir => readdirSync(dir).flatMap(name => {
  const f = join(dir, name);
  return statSync(f).isDirectory() ? walk(f) : [f];
});

const htmlFiles = walk(PUB).filter(f => f.endsWith('.html'));
const iframeTargets = new Set([
  join(PUB, 'mike-irvin-punchout/game.html'),
  join(PUB, 'howbout-runner/game.html'),
  join(PUB, 'howbout-word/game.html'),
  join(PUB, 'player-genie/game.html'),
]);

const attr = (html, re) => {
  const m = html.match(re);
  return m ? m[1] : '';
};

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const rel = file.slice(PUB.length) || file;
  if (iframeTargets.has(file)) {
    if (!/name="robots" content="noindex, follow"/.test(html)) fail(`${rel} iframe target missing noindex, follow`);
    continue;
  }
  if (file.includes(`${join(PUB, 'mock-draft')}/`) || file.includes('\\mock-draft\\')) continue;
  assertDraftcasterLinks(file, html);
  if (file.endsWith('/store/admin/index.html')) {
    if (!/noindex/.test(html)) fail(`${rel} admin page missing noindex`);
    continue;
  }

  const title = attr(html, /<title>([^<]+)<\/title>/i);
  const desc = attr(html, /<meta name="description" content="([^"]*)"/i);
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/i);
  const ogTitle = attr(html, /<meta property="og:title" content="([^"]*)"/i);
  const ogDesc = attr(html, /<meta property="og:description" content="([^"]*)"/i);
  const ogImage = attr(html, /<meta property="og:image" content="([^"]*)"/i);
  const twCard = attr(html, /<meta name="twitter:card" content="([^"]*)"/i);
  const robotsMeta = attr(html, /<meta name="robots" content="([^"]*)"/i);
  if (!title) fail(`${rel} missing <title>`);
  if (!desc) fail(`${rel} missing meta description`);
  if (!canonical) fail(`${rel} missing canonical`);
  if (canonical && !canonical.startsWith(ORIGIN)) fail(`${rel} canonical is not ${ORIGIN}: ${canonical}`);
  if (canonical && canonical.includes('www.howboutwow.com')) fail(`${rel} canonical still uses www`);
  if (!ogTitle) fail(`${rel} missing og:title`);
  if (!ogDesc) fail(`${rel} missing og:description`);
  if (title && ogTitle && ogTitle !== title) fail(`${rel} og:title does not match <title>`);
  if (desc && ogDesc && ogDesc !== desc) fail(`${rel} og:description does not match meta description`);
  if (!ogImage) fail(`${rel} missing og:image`);
  if (twCard !== 'summary_large_image') fail(`${rel} twitter:card must be summary_large_image`);
  if (!/<h1[\s>]/i.test(html)) fail(`${rel} missing <h1>`);
  if (!/property="og:type"/.test(html)) fail(`${rel} missing og:type`);
  if (!/property="og:site_name"/.test(html)) fail(`${rel} missing og:site_name`);
  if (!/property="og:url"/.test(html)) fail(`${rel} missing og:url`);
  if (!/property="og:image:alt"/.test(html)) fail(`${rel} missing og:image:alt`);
  if (!/name="twitter:title"/.test(html)) fail(`${rel} missing twitter:title`);
  if (!/name="twitter:description"/.test(html)) fail(`${rel} missing twitter:description`);
  if (!/name="twitter:image"/.test(html)) fail(`${rel} missing twitter:image`);

  if (ogImage) {
    if (/\.svg(\?|$)/i.test(ogImage)) fail(`${rel} og:image uses SVG: ${ogImage}`);
    if (ogImage.startsWith(ORIGIN + '/')) {
      const imgPath = join(PUB, ogImage.slice((ORIGIN + '/').length).split('?')[0]);
      if (!existsSync(imgPath)) fail(`${rel} og:image file missing: ${ogImage}`);
    } else if (ogImage.startsWith('/')) {
      if (!existsSync(join(PUB, ogImage.slice(1).split('?')[0]))) fail(`${rel} og:image file missing: ${ogImage}`);
    } else {
      fail(`${rel} og:image is not a local howboutwow.com asset: ${ogImage}`);
    }
  }

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const indexable = !/noindex/.test(robotsMeta || '');
  if (indexable && !blocks.length) fail(`${rel} missing JSON-LD`);
  for (const b of blocks) {
    try { JSON.parse(b[1]); } catch (e) { fail(`${rel} JSON-LD parse failed: ${e.message}`); }
  }
}

const warnings = [];
const warn = m => warnings.push(m);
const postsDir = join(root, 'content', 'posts');
const postFiles = existsSync(postsDir) ? readdirSync(postsDir).filter(f => f.endsWith('.md')) : [];
const frontmatterValue = (block, key) => {
  const line = block.split('\n').find(l => l.startsWith(key + ':'));
  if (!line) return '';
  let v = line.slice(key.length + 1).trim();
  try { v = JSON.parse(v); } catch { v = v.replace(/^["']|["']$/g, ''); }
  return String(v ?? '').trim();
};

for (const name of postFiles) {
  const text = readFileSync(join(postsDir, name), 'utf8');
  const fm = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) {
    fail(`content/posts/${name} missing frontmatter`);
    continue;
  }
  const draft = frontmatterValue(fm[1], 'draft');
  if (draft === 'true') continue;
  const postTitle = frontmatterValue(fm[1], 'title');
  const summary = frontmatterValue(fm[1], 'summary');
  if (!postTitle) fail(`content/posts/${name} missing title`);
  if (!summary) fail(`content/posts/${name} missing summary (used as meta description)`);
  const fullTitle = postTitle ? `${postTitle} | How Bout Wow` : '';
  if (fullTitle && fullTitle.length > 60) warn(`content/posts/${name} <title> is ${fullTitle.length} chars (aim for about 60): ${fullTitle}`);
  if (summary && (summary.length < 120 || summary.length > 155)) warn(`content/posts/${name} summary is ${summary.length} chars (aim for 120 to 155)`);
}

for (const file of htmlFiles) {
  if (iframeTargets.has(file)) continue;
  if (file.includes(`${join(PUB, 'mock-draft')}/`) || file.includes('\\mock-draft\\')) continue;
  if (file.endsWith('/store/admin/index.html')) continue;
  const html = readFileSync(file, 'utf8');
  const rel = file.slice(PUB.length) || file;
  const robotsMeta = attr(html, /<meta name="robots" content="([^"]*)"/i);
  if (/noindex/.test(robotsMeta || '')) continue;
  const title = attr(html, /<title>([^<]+)<\/title>/i);
  const desc = attr(html, /<meta name="description" content="([^"]*)"/i);
  if (rel.startsWith('/blog/') && rel !== '/blog/index.html') continue;
  if (title && title.length > 60) warn(`${rel} <title> is ${title.length} chars (aim for about 60)`);
  if (desc && (desc.length < 120 || desc.length > 155)) {
    warn(`${rel} meta description is ${desc.length} chars (aim for 120 to 155)`);
  }
}

if (warnings.length) {
  console.log(`warn  seo: ${warnings.length} title or description length note(s). New posts should follow the SEO mission in AGENTS.md.`);
  for (const w of warnings.slice(0, 3)) console.log('WARN seo:', w);
  if (warnings.length > 3) console.log(`WARN seo: ${warnings.length - 3} more length note(s) omitted`);
}

if (errors.length) {
  for (const e of errors) console.log('ERROR seo:', e);
  console.log(`\n${errors.length} SEO error(s)`);
  process.exit(1);
}
console.log(`ok    seo: robots.txt, sitemap.xml (${locs.length} URLs), ${htmlFiles.length} HTML files`);
