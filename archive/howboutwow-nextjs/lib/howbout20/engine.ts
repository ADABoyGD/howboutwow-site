import {
  BUCKET_CARDS,
  BUCKETS,
  CARDS_BY_SEASON,
  CARDS_BY_SLOT,
  SEASONS,
  SLOTS,
  type BucketId,
  type Card,
  type SlotId,
  type WildCardId,
  cardById,
  fits,
} from "./data";

export type Mode = "unlimited" | "daily";

export type SpinSide = {
  kind: "season" | "bucket";
  season?: number;
  bucket?: BucketId;
  label: string;
  cardIds: string[];
};

export type Spin = SpinSide & { index: number; respin: SpinSide };

export type RunPlan = {
  seed: string;
  mode: Mode;
  spins: Spin[];
  positionCall: Record<SlotId, string[]>;
  jerry: Record<SlotId, string[]>;
  slateId: string;
  bossIds: [string, string, string];
};

export type DraftPick = { spinIndex: number; cardId: string; slot: SlotId };

export type DraftActions = {
  picks: DraftPick[];
  audibleSpinIndex?: number;
  setSeason?: { spinIndex: number; season: number };
  ringSpinIndex?: number;
  positionCall?: { spinIndex: number; slot: SlotId; cardId: string };
  alphaPlayerId?: string;
  jerry?: { slot: SlotId; cardId: string };
  coachChallenge?: boolean;
};

export type Roster = Record<SlotId, Card>;

const LEGEND_SEASONS = new Set([1971, 1977, 1992, 1993, 1995, 2007, 2014, 2016]);
const WHAMMY_SEASONS = new Set([1988, 1989, 2000, 2001, 2015]);
const ERAS = [
  { id: "60s70s", from: 1966, to: 1979 },
  { id: "80s", from: 1980, to: 1989 },
  { id: "90s", from: 1990, to: 1999 },
  { id: "00s", from: 2000, to: 2009 },
  { id: "10s", from: 2010, to: 2019 },
  { id: "20s", from: 2020, to: 2025 },
];

const TRIOS = [
  { id: "triplets", name: "The Triplets", qb: "troy-aikman", rb: "emmitt-smith", wr: "michael-irvin", from: 1990, to: 1999, bonus: 4 },
  { id: "captain", name: "Staubach, Dorsett, and Pearson", qb: "roger-staubach", rb: "tony-dorsett", wr: "drew-pearson", from: 1977, to: 1979, bonus: 4 },
  { id: "air", name: "Romo, Murray, and Dez", qb: "tony-romo", rb: "demarco-murray", wr: "dez-bryant", from: 2011, to: 2014, bonus: 4 },
  { id: "modern", name: "Dak, Zeke, and CeeDee", qb: "dak-prescott", rb: "ezekiel-elliott", wr: "ceedee-lamb", from: 2020, to: 2022, bonus: 4 },
];

export const SCHEDULE = [73, 75, 77, 79, 76, 81, 83, 78, 85, 74, 82, 87, 77, 84, 80, 89, 86];

export const SLATES = [
  { id: "1978-gap", name: "1978 Ground-and-Pound", blurb: "Heavy fronts. The run game sets the terms." },
  { id: "1995-balance", name: "1995 Balanced Dynasty", blurb: "A complete roster. One hole shows up fast." },
  { id: "2007-rush", name: "2007 Pass-Rush Gauntlet", blurb: "The quarterback is under siege all afternoon." },
  { id: "2014-air", name: "2014 Air Raid", blurb: "The ball is in the air. The secondary has to travel." },
  { id: "2023-shootout", name: "2023 Modern Shootout", blurb: "Points are cheap. Explosives decide it." },
] as const;

export const BOSSES = [
  { id: "2007-giants", name: "2007 Giants", round: "Divisional", group: 1, rating: 88, blurb: "A pass rush that lives in the backfield." },
  { id: "2014-packers", name: "2014 Packers", round: "Divisional", group: 1, rating: 89, blurb: "Rodgers and a receiving corps that stretches the field." },
  { id: "2016-packers", name: "2016 Packers", round: "Divisional", group: 1, rating: 88, blurb: "Another Packers shootout, another secondary test." },
  { id: "1981-49ers", name: "1981 49ers", round: "NFC Championship", group: 2, rating: 90, blurb: "Montana in a one-score classic." },
  { id: "1994-49ers", name: "1994 49ers", round: "NFC Championship", group: 2, rating: 91, blurb: "Young, Rice, and a defense that can close." },
  { id: "1975-steelers", name: "1975 Steelers", round: "Super Bowl", group: 3, rating: 90, blurb: "The Steel Curtain in Super Bowl X." },
  { id: "1978-steelers", name: "1978 Steelers", round: "Super Bowl", group: 3, rating: 91, blurb: "Ground and pound, then the knockout punch." },
] as const;

