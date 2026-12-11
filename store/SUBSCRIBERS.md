# Email list ("Get on the list.")

Where signups come from
- The footer form on every store page (`public/signup.js`), and on your site if you add
  `mount/nextjs/FooterSignup.tsx`. Posts to `/store/api/subscribe` (email only, honeypot field `website`,
  rate-limited 5 per IP per 10 min and 500 per hour overall, deduped by lowercase email).
- Stripe Checkout opt-in, set by `CHECKOUT_PROMO_CONSENT`:
  - unset: no opt-in at checkout.
  - `dropdown`: a checkout field "<store name> emails? Unsubscribe anytime." with "No thanks" (preselected) and
    "Yes, send me news". Only "yes" joins the list.
  - `stripe`: Stripe's own promotions checkbox. Accept the Checkout terms at
    https://dashboard.stripe.com/settings/checkout first, or every checkout fails.
  - Opted-in buyers get source `checkout:<SKU>`. Every order stores its `consent` choice.

Storage
- Upstash Redis (same database as orders): `fps:subs:<email>` holds one JSON record; `fps:subs:_index` is a
  sorted set by signup time. Rate-limit counters live under `fps:rl:`.
- Record fields: email, status (`subscribed` / `unsubscribed`), source, sources, consent_text, consent_version,
  consent_at, created_at, updated_at, unsubscribed_at, ip_hash (salted sha256, never the raw IP).

Export the list
- Easiest: open `https://www.your-site.com/store/admin`, sign in with `ADMIN_TOKEN`, click "Export list CSV".
- Or from a terminal:
  ```
  curl -H "Authorization: Bearer $ADMIN_TOKEN" \
    "https://www.your-site.com/store/api/admin-orders?view=subscribers&format=csv" -o subscribers.csv
  ```
- Only mail people whose `status` is `subscribed`. The CSV keeps unsubscribed rows on purpose so they're never
  re-added by an import.

Unsubscribe
- Signed link: `https://www.your-site.com/store/unsubscribe?e=<email>&t=<token>`, the token an HMAC of the email
  with `UNSUBSCRIBE_SECRET` (`unsubLink(email)` in `lib/subscribers.js`). Put it in every marketing email.
- Signing up again later re-subscribes the address.

Notifications (off by default)
- `SIGNUP_NOTIFY_ENABLED=true` emails `SIGNUP_NOTIFY_TO` once per new signup through Resend.
- Nothing here sends welcome or marketing email. Use the CSV with your email tool, with the owner's yes.

Env vars: `CHECKOUT_PROMO_CONSENT`, `FP_PROXY_KEY` (shared with your site so the store sees the visitor IP behind
the proxy), `UNSUBSCRIBE_SECRET` (required), `SIGNUP_NOTIFY_TO`, `SIGNUP_NOTIFY_ENABLED`. Shares the Upstash
variables and `ADMIN_TOKEN` with orders.
