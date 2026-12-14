import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
function signingSecret() {
  return process.env.HOWBOUT20_SIGNING_SECRET || "howbout20-preview-signing-secret";
}
function usingPreviewSecret() {
  return !process.env.HOWBOUT20_SIGNING_SECRET;
}
function signPayload(body) {
  return createHmac("sha256", signingSecret()).update(body).digest("hex");
}
function signedBody(input) {
  const seasons = [...input.recentSeasons].slice(0, 16).sort((a, b) => a - b);
  const cards = [...new Set(input.recentCardIds)].slice(0, 30).sort();
  const wildcards = [...input.wildcards].sort();
  return [input.seed, input.mode, wildcards.join(","), seasons.join(","), cards.join(",")].join("|");
}
function safeEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
export {
  safeEqual,
  signPayload,
  signedBody,
  signingSecret,
  usingPreviewSecret
};

function sealKey() { return createHash("sha256").update(signingSecret()).digest(); }
export function sealPayload(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part)=>part.toString("base64url")).join(".");
}
export function openPayload(token) {
  try {
    const [iv, tag, data] = String(token).split(".").map((part)=>Buffer.from(part, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", sealKey(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8"));
  } catch { return null; }
}
export function dailySeed(date) { return createHmac("sha256", signingSecret()).update(`daily:${date}`).digest("hex"); }