export type Boss = (typeof BOSSES)[number];

const ROH_IDS = (BUCKET_CARDS.get("roh") ?? []).map((card) => card.id);
const PLAYABLE_SEASONS = SEASONS.filter((season) => (CARDS_BY_SEASON.get(season) ?? []).some((card) => card.rating >= 72));

export function fnv(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted<T>(rng: () => number, items: { item: T; weight: number }[]): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.item;
  }
  return items[items.length - 1].item;
}

function seasonWeight(season: number): number {
  if (LEGEND_SEASONS.has(season)) return 1.4;
  if (WHAMMY_SEASONS.has(season)) return 0.72;
  return 1;
}

function seasonSide(season: number, recentCards: Set<string>): SpinSide {
  const cards = [...(CARDS_BY_SEASON.get(season) ?? [])].sort((a, b) => sortPool(a, b, recentCards));
  return { kind: "season", season, label: String(season), cardIds: cards.map((card) => card.id) };
}

function bucketSide(bucket: BucketId, recentCards: Set<string>): SpinSide {
  const cards = [...(BUCKET_CARDS.get(bucket) ?? [])].sort((a, b) => sortPool(a, b, recentCards));
  const label = BUCKETS.find((item) => item.id === bucket)?.label ?? bucket;
  return { kind: "bucket", bucket, label, cardIds: cards.map((card) => card.id) };
}

function sortPool(a: Card, b: Card, recent: Set<string>): number {
  const aRecent = recent.has(a.id) ? 1 : 0;
  const bRecent = recent.has(b.id) ? 1 : 0;
  if (aRecent !== bRecent) return aRecent - bRecent;
  return b.rating - a.rating;
}

function pickSeason(rng: () => number, banned: Set<number>, recent: Set<number>, era?: { from: number; to: number }): number | null {
  const pool = PLAYABLE_SEASONS.filter((season) => {
    if (banned.has(season)) return false;
    if (era && (season < era.from || season > era.to)) return false;
    return true;
  });
  if (!pool.length) return null;
  return weighted(
    rng,
    pool.map((season) => ({ item: season, weight: seasonWeight(season) * (recent.has(season) ? 0.22 : 1) })),
  );
}

function usableBuckets(): BucketId[] {
  return BUCKETS.map((bucket) => bucket.id).filter((id) => (BUCKET_CARDS.get(id)?.length ?? 0) >= 8);
}

