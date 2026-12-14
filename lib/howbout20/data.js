import CARDS from '../../data/howbout20/cards.json' with { type: 'json' };

export { CARDS };

export const SLOTS = [
  { id: 'QB', label: 'QB', hint: 'Quarterback' },
  { id: 'RB', label: 'RB', hint: 'Running back' },
  { id: 'WR', label: 'WR', hint: 'Wide receiver' },
  { id: 'FLEX', label: 'WR/TE', hint: 'Flex receiver' },
  { id: 'OL', label: 'OL Anchor', hint: 'Offensive line' },
  { id: 'F7', label: 'Front 7', hint: 'Front seven' },
  { id: 'SEC', label: 'Secondary', hint: 'Secondary' },
  { id: 'HC', label: 'Head Coach', hint: 'Head coach' },
];

export const WILD_CARDS = [
  { id: 'set-season', name: 'Set the Season', detail: 'Override one spin and choose any Cowboys season from 1966 to 2025. Legend seasons in that year stay rare.' },
  { id: 'audible', name: 'Audible', detail: 'Re-spin the current reel once before you lock a pick.' },
  { id: 'alpha', name: 'Alpha Season', detail: 'Try to upgrade a drafted player toward their best season. A legend peak uses the same rare odds and is not guaranteed.' },
  { id: 'jerry', name: 'Jerry Pick', detail: 'At the end of the draft, swap one player for a fresh spin at the same position.' },
  { id: 'double-dip', name: 'Double Dip', detail: 'Draft two players from one single spin.' },
  { id: 'ring', name: 'Ring of Honor', detail: 'Turn one spin into a Ring of Honor pool. Legend seasons in that pool stay rare.' },
  { id: 'position-call', name: 'Position Call', detail: 'Pick one open slot and spin three Cowboys seasons at that position.' },
  { id: 'challenge', name: "Coach's Challenge", detail: 'If you lose a Playoff Boss game, force one rematch.' },
];

export const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export const CARDS_BY_SEASON = new Map();
export const CARDS_BY_SLOT = new Map();
for (const slot of SLOTS) CARDS_BY_SLOT.set(slot.id, []);
for (const card of CARDS) {
  const seasonCards = CARDS_BY_SEASON.get(card.season) ?? [];
  seasonCards.push(card);
  CARDS_BY_SEASON.set(card.season, seasonCards);
  for (const slot of card.slots) CARDS_BY_SLOT.get(slot)?.push(card);
}

export const SEASONS = Array.from({ length: 2025 - 1966 + 1 }, (_, index) => 1966 + index);

export const BUCKETS = [
  { id: 'roh', label: 'Ring of Honor' },
  { id: 'undrafted', label: 'Undrafted Gems' },
  { id: 'trade', label: 'Acquired by Trade' },
  { id: 'sb', label: 'Super Bowl Seasons' },
  { id: 'landry', label: 'Landry Era' },
  { id: 'nineties', label: '90s Dynasty' },
  { id: 'heartbreak', label: 'Heartbreak Seasons' },
  { id: 'y2k', label: '2000s Cowboys' },
];

const bucketMembers = new Map();
for (const bucket of BUCKETS) {
  bucketMembers.set(bucket.id, CARDS.filter((card) => card.buckets.includes(bucket.id)));
}
export const BUCKET_CARDS = bucketMembers;

export function cardById(id) {
  return CARD_BY_ID.get(id);
}

export function fits(card, slot) {
  return card.slots.includes(slot);
}
