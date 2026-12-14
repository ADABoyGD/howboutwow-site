import {
  BUCKET_CARDS,
  BUCKETS,
  CARDS_BY_SEASON,
  CARDS_BY_SLOT,
  SEASONS,
  SLOTS,
  cardById,
  fits
} from "./data.js";
const LEGEND_SEASONS = /* @__PURE__ */ new Set([1971, 1977, 1992, 1993, 1995, 2007, 2014, 2016]);
const WHAMMY_SEASONS = /* @__PURE__ */ new Set([1988, 1989, 2e3, 2001, 2015]);
const ERAS = [
  { id: "60s70s", from: 1966, to: 1979 },
  { id: "80s", from: 1980, to: 1989 },
  { id: "90s", from: 1990, to: 1999 },
  { id: "00s", from: 2e3, to: 2009 },
  { id: "10s", from: 2010, to: 2019 },
  { id: "20s", from: 2020, to: 2025 }
];
const TRIOS = [
  { id: "triplets", name: "The Triplets", qb: "troy-aikman", rb: "emmitt-smith", wr: "michael-irvin", from: 1990, to: 1999, bonus: 4 },
  { id: "captain", name: "Staubach, Dorsett, and Pearson", qb: "roger-staubach", rb: "tony-dorsett", wr: "drew-pearson", from: 1977, to: 1979, bonus: 4 },
  { id: "air", name: "Romo, Murray, and Dez", qb: "tony-romo", rb: "demarco-murray", wr: "dez-bryant", from: 2011, to: 2014, bonus: 4 },
  { id: "modern", name: "Dak, Zeke, and CeeDee", qb: "dak-prescott", rb: "ezekiel-elliott", wr: "ceedee-lamb", from: 2020, to: 2022, bonus: 4 }
];
const SCHEDULE = [67, 69, 71, 73, 70, 75, 77, 72, 79, 68, 76, 81, 71, 78, 74, 83, 80];
const SLATES = [
  { id: "1978-gap", name: "1978 Ground-and-Pound", blurb: "Heavy fronts. The run game sets the terms." },
  { id: "1995-balance", name: "1995 Balanced Dynasty", blurb: "A complete roster. One hole shows up fast." },
  { id: "2007-rush", name: "2007 Pass-Rush Gauntlet", blurb: "The quarterback is under siege all afternoon." },
  { id: "2014-air", name: "2014 Air Raid", blurb: "The ball is in the air. The secondary has to travel." },
  { id: "2023-shootout", name: "2023 Modern Shootout", blurb: "Points are cheap. Explosives decide it." }
];
const ROUND_NAMES = ["Wild Card", "Divisional", "NFC Championship", "Super Bowl"];
// Conference logic is hard: Wild Card, Divisional, and NFC Championship are
// NFC teams only. The Super Bowl opponent is AFC only. No exceptions for
// famous teams. 2019 Chiefs can only show up in the Super Bowl.
const boss = (id, name, group, rating, conference, style = "balanced", extra = {}) => ({
  id, name, round: ROUND_NAMES[group], group, rating, conference, style,
  elite: Boolean(extra.elite), weak: Boolean(extra.weak),
  blurb: extra.blurb || "", scout: extra.scout || "", vulnerability: extra.vulnerability || "",
  counter: extra.counter || "", record: extra.record || ""
});
const BOSSES = [
  // Wild Card: NFC only, solid playoff teams
  boss("2019-seahawks","2019 Seahawks",0,87,"NFC","pass"), boss("2021-cardinals","2021 Cardinals",0,86,"NFC","pass"),
  boss("2018-bears","2018 Bears",0,87,"NFC","front"), boss("2020-rams","2020 Rams",0,87,"NFC","front"),
  boss("2013-saints","2013 Saints",0,88,"NFC","pass"), boss("2006-eagles","2006 Eagles",0,86,"NFC","balanced"),
  boss("2019-vikings","2019 Vikings",0,86,"NFC","run"), boss("2023-packers","2023 Packers",0,85,"NFC","pass"),
  boss("2012-vikings","2012 Vikings",0,85,"NFC","run"), boss("1987-vikings","1987 Vikings",0,85,"NFC","balanced"),
  boss("1998-cardinals","1998 Cardinals",0,84,"NFC","balanced"), boss("2016-lions","2016 Lions",0,84,"NFC","pass"),
  boss("2021-49ers","2021 49ers",0,88,"NFC","run"), boss("2017-falcons","2017 Falcons",0,86,"NFC","pass"),
  // Wild Card: historic weak NFC teams
  boss("1976-buccaneers","1976 Buccaneers",0,60,"NFC","balanced",{weak:true}), boss("2008-lions","2008 Lions",0,62,"NFC","balanced",{weak:true}),
  boss("2009-rams","2009 Rams",0,64,"NFC","balanced",{weak:true}), boss("1980-saints","1980 Saints",0,65,"NFC","balanced",{weak:true}),
  boss("2023-panthers","2023 Panthers",0,65,"NFC","balanced",{weak:true}), boss("2001-panthers","2001 Panthers",0,63,"NFC","balanced",{weak:true}),
  boss("2007-falcons","2007 Falcons",0,66,"NFC","balanced",{weak:true}), boss("2000-cardinals","2000 Cardinals",0,64,"NFC","balanced",{weak:true}),
  boss("2010-panthers","2010 Panthers",0,64,"NFC","balanced",{weak:true}), boss("2024-giants","2024 Giants",0,65,"NFC","balanced",{weak:true}),
  boss("2016-49ers","2016 49ers",0,66,"NFC","balanced",{weak:true}), boss("1999-eagles","1999 Eagles",0,67,"NFC","balanced",{weak:true}),
  // Divisional: NFC only
  boss("2007-giants","2007 Giants",1,88,"NFC","front"), boss("2014-packers","2014 Packers",1,89,"NFC","pass"),
  boss("2016-packers","2016 Packers",1,88,"NFC","pass"), boss("2022-49ers","2022 49ers",1,90,"NFC","run",{elite:true,record:"13-4, beat Dallas 19-12 in the divisional round, lost the NFC Championship 7-31 at Philadelphia",scout:"13-4 under Kyle Shanahan, first in the NFL in points allowed.",vulnerability:"Bottle the offense.",counter:"Let them play and the front takes the afternoon."}),
  boss("1966-packers","1966 Packers",1,91,"NFC","run",{elite:true,record:"12-2, beat Dallas 34-27 for the NFL title, won Super Bowl I 35-10",scout:"12-2 under Vince Lombardi. The defense led the NFL in points allowed (163).",vulnerability:"A real run game. Dallas rushed for 187 yards in the NFL title game.",counter:"Without a run game, Bart Starr and the defense take over."}),
  boss("1995-49ers","1995 49ers",1,89,"NFC","pass"), boss("2002-eagles","2002 Eagles",1,89,"NFC","front"),
  boss("2009-vikings","2009 Vikings",1,90,"NFC","pass"), boss("2011-49ers","2011 49ers",1,90,"NFC","front"),
  boss("2017-eagles","2017 Eagles",1,90,"NFC","balanced"), boss("2018-saints","2018 Saints",1,90,"NFC","pass"),
  boss("2020-packers","2020 Packers",1,90,"NFC","pass"), boss("1992-49ers","1992 49ers",1,90,"NFC","pass"),
  boss("1979-buccaneers","1979 Buccaneers",1,87,"NFC","front"), boss("2003-eagles","2003 Eagles",1,88,"NFC","front"),
  boss("2020-washington","2020 Washington",1,73,"NFC","front",{weak:true}), boss("2010-seahawks","2010 Seahawks",1,74,"NFC","balanced",{weak:true}),
  boss("2014-panthers","2014 Panthers",1,75,"NFC","run",{weak:true}), boss("2019-eagles","2019 Eagles",1,76,"NFC","balanced",{weak:true}),
  boss("2006-seahawks","2006 Seahawks",1,76,"NFC","balanced",{weak:true}), boss("1997-buccaneers","1997 Buccaneers",1,77,"NFC","front",{weak:true}),
  // NFC Championship: NFC only, historic greats
  boss("1981-49ers","1981 49ers",2,90,"NFC","pass"), boss("1994-49ers","1994 49ers",2,91,"NFC","pass"),
  boss("1967-packers","1967 Packers",2,93,"NFC","run",{elite:true,record:"9-4-1, beat Dallas 21-17 for the NFL title, won Super Bowl II 33-14",scout:"9-4-1 under Vince Lombardi. The NFL title game was 21-17 over Dallas. Bart Starr was sacked 8 times.",vulnerability:"Get to the quarterback.",counter:"No pass rush, and the sneak still wins it."}),
  boss("1991-redskins","1991 Redskins",2,93,"NFC","balanced",{elite:true,record:"14-2, won Super Bowl XXVI 37-24",scout:"14-2 under Joe Gibbs. First in points scored (485) and second in points allowed (224).",vulnerability:"Only a full defense slows that sheet.",counter:"One side goes light and the points pile up."}),
  boss("1985-bears","1985 Bears",2,94,"NFC","front",{elite:true,record:"15-1, won Super Bowl XX 46-10",scout:"15-1 under Mike Ditka. The defense led the NFL in points allowed (198). The only loss was 38-24 at Miami.",vulnerability:"A passing game, the shape of the only loss, 38-24 at Miami.",counter:"A soft line gets buried."}),
  boss("1984-49ers","1984 49ers",2,93,"NFC","balanced"), boss("1989-49ers","1989 49ers",2,94,"NFC","pass"),
  boss("2013-seahawks","2013 Seahawks",2,93,"NFC","front"), boss("1998-vikings","1998 Vikings",2,93,"NFC","pass"),
  boss("1986-giants","1986 Giants",2,92,"NFC","front"), boss("2001-rams","2001 Rams",2,93,"NFC","pass"),
  boss("2015-panthers","2015 Panthers",2,92,"NFC","run"), boss("2022-eagles","2022 Eagles",2,92,"NFC","balanced"),
  boss("1990-giants","1990 Giants",2,91,"NFC","front"), boss("2014-seahawks","2014 Seahawks",2,91,"NFC","front"),
  boss("2019-49ers","2019 49ers",2,91,"NFC","run"), boss("2023-49ers","2023 49ers",2,91,"NFC","run"),
  boss("1977-vikings","1977 Vikings",2,90,"NFC","balanced"), boss("1999-rams","1999 Rams",2,93,"NFC","pass"),
  boss("2008-cardinals-conf","2008 Cardinals",2,82,"NFC","pass",{weak:true}), boss("1979-rams-conf","1979 Rams",2,81,"NFC","balanced",{weak:true}),
  boss("2011-giants-conf","2011 Giants",2,82,"NFC","pass",{weak:true}), boss("2003-panthers","2003 Panthers",2,83,"NFC","front",{weak:true}),
  boss("1987-redskins","1987 Redskins",2,84,"NFC","balanced",{weak:true}),
  // Super Bowl: AFC only
  boss("2007-patriots","2007 Patriots",3,94,"AFC","pass",{elite:true,record:"16-0, lost Super Bowl XLII 14-17",scout:"16-0 under Bill Belichick. 589 points, first in the NFL.",vulnerability:"Make it a one-score game.",counter:"If the defense cannot make it one score, 589 points bury the afternoon."}),
  boss("1972-dolphins","1972 Dolphins",3,97,"AFC","run",{elite:true,record:"14-0, then 17-0, won Super Bowl VII 14-7",scout:"14-0 under Don Shula, then 17-0. They led the NFL in points scored and points allowed.",vulnerability:"Stop the run.",counter:"Let the run game go and a 17-0 team grinds the clock out."}),
  boss("1975-steelers","1975 Steelers",3,92,"AFC","front"), boss("1978-steelers","1978 Steelers",3,93,"AFC","balanced"),
  boss("2019-chiefs","2019 Chiefs",3,93,"AFC","pass"), boss("1970-colts","1970 Colts",3,90,"AFC","balanced"),
  boss("2022-chiefs","2022 Chiefs",3,93,"AFC","pass"), boss("2016-patriots","2016 Patriots",3,93,"AFC","balanced"),
  boss("2015-broncos","2015 Broncos",3,91,"AFC","front"), boss("2006-colts","2006 Colts",3,91,"AFC","pass"),
  boss("1998-broncos","1998 Broncos",3,93,"AFC","run"), boss("1990-bills","1990 Bills",3,91,"AFC","pass"),
  boss("1992-bills","1992 Bills",3,90,"AFC","pass"), boss("1983-raiders","1983 Raiders",3,91,"AFC","balanced"),
  boss("1976-raiders","1976 Raiders",3,92,"AFC","balanced"), boss("1974-steelers","1974 Steelers",3,91,"AFC","front"),
  boss("2000-ravens","2000 Ravens",3,91,"AFC","front"), boss("2023-chiefs","2023 Chiefs",3,91,"AFC","pass"),
  boss("1968-jets","1968 Jets",3,90,"AFC","balanced"), boss("1981-bengals","1981 Bengals",3,89,"AFC","pass"),
  boss("2012-ravens","2012 Ravens",3,89,"AFC","balanced"), boss("1997-broncos","1997 Broncos",3,91,"AFC","run"),
  boss("1994-chargers","1994 Chargers",3,83,"AFC","balanced",{weak:true}), boss("1985-patriots","1985 Patriots",3,84,"AFC","balanced",{weak:true}),
  boss("1995-steelers","1995 Steelers",3,85,"AFC","front",{weak:true}), boss("2001-patriots","2001 Patriots",3,85,"AFC","balanced",{weak:true}),
  boss("1987-broncos","1987 Broncos",3,84,"AFC","pass",{weak:true})
];
const WEAK_DRAW_CHANCE = { 0: 0.55, 1: 0.25, 2: 0.08, 3: 0.05 };
const PLAYABLE_SEASONS = SEASONS.filter((season) => (CARDS_BY_SEASON.get(season) ?? []).some((card) => card.rating >= 72));
function fnv(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value |= 0;
    value = value + 1831565813 | 0;
    let t = Math.imul(value ^ value >>> 15, 1 | value);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function weighted(rng, items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let roll2 = rng() * total;
  for (const item of items) {
    roll2 -= item.weight;
    if (roll2 <= 0) return item.item;
  }
  return items[items.length - 1].item;
}
function seasonWeight(season) {
  // Those years used to be boosted. They now show up a bit less often.
  // Player-season legends are a separate rule: see isLegend.
  if (LEGEND_SEASONS.has(season)) return 0.85;
  if (WHAMMY_SEASONS.has(season)) return 0.9;
  return 1;
}
// Legend season rule: tier === "Legend".
// The card book has no Hall of Fame flag. Pro Bowl and All-Pro honors are
// missing on famous peak years (1995 Emmitt Smith has an empty honors list),
// so honors cannot define the pool. Tier Legend is the tag that already marks
// those peak seasons. Ring of Honor is a bucket, not this flag.
// There is no cap. Each legend already drafted halves the draw weight.
const LEGEND_REEL_RATE = 0.5;
const REEL_SIZE = 12;
export function isLegend(card) {
  return card?.tier === "Legend";
}
export function legendChance(held) {
  return LEGEND_REEL_RATE * Math.pow(0.55, Math.max(0, held));
}
function coverageWeight(season) {
  const cards = CARDS_BY_SEASON.get(season) ?? [];
  const slots = /* @__PURE__ */ new Set();
  for (const card of cards) {
    if (isLegend(card)) continue;
    for (const slot of card.slots) slots.add(slot);
  }
  if (!slots.has("OL") || !slots.has("HC") || !slots.has("QB")) return 0.35;
  let hits = 0;
  for (const slot of ["QB", "RB", "WR", "OL", "F7", "SEC", "HC"]) {
    if (slots.has(slot) || slot === "WR" && slots.has("FLEX")) hits += 1;
  }
  return 0.82 + hits / 7 * 0.28;
}
function sampleWeighted(rng, legendRng, cards, held, count) {
  const pool = [...cards].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const groups = /* @__PURE__ */ new Map();
  for (const card of pool) {
    const key = card.slots[0];
    const list = groups.get(key) ?? [];
    list.push(card);
    groups.set(key, list);
  }
  const picked = [];
  const used = /* @__PURE__ */ new Set();
  const usedPlayers = /* @__PURE__ */ new Set();
  const add = (card) => {
    if (!card || used.has(card.id)) return;
    picked.push(card);
    used.add(card.id);
    usedPlayers.add(card.playerId);
  };
  for (const group of groups.values()) {
    const normals = group.filter((card) => !isLegend(card)).sort((a, b) => b.rating - a.rating);
    if (normals.length) add(normals[Math.floor(Math.pow(rng(), 1.6) * Math.min(6, normals.length))]);
    else if (legendRng() < legendChance(held)) add(group.find((card) => isLegend(card)));
  }
  for (const group of groups.values()) {
    if (picked.length >= count) break;
    const normals = group.filter((card) => !isLegend(card) && !usedPlayers.has(card.playerId)).sort((a, b) => b.rating - a.rating);
    if (normals.length) add(normals[Math.floor(Math.pow(rng(), 1.6) * Math.min(6, normals.length))]);
  }
  const legends = pool.filter((card) => isLegend(card) && !used.has(card.id));
  if (legends.length && legendRng() < legendChance(held)) {
    add(legends[Math.floor(legendRng() * legends.length)]);
  }
  while (picked.length < Math.min(count, 8)) {
    const more = pool.filter((card) => !used.has(card.id) && !isLegend(card));
    if (!more.length) break;
    add(more[Math.floor(rng() * more.length)]);
  }
  return picked;
}
function cardsFromIds(ids) {
  const cards = [];
  for (const id of ids ?? []) {
    const card = cardById(id);
    if (card) cards.push(card);
  }
  return cards;
}
export function legendsBefore(picks, spinIndex) {
  let count = 0;
  for (const pick of picks ?? []) {
    if (pick.spinIndex >= spinIndex) continue;
    if (isLegend(cardById(pick.cardId))) count += 1;
  }
  return count;
}
function openAndUsed(picksBefore) {
  const filled = new Set();
  const used = new Set();
  for (const pick of picksBefore ?? []) {
    if (pick?.slot) filled.add(pick.slot);
    const card = cardById(pick?.cardId);
    if (card) used.add(card.playerId);
  }
  const open = new Set(SLOTS.map((slot) => slot.id).filter((id) => !filled.has(id)));
  return { open, used };
}
function eligibleCard(card, open, used) {
  return Boolean(card) && !used.has(card.playerId) && card.slots.some((slot) => open.has(slot));
}
// Guarantee a real choice: swap eligible cards into the reel until at least
// three fit an open slot (or the source runs out of non-legend options).
// Legends are only used this way to avoid a dead end, never to pad choice.
function ensureEligible(sampledIds, source, open, used, rng) {
  const ids = [...sampledIds];
  const eligibleCount = () => ids.map((id) => cardById(id)).filter((card) => eligibleCard(card, open, used)).length;
  const swapIn = (card) => {
    const replaceAt = ids.map((id) => cardById(id)).map((item, index) => eligibleCard(item, open, used) ? -1 : index).filter((index) => index >= 0).pop();
    if (replaceAt === undefined) ids.push(card.id);
    else ids[replaceAt] = card.id;
  };
  const inReel = new Set(ids);
  const normals = source
    .filter((card) => eligibleCard(card, open, used) && !isLegend(card) && !inReel.has(card.id))
    .sort((a, b) => b.rating - a.rating);
  while (eligibleCount() < 3 && normals.length) {
    const [card] = normals.splice(Math.floor(rng() * Math.min(5, normals.length)), 1);
    swapIn(card);
  }
  if (eligibleCount() === 0) {
    const legend = source
      .filter((card) => eligibleCard(card, open, used) && !inReel.has(card.id))
      .sort((a, b) => b.rating - a.rating)[0];
    if (legend) swapIn(legend);
  }
  return ids;
}
// Last resort: the dealt season or bucket has nobody who fits an open slot.
// Deal a fresh season reel for free. This never consumes the player's Reroll,
// and it is deterministic from the seed and the picks already made, so the
// server can reproduce and verify it at submit time.
function freshReel(plan, spinIndex, held, rerolled, open, used) {
  const tag = rerolled ? "reroll" : "base";
  const banned = new Set();
  for (const spin of [...(plan.spins ?? []), ...(plan.rerolls ?? [])]) {
    if (spin?.season) banned.add(spin.season);
  }
  for (let attempt = 1; attempt <= 60; attempt += 1) {
    const rng = mulberry32(fnv(`rescue|${plan.seed}|${spinIndex}|${tag}|${attempt}|${[...open].sort().join(",")}`));
    const seasons = PLAYABLE_SEASONS.filter((season) => !banned.has(season));
    if (!seasons.length) break;
    const season = weighted(rng, seasons.map((item) => ({ item, weight: seasonWeight(item) * coverageWeight(item) })));
    banned.add(season);
    const source = cardsFromIds(seasonSide(season, new Set()).cardIds);
    if (!source.some((card) => eligibleCard(card, open, used))) continue;
    const legendRng = mulberry32(fnv(`rescue-legend|${plan.seed}|${spinIndex}|${held}|${tag}|${attempt}`));
    const sampled = sampleWeighted(rng, legendRng, source, held, REEL_SIZE).map((card) => card.id);
    const cardIds = ensureEligible(sampled, source, open, used, rng);
    if (cardIds.some((id) => eligibleCard(cardById(id), open, used))) {
      return { label: String(season), kind: "season", rescued: true, cardIds };
    }
  }
  const fallback = [...open]
    .flatMap((slot) => CARDS_BY_SLOT.get(slot) ?? [])
    .filter((card) => eligibleCard(card, open, used) && !isLegend(card))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, REEL_SIZE);
  if (fallback.length) return { label: "Fresh reel", kind: "season", rescued: true, cardIds: fallback.map((card) => card.id) };
  return null;
}
export function shownReelInfo(plan, spinIndex, held, rerolled = false, picksBefore = []) {
  const spin = rerolled ? plan.rerolls?.[spinIndex] : plan.spins[spinIndex];
  const tag = rerolled ? "reroll" : "base";
  const rng = mulberry32(fnv(`shown|${plan.seed}|${spinIndex}|${tag}`));
  const legendRng = mulberry32(fnv(`legend|${plan.seed}|${spinIndex}|${held}|${tag}`));
  const source = cardsFromIds(spin?.cardIds);
  const sampled = sampleWeighted(rng, legendRng, source, held, REEL_SIZE).map((card) => card.id);
  const { open, used } = openAndUsed(picksBefore);
  const base = { index: spinIndex, label: spin?.label ?? "", kind: spin?.kind ?? "season", rerolled, rescued: false };
  if (!open.size) return { ...base, cardIds: sampled };
  const cardIds = ensureEligible(sampled, source, open, used, rng);
  if (cardIds.some((id) => eligibleCard(cardById(id), open, used))) return { ...base, cardIds };
  const fresh = freshReel(plan, spinIndex, held, rerolled, open, used);
  if (fresh) return { index: spinIndex, rerolled, ...fresh };
  return { ...base, cardIds };
}
export function shownReel(plan, spinIndex, held, rerolled = false, picksBefore = []) {
  return shownReelInfo(plan, spinIndex, held, rerolled, picksBefore).cardIds;
}
export function reelView(plan, spinIndex, held, rerolled = false, picksBefore = []) {
  return shownReelInfo(plan, spinIndex, held, rerolled, picksBefore);
}
function seasonSide(season, recentCards) {
  const cards = [...CARDS_BY_SEASON.get(season) ?? []].sort((a, b) => sortPool(a, b, recentCards));
  return { kind: "season", season, label: String(season), cardIds: cards.map((card) => card.id) };
}
function bucketSide(bucket, recentCards) {
  const cards = [...BUCKET_CARDS.get(bucket) ?? []].sort((a, b) => sortPool(a, b, recentCards));
  const label = BUCKETS.find((item) => item.id === bucket)?.label ?? bucket;
  return { kind: "bucket", bucket, label, cardIds: cards.map((card) => card.id) };
}
function sortPool(a, b, recent) {
  const aRecent = recent.has(a.id) ? 1 : 0;
  const bRecent = recent.has(b.id) ? 1 : 0;
  if (aRecent !== bRecent) return aRecent - bRecent;
  return b.rating - a.rating;
}
function pickSeason(rng, banned, recent, era) {
  const pool = PLAYABLE_SEASONS.filter((season) => {
    if (banned.has(season)) return false;
    if (era && (season < era.from || season > era.to)) return false;
    return true;
  });
  if (!pool.length) return null;
  return weighted(
    rng,
    pool.map((season) => ({ item: season, weight: seasonWeight(season) * coverageWeight(season) * (recent.has(season) ? 0.06 : 1) }))
  );
}
function usableBuckets() {
  return BUCKETS.map((bucket) => bucket.id).filter((id) => (BUCKET_CARDS.get(id)?.length ?? 0) >= 8);
}
function derivePlan(seed, mode, recentSeasons = [], recentCardIds = [], recentBossIds = [], recentBuckets = []) {
  const rng = mulberry32(fnv(`plan|${seed}`));
  const recent = new Set(mode === "daily" ? [] : recentSeasons);
  const recentCards = new Set(mode === "daily" ? [] : recentCardIds);
  const chosen = /* @__PURE__ */ new Set();
  const seasonPicks = [];
  const eraOrder = [...ERAS].sort(() => rng() - 0.5);
  for (const era of eraOrder) {
    if (seasonPicks.length >= 6) break;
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
  const bucketPicks = [];
  while (bucketPicks.length < 2 && buckets.length) {
    const bucket = weighted(rng, buckets.filter((id) => !bucketPicks.includes(id)).map((id) => ({ item: id, weight: (id === "roh" ? 1.1 : 1) * (recentBuckets.includes(id) || recentBuckets.includes(BUCKETS.find((b)=>b.id===id)?.label) ? 0.12 : 1) })));
    bucketPicks.push(bucket);
  }
  const sides = [
    ...seasonPicks.map((season) => seasonSide(season, recentCards)),
    ...bucketPicks.map((bucket) => bucketSide(bucket, recentCards))
  ];
  for (let index = sides.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [sides[index], sides[swap]] = [sides[swap], sides[index]];
  }
  const spins = sides.slice(0, 8).map((side, index) => ({ index, ...side }));
  const rerolls = spins.map((spin) => {
    if (spin.kind === "bucket") {
      const others = usableBuckets().filter((id) => id !== spin.bucket);
      return { index: spin.index, ...bucketSide(others[Math.floor(rng() * others.length)], recentCards) };
    }
    const season = pickSeason(rng, new Set([...chosen, spin.season]), recent);
    return { index: spin.index, ...seasonSide(season ?? spin.season, recentCards) };
  });
  const slate = SLATES[Math.floor(rng() * SLATES.length)];
  const bossIds = [0, 1, 2, 3].map((group) => {
    const weakPool = BOSSES.filter((boss) => boss.group === group && boss.weak);
    const strongPool = BOSSES.filter((boss) => boss.group === group && !boss.weak);
    const pool = weakPool.length && rng() < (WEAK_DRAW_CHANCE[group] ?? 0) ? weakPool : strongPool;
    return weighted(rng, pool.map((item) => ({ item, weight: recentBossIds.includes(item.id) ? 0.05 : 1 }))).id;
  });
  return { seed, mode, spins, rerolls, slateId: slate.id, bossIds };
}
function teamReport(roster) {
  const offense = roster.QB.rating * 0.35 + roster.WR.rating * 0.15 + roster.FLEX.rating * 0.15 + roster.RB.rating * 0.15 + roster.OL.rating * 0.2;
  const defense = roster.F7.rating * 0.5 + roster.SEC.rating * 0.5;
  const coach = Math.max(-3, Math.min(3, (roster.HC.rating - 76) * 0.08));
  const synergyBits = synergy(roster);
  const rawSynergy = synergyBits.reduce((sum, bit) => sum + bit.bonus, 0);
  const synergyTotal = Math.min(6, rawSynergy);
  const weakest = SLOTS.map((slot) => roster[slot.id]).reduce((low, card) => card.rating < low.rating ? card : low);
  // Cap the weak-link penalty. Uncapped, one very low card was counted twice:
  // once in its slot weight and again here for up to 10 extra power points.
  // That turned a strong roster with an injury backup into a 3-14 team.
  const weakPenalty = Math.min(3.5, Math.max(0, 72 - weakest.rating) * 0.4);
  const power = offense * 0.55 + defense * 0.45 + coach + synergyTotal - weakPenalty;
  return {
    offense,
    defense,
    coach,
    synergy: synergyTotal,
    synergyNames: synergyBits.map((bit) => bit.name),
    weakPenalty,
    power,
    weakest
  };
}
function synergy(roster) {
  const bits = [];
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
  const seasonCounts = /* @__PURE__ */ new Map();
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
function slateDelta(slateId, roster) {
  const notes = [];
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
function bossDelta(boss, roster) {
  if (boss.weak) {
    const avg = SLOTS.reduce((sum, slot) => sum + roster[slot.id].rating, 0) / SLOTS.length;
    if (avg >= 84) return { delta: 2, edge: "vulnerability", note: "" };
    if (avg <= 72) return { delta: -2, edge: "counter", note: "" };
    return { delta: 0, edge: "none", note: "" };
  }
  const front = (roster.F7.rating + roster.SEC.rating) / 2;
  const ground = (roster.RB.rating + roster.OL.rating) / 2;
  if (boss.id === "2007-giants") {
    if (roster.OL.rating >= 88) return { delta: 3.2, edge: "vulnerability", note: `${roster.OL.name} neutralized the Giants front four.` };
    if (roster.OL.rating < 80) return { delta: -5, edge: "counter", note: `${roster.OL.name} never settled the Giants front four.` };
  }
  if (boss.id === "2014-packers" || boss.id === "2016-packers") {
    if (roster.SEC.rating >= 86) return { delta: 2.8, edge: "vulnerability", note: `${roster.SEC.name} stayed with the Packers receivers.` };
    if (roster.SEC.rating < 78) return { delta: -5.2, edge: "counter", note: `${roster.SEC.name} got exposed against the downfield passing game.` };
  }
  if (boss.id === "1981-49ers") {
    if (front >= 88) return { delta: 2.4, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} took the last possession away.` };
    if (front < 78) return { delta: -3.6, edge: "counter", note: "The quarterback had answers every time the defense needed a stop." };
  }
  if (boss.id === "1994-49ers") {
    if (roster.F7.rating >= 88) return { delta: 2.2, edge: "vulnerability", note: `${roster.F7.name} made the quarterback hold the ball.` };
    if (roster.SEC.rating < 80) return { delta: -4.2, edge: "counter", note: `${roster.SEC.name} could not match the outside receiver when the field stretched.` };
  }
  if (boss.id === "1975-steelers" || boss.id === "1978-steelers") {
    if (roster.F7.rating >= 86 && roster.RB.rating >= 84) {
      return { delta: 2.6, edge: "vulnerability", note: `${roster.RB.name} and ${roster.F7.name} matched the Steelers at their own game.` };
    }
    if (roster.F7.rating < 78 || roster.RB.rating < 74) {
      return { delta: -4.4, edge: "counter", note: `The Steelers punished a one-dimensional attack. ${roster.F7.name} needed more help.` };
    }
  }
  if (boss.id === "1966-packers") {
    if (ground >= 86) return { delta: 3, edge: "vulnerability", note: `${roster.RB.name} and ${roster.OL.name} found the run-game crack. Dallas rushed for 187 in that title game.` };
    if (ground < 78) return { delta: -4.4, edge: "counter", note: `No run game from ${roster.RB.name}. Starr and the defense that led the NFL in points allowed took over.` };
  }
  if (boss.id === "1967-packers") {
    if (roster.F7.rating >= 88) return { delta: 3.2, edge: "vulnerability", note: `${roster.F7.name} got home. Starr was sacked 8 times in the title game and it stayed 21-17.` };
    if (roster.F7.rating < 78) return { delta: -4.6, edge: "counter", note: `${roster.F7.name} never arrived. The 1-yard sneak still wins a game like the 21-17 title game.` };
  }
  if (boss.id === "1970-colts") {
    if (front >= 86) return { delta: 2.8, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} forced the ball out. Baltimore turned it over 7 times in Super Bowl V and still needed a kick.` };
    if (front < 78) return { delta: -4, edge: "counter", note: "They protected it. Super Bowl V stayed 16-13 even after 7 Colt turnovers." };
  }
  if (boss.id === "1972-dolphins") {
    if (roster.F7.rating >= 88) return { delta: 3.4, edge: "vulnerability", note: `${roster.F7.name} sat on the run. In Super Bowl VII they ran for 184 and threw for 69.` };
    if (roster.F7.rating < 80) return { delta: -5.2, edge: "counter", note: `${roster.F7.name} let the run go. That is how a 17-0 team grinds a clock.` };
  }
  if (boss.id === "1985-bears") {
    if (roster.QB.rating >= 88 && roster.WR.rating >= 86) return { delta: 3.2, edge: "vulnerability", note: `${roster.QB.name} to ${roster.WR.name} looked like the only loss on that sheet, 38-24 at Miami.` };
    if (roster.OL.rating < 78) return { delta: -5.4, edge: "counter", note: `${roster.OL.name} never settled. They shut out Dallas 44-0 and both NFC playoff opponents.` };
  }
  if (boss.id === "1984-49ers") {
    if (roster.RB.rating >= 86 && roster.OL.rating >= 84) return { delta: 2.8, edge: "vulnerability", note: `${roster.RB.name} behind ${roster.OL.name} found the run. Pittsburgh rushed for 175 in the only loss, 20-17.` };
    if (front < 78) return { delta: -4.2, edge: "counter", note: "The defense that led the league in points allowed took the explosives away." };
  }
  if (boss.id === "1989-49ers") {
    if (roster.RB.rating >= 84 && roster.OL.rating >= 84) return { delta: 3, edge: "vulnerability", note: `${roster.RB.name} and ${roster.OL.name} kept it on the ground. Green Bay won 21-17 when this team had 4 turnovers and 71 rushing yards.` };
    if (roster.SEC.rating < 80) return { delta: -4.6, edge: "counter", note: `${roster.SEC.name} let the explosives out. They led the league in points and won the Super Bowl 55-10.` };
  }
  if (boss.id === "1991-redskins") {
    if (roster.F7.rating >= 86 && roster.SEC.rating >= 84) return { delta: 2.6, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} were the full defense that sheet requires. First in points scored, second in points allowed.` };
    if (roster.F7.rating < 78 || roster.SEC.rating < 78) return { delta: -4.8, edge: "counter", note: "One side was light. They scored 485, allowed 224, and won the Super Bowl 37-24." };
  }
  if (boss.id === "2007-patriots") {
    if (front >= 88) return { delta: 3, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} made it a one-score game. That is how 16-0 ended, 17-14 in the Super Bowl.` };
    if (front < 80) return { delta: -5, edge: "counter", note: "The defense never made it one score. They scored 589 points, first in the league." };
  }
  if (boss.id === "2013-seahawks") {
    if (roster.QB.rating >= 82 && roster.WR.rating >= 82 && roster.RB.rating >= 82) return { delta: 2.8, edge: "vulnerability", note: `${roster.QB.name}, ${roster.WR.name}, and ${roster.RB.name} were a full offense. Arizona beat this defense 17-10 on 192 yards.` };
    if (roster.RB.rating < 76 || roster.OL.rating < 78) return { delta: -4.6, edge: "counter", note: "No run game. Denver rushed for 27 yards in a 43-8 Super Bowl." };
  }
  if (boss.id === "2019-chiefs") {
    if (front >= 88) return { delta: 3.2, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} got stops. They allowed 308 points, 7th in the league. Super Bowl LIV was 31-20.` };
    if (front < 80) return { delta: -4.4, edge: "counter", note: "Trading scores with a team that put up 451 points is how a 31-20 Super Bowl gets away." };
  }
  if (boss.id === "2022-49ers") {
    if (roster.F7.rating >= 88 && roster.SEC.rating >= 84) return { delta: 3, edge: "vulnerability", note: `${roster.F7.name} and ${roster.SEC.name} bottled the offense. The NFC Championship was 164 yards, 3 turnovers, and a 31-7 loss.` };
    if (roster.OL.rating < 80) return { delta: -4.2, edge: "counter", note: `${roster.OL.name} was soft. They led the league in points allowed and beat Dallas 19-12.` };
  }
  const styleScore = boss.style === "pass" ? roster.SEC.rating : boss.style === "run" ? (roster.F7.rating + roster.RB.rating) / 2 : boss.style === "front" ? (roster.OL.rating + roster.F7.rating) / 2 : (front + ground) / 2;
  if (styleScore >= 88) return { delta: 2.6, edge: "vulnerability", note: "" };
  if (styleScore < 78) return { delta: -4.2, edge: "counter", note: "" };
  return { delta: 0, edge: "none", note: "" };
}
function winProb(power, opponent, divisor = 5.8) {
  const exponent = (power - opponent) / divisor;
  return 1 / (1 + Math.exp(-exponent));
}
function roll(seed, rosterKey2, label) {
  return mulberry32(fnv(`${seed}|${rosterKey2}|${label}`))();
}
function rosterKey(roster) {
  return SLOTS.map((slot) => `${slot.id}:${roster[slot.id].id}`).join(",");
}

const REAL_INJURIES = {
  '2010-tony-romo': { week: 7, note: 'Tony Romo broke his collarbone in Week 7 in 2010.' },
  '2015-tony-romo': { week: 2, note: 'Tony Romo broke his collarbone in Week 2 in 2015.' },
  '2020-dak-prescott': { week: 5, note: 'Dak Prescott suffered a compound ankle fracture in Week 5 in 2020.' }
};
export function isBackup(card, slot) {
  if (!card || !fits(card, slot) || slot === 'HC') return false;
  if (card.rating < 45 || card.rating > 74) return false;
  if (card.starts == null) return ['OL','F7','SEC'].includes(slot) && card.rating <= 68 && ['Whammy','Role'].includes(card.tier);
  return card.starts <= 5 && card.starts / Math.max(1, card.games) <= 0.55;
}
export function injuryEvent(seed, roster) {
  const slots = SLOTS.filter((slot) => slot.id !== 'HC');
  const weights = slots.map((slot) => slot.id === 'QB' || slot.id === 'RB' ? 1.35 : 1);
  const total = weights.reduce((a,b)=>a+b,0);
  const hit = mulberry32(fnv(`injury|${seed}|${rosterKey(roster)}`))();
  if (hit >= 0.34) return null;
  let rollSlot = mulberry32(fnv(`injury-slot|${seed}|${rosterKey(roster)}`))() * total;
  let slot = slots[0];
  for (let i=0;i<slots.length;i+=1) { rollSlot -= weights[i]; if (rollSlot <= 0) { slot = slots[i]; break; } }
  const card = roster[slot.id];
  const real = REAL_INJURIES[card.id];
  const week = real?.week ?? 3 + Math.floor(mulberry32(fnv(`injury-week|${seed}|${card.id}`))() * 12);
  const used = new Set(SLOTS.map((item)=>roster[item.id].playerId));
  const pool = (CARDS_BY_SLOT.get(slot.id) ?? []).filter((item)=>isBackup(item, slot.id) && !used.has(item.playerId));
  const rng = mulberry32(fnv(`backups|${seed}|${slot.id}|${card.id}`));
  const options = [...pool].sort(()=>rng()-0.5).slice(0,4).sort((a,b)=>b.rating-a.rating);
  if (!options.length) return null;
  return { slot: slot.id, week, cardId: card.id, name: card.name, season: card.season, note: real?.note ?? `${card.name} is down in Week ${week}. Pick a real Cowboys backup to ride the rest of the way.`, optionIds: options.map((item)=>item.id) };
}
function difficultyFor(bosses) {
  const schedule = SCHEDULE.reduce((a,b)=>a+b,0)/SCHEDULE.length;
  const playoff = bosses.length ? bosses.reduce((sum,boss)=>sum+boss.rating,0)/bosses.length : 0;
  const score = Math.round((schedule*0.35 + playoff*0.65)*10)/10;
  const label = score >= 85 ? "Legendary" : score >= 82 ? "Brutal" : score >= 79 ? "Tough" : "Soft";
  return { score, label, schedule: Math.round(schedule*10)/10, playoff: Math.round(playoff*10)/10 };
}
function simulate(seed, roster, slateId, bossIds, injury = null) {
  const report = teamReport(roster);
  const slate = slateDelta(slateId, roster);
  const key = rosterKey(roster);
  const power = report.power + slate.delta;
  let afterPower = power;
  let afterRoster = roster;
  if (injury?.replacement) {
    // Backup cards are rated on partial-season volume, so most sit near 50.
    // A real replacement is replacement level, not a 47. Floor the effective
    // rating at 63 so an injury hurts without ending the season by itself.
    const replacement = { ...injury.replacement, rating: Math.max(63, injury.replacement.rating) };
    afterRoster = { ...roster, [injury.slot]: replacement };
    afterPower = teamReport(afterRoster).power + slateDelta(slateId, afterRoster).delta;
  }
  const games = SCHEDULE.map((opponent, index) => ({ win: roll(seed, key, `reg-${index}`) < winProb(injury && index + 1 >= injury.week ? afterPower : power, opponent) }));
  const wins = games.filter((game) => game.win).length;
  const qualified = wins >= 10;
  const bye = wins >= 14;
  const pathIds = qualified ? (bye ? bossIds.slice(1) : bossIds) : [];
  const pathBosses = pathIds.map((id)=>BOSSES.find((boss)=>boss.id===id)).filter(Boolean);
  const bosses = [];
  let playoffWins = 0;
  if (qualified) {
    for (const boss of pathBosses) {
      const effect = bossDelta(boss, afterRoster);
      const chance = winProb(afterPower + effect.delta, boss.rating, 12);
      const win = roll(seed, key, `boss-${boss.id}`) < chance;
      const margin = Math.min(35, Math.max(1, Math.round(Math.abs(afterPower + effect.delta - boss.rating)/3 + roll(seed,key,`margin-${boss.id}`)*14) + 1));
      let cowboysScore = 13 + Math.floor(roll(seed,key,`score-${boss.id}`)*25);
      let opponentScore = win ? cowboysScore - margin : cowboysScore + margin;
      if (opponentScore < 3) { cowboysScore += 3 - opponentScore; opponentScore = 3; }
      bosses.push({ id: boss.id, name: boss.name, round: boss.round, rating: boss.rating, weak: Boolean(boss.weak), win, cowboysScore, opponentScore });
      if (!win) break;
      playoffWins += 1;
    }
  }
  const champion = bosses.length > 0 && bosses[bosses.length-1].round === "Super Bowl" && bosses[bosses.length-1].win;
  const playoffLosses = bosses.filter((boss) => !boss.win).length;
  const finalWins = wins + playoffWins;
  const finalLosses = (17 - wins) + playoffLosses;
  const perfect = finalWins === 20 && finalLosses === 0;
  const tier = tierName(wins, playoffWins, bosses);
  const note = slate.notes[0] || `${report.weakest.name} was the slot opponents kept attacking.`;
  const nearMiss = wins === 16 ? "One game from 17-0." : bosses.length && !bosses[bosses.length - 1].win ? `Lost the ${bosses[bosses.length - 1].round} to the ${bosses[bosses.length - 1].name}.` : "";
  const weakestSlot = SLOTS.find((slot) => roster[slot.id].id === report.weakest.id)?.label ?? report.weakest.position;
  const difficulty = difficultyFor(pathBosses);
  return {
    wins, losses: 17 - wins, regularWins: wins, regularLosses: 17 - wins,
    playoffWins, playoffLosses, finalWins, finalLosses, finalRecord: `${finalWins}-${finalLosses}`,
    qualified, bye, champion, perfect, tier, games, bosses, note, nearMiss,
    weakestName: `${report.weakest.season} ${report.weakest.name}`, weakestSlot,
    points: scoreRun(wins, playoffWins, perfect, bosses, champion),
    difficulty, power: report.power, synergy: report.synergy, synergyNames: report.synergyNames,
    injury: injury ? { slot: injury.slot, week: injury.week, name: injury.name, season: injury.season, note: injury.note, replacementId: injury.replacement?.id, replacementName: injury.replacement?.name, replacementSeason: injury.replacement?.season, shareLine: `Lost ${injury.name} in Week ${injury.week}, rode ${injury.replacement?.name}.` } : null
  };
}
function scoreRun(wins, playoffWins, perfect, bosses = [], champion = false) {
  const schedule = SCHEDULE.reduce((a,b)=>a+b,0)/SCHEDULE.length;
  const difficultyBonus = bosses.filter((boss)=>boss.win).reduce((sum,boss)=>sum + Math.max(0, boss.rating - 72) * 12, 0);
  return wins * 10 + playoffWins * 50 + (champion ? 200 : 0) + (wins === 17 ? 100 : 0) + (perfect ? 1000 : 0) + difficultyBonus + Math.round(Math.max(0, schedule - 70) * 10);
}
function tierName(wins, playoffWins, bosses) {
  const last = bosses[bosses.length - 1];
  if (wins === 17 && last?.round === "Super Bowl" && last.win) return "20-0";
  if (last?.round === "Super Bowl" && last.win) return "Super Bowl champion";
  if (last && !last.win) return `${last.round} loss`;
  if (wins <= 4) return "1989 vibes";
  return "Missed the playoffs";
}
const REMOVED_ACTIONS = ["audibleSpinIndex", "setSeason", "ringSpinIndex", "positionCall", "alphaPlayerId", "jerry", "coachChallenge"];
function resolveRoster(plan, actions) {
  if (!actions || !Array.isArray(actions.picks)) return { ok: false, error: "The roster needs 8 picks." };
  if (REMOVED_ACTIONS.some((key) => actions[key] !== void 0 && actions[key] !== false && actions[key] !== null)) {
    return { ok: false, error: "That move is not part of the game. Everyone plays the same 8 rounds." };
  }
  if (actions.picks.length !== 8) return { ok: false, error: "The roster needs 8 picks." };
  const reroll = actions.rerollSpinIndex;
  if (reroll !== undefined && reroll !== null && (!Number.isInteger(reroll) || reroll < 0 || reroll > 7)) return { ok: false, error: "That Reroll is not in this run." };
  const pools = plan.spins.map((spin, index) => shownReel(plan, index, legendsBefore(actions.picks, index), index === reroll, actions.picks.filter((pick) => pick.spinIndex < index)));
  let roster = {};
  const seenSlots = new Set();
  const seenPlayers = new Set();
  const seenSpins = new Set();
  for (const pick of actions.picks) {
    const pool = pools[pick.spinIndex];
    if (!pool) return { ok: false, error: "A pick points at a missing round." };
    if (seenSpins.has(pick.spinIndex)) return { ok: false, error: "One pick per round. Everyone plays the same rules." };
    seenSpins.add(pick.spinIndex);
    if (!pool.includes(pick.cardId)) return { ok: false, error: "That player is not in the round you drafted from." };
    const card = cardById(pick.cardId);
    if (!card || !fits(card, pick.slot)) return { ok: false, error: `${card?.name ?? "That card"} does not fit ${pick.slot}.` };
    if (seenSlots.has(pick.slot)) return { ok: false, error: "Each slot is filled once." };
    if (seenPlayers.has(card.playerId)) return { ok: false, error: "One card per player each run." };
    seenSlots.add(pick.slot);
    seenPlayers.add(card.playerId);
    roster[pick.slot] = card;
  }
  if (seenSlots.size !== 8 || seenSpins.size !== 8) return { ok: false, error: "Every slot has to be filled from the 8 rounds." };
  return { ok: true, roster };
}
function poolsFor(plan, rerollIndex = null, picks = []) {
  return plan.spins.map((spin, index) => ({
    uses: 1,
    cards: shownReel(plan, index, legendsBefore(picks, index), index === rerollIndex, picks.filter((pick) => pick.spinIndex < index)).map((id) => cardById(id)).filter(Boolean),
    spin
  }));
}
function searchFill(pools) {
  const order = ["HC", "OL", "SEC", "F7", "QB", "RB", "WR", "FLEX"];
  const best = { roster: null, power: -Infinity };
  const roster = {};
  const used = /* @__PURE__ */ new Set();
  const counts = pools.map(() => 0);
  const walk = (depth) => {
    if (depth === order.length) {
      const power = teamReport(roster).power;
      if (power > best.power) {
        best.roster = { ...roster };
        best.power = power;
      }
      return;
    }
    const slot = order[depth];
    const options = [];
    for (let index = 0; index < pools.length; index += 1) {
      if (counts[index] >= pools[index].uses) continue;
      for (const card of pools[index].cards) {
        if (!fits(card, slot) || used.has(card.playerId)) continue;
        options.push({ pool: index, card });
      }
    }
    options.sort((a, b) => b.card.rating - a.card.rating);
    const seen = /* @__PURE__ */ new Set();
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
function bestRoster(plan, picks = []) {
  let best = null;
  for (const rerollIndex of [null,0,1,2,3,4,5,6,7]) {
    const roster = searchFill(poolsFor(plan, rerollIndex, picks));
    if (roster && (!best || teamReport(roster).power > teamReport(best).power)) best = roster;
  }
  return best;
}
function chicagoDate(date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}
function weekKey(date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short"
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
function dailyNumber(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const start = Date.UTC(2026, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 864e5) + 1;
}
function publicName(name) {
  const clean = (name ?? "").replace(/[<>\n\r]/g, "").trim().slice(0, 24);
  if (!clean || clean.includes("@") && clean.includes(".")) return "Anonymous";
  return clean;
}
function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}
function evaluate(plan, actions) {
  const resolved = resolveRoster(plan, actions);
  if (!resolved.ok) return resolved;
  const event = injuryEvent(plan.seed, resolved.roster);
  let injury = null;
  if (event) {
    if (!actions.injuryReplacementId || !event.optionIds.includes(actions.injuryReplacementId)) return { ok: false, error: 'Pick a backup from the injury reel.' };
    injury = { ...event, replacement: cardById(actions.injuryReplacementId) };
  } else if (actions.injuryReplacementId) return { ok: false, error: 'No injury happened in this run.' };
  const sim = simulate(plan.seed, resolved.roster, plan.slateId, plan.bossIds, injury);
  const best = bestRoster(plan, actions.picks);
  const bestSim = best ? simulate(plan.seed, best, plan.slateId, plan.bossIds) : null;
  return { ok: true, roster: resolved.roster, sim, best, bestSim };
}
export {
  BOSSES,
  difficultyFor,
  SCHEDULE,
  SLATES,
  bestRoster,
  bossDelta,
  chicagoDate,
  dailyNumber,
  derivePlan,
  evaluate,
  fnv,
  mulberry32,
  publicName,
  resolveRoster,
  rosterKey,
  scoreRun,
  simulate,
  synergy,
  teamReport,
  tierName,
  validEmail,
  weekKey
};
