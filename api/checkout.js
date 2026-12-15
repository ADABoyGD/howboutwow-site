import { loadStore } from '../lib/store.js';
import { json } from '../lib/http.js';
import { rateLimit } from '../lib/rate.js';
import { printifyShippingOptions, SHIPPING_METHODS } from '../lib/printify-shipping.js';

const DEFAULT_MAX_QTY = 20;
const MAX_LINES = 50;
export const MIXED_CART_ERROR = 'A subscription checks out on its own. Check out your other items first, then subscribe.';
const intervalKey = p => `${p.subscription.interval || 'month'}:${p.subscription.interval_count || 1}`;
export const isSubscriptionCart = lines => lines.some(l => l.product.subscription);

// Redirects are built on the server from the brand's allowed_origins only.
// The client may hint which allowed origin and whether the store is mounted at /store.
export function redirectUrls(config, brand, hint) {
  const allowed = config.allowed_origins || [];
  let origin = allowed[0];
  let base = '/store';
  try {
    const u = new URL(hint);
    if (allowed.includes(u.origin)) {
      origin = u.origin;
      base = u.pathname.startsWith('/store/') ? '/store' : '';
    }
  } catch {}
  const q = brand ? `?brand=${encodeURIComponent(brand)}` : '';
  const sep = q ? '&' : '?';
  return {
    success_url: `${origin}${base}/confirmation${q}${sep}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${base}/cart${q}`,
  };
}

// Promo codes live in the brand config (checkout.codes), keyed by the normalized code: upper case,
// letters and digits only. So FRIENDS+FOUNDERS, friends founders ('+' becomes a space in URLs) and
// FRIENDS-FOUNDERS (Stripe codes cannot contain '+') all match FRIENDSFOUNDERS.
export const normalizeCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function findPromo(config, input) {
  const key = normalizeCode(input);
  if (!key) return null;
  const entry = config.checkout?.codes?.[key];
  return entry?.promotion_code ? { key, ...entry } : null;
}
// Promo codes with eligible: "botanical" only discount products of type "Skincare" (kept from the original store).
export const isBotanical = product => product?.type === 'Skincare';
export function promoEligibleLines(lines, promo) {
  if (!promo) return 0;
  const botanicalOnly = promo.eligible === 'botanical';
  return lines.reduce((n, l) => n + ((!botanicalOnly || isBotanical(l.product)) ? (l.variant.price_cents || 0) * l.quantity : 0), 0);
}
const hasCodes = config => !!(config.checkout?.promo_codes && Object.keys(config.checkout?.codes || {}).length);

export function validateItems(body, catalog, maxQty) {
  const items = body && Array.isArray(body.items) ? body.items : null;
  if (!items || !items.length) return { error: 'Cart is empty' };
  if (items.length > MAX_LINES) return { error: 'Too many items' };
  const merged = new Map();
  for (const item of items) {
    const sku = typeof item?.sku === 'string' ? item.sku : '';
    const qty = item?.quantity === undefined ? 1 : item.quantity;
    if (!Number.isInteger(qty) || qty < 1) return { error: 'Invalid quantity' };
    let found = null;
    for (const p of catalog.products) {
      const v = p.variants.find(x => x.sku === sku);
      if (v) { found = { product: p, variant: v }; break; }
    }
    if (!found || found.variant.active === false) return { error: 'An item in your cart is no longer available' };
    const total = (merged.get(sku)?.quantity || 0) + qty;
    const cap = Number.isInteger(found.product.max_qty_per_order) ? Math.min(maxQty, found.product.max_qty_per_order) : maxQty;
    if (total > cap) return { error: `Maximum ${cap} per item` };
    merged.set(sku, { ...found, quantity: total });
  }
  const lines = [...merged.values()];
  // A subscription is its own Stripe Checkout in subscription mode; one-time items
  // and different billing intervals cannot share it.
  const subs = lines.filter(l => l.product.subscription);
  if (subs.length && (subs.length !== lines.length || new Set(subs.map(l => intervalKey(l.product))).size > 1)) {
    return { error: MIXED_CART_ERROR };
  }
  return { lines };
}

