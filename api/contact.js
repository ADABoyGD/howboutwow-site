import { rateLimit } from '../lib/rate.js';

// POST /api/contact  { first, last, email, phone, message, website (honeypot) }
// Emails the message to CONTACT_TO through Resend. Needs RESEND_API_KEY, ORDER_EMAIL_FROM and CONTACT_TO
// set in Vercel. Until they are, the form says so plainly instead of pretending it sent.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);

export async function POST(request, { rateStore } = {}) {
  const limited = await rateLimit(request, { limit: 5, name: 'contact', deps: { store: rateStore } });
  if (limited) return limited;
  const raw = await request.text();
  if (raw.length > 8000) return json({ ok: false, error: 'That message is a bit long. Trim it and try again?' }, 413);
  let b; try { b = JSON.parse(raw || '{}'); } catch { return json({ ok: false, error: 'Something went sideways. Try again?' }, 400); }
  if (clip(b.website, 200)) return json({ ok: true }); // bots fill the hidden field; drop quietly
  const first = clip(b.first, 80), last = clip(b.last, 80), email = clip(b.email, 200), phone = clip(b.phone, 40), message = clip(b.message, 5000);
  if (!first || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ok: false, error: 'First name and a real email, please.' }, 400);

  const key = process.env.RESEND_API_KEY, from = process.env.ORDER_EMAIL_FROM, to = process.env.CONTACT_TO;
  if (!key || !from || !to) return json({ ok: false, error: "Our inbox isn't hooked up yet. Hit us on X @howboutwow in the meantime." }, 503);

  const html = `<p><strong>${esc(first)} ${esc(last)}</strong> &lt;${esc(email)}&gt;${phone ? ` · ${esc(phone)}` : ''}</p><p>${esc(message).replace(/\n/g, '<br>')}</p>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: to.split(',').map(s => s.trim()), reply_to: email, subject: `How Bout Wow: team up from ${first} ${last}`.trim(), html }),
  }).catch(() => null);
  if (!res || !res.ok) return json({ ok: false, error: "That didn't send. Try again in a minute?" }, 502);
  return json({ ok: true });
}