export function derivePlan(seed: string, mode: Mode, recentSeasons: number[] = [], recentCardIds: string[] = []): RunPlan {
  const rng = mulberry32(fnv(`plan|${seed}`));
  const recent = new Set(mode === "daily" ? [] : recentSeasons);
  const recentCards = new Set(mode === "daily" ? [] : recentCardIds);
  const chosen = new Set<number>();
  const seasonPicks: number[] = [];
  const eraOrder = [...ERAS].sort(() => rng() - 0.5);
  for (const era of eraOrder) {
    if (seasonPicks.length >= 3) break;
    const season = pickSeason(rng, chosen, recent, era);
    if (season) {
      chosen.add(season);
      seasonPicks.push(season);
    }
  }
  let guard = 0;
  while (seasonPicks.length < 6 && guard < 40) {
    guard += 1;
    const season = pickSeason(rng, chosen, recent);
    if (!season) break;
    chosen.add(season);
    seasonPicks.push(season);
  }
  const buckets = usableBuckets();
  const bucketPicks: BucketId[] = [];
  while (bucketPicks.length < 2 && buckets.length) {
    const bucket = weighted(rng, buckets.filter((id) => !bucketPicks.includes(id)).map((id) => ({ item: id, weight: id === "roh" ? 1.3 : 1 })));
    bucketPicks.push(bucket);
  }
  const sides: SpinSide[] = [
    ...seasonPicks.map((season) => seasonSide(season, recentCards)),
    ...bucketPicks.map((bucket) => bucketSide(bucket, recentCards)),
  ];
  for (let index = sides.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [sides[index], sides[swap]] = [sides[swap], sides[index]];
  }
  const spins: Spin[] = sides.slice(0, 8).map((side, index) => {
    let respin: SpinSide | null = null;
    for (let attempt = 0; attempt < 12 && !respin; attempt += 1) {
      if (rng() < 0.7) {
        const season = pickSeason(rng, new Set([...(side.season ? [side.season] : [])]), recent);
        if (season) respin = seasonSide(season, recentCards);
      } else if (buckets.length) {
        const bucket = buckets[Math.floor(rng() * buckets.length)];
        if (bucket !== side.bucket) respin = bucketSide(bucket, recentCards);
      }
    }
    return { index, ...side, respin: respin ?? side };
  });

  const positionCall = {} as Record<SlotId, string[]>;
  for (const slot of SLOTS) {
    const pool = (CARDS_BY_SLOT.get(slot.id) ?? []).filter((card) => card.rating >= 58);
    const picked: Card[] = [];
    const usedPlayers = new Set<string>();
    let attempts = 0;
    while (picked.length < 3 && attempts < 40) {
      attempts += 1;
      const card = weighted(rng, pool.map((item) => ({ item, weight: item.rating })));
      if (usedPlayers.has(card.playerId) || picked.some((item) => item.season === card.season)) continue;
      usedPlayers.add(card.playerId);
      picked.push(card);
    }
    positionCall[slot.id] = picked.map((card) => card.id);
  }

  const jerry = {} as Record<SlotId, string[]>;
  for (const slot of SLOTS) {
    let ids: string[] = [];
    for (let attempt = 0; attempt < 20 && ids.length === 0; attempt += 1) {
      const season = PLAYABLE_SEASONS[Math.floor(rng() * PLAYABLE_SEASONS.length)];
      ids = (CARDS_BY_SEASON.get(season) ?? []).filter((card) => fits(card, slot.id)).map((card) => card.id);
    }
    jerry[slot.id] = ids;
  }

  const slate = SLATES[Math.floor(rng() * SLATES.length)];
  const bossIds = [1, 2, 3].map((group) => {
    const groupBosses = BOSSES.filter((boss) => boss.group === group);
    return groupBosses[Math.floor(rng() * groupBosses.length)].id;
  }) as [string, string, string];

  return { seed, mode, spins, positionCall, jerry, slateId: slate.id, bossIds };
}

export function teamReport(roster: Roster): {
  offense: number;
  defense: number;
  coach: number;
  synergy: number;
  synergyNames: string[];
  weakPenalty: number;
  power: number;
  weakest: Card;
} {
  const offense =
    roster.QB.rating * 0.35 +
    roster.WR.rating * 0.15 +
    roster.FLEX.rating * 0.15 +
    roster.RB.rating * 0.15 +
    roster.OL.rating * 0.2;
  const defense = roster.F7.rating * 0.5 + roster.SEC.rating * 0.5;
  const coach = Math.max(-3, Math.min(3, (roster.HC.rating - 76) * 0.08));
  const synergyBits = synergy(roster);
  const rawSynergy = synergyBits.reduce((sum, bit) => sum + bit.bonus, 0);
  const synergyTotal = Math.min(6, rawSynergy);
  const weakest = SLOTS.map((slot) => roster[slot.id]).reduce((low, card) => (card.rating < low.rating ? card : low));
  const weakPenalty = Math.max(0, 72 - weakest.rating) * 0.4;
  const power = offense * 0.55 + defense * 0.45 + coach + synergyTotal - weakPenalty;
  return {
    offense,
    defense,
    coach,
    synergy: synergyTotal,
    synergyNames: synergyBits.map((bit) => bit.name),
    weakPenalty,
    power,
    weakest,
  };
}

export function synergy(roster: Roster): { name: string; bonus: number }[] {
  const bits: { name: string; bonus: number }[] = [];
  const receiver = roster.WR.playerId === roster.FLEX.playerId ? null : [roster.WR, roster.FLEX];
  for (const trio of TRIOS) {
    const skill = receiver?.find((card) => card.playerId === trio.wr);
    if (!skill) continue;
    if (roster.QB.playerId !== trio.qb || roster.RB.playerId !== trio.rb) continue;
    const years = [roster.QB.season, roster.RB.season, skill.season];
    if (years.every((season) => season >= trio.from && season <= trio.to)) {
      bits.push({ name: trio.name, bonus: trio.bonus });
    }
  }
  if (roster.F7.season >= 1970 && roster.F7.season <= 1978 && roster.SEC.season >= 1970 && roster.SEC.season <= 1978) {
    bits.push({ name: "Doomsday", bonus: 3 });
  } else if (roster.F7.season >= 1992 && roster.F7.season <= 1995 && roster.SEC.season >= 1992 && roster.SEC.season <= 1995) {
    bits.push({ name: "Dynasty defense", bonus: 2.5 });
  }
  const seasonCounts = new Map<number, number>();
  for (const slot of SLOTS) {
    if (slot.id === "HC") continue;
    seasonCounts.set(roster[slot.id].season, (seasonCounts.get(roster[slot.id].season) ?? 0) + 1);
  }
  if ([...seasonCounts.values()].some((count) => count >= 3)) {
    bits.push({ name: "Same-season stack", bonus: 1.5 });
  }
  const seasons = SLOTS.filter((slot) => slot.id !== "HC").map((slot) => roster[slot.id].season).sort((a, b) => a - b);
  const median = seasons[Math.floor(seasons.length / 2)];
  if (Math.abs(roster.HC.season - median) <= 3) bits.push({ name: "Coach fit", bonus: 1 });
  return bits;
}

