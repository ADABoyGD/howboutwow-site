import { SOCIAL_HTML } from '../lib/social-html.js';
import { loadStore } from '../lib/store.js';
import { rateLimit } from '../lib/rate.js';

function esc(s) {
  return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export async function GET(request) {
  const limited = await rateLimit(request, { limit: 300, name: 'product' });
  if (limited) return limited;

  const url = new URL(request.url);
  const id = url.searchParams.get('id') || url.pathname.split('/').filter(Boolean).pop();
  const brand = url.searchParams.get('brand') || undefined;
  if (!id) return new Response('Missing product id', { status: 400 });

  let store;
  try { store = loadStore(brand); } catch { return new Response('Product not found', { status: 404 }); }
  const { catalog, config } = store;
  const product = catalog.products.find((p) => p.id === id);
  if (!product) return new Response('Product not found', { status: 404 });

  const variants = product.variants || [];
  const first = variants[0] || {};
  const sub = product.subscription;
  const price = first.price_cents ? `$${(first.price_cents / 100).toFixed(2)}${sub ? ` a ${sub.interval || 'month'}` : ''}` : '$5 shipping';
  const images = (product.images || []).map((src) => `<img src="${esc(/^https?:/.test(src) ? src : '../' + src)}" alt="${esc(product.title)}">`).join('');
  const buyable = variants.filter((v) => v.active !== false);
  const soldOut = !buyable.length;
  const options = buyable.length > 1 ? buyable.map((v) => `<option value="${esc(v.sku)}">${esc(v.title)} ($${(v.price_cents / 100).toFixed(2)})</option>`).join('') : '';
  const firstBuy = buyable[0] || first;

  // Coming-soon pieces have no buyable variants yet, so list the colors and sizes that will be offered.
  const optParts = variants.map((v) => String(v.title || '').split(' / '));
  const uniq = (xs) => [...new Set(xs.filter(Boolean))];
  const soonColors = uniq(optParts.map((x) => x.length > 1 ? x[0] : ''));
  const soonSizes = uniq(optParts.map((x) => x.length > 1 ? x[1] : x[0]));
  const soonOptions = product.coming_soon && variants.length
    ? `<p class="muted soon-options">${soonColors.length ? `Color: ${esc(soonColors.join(', '))}<br>` : ''}${soonSizes.length > 1 || soonColors.length ? 'Sizes' : 'Size'}: ${esc(soonSizes.join(', '))}</p>`
    : '';

  const chart = product.size_chart;
  const chartHtml = chart && chart.rows && chart.rows.length
    ? `<section class="size-chart"><h2>${esc(chart.title || 'Size chart')}</h2><p class="muted">${esc(chart.note || '')}</p><table><thead><tr>${chart.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${chart.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`
    : '';

  const suggested = (product.pairs || [])
    .map((pid) => catalog.products.find((p) => p.id === pid))
    .filter((p) => p && (p.variants || []).some((v) => v.active !== false))
    .slice(0, 3);
  const suggestHtml = suggested.length
    ? `<section class="suggest-block"><h2>Suggested</h2><div class="grid">${suggested.map((p) => {
        const v = p.variants.find((x) => x.active !== false) || {};
        const pPrice = v.price_cents ? `$${(v.price_cents / 100).toFixed(2)}` : '';
        return `<div class="card"><h3><a class="prod-link" data-id="${esc(p.id)}" href="${esc(p.id)}">${esc(p.title)}</a></h3><p class="price">${pPrice}</p><button class="add" data-add-sku="${esc(v.sku || '')}">Add to cart</button></div>`;
      }).join('')}</div></section>`
    : '';

  const origin = 'https://howboutwow.com';
  const productUrl = `${origin}/store/product/${encodeURIComponent(product.id)}/`;
  const productDesc = (product.description || `${product.title} from the How Bout Wow Store.`).slice(0, 160);
  const firstImage = (product.images || [])[0];
  const ogImage = firstImage
    ? (/^https?:/.test(firstImage) ? firstImage : `${origin}/store/${firstImage.replace(/^\//, '')}`)
    : `${origin}/img/og/store.png`;
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description || product.title,
    image: ogImage,
    brand: { '@type': 'Brand', name: 'How Bout Wow' },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'USD',
      price: first.price_cents ? (first.price_cents / 100).toFixed(2) : '0.00',
      availability: product.coming_soon || product.draft || soldOut ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
    },
  };
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-7ZVR6LL5JE"></script>
<script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-7ZVR6LL5JE');</script>
<title>${esc(product.title)} | How Bout Wow Store</title>
<meta name="description" content="${esc(productDesc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${esc(productUrl)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="How Bout Wow">
<meta property="og:title" content="${esc(product.title)} | How Bout Wow Store">
<meta property="og:description" content="${esc(productDesc)}">
<meta property="og:url" content="${esc(productUrl)}">
<meta property="og:image" content="${esc(ogImage)}"><meta property="og:image:alt" content="${esc(product.title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(product.title)} | How Bout Wow Store">
<meta name="twitter:description" content="${esc(productDesc)}"><meta name="twitter:image" content="${esc(ogImage)}">
<script type="application/ld+json">${JSON.stringify(productLd).replace(/</g, '\\u003c')}</script>
<link id="css" rel="stylesheet" href="../store.css">
</head>
<body>
<header class="site-head">
  <a class="site-logo" id="home" href="/" data-site-home>${esc(config.name || 'Shop')}</a>
  <nav><a href="/" data-site-home>Home</a> <a id="shop" href="../">Shop</a> <a id="cart-link" href="../cart/">Cart</a></nav>
