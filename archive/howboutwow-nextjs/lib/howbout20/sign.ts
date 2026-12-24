import { createHmac, timingSafeEqual } from "crypto";
import type { WildCardId } from "./data";
import type { Mode } from "./engine";

export function signingSecret(): string {
  return process.env.HOWBOUT20_SIGNING_SECRET || "howbout20-preview-signing-secret";
}

export function usingPreviewSecret(): boolean {
  return !process.env.HOWBOUT20_SIGNING_SECRET;
}

export function signPayload(body: string): string {
  return createHmac("sha256", signingSecret()).update(body).digest("hex");
}

export function signedBody(input: {
  seed: string;
  mode: Mode;
  wildcards: WildCardId[];
  recentSeasons: number[];
  recentCardIds: string[];
}): string {
  const seasons = [...input.recentSeasons].slice(0, 16).sort((a, b) => a - b);
  const cards = [...new Set(input.recentCardIds)].slice(0, 30).sort();
  const wildcards = [...input.wildcards].sort();
  return [input.seed, input.mode, wildcards.join(","), seasons.join(","), cards.join(",")].join("|");
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
