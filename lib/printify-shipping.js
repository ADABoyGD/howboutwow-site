import { PrintifyClient } from './printify.js';

// Merch is drop shipped by Printify, and Printify bills the shop for the shipping, so checkout charges the customer
// Printify's shipping. Anything not fulfilled by Printify is
// untouched: their shipping behavior stays whatever checkout already did.
//
// Preferred: ask Printify for the live rates for the cart (POST /shops/{id}/orders/shipping.json). Printify's US
// rates do not depend on the state (checked for AZ, HI, AK, NY), so the quote needs only country US and can be made
// before Stripe collects the address; checkout only ships to the US. The customer chooses Standard or Economy at
// Stripe Checkout; the chosen method is stored on the order and passed to Printify fulfillment (1 standard, 4 economy).
// Fallback (Printify down, token missing): the US shipping profile saved on each product as `printify_shipping`
// (first item + additional items), the same numbers Printify publishes per print provider. Economy fallback rates
// come from explicit economy_*_cents fields when present, otherwise the "Economy profile is first/additional"
// note saved in printify_shipping.source, so a catalog restore that keeps the source note keeps Economy working.
// The token is read on the server only and never reaches the browser or the Stripe session.

export const SHIP_COUNTRY = 'US';
// Printify adds a flat 40 cents once per order on top of the profile rates (seen live: sticker profile 459 -> 499,
// mug 729 -> 769, sticker + mug 1228 = 459 + 729 + 40). Items from different products ship as separate parcels.
export const ORDER_HANDLING_CENTS = 40;

export const SHIPPING_METHODS = {
  standard: { key: 'standard', label: 'Standard shipping', printify_method: 1 },
  economy: { key: 'economy', label: 'Economy shipping', printify_method: 4 },
};
export const printifyMethodFor = key => SHIPPING_METHODS[key]?.printify_method || 1;

export const isPrintifyLine = l => l.product?.fulfiller === 'printify';
const hasIds = l => !!(l.variant.printify_product_id && l.variant.printify_variant_id);

// Saved profile for one method. Standard is first_cents/additional_cents; Economy is economy_first_cents /
// economy_additional_cents, or the "Economy profile is 399/209" note in source. Null when Economy is unknown.
export function profileForMethod(product, method = 'standard') {
  const s = product?.printify_shipping;
  if (!s) return null;
  if (method !== 'economy') {
    return Number.isInteger(s.first_cents) && Number.isInteger(s.additional_cents)
      ? { first_cents: s.first_cents, additional_cents: s.additional_cents } : null;
  }
  if (Number.isInteger(s.economy_first_cents) && Number.isInteger(s.economy_additional_cents)) {
    return { first_cents: s.economy_first_cents, additional_cents: s.economy_additional_cents };
  }
  const m = /economy profile is\s*(\d+)\s*\/\s*(\d+)/i.exec(String(s.source || ''));
  return m ? { first_cents: Number(m[1]), additional_cents: Number(m[2]) } : null;
}

// Profile estimate for lines, in cents: per product, first item + (quantity - 1) additional items, plus the handling fee.
export function estimateFromProfiles(lines, method = 'standard') {
  const per = new Map();
  for (const l of lines) {
    const s = profileForMethod(l.product, method);
    if (!s) return null;
    const cur = per.get(l.product.id) || { s, qty: 0 };
    cur.qty += l.quantity; per.set(l.product.id, cur);
  }
  if (!per.size) return 0;
  let total = ORDER_HANDLING_CENTS;
  for (const { s, qty } of per.values()) total += s.first_cents + (qty - 1) * s.additional_cents;
  return total;
}

const validCents = v => Number.isInteger(v) && v >= 0;

// Returns { options: [{ key, label, printify_method, cents }], source: 'printify' | 'profile' | 'none' } or { error }.
// `lines` are the validated cart lines ({ product, variant, quantity }). Non-Printify lines are ignored here.
// Standard is always offered when merch shipping is priceable; Economy is offered whenever a live or saved
// Economy rate exists (including when it equals Standard, so the choice stays visible and fulfillment matches).
export async function printifyShippingOptions(lines, { fetchImpl = fetch, env = process.env } = {}) {
  const merch = lines.filter(isPrintifyLine);
  if (!merch.length) return { options: [], source: 'none' };
  const priceable = merch.filter(l => hasIds(l) || l.product.printify_shipping);
  if (!priceable.length) return { options: [], source: 'none' }; // no Printify data: leave shipping as it was

  let standard = null;
  let economy = null;
  let source = 'profile';
  const live = priceable.every(hasIds);
  if (live && env.PRINTIFY_TOKEN && env.PRINTIFY_SHOP_ID) {
    try {
      const client = new PrintifyClient({ token: env.PRINTIFY_TOKEN, shopId: env.PRINTIFY_SHOP_ID, fetchImpl, timeoutMs: 8000 });
      const rates = await client.shippingRates(
        priceable.map(l => ({ product_id: l.variant.printify_product_id, variant_id: l.variant.printify_variant_id, quantity: l.quantity })),
        { country: SHIP_COUNTRY },
      );
      if (validCents(rates?.standard)) { standard = rates.standard; source = 'printify'; }
      if (validCents(rates?.economy)) economy = rates.economy;
    } catch (e) {
      console.error('Printify shipping quote failed, using saved profiles', String(e?.message || e).slice(0, 200));
    }
  }
  if (standard === null) standard = estimateFromProfiles(priceable, 'standard');
  if (economy === null) economy = estimateFromProfiles(priceable, 'economy');
  if (standard === null) return { error: 'Shipping for these items is unavailable right now. Please try again in a minute.' };

  const options = [{ ...SHIPPING_METHODS.standard, cents: standard }];
  if (economy !== null) options.push({ ...SHIPPING_METHODS.economy, cents: economy });
  return { options, source };
}

// Back-compat: the Standard rate only.
export async function printifyShippingCents(lines, opts = {}) {
  const r = await printifyShippingOptions(lines, opts);
  if (r.error) return r;
  return { cents: r.options[0]?.cents || 0, source: r.source };
}