function slateDelta(slateId: string, roster: Roster): { delta: number; notes: string[] } {
  const notes: string[] = [];
  let delta = 0;
  if (slateId === "1978-gap") {
    if (roster.OL.rating < 76) {
      delta -= 4.2;
      notes.push(`${roster.OL.name} got mauled when the ground game got physical.`);
    } else if (roster.OL.rating >= 88 && roster.RB.rating >= 84) {
      delta += 2.8;
      notes.push(`${roster.OL.name} and ${roster.RB.name} took over on the ground.`);
    }
    if (roster.F7.rating >= 86) {
      delta += 1.4;
      notes.push(`${roster.F7.name} set the edge and the run never got started.`);
    }
  } else if (slateId === "1995-balance") {
    const ratings = SLOTS.filter((slot) => slot.id !== "HC").map((slot) => roster[slot.id].rating);
    const spread = Math.max(...ratings) - Math.min(...ratings);
    if (spread >= 28) {
      delta -= 3.2;
      notes.push("The roster had a star and a hole, and the hole won the argument.");
    } else if (spread <= 16) {
      delta += 2.2;
      notes.push("Balanced across the roster, the way a 90s championship team looks.");
    }
  } else if (slateId === "2007-rush") {
    if (roster.OL.rating < 78) {
      delta -= 4.6;
      notes.push(`${roster.OL.name} spent the day on skates against the pass rush.`);
    } else if (roster.OL.rating >= 88) {
      delta += 2.6;
      notes.push(`${roster.OL.name} kept the pocket clean all season.`);
    }
  } else if (slateId === "2014-air") {
    if (roster.SEC.rating < 76) {
      delta -= 4.8;
      notes.push(`${roster.SEC.name} got exposed when the ball went downfield.`);
    } else if (roster.SEC.rating >= 86) {
      delta += 2.6;
      notes.push(`${roster.SEC.name} traveled with the receivers and closed the air raid.`);
    }
  } else if (slateId === "2023-shootout") {
    if (roster.SEC.rating < 78 || roster.WR.rating < 78) {
      delta -= 3.4;
      notes.push("Explosives went both ways, and the weaker skill group lost the trade.");
    }
    if (roster.QB.rating >= 88 && roster.WR.rating >= 88) {
      delta += 2.8;
      notes.push(`${roster.QB.name} to ${roster.WR.name} was the explosive the slate asked for.`);
    }
  }
  return { delta, notes };
}

function bossDelta(boss: Boss, roster: Roster): { delta: number; note: string } {
  if (boss.id === "2007-giants") {
    if (roster.OL.rating >= 88) return { delta: 3.2, note: `${roster.OL.name} neutralized the Giants front four.` };
    if (roster.OL.rating < 80) return { delta: -5, note: `${roster.OL.name} never settled the Giants front four.` };
  }
  if (boss.id === "2014-packers" || boss.id === "2016-packers") {
    if (roster.SEC.rating < 78) return { delta: -5.2, note: `${roster.SEC.name} got exposed against Rodgers.` };
    if (roster.SEC.rating >= 86) return { delta: 2.8, note: `${roster.SEC.name} stayed with the Packers receivers.` };
  }
  if (boss.id === "1981-49ers") {
    const front = (roster.F7.rating + roster.SEC.rating) / 2;
    if (front < 78) return { delta: -3.6, note: "Montana had answers every time the defense needed a stop." };
    if (front >= 88) return { delta: 2.4, note: `${roster.F7.name} and ${roster.SEC.name} took the last possession away.` };
  }
  if (boss.id === "1994-49ers") {
    if (roster.SEC.rating < 80) return { delta: -4.2, note: `${roster.SEC.name} could not match Rice when the field stretched.` };
    if (roster.F7.rating >= 88) return { delta: 2.2, note: `${roster.F7.name} made Young hold the ball.` };
  }
  if (boss.id === "1975-steelers" || boss.id === "1978-steelers") {
    if (roster.F7.rating < 78 || roster.RB.rating < 74) {
      return { delta: -4.4, note: `The Steelers punished a one-dimensional attack. ${roster.F7.name} needed more help.` };
    }
    if (roster.F7.rating >= 86 && roster.RB.rating >= 84) {
      return { delta: 2.6, note: `${roster.RB.name} and ${roster.F7.name} matched the Steelers at their own game.` };
    }
  }
  return { delta: 0, note: "" };
}

