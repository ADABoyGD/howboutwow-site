import { createHmac, timingSafeEqual } from "node:crypto";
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
