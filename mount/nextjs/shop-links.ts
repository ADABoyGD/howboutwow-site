// Merch Store Kit mount: product and buy link pattern.
//
// /store/product/<product id>  -> the product page (id from catalog.json `products[].id`)
// /store/buy/<SKU>             -> one unit straight to Stripe Checkout (SKU from `variants[].sku`).
//                                 Bots/crawlers (curl, wget, headless, python-requests...) are sent to the
//                                 product page instead, so test it in a real browser or with a browser User-Agent.
// /store                       -> the store home
export const SHOP = {
  hoodie: "/store/product/brand-hoodie",
} as const;

export const BUY = {
  hoodieBlackM: "/store/buy/BR-HOODIE-BLACK-M",
} as const;

// Usage: <a href={BUY.hoodieBlackM}>Buy now</a>   (a plain link; no client JS needed)