function winProb(power: number, opponent: number): number {
  const exponent = (power - opponent) / 7.4;
  return 1 / (1 + Math.exp(-exponent));
}

function roll(seed: string, rosterKey: string, label: string): number {
  return mulberry32(fnv(`${seed}|${rosterKey}|${label}`))();
}

export function rosterKey(roster: Roster): string {
  return SLOTS.map((slot) => `${slot.id}:${roster[slot.id].id}`).join(",");
}

export type SimResult = {
  wins: number;
  losses: number;
  playoffWins: number;
  qualified: boolean;
  perfect: boolean;
  tier: string;
  games: { win: boolean }[];
  bosses: { id: string; name: string; round: string; win: boolean; rematch?: boolean }[];
  note: string;
  nearMiss: string;
  weakestName: string;
  weakestSlot: string;
  points: number;
  power: number;
  synergyNames: string[];
};

export function simulate(seed: string, roster: Roster, slateId: string, bossIds: string[], challenge: boolean): SimResult {
  const report = teamReport(roster);
  const slate = slateDelta(slateId, roster);
  const key = rosterKey(roster);
  const power = report.power + slate.delta;
  const games = SCHEDULE.map((opponent, index) => ({ win: roll(seed, key, `reg-${index}`) < winProb(power, opponent) }));
  const wins = games.filter((game) => game.win).length;
  const bosses: SimResult["bosses"] = [];
  let playoffWins = 0;
  let challengeLeft = challenge;
  const bossNotes: string[] = [];
  if (wins >= 10) {
    for (const bossId of bossIds) {
      const boss = BOSSES.find((item) => item.id === bossId);
      if (!boss) continue;
      const effect = bossDelta(boss, roster);
      const chance = winProb(power + effect.delta, boss.rating);
      let win = roll(seed, key, `boss-${boss.id}`) < chance;
      let rematch = false;
      if (!win && challengeLeft) {
        challengeLeft = false;
        rematch = true;
        win = roll(seed, key, `rematch-${boss.id}`) < chance;
      }
      bosses.push({ id: boss.id, name: boss.name, round: boss.round, win, rematch });
      if (effect.note) bossNotes.push(effect.note);
      if (!win) break;
      playoffWins += 1;
    }
  }
  const perfect = wins === 17 && playoffWins === 3;
  const tier = tierName(wins, playoffWins, bosses);
  const note = bossNotes.filter(Boolean).slice(-1)[0] || slate.notes[0] || `${report.weakest.name} was the slot opponents kept attacking.`;
  const nearMiss =
    wins === 16 ? "One game from 17-0." : bosses.length && !bosses[bosses.length - 1].win ? `Lost the ${bosses[bosses.length - 1].round} to the ${bosses[bosses.length - 1].name}.` : "";
  const weakestSlot = SLOTS.find((slot) => roster[slot.id].id === report.weakest.id)?.label ?? report.weakest.position;
  return {
    wins,
    losses: 17 - wins,
    playoffWins,
    qualified: wins >= 10,
    perfect,
    tier,
    games,
    bosses,
    note,
    nearMiss,
    weakestName: `${report.weakest.season} ${report.weakest.name}`,
    weakestSlot,
    points: scoreRun(wins, playoffWins, perfect),
    power: report.power,
    synergyNames: report.synergyNames,
  };
}

export function scoreRun(wins: number, playoffWins: number, perfect: boolean): number {
  return wins * 10 + playoffWins * 40 + (wins === 17 ? 30 : 0) + (perfect ? 400 : 0);
}

