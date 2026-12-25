#!/usr/bin/env node
// Headless Chrome sanity check for homepage, Arcade, Punchout, and Runner.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.xml': 'application/xml' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let path = url.pathname || '/';
  let file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (path.endsWith('/')) file = join(file, 'index.html');
  try {
    const buf = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(buf);
  } catch {
    try {
      const buf = await readFile(join(file, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html' }).end(buf);
    } catch { res.writeHead(404).end('Not found'); }
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const origin = `http://127.0.0.1:${port}`;
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/local/bin/google-chrome'].find(p => existsSync(p));
if (!chromePath) {
  console.error('Chrome not found');
  process.exit(1);
}

const debugPort = 9223 + Math.floor(Math.random() * 200);
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  `--remote-debugging-port=${debugPort}`,
  '--user-data-dir=/tmp/hbw-seo-chrome',
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitForCdp() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
      if (res.ok) return res.json();
    } catch {}
    await sleep(150);
  }
  throw new Error('Chrome DevTools did not start');
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) events.push(msg);
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  return {
    ready,
    events,
    send(method, params = {}) {
      const thisId = ++id;
      ws.send(JSON.stringify({ id: thisId, method, params }));
      return new Promise((resolve, reject) => pending.set(thisId, { resolve, reject }));
    },
    close() { ws.close(); },
  };
}

const errors = [];
const pages = [
  { path: '/', locked: false, draftcaster: true },
  { path: '/arcade/', locked: false, draftcaster: true },
  { path: '/mike-irvin-punchout/', locked: true },
  { path: '/howbout-runner/', locked: true },
];

try {
  const version = await waitForCdp();
  const browser = cdp(version.webSocketDebuggerUrl);
  await browser.ready;
  for (const spec of pages) {
    const target = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(origin + spec.path)}`, { method: 'PUT' }).then(r => r.json());
    const page = cdp(target.webSocketDebuggerUrl);
    await page.ready;
    await page.send('Runtime.enable');
    await page.send('Page.enable');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await page.send('Page.navigate', { url: origin + spec.path });
    await sleep(1800);
    const evalResult = await page.send('Runtime.evaluate', {
      expression: `({
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        title: document.title,
        h1: document.querySelectorAll('h1').length,
        draftcaster: [...document.querySelectorAll('a[href*="nfldraftcaster.com"], a[href*="draftcaster"], a[href*="mock-draft"]')].map(a => ({
          href: a.getAttribute('href'),
          target: a.getAttribute('target'),
          rel: a.getAttribute('rel')
        })),
        arcadeHasDraftcaster: /DraftCaster|nfldraftcaster\\.com/.test(document.querySelector('main')?.innerHTML || ''),
        homeNavDraftcaster: !!document.querySelector('#nav a[href="https://nfldraftcaster.com/?from=howboutwow"]'),
        homeTabDraftcaster: !!document.querySelector('.feed-tab-link[href="https://nfldraftcaster.com/?from=howboutwow"]')
      })`,
      returnByValue: true,
    });
    const metrics = evalResult.result.value;
    const cons = page.events
      .filter(e => e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
      .map(e => (e.params.args || []).map(a => a.value || a.description || '').join(' '))
      .concat(page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => {
        const d = e.params.exceptionDetails || {};
        return [d.text, d.exception?.description, d.url, d.lineNumber].filter(Boolean).join(' ');
      }));
    const noisy = cons.filter(t => t && !/favicon|gtag|youtube|twitter|Failed to load resource|net::ERR/i.test(t));
    if (noisy.length) errors.push(`${spec.path} console errors: ${noisy.join(' | ')}`);
    if (!metrics.title) errors.push(`${spec.path} missing title`);
    if (!metrics.h1) errors.push(`${spec.path} missing h1`);
    if (spec.locked && metrics.scrollHeight > metrics.innerHeight + 1) {
      errors.push(`${spec.path} locked view scrolled: scrollHeight ${metrics.scrollHeight} > innerHeight ${metrics.innerHeight}`);
    }
    if (spec.draftcaster) {
      const links = metrics.draftcaster || [];
      if (!links.length) errors.push(`${spec.path} missing DraftCaster links`);
      for (const link of links) {
        if (!/^https:\/\/nfldraftcaster\.com\//.test(link.href || '')) {
          errors.push(`${spec.path} DraftCaster link is not https://nfldraftcaster.com/: ${link.href}`);
        }
        if (!/[?&]from=howboutwow(?:&|#|$)/.test(link.href || '')) {
          errors.push(`${spec.path} DraftCaster link missing ?from=howboutwow: ${link.href}`);
        }
        if (link.target !== '_blank') errors.push(`${spec.path} DraftCaster link missing target="_blank": ${link.href}`);
        if (link.rel !== 'noopener') errors.push(`${spec.path} DraftCaster link missing rel="noopener": ${link.href}`);
        if (/\bnoreferrer\b/.test(link.rel || '')) errors.push(`${spec.path} DraftCaster link must not use noreferrer: ${link.href}`);
      }
    }
    if (spec.path === '/arcade/' && metrics.arcadeHasDraftcaster) errors.push('/arcade/ still lists DraftCaster inside Arcade');
    if (spec.path === '/') {
      if (!metrics.homeNavDraftcaster) errors.push('/ missing top-level DraftCaster nav slot');
      if (!metrics.homeTabDraftcaster) errors.push('/ missing DraftCaster homepage tab');
    }
    console.log(`${spec.path} title="${metrics.title}" h1=${metrics.h1} scroll=${metrics.scrollHeight}/${metrics.innerHeight} errors=${noisy.length} draftcaster=${(metrics.draftcaster || []).length}`);
    page.close();
    await fetch(`http://127.0.0.1:${debugPort}/json/close/${target.id}`);
  }
  browser.close();
} catch (e) {
  errors.push(String(e.message || e));
} finally {
  chrome.kill('SIGKILL');
  server.close();
}

if (errors.length) {
  for (const e of errors) console.log('ERROR browser:', e);
  process.exit(1);
}
console.log('ok    seo browser: homepage, arcade, punchout, runner');