</header>
<main class="product">
  <div class="images">${images || '<p>No photos yet</p>'}</div>
  <div class="info">
    <h1>${esc(product.title)}</h1>
    <p class="desc">${esc(product.description || '')}</p>
    <p class="price">${price}</p>
    ${options ? `<label>Option <select id="sku">${options}</select></label>` : ''}
    ${product.coming_soon ? soonOptions + '<p class="stock-out">Coming soon. Checkout opens when the first drop goes live.</p><button class="add" type="button" disabled>Coming soon</button>' : product.draft ? '<p class="stock-out">Coming soon.</p><button class="add" type="button" disabled>Coming soon</button>' : soldOut ? '<p class="stock-out">Out of stock right now</p><button class="add" type="button" disabled>Out of stock</button>' : sub ? `<a class="add join" data-buy-sku="${esc(firstBuy.sku || '')}" href="../buy/${esc(encodeURIComponent(firstBuy.sku || ''))}">Subscribe</a><p class="muted">$${(firstBuy.price_cents / 100).toFixed(2)} charged when you join, then every ${esc(sub.interval || 'month')}. ${sub.cancel_email ? `To cancel, email <a href="mailto:${esc(sub.cancel_email)}?subject=Cancel%20my%20subscription">${esc(sub.cancel_email)}</a>. No further charges after you cancel.` : ''}</p>` : `<button class="add" data-add-sku="${esc(firstBuy.sku || '')}">${esc(product.button_label || 'Add to cart')}</button>`}
    ${chartHtml}
  </div>
</main>
${suggestHtml}
<footer class="site-foot"><a id="back" href="../">Back to shop</a>${brand ? '' : SOCIAL_HTML}</footer>
<script>
(() => {
const BASE = location.pathname.startsWith('/store') ? '/store' : '';
const rawBrand = new URLSearchParams(location.search).get('brand');
const brand = /^[a-z0-9-]{1,40}$/i.test(rawBrand || '') ? rawBrand : '';
const brandQ = brand ? '?brand=' + brand : '';
document.getElementById('css').href = BASE + '/store.css';
document.getElementById('shop').href = BASE + '/' + brandQ;
document.getElementById('cart-link').href = BASE + '/cart' + brandQ;
document.getElementById('back').href = BASE + '/' + brandQ;
document.querySelectorAll('.prod-link').forEach(a => a.href = BASE + '/product/' + a.dataset.id + brandQ);
document.querySelectorAll('[data-buy-sku]').forEach(a => a.href = BASE + '/buy/' + encodeURIComponent(a.dataset.buySku) + brandQ);
const sel = document.getElementById('sku');
const btn = document.querySelector('.add');
if (sel && btn) sel.addEventListener('change', () => btn.dataset.addSku = sel.value);
const s = document.createElement('script');
s.src = BASE + '/cart.js';
if (!new URLSearchParams(location.search).get('brand')) { const g = document.createElement('script'); g.src = BASE + '/signup.js'; g.defer = true; document.head.appendChild(g); }
document.body.appendChild(s);
})();
</script>
<script defer src="/_vercel/insights/script.js"></script>
</body></html>`;

  return new Response(html, { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=60' } });
}