export function tierName(wins: number, playoffWins: number, bosses: { win: boolean; round: string }[]): string {
  if (wins === 17 && playoffWins === 3) return "20-0";
  if (playoffWins === 3) return "Super Bowl champion";
  const last = bosses[bosses.length - 1];
  if (last && !last.win && last.round === "Super Bowl") return "Super Bowl loss";
  if (last && !last.win && last.round === "NFC Championship") return "NFC Championship loss";
  if (last && !last.win && last.round === "Divisional") return "Divisional loss";
  if (wins <= 4) return "1989 vibes";
  return "Missed the playoffs";
}

type Resolved = { ok: true; roster: Roster } | { ok: false; error: string };

export function resolveRoster(plan: RunPlan, wildcards: WildCardId[], actions: DraftActions): Resolved {
  if (wildcards.length !== 2 || new Set(wildcards).size !== 2) return { ok: false, error: "Pick exactly 2 Wild Cards." };
  const owned = new Set(wildcards);
  const pools = plan.spins.map((spin) => ({ pool: [...spin.cardIds], tag: "" as string }));
  const mark = (index: number, tag: string, pool: string[]) => {
    const spin = pools[index];
    if (!spin) return "That spin is not in this run.";
    if (spin.tag) return "One spin can take only one reel change.";
    spin.tag = tag;
    spin.pool = pool;
    return "";
  };
  if (actions.audibleSpinIndex !== undefined) {
    if (!owned.has("audible")) return { ok: false, error: "Audible is not in this loadout." };
    const error = mark(actions.audibleSpinIndex, "audible", plan.spins[actions.audibleSpinIndex]?.respin.cardIds ?? []);
    if (error) return { ok: false, error };
  }
  if (actions.setSeason) {
    if (!owned.has("set-season")) return { ok: false, error: "Set the Season is not in this loadout." };
    const seasonCards = CARDS_BY_SEASON.get(actions.setSeason.season) ?? [];
    if (actions.setSeason.season < 1966 || actions.setSeason.season > 2025 || !seasonCards.length) {
      return { ok: false, error: "That season is outside the Cowboys pool." };
    }
    const error = mark(actions.setSeason.spinIndex, "season", seasonCards.map((card) => card.id));
    if (error) return { ok: false, error };
  }
  if (actions.ringSpinIndex !== undefined) {
    if (!owned.has("ring")) return { ok: false, error: "Ring of Honor is not in this loadout." };
    const error = mark(actions.ringSpinIndex, "ring", ROH_IDS);
    if (error) return { ok: false, error };
  }
  if (actions.positionCall) {
    if (!owned.has("position-call")) return { ok: false, error: "Position Call is not in this loadout." };
    const options = plan.positionCall[actions.positionCall.slot] ?? [];
    if (!options.includes(actions.positionCall.cardId)) return { ok: false, error: "That card was not one of the three Position Call spins." };
    const error = mark(actions.positionCall.spinIndex, "position", options);
    if (error) return { ok: false, error };
  }
  if (actions.picks.length !== 8) return { ok: false, error: "The roster needs 8 picks." };
  const roster = {} as Roster;
  const seenSlots = new Set<SlotId>();
  const seenPlayers = new Set<string>();
  const uses = new Map<number, number>();
  let doubled = false;
  for (const pick of actions.picks) {
    const pool = pools[pick.spinIndex];
    if (!pool) return { ok: false, error: "A pick points at a missing spin." };
    const nextUses = (uses.get(pick.spinIndex) ?? 0) + 1;
    if (nextUses > 2) return { ok: false, error: "A spin cannot yield more than two picks." };
    if (nextUses === 2) {
      if (!owned.has("double-dip") || doubled || pool.tag === "position") {
        return { ok: false, error: "Double Dip can be used once, on a normal reel." };
      }
      doubled = true;
    }
    uses.set(pick.spinIndex, nextUses);
    if (!pool.pool.includes(pick.cardId)) return { ok: false, error: "That player is not in the spin you drafted from." };
    const card = cardById(pick.cardId);
    if (!card || !fits(card, pick.slot)) return { ok: false, error: `${card?.name ?? "That card"} does not fit ${pick.slot}.` };
    if (pool.tag === "position" && actions.positionCall && pick.slot !== actions.positionCall.slot) {
      return { ok: false, error: "Position Call only fills the slot you called." };
    }
    if (seenSlots.has(pick.slot)) return { ok: false, error: "Each slot is filled once." };
    if (seenPlayers.has(card.playerId)) return { ok: false, error: "One card per player each run." };
    seenSlots.add(pick.slot);
    seenPlayers.add(card.playerId);
    roster[pick.slot] = card;
  }
  if (seenSlots.size !== 8) return { ok: false, error: "Every slot has to be filled." };
  if (actions.alphaPlayerId) {
    if (!owned.has("alpha")) return { ok: false, error: "Alpha Season is not in this loadout." };
    const slot = SLOTS.find((item) => roster[item.id]?.playerId === actions.alphaPlayerId);
    if (!slot) return { ok: false, error: "Alpha Season has to upgrade someone on the roster." };
    const peak = cardById(roster[slot.id].peakId);
    if (!peak || !fits(peak, slot.id)) return { ok: false, error: "That player has no peak season for this slot." };
    roster[slot.id] = peak;
  }
  if (actions.jerry) {
    if (!owned.has("jerry")) return { ok: false, error: "Jerry Pick is not in this loadout." };
    const options = plan.jerry[actions.jerry.slot] ?? [];
    if (!options.includes(actions.jerry.cardId)) return { ok: false, error: "Jerry Pick has to come from the fresh spin." };
    const card = cardById(actions.jerry.cardId);
    if (!card || !fits(card, actions.jerry.slot)) return { ok: false, error: "Jerry Pick does not fit that slot." };
    for (const slot of SLOTS) {
      if (slot.id !== actions.jerry.slot && roster[slot.id].playerId === card.playerId) {
        return { ok: false, error: "That player is already on the roster." };
      }
    }
    roster[actions.jerry.slot] = card;
  }
  if (actions.coachChallenge && !owned.has("challenge")) return { ok: false, error: "Coach's Challenge is not in this loadout." };
  return { ok: true, roster };
}

