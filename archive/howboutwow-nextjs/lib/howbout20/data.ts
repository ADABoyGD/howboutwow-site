import rawCards from "@/data/howbout20/cards.json";

export const SLOTS = [
  { id: "QB", label: "QB", hint: "Quarterback" },
  { id: "RB", label: "RB", hint: "Running back" },
  { id: "WR", label: "WR", hint: "Wide receiver" },
  { id: "FLEX", label: "WR/TE", hint: "Flex receiver" },
  { id: "OL", label: "OL Anchor", hint: "Offensive line" },
  { id: "F7", label: "Front 7", hint: "Front seven" },
  { id: "SEC", label: "Secondary", hint: "Secondary" },
  { id: "HC", label: "Head Coach", hint: "Head coach" },
] as const;

export type SlotId = (typeof SLOTS)[number]["id"];

export const WILD_CARDS = [
  { id: "set-season", name: "Set the Season", detail: "Override one spin and choose any Cowboys season from 1966 to 2025." },
  { id: "audible", name: "Audible", detail: "Re-spin the current reel once before you lock a pick." },
  { id: "alpha", name: "Alpha Season", detail: "Upgrade any drafted player to their single best Cowboys season." },
  { id: "jerry", name: "Jerry Pick", detail: "At the end of the draft, swap one player for a fresh spin at the same position." },
  { id: "double-dip", name: "Double Dip", detail: "Draft two players from one single spin." },
  { id: "ring", name: "Ring of Honor", detail: "Turn one spin into a guaranteed Ring of Honor pool." },
  { id: "position-call", name: "Position Call", detail: "Pick one open slot and spin three Cowboys seasons at that position." },
  { id: "challenge", name: "Coach's Challenge", detail: "If you lose a Playoff Boss game, force one rematch." },
] as const;

export type WildCardId = (typeof WILD_CARDS)[number]["id"];

export type Card = {
  id: string;
  playerId: string;
  peakId: string;
  name: string;
  season: number;
  position: string;
  slots: SlotId[];
  games: number | null;
  starts: number | null;
  stats: Record<string, number>;
  statLine: string;
  honors: string[];
  buckets: string[];
  source: string;
  rating: number;
  tier: "Legend" | "Star" | "Starter" | "Role" | "Whammy";
};

export const CARDS = rawCards as Card[];

export const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export const CARDS_BY_SEASON = new Map<number, Card[]>();
export const CARDS_BY_SLOT = new Map<SlotId, Card[]>();
for (const slot of SLOTS) CARDS_BY_SLOT.set(slot.id, []);
for (const card of CARDS) {
  const seasonCards = CARDS_BY_SEASON.get(card.season) ?? [];
  seasonCards.push(card);
  CARDS_BY_SEASON.set(card.season, seasonCards);
  for (const slot of card.slots) CARDS_BY_SLOT.get(slot)?.push(card);
}

export const SEASONS = Array.from({ length: 2025 - 1966 + 1 }, (_, index) => 1966 + index);

export const BUCKETS = [
  { id: "roh", label: "Ring of Honor" },
  { id: "undrafted", label: "Undrafted Gems" },
  { id: "trade", label: "Acquired by Trade" },
  { id: "sb", label: "Super Bowl Seasons" },
  { id: "landry", label: "Landry Era" },
  { id: "nineties", label: "90s Dynasty" },
  { id: "heartbreak", label: "Heartbreak Seasons" },
  { id: "y2k", label: "2000s Cowboys" },
] as const;

export type BucketId = (typeof BUCKETS)[number]["id"];

const bucketMembers = new Map<string, Card[]>();
for (const bucket of BUCKETS) {
  bucketMembers.set(
    bucket.id,
    CARDS.filter((card) => card.buckets.includes(bucket.id)),
  );
}
export const BUCKET_CARDS = bucketMembers;

export function cardById(id: string): Card | undefined {
  return CARD_BY_ID.get(id);
}

export function fits(card: Card, slot: SlotId): boolean {
  return card.slots.includes(slot);
}
