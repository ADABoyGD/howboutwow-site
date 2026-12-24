import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { GET as product } from '../api/product.js';

// Regression: the storefront and product pages declare top-level `const BASE`, `params`, `brandQ`, `money`... in
// inline scripts and then load cart.js, which declared the same names. Two classic scripts in one page share one
// global lexical scope, so the second one died with "Identifier 'BASE' has already been declared" and Add to cart
// did nothing. This runs every page's inline scripts plus cart.js in ONE shared context, like a browser does.
const deep = () => { // stands in for any DOM object: every property, call and construct returns another stub
  const f = function () {};
  const p = new Proxy(f, {
    get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : p,
    apply: () => p, construct: () => p, set: () => true, has: () => true,
  });
  return p;
};
function pageContext(path) {
  const stub = deep();
  const ctx = vm.createContext({
    location: { pathname: path, search: '', hostname: 'howboutwow-site.vercel.app', origin: 'https://howboutwow-site.vercel.app' },
    document: stub, localStorage: stub, sessionStorage: stub, navigator: stub, console,
    URLSearchParams, URL, JSON, Promise, Intl, Number, String, Array, Object, Set, Map, Date, Math, RegExp, Symbol, Error,
    encodeURIComponent, decodeURIComponent, setTimeout: () => 0, clearTimeout() {}, alert() {}, confirm: () => true,
    fetch: () => new Promise(() => {}), Request, Response,
  });
  ctx.window = ctx;
  return ctx;
}
function inlineScripts(html) {
  return [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(m => !/type\s*=\s*["']application\/ld\+json["']/.test(m[1]))
    .map(m => m[2])
    .filter(s => s.trim());
}
function loadsTogether(label, path, html) {
  const ctx = pageContext(path);
  const cart = readFileSync(new URL('../public/store/cart.js', import.meta.url), 'utf8');
  for (const [i, src] of [...inlineScripts(html), cart].entries()) {
    try { vm.runInContext(src, ctx, { filename: `${label}#${i}` }); } catch (e) {
      assert.doesNotMatch(String(e.message), /has already been declared/, `${label}: script #${i} collides with an earlier script: ${e.message}`);
      assert.notEqual(e.name, 'SyntaxError', `${label}: script #${i}: ${e.message}`);
    }
  }
}

test('cart.js loads alongside the storefront inline script without a redeclaration error', () => {
  loadsTogether('index.html', '/store/', readFileSync(new URL('../public/store/index.html', import.meta.url), 'utf8'));
});
test('cart.js loads alongside the cart page', () => {
  loadsTogether('cart/index.html', '/store/cart', readFileSync(new URL('../public/store/cart/index.html', import.meta.url), 'utf8'));
});
test('cart.js loads alongside the generated product page (inline script + dynamic cart.js)', async () => {
  const res = await product(new Request('https://x.test/api/product?id=keep-it-cold-mug'));
  assert.equal(res.status, 200);
  loadsTogether('product', '/store/product/keep-it-cold-mug', await res.text());
});
test('the collision check can actually fail', () => {
  const ctx = pageContext('/store/');
  vm.runInContext("const BASE = '/store';", ctx);
  assert.throws(() => vm.runInContext("const BASE = '';", ctx), /already been declared/);
});

test('storefront pages use absolute /store/ asset paths (a page opened as /store or /store/cart has no trailing slash)', () => {
  for (const f of ['index.html', 'cart/index.html', 'confirmation/index.html']) {
    const html = readFileSync(new URL('../public/store/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /(?:href|src)="(?!\/|#|https?:|data:|mailto:)[^"]*\.(?:css|js)"/, `${f} has a relative css/js path`);
  }
});