type BestMod = {
  audible?: number;
  ring?: number;
  setSeason?: number;
  positionSpin?: number;
  positionSlot?: SlotId;
  doubleDip?: number;
};

function modKey(mod: BestMod): string {
  return [mod.audible ?? "", mod.ring ?? "", mod.setSeason ?? "", mod.positionSpin ?? "", mod.positionSlot ?? "", mod.doubleDip ?? ""].join("|");
}

function spinTaken(mod: BestMod, index: number): boolean {
  return mod.audible === index || mod.ring === index || mod.setSeason === index || mod.positionSpin === index;
}

function bestMods(wildcards: WildCardId[]): BestMod[] {
  let mods: BestMod[] = [{}];
  for (const card of wildcards) {
    const next: BestMod[] = [];
    for (const mod of mods) {
      next.push(mod);
      if (card === "audible") {
        for (let index = 0; index < 8; index += 1) if (!spinTaken(mod, index)) next.push({ ...mod, audible: index });
      } else if (card === "ring") {
        for (let index = 0; index < 8; index += 1) if (!spinTaken(mod, index)) next.push({ ...mod, ring: index });
      } else if (card === "set-season") {
        for (let index = 0; index < 8; index += 1) if (!spinTaken(mod, index)) next.push({ ...mod, setSeason: index });
      } else if (card === "position-call") {
        for (let index = 0; index < 8; index += 1) {
          if (spinTaken(mod, index)) continue;
          for (const slot of SLOTS) next.push({ ...mod, positionSpin: index, positionSlot: slot.id });
        }
      } else if (card === "double-dip") {
        for (let index = 0; index < 8; index += 1) next.push({ ...mod, doubleDip: index });
      }
    }
    const seen = new Set<string>();
    mods = next.filter((mod) => {
      const key = modKey(mod);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  return mods;
}

const ELITE_IDS = SLOTS.flatMap((slot) => {
  const best = [...(CARDS_BY_SLOT.get(slot.id) ?? [])].sort((a, b) => b.rating - a.rating)[0];
  return best ? [best.id] : [];
});

const RING_SHORT = SLOTS.flatMap((slot) =>
  (BUCKET_CARDS.get("roh") ?? [])
    .filter((card) => fits(card, slot.id))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 2)
    .map((card) => card.id),
);

function poolsFor(plan: RunPlan, mod: BestMod): { uses: number; cards: Card[] }[] {
  return plan.spins.map((spin, index) => {
    let ids = spin.cardIds;
    if (mod.audible === index) ids = spin.respin.cardIds;
    if (mod.ring === index) ids = RING_SHORT;
    if (mod.setSeason === index) ids = ELITE_IDS;
    if (mod.positionSpin === index && mod.positionSlot) ids = plan.positionCall[mod.positionSlot] ?? [];
    const cards = ids.map((id) => cardById(id)).filter((card): card is Card => Boolean(card));
    return { uses: mod.doubleDip === index && mod.positionSpin !== index ? 2 : 1, cards };
  });
}

function searchFill(pools: { uses: number; cards: Card[] }[]): Roster | null {
  const order: SlotId[] = ["HC", "OL", "SEC", "F7", "QB", "RB", "WR", "FLEX"];
  const best: { roster: Roster | null; power: number } = { roster: null, power: -Infinity };
  const roster = {} as Roster;
  const used = new Set<string>();
  const counts = pools.map(() => 0);
  const walk = (depth: number) => {
    if (depth === order.length) {
      const power = teamReport(roster).power;
      if (power > best.power) {
        best.roster = { ...roster };
        best.power = power;
      }
      return;
    }
    const slot = order[depth];
    const options: { pool: number; card: Card }[] = [];
    for (let index = 0; index < pools.length; index += 1) {
      if (counts[index] >= pools[index].uses) continue;
      for (const card of pools[index].cards) {
        if (!fits(card, slot) || used.has(card.playerId)) continue;
        options.push({ pool: index, card });
      }
    }
    options.sort((a, b) => b.card.rating - a.card.rating);
    const seen = new Set<string>();
    let tried = 0;
    for (const option of options) {
      if (seen.has(option.card.id)) continue;
      seen.add(option.card.id);
      tried += 1;
      if (tried > 2) break;
      roster[slot] = option.card;
      used.add(option.card.playerId);
      counts[option.pool] += 1;
      walk(depth + 1);
      counts[option.pool] -= 1;
      used.delete(option.card.playerId);
    }
  };
  walk(0);
  return best.roster;
}

function withAlpha(roster: Roster): Roster {
  let best = roster;
  let power = teamReport(roster).power;
  for (const slot of SLOTS) {
    const peak = cardById(roster[slot.id].peakId);
    if (!peak || peak.id === roster[slot.id].id || !fits(peak, slot.id)) continue;
    const next = { ...roster, [slot.id]: peak };
    const nextPower = teamReport(next).power;
    if (nextPower > power) {
      best = next;
      power = nextPower;
    }
  }
  return best;
}

function withJerry(plan: RunPlan, roster: Roster): Roster {
  let best = roster;
  let power = teamReport(roster).power;
  for (const slot of SLOTS) {
    for (const id of plan.jerry[slot.id] ?? []) {
      const card = cardById(id);
      if (!card || !fits(card, slot.id)) continue;
      if (SLOTS.some((item) => item.id !== slot.id && roster[item.id].playerId === card.playerId)) continue;
      const next = { ...roster, [slot.id]: card };
      const nextPower = teamReport(next).power;
      if (nextPower > power) {
        best = next;
        power = nextPower;
      }
    }
  }
  return best;
}

export function bestRoster(plan: RunPlan, wildcards: WildCardId[]): Roster | null {
  let best: Roster | null = null;
  let power = -Infinity;
  for (const mod of bestMods(wildcards)) {
    const filled = searchFill(poolsFor(plan, mod));
    if (!filled) continue;
    let roster = filled;
    if (wildcards.includes("alpha")) roster = withAlpha(roster);
    if (wildcards.includes("jerry")) roster = withJerry(plan, roster);
    const nextPower = teamReport(roster).power;
    if (nextPower > power) {
      power = nextPower;
      best = roster;
    }
  }
  return best;
}

export function chicagoDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function weekKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(value.weekday);
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  const utc = new Date(Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day)));
  utc.setUTCDate(utc.getUTCDate() - mondayOffset);
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${utc.getUTCFullYear()}-${month}-${day}`;
}

export function dailyNumber(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  const start = Date.UTC(2026, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86400000) + 1;
}

export function publicName(name: string | undefined): string {
  const clean = (name ?? "").replace(/[<>\n\r]/g, "").trim().slice(0, 24);
  if (!clean || (clean.includes("@") && clean.includes("."))) return "Anonymous";
  return clean;
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

export function evaluate(plan: RunPlan, wildcards: WildCardId[], actions: DraftActions) {
  const resolved = resolveRoster(plan, wildcards, actions);
  if (!resolved.ok) return resolved;
  const sim = simulate(plan.seed, resolved.roster, plan.slateId, plan.bossIds, Boolean(actions.coachChallenge));
  const best = bestRoster(plan, wildcards);
  const bestSim = best
    ? simulate(plan.seed, best, plan.slateId, plan.bossIds, wildcards.includes("challenge"))
    : null;
  return { ok: true as const, roster: resolved.roster, sim, best, bestSim };
}