export async function POST(request, { fetchImpl = fetch, printifyFetchImpl = fetchImpl, rateStore } = {}) {
  const limited = await rateLimit(request, { limit: 20, name: 'checkout', deps: { store: rateStore } });
  if (limited) return limited;

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return json({ error: 'Checkout is unavailable right now' }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400); }

  const brand = new URL(request.url).searchParams.get('brand') || undefined;
  let store;
  try { store = loadStore(brand); } catch { return json({ error: 'Unknown store' }, 400); }
  const { config, catalog } = store;

  const check = validateItems(body, catalog, config.cart?.max_qty_per_item || DEFAULT_MAX_QTY);
  if (check.error) return json({ error: check.error }, 400);

  let promo = null;
  if (typeof body.promo_code === 'string' && normalizeCode(body.promo_code)) {
    promo = findPromo(config, body.promo_code);
    if (!promo) return json({ error: "That promo code isn't valid" }, 400);
  }

  const result = await createStripeSession({ lines: check.lines, config, brand, hint: body.success_url, promo, stripeKey, fetchImpl, printifyFetchImpl });
  if (result.error) return json({ error: result.error }, result.status);
  return json({ url: result.url, id: result.id });
}

// Builds and creates the Stripe Checkout session. Shared by the cart (POST /api/checkout)
// and the direct-buy link (GET /buy/<sku>) so both charge, ship and label lines identically.
export async function createStripeSession({ lines, config, brand, hint, promo = null, stripeKey, fetchImpl = fetch, printifyFetchImpl = fetchImpl }) {
  const urls = redirectUrls(config, brand, hint);
  const params = new URLSearchParams();
  const subscription = isSubscriptionCart(lines);
  // Subscriptions charge the first period at signup; renewals arrive as invoice.paid (lib/orders.js).
  params.set('mode', subscription ? 'subscription' : 'payment');
  params.set('success_url', urls.success_url);
  params.set('cancel_url', urls.cancel_url);
  // Physical goods use standard Checkout, even when Managed Payments is the account default.
  params.set('managed_payments[enabled]', 'false');
  params.set('automatic_tax[enabled]', 'false');
  params.set('shipping_address_collection[allowed_countries][0]', 'US');
  params.set('phone_number_collection[enabled]', 'true'); // the 3PL and carriers need a phone number
  params.set('metadata[brand]', brand || '');
  // Marketing opt-in for the default brand only, defaults to NO.
  // Stripe's own promotions checkbox needs the Checkout terms accepted in the Stripe dashboard
  // (Settings > Checkout); until then, set CHECKOUT_PROMO_CONSENT unset and use a dropdown defaulting to "No thanks".
  if (!brand) {
    if (process.env.CHECKOUT_PROMO_CONSENT === 'stripe') {
      params.set('consent_collection[promotions]', 'auto');
    } else if (process.env.CHECKOUT_PROMO_CONSENT === 'dropdown') {
      params.set('custom_fields[0][key]', 'fp_emails');
      params.set('custom_fields[0][type]', 'dropdown');
      params.set('custom_fields[0][label][type]', 'custom');
      params.set('custom_fields[0][label][custom]', `${config.name || 'Our'} emails? Unsubscribe anytime.`);
      params.set('custom_fields[0][optional]', 'true');
      params.set('custom_fields[0][dropdown][default_value]', 'no');
      params.set('custom_fields[0][dropdown][options][0][label]', 'No thanks');
      params.set('custom_fields[0][dropdown][options][0][value]', 'no');
      params.set('custom_fields[0][dropdown][options][1][label]', 'Yes, send me news');
      params.set('custom_fields[0][dropdown][options][1][value]', 'yes');
    }
  }

  let shippingCents = 0;
  lines.forEach(({ product, variant, quantity }, i) => {
    const prefix = `line_items[${i}]`;
    if (variant.stripe_price_id) {
      params.set(`${prefix}[price]`, variant.stripe_price_id);
    } else {
      params.set(`${prefix}[price_data][currency]`, config.currency || 'usd');
      if (product.stripe_product_id) {
        // A product with stripe_product_id uses that one stable Stripe product so a coupon limited with
        // applies_to can find them. Inline product_data would mint a new product on every checkout.
        params.set(`${prefix}[price_data][product]`, product.stripe_product_id);
      } else {
        params.set(`${prefix}[price_data][product_data][name]`, `${product.title} - ${variant.title}`);
        params.set(`${prefix}[price_data][product_data][metadata][sku]`, variant.sku);
      }
      params.set(`${prefix}[price_data][unit_amount]`, String(variant.price_cents));
      if (product.checkout_note && !product.stripe_product_id) params.set(`${prefix}[price_data][product_data][description]`, product.checkout_note);
      if (product.subscription) {
        params.set(`${prefix}[price_data][recurring][interval]`, product.subscription.interval || 'month');
        params.set(`${prefix}[price_data][recurring][interval_count]`, String(product.subscription.interval_count || 1));
      }
    }
    params.set(`${prefix}[quantity]`, String(quantity));
    params.set(`${prefix}[metadata][sku]`, variant.sku);
    if (product.fixed_shipping_cents) shippingCents = Math.max(shippingCents, product.fixed_shipping_cents);
  });

  if (subscription) {
    // Copied onto the subscription and every renewal invoice so renewals can be booked as orders.
    params.set('subscription_data[metadata][brand]', brand || '');
    params.set('subscription_data[metadata][skus]', lines.map(l => `${l.variant.sku}:${l.quantity}`).join(','));
  }

  // A site-applied code (cart field or ?code= on a buy link) goes on as a Stripe discount. Otherwise, when the
  // brand has codes, Stripe's own "Add promotion code" box is shown. Stripe allows only one of the two.
  // Discounts never touch shipping. A $0 cart (free sample) skips the code: nothing to discount.
  // A code marked eligible:"botanical" discounts only products of type "Skincare" (a Stripe coupon limited with
  // applies_to to those Stripe products). It is attached only when the cart has a paid matching line, so a
  // merch-only cart gets no discount. Merch stores can ignore this; codes without "eligible" apply to everything.
  const eligible = promoEligibleLines(lines, promo);
  if (promo && eligible > 0) {
    params.set('discounts[0][promotion_code]', promo.promotion_code);
    params.set('metadata[promo_code]', promo.label || promo.key);
  } else if (hasCodes(config) && config.checkout?.stripe_code_box !== false) {
    // Stripe's own "Add promotion code" box. Turn it off with checkout.stripe_code_box: false if Stripe holds codes that should not work here:
    // FRIENDS-FOUNDERS code, which discounts merch too.
    params.set('allow_promotion_codes', 'true');
  }

  // Merch (fulfiller "printify") is drop shipped and Printify bills us for shipping, so the customer chooses
  // Standard or Economy at Printify's rate for the cart (lib/printify-shipping.js). Any fixed shipping (the free
  // sample's $5) is added to both options. Botanicals and everything else are unchanged. Shipping is never discounted.
  // Optional flat-rate override, not set until Gavin's 10 PM switch: config.checkout.shipping_flat =
  // { standard_cents, economy_cents, free_over_cents } replaces the Printify pass-through amounts (method choice
  // and fulfillment mapping stay the same) and makes shipping free once the merchandise subtotal reaches
  // free_over_cents. Leave it unset to charge live Printify rates.
  let shippingOptions = [];
  if (!subscription) {
    const merch = await printifyShippingOptions(lines, { fetchImpl: printifyFetchImpl });
    if (merch.error) return { error: merch.error, status: 503 };
    shippingOptions = merch.options;
    const flat = config.checkout?.shipping_flat;
    if (shippingOptions.length && flat && Number.isInteger(flat.standard_cents)) {
      const subtotal = lines.reduce((n, l) => n + (l.variant.price_cents || 0) * l.quantity, 0);
      const free = Number.isInteger(flat.free_over_cents) && flat.free_over_cents > 0 && subtotal >= flat.free_over_cents;
      const flatFor = key => key === 'economy' && Number.isInteger(flat.economy_cents) ? flat.economy_cents : flat.standard_cents;
      shippingOptions = [SHIPPING_METHODS.standard, SHIPPING_METHODS.economy]
        .map(m => ({ ...m, cents: free ? 0 : flatFor(m.key) }));
      if (free) shippingCents = 0;
    }
  }

  if (shippingOptions.length) {
    shippingOptions.forEach((opt, i) => {
      const p = `shipping_options[${i}][shipping_rate_data]`;
      params.set(`${p}[type]`, 'fixed_amount');
      params.set(`${p}[fixed_amount][amount]`, String(opt.cents + shippingCents));
      params.set(`${p}[fixed_amount][currency]`, 'usd');
      params.set(`${p}[display_name]`, opt.label);
      // Read back from the paid session's shipping rate in lib/orders.js so fulfillment uses the chosen method.
      params.set(`${p}[metadata][shipping_method]`, opt.key);
      params.set(`${p}[metadata][printify_shipping_method]`, String(opt.printify_method));
    });
  } else if (shippingCents) {
    params.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    params.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(shippingCents));
    params.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'usd');
    params.set('shipping_options[0][shipping_rate_data][display_name]', 'Shipping');
  }

  let res, session;
  try {
    res = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    session = await res.json();
  } catch {
    return { error: 'Checkout is unavailable right now', status: 502 };
  }
  if (!res.ok) {
    console.error('Stripe checkout error', session?.error?.type, session?.error?.code, session?.error?.param, String(session?.error?.message || '').slice(0, 300));
    return { error: 'Checkout could not be started', status: 502 };
  }
  return { url: session.url, id: session.id };
}
