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
const SCHEDULE = [72, 74, 76, 78, 75, 80, 82, 77, 84, 73, 81, 86, 76, 83, 79, 88, 85];
const SLATES = [
  { id: "1978-gap", name: "1978 Ground-and-Pound", blurb: "Heavy fronts. The run game sets the terms." },
  { id: "1995-balance", name: "1995 Balanced Dynasty", blurb: "A complete roster. One hole shows up fast." },
  { id: "2007-rush", name: "2007 Pass-Rush Gauntlet", blurb: "The quarterback is under siege all afternoon." },
  { id: "2014-air", name: "2014 Air Raid", blurb: "The ball is in the air. The secondary has to travel." },
  { id: "2023-shootout", name: "2023 Modern Shootout", blurb: "Points are cheap. Explosives decide it." }
];
const BOSSES = [
  { id: "2007-giants", name: "2007 Giants", round: "Divisional", group: 1, rating: 88, elite: false, blurb: "A pass rush that lives in the backfield.", scout: "The pass rush lives in the backfield. A line that can anchor takes it away. A line that slides spends the day on the ground.", vulnerability: "A sturdy offensive line anchors against the front four.", counter: "A soft offensive line never settles the front four.", record: "" },
  { id: "2014-packers", name: "2014 Packers", round: "Divisional", group: 1, rating: 89, elite: false, blurb: "Rodgers and a receiving corps that stretches the field.", scout: "The ball goes down the field. A secondary that travels stays with the receivers. A secondary that loses a step spends the afternoon chasing.", vulnerability: "A secondary that can travel with the receivers.", counter: "A secondary that loses a step gets exposed down the field.", record: "" },
  { id: "2016-packers", name: "2016 Packers", round: "Divisional", group: 1, rating: 88, elite: false, blurb: "Another Packers shootout, another secondary test.", scout: "Another shootout, another secondary test. Travel with the receivers or the field stretches all day.", vulnerability: "A secondary that stays with the receivers.", counter: "A light secondary gets exposed in the shootout.", record: "" },
  { id: "2022-49ers", name: "2022 49ers", round: "Divisional", group: 1, rating: 90, elite: true, blurb: "13-4, first in points allowed, then a 31-7 title-game exit.", scout: "13-4 under Kyle Shanahan, first in the NFL in points allowed. They beat Dallas 19-12 in the divisional round. The NFC Championship was a 31-7 loss at Philadelphia: 164 yards and 3 turnovers.", vulnerability: "Bottle the offense. In the NFC Championship they managed 164 yards and 3 turnovers.", counter: "Let them play and the front that led the league in points allowed takes the afternoon, the way it did in a 19-12 win over Dallas.", record: "13-4, beat Dallas 19-12 in the divisional round, lost the NFC Championship 7-31 at Philadelphia" },
  { id: "1966-packers", name: "1966 Packers", round: "Divisional", group: 1, rating: 91, elite: true, blurb: "12-2, then 34-27 over Dallas for the NFL title.", scout: "12-2 under Vince Lombardi. The defense led the NFL in points allowed (163). They beat Dallas 34-27 for the NFL title, and Dallas still rushed for 187 that day. Then they won Super Bowl I, 35-10.", vulnerability: "A real run game. Dallas rushed for 187 yards in the NFL title game.", counter: "Without a run game, Bart Starr and the defense that led the NFL in points allowed take the game over.", record: "12-2, beat Dallas 34-27 for the NFL title, won Super Bowl I 35-10" },
  { id: "1981-49ers", name: "1981 49ers", round: "NFC Championship", group: 2, rating: 90, elite: false, blurb: "Montana in a one-score classic.", scout: "A one-score game lives on the last stop. A front and a secondary that can take the ball away get the last possession.", vulnerability: "A front and a secondary that take the last possession away.", counter: "If the defense cannot get a stop, the quarterback finds the answer.", record: "" },
  { id: "1994-49ers", name: "1994 49ers", round: "NFC Championship", group: 2, rating: 91, elite: false, blurb: "Young, Rice, and a defense that can close.", scout: "The field stretches. A secondary that can match the outside receiver keeps the game in front. A pass rush that makes the quarterback hold the ball is the other way through.", vulnerability: "A pass rush that makes the quarterback hold the ball.", counter: "A secondary that cannot match the outside receiver gets stretched.", record: "" },
  { id: "1970-colts", name: "1970 Colts", round: "NFC Championship", group: 2, rating: 92, elite: true, blurb: "11-2-1, then 16-13 over Dallas in Super Bowl V.", scout: "11-2-1 under Don McCafferty. Super Bowl V was 16-13 over Dallas. Baltimore turned the ball over 7 times and still won on Jim O'Brien's 32-yard field goal.", vulnerability: "Force the ball out. They turned it over 7 times in Super Bowl V and won by a kick.", counter: "Protect it and the game stays 16-13 the way Super Bowl V did, even after those 7 turnovers.", record: "11-2-1, won Super Bowl V 16-13 over Dallas" },
  { id: "2019-chiefs", name: "2019 Chiefs", round: "NFC Championship", group: 2, rating: 92, elite: true, blurb: "12-4, 451 points, Super Bowl LIV 31-20.", scout: "12-4 under Andy Reid. They scored 451 points (5th) and allowed 308 (7th). Super Bowl LIV was 31-20 over San Francisco.", vulnerability: "A defense that gets stops. They allowed 308 points, 7th in the league, not a shutdown unit.", counter: "Trade scores and you are in their game. They scored 451 and won the Super Bowl 31-20.", record: "12-4, won Super Bowl LIV 31-20" },
  { id: "1967-packers", name: "1967 Packers", round: "NFC Championship", group: 2, rating: 93, elite: true, blurb: "9-4-1, then 21-17 over Dallas on the sneak.", scout: "9-4-1 under Vince Lombardi. The NFL title game was 21-17 over Dallas. Bart Starr was sacked 8 times for 76 yards and still scored the winner on a 1-yard rush. They then won Super Bowl II, 33-14.", vulnerability: "Get to the quarterback. Starr was sacked 8 times in the title game and it stayed one score.", counter: "No pass rush, and the 1-yard sneak still wins it, the way the title game ended 21-17.", record: "9-4-1, beat Dallas 21-17 for the NFL title, won Super Bowl II 33-14" },
  { id: "1991-redskins", name: "1991 Redskins", round: "NFC Championship", group: 2, rating: 93, elite: true, blurb: "14-2, first in points scored, Super Bowl XXVI 37-24.", scout: "14-2 under Joe Gibbs. First in the NFL in points scored (485) and second in points allowed (224). Super Bowl XXVI was 37-24 over Buffalo.", vulnerability: "Only a full defense slows that sheet. They were first in points scored and second in points allowed.", counter: "One side of the ball goes light and the points pile up. 485 scored, then a 37-24 Super Bowl.", record: "14-2, won Super Bowl XXVI 37-24" },
  { id: "2007-patriots", name: "2007 Patriots", round: "Super Bowl", group: 3, rating: 94, elite: true, blurb: "16-0, 589 points, then a 17-14 Super Bowl loss.", scout: "16-0 under Bill Belichick. 589 points, first in the NFL. The defense was 4th in points allowed (274). They lost Super Bowl XLII 17-14 to the Giants.", vulnerability: "Make it a one-score game. A 16-0 team lost the Super Bowl 17-14, and the defense was 4th in points allowed, not first.", counter: "If the defense cannot make it one score, 589 points bury the afternoon.", record: "16-0, lost Super Bowl XLII 14-17" },
  { id: "1989-49ers", name: "1989 49ers", round: "Super Bowl", group: 3, rating: 95, elite: true, blurb: "14-2, first in points, Super Bowl XXIV 55-10.", scout: "14-2 under George Seifert, first in the NFL in points scored (442). They lost 21-17 to Green Bay on 4 turnovers and 71 rushing yards, then won Super Bowl XXIV 55-10.", vulnerability: "Run the ball and protect it. The Green Bay loss was 21-17 with 4 turnovers and 71 rushing yards.", counter: "The explosives come out. They led the league in points and won the Super Bowl 55-10.", record: "14-2, won Super Bowl XXIV 55-10" },
  { id: "1984-49ers", name: "1984 49ers", round: "Super Bowl", group: 3, rating: 95, elite: true, blurb: "15-1, one loss, Super Bowl XIX 38-16.", scout: "15-1 under Bill Walsh. The defense led the NFL in points allowed (227). The only loss was 20-17 to Pittsburgh, who rushed for 175 yards. Super Bowl XIX was 38-16.", vulnerability: "A real run game. Pittsburgh rushed for 175 in the only loss, 20-17.", counter: "The defense that led the league in points allowed takes the explosives away.", record: "15-1, won Super Bowl XIX 38-16" },
  { id: "2013-seahawks", name: "2013 Seahawks", round: "Super Bowl", group: 3, rating: 95, elite: true, blurb: "13-3, first in points allowed, Super Bowl XLVIII 43-8.", scout: "13-3 under Pete Carroll, first in the NFL in points allowed (231). They lost 17-10 at home to Arizona on 192 total yards. Super Bowl XLVIII was 43-8, and Denver rushed for 27 yards.", vulnerability: "A full offense. The Arizona loss was 17-10 on 192 yards against a defense that led the league in points allowed.", counter: "Without a run game the passing game disappears. Denver rushed for 27 yards in a 43-8 Super Bowl.", record: "13-3, won Super Bowl XLVIII 43-8" },
  { id: "1985-bears", name: "1985 Bears", round: "Super Bowl", group: 3, rating: 96, elite: true, blurb: "15-1, one loss at Miami, Super Bowl XX 46-10.", scout: "15-1 under Mike Ditka. The defense led the NFL in points allowed (198). The only loss was 38-24 at Miami. They blanked Dallas 44-0, shut out both NFC playoff opponents, and won Super Bowl XX 46-10.", vulnerability: "A passing game, the shape of the only loss, 38-24 at Miami.", counter: "A soft line gets buried. They shut out Dallas 44-0 and both NFC playoff opponents.", record: "15-1, won Super Bowl XX 46-10" },
  { id: "1972-dolphins", name: "1972 Dolphins", round: "Super Bowl", group: 3, rating: 97, elite: true, blurb: "14-0, then 17-0. The run game did the work.", scout: "14-0 under Don Shula, then 17-0. They led the NFL in points scored and points allowed. In Super Bowl VII they ran for 184 yards and threw for 69.", vulnerability: "Stop the run. In the Super Bowl they ran for 184 and threw for 69.", counter: "Let the run game go and a 17-0 team grinds the clock out.", record: "14-0, then 17-0, won Super Bowl VII 14-7" },
  { id: "1975-steelers", name: "1975 Steelers", round: "Super Bowl", group: 3, rating: 90, elite: false, blurb: "The Steel Curtain in Super Bowl X.", scout: "12-2, and Super Bowl X was 21-17 over Dallas. One score. Match them up front and on the ground, or they close it.", vulnerability: "A front seven and a runner who can match them at their own game.", counter: "A one-dimensional attack gets punished in a 21-17 game.", record: "12-2, won Super Bowl X 21-17 over Dallas" },
  { id: "1978-steelers", name: "1978 Steelers", round: "Super Bowl", group: 3, rating: 91, elite: false, blurb: "Ground and pound, then the knockout punch.", scout: "14-2, and Super Bowl XIII was 35-31 over Dallas. They give up points if you can score, and they still land the last punch.", vulnerability: "A front seven and a runner who can stay on the field with them.", counter: "Without a runner and a front, the last punch lands, the way Super Bowl XIII ended 35-31.", record: "14-2, won Super Bowl XIII 35-31 over Dallas" }
];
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
  if (LEGEND_SEASONS.has(season)) return 0.62;
  if (WHAMMY_SEASONS.has(season)) return 0.72;
  return 1;
}
// Legend season rule: tier === "Legend".
// The card book has no Hall of Fame flag. Pro Bowl and All-Pro honors are
// missing on famous peak years (1995 Emmitt Smith has an empty honors list),
// so honors cannot define the pool. Tier Legend is the tag that already marks
// those peak seasons. Ring of Honor is a bucket, not this flag.
// There is no cap. Each legend already drafted halves the draw weight.
const LEGEND_REEL_RATE = 0.42;
const REEL_SIZE = 12;
export function isLegend(card) {
  return card?.tier === "Legend";
}
export function legendChance(held) {
  return LEGEND_REEL_RATE * Math.pow(0.5, Math.max(0, held));
}
function coverageWeight(season) {
  const cards = CARDS_BY_SEASON.get(season) ?? [];
  const slots = /* @__PURE__ */ new Set();
  for (const card of cards) {
    if (isLegend(card)) continue;
    for (const slot of card.slots) slots.add(slot);
  }
  if (!slots.has("OL") || !slots.has("HC") || !slots.has("QB")) return 0.05;
  let hits = 0;
  for (const slot of ["QB", "RB", "WR", "OL", "F7", "SEC", "HC"]) {
    if (slots.has(slot) || slot === "WR" && slots.has("FLEX")) hits += 1;
  }
  return 0.45 + hits / 7;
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
    if (normals.length) add(normals[0]);
    else if (legendRng() < legendChance(held)) add(group.find((card) => isLegend(card)));
  }
  for (const group of groups.values()) {
    if (picked.length >= count) break;
    const normals = group.filter((card) => !isLegend(card) && !usedPlayers.has(card.playerId)).sort((a, b) => b.rating - a.rating);
    if (normals.length) add(normals[0]);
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
export function shownReel(plan, spinIndex, held, modifier = {}) {
  const spin = plan.spins[spinIndex];
  const tag = modifier.positionSlot ? `pos:${modifier.positionSlot}` : modifier.ring ? "ring" : modifier.setSeason ? `season:${modifier.setSeason}` : modifier.audible ? "audible" : "base";
  // Regular cards stay put. Only the legend roll depends on how many legends you already hold.
  const rng = mulberry32(fnv(`shown|${plan.seed}|${spinIndex}|${tag}`));
  const legendRng = mulberry32(fnv(`legend|${plan.seed}|${spinIndex}|${held}|${tag}`));
  let source = [];
  let count = REEL_SIZE;
  if (modifier.positionSlot) {
    source = (CARDS_BY_SLOT.get(modifier.positionSlot) ?? []).filter((card) => card.rating >= 58);
    count = 3;
  } else if (modifier.ring) {
    source = [...BUCKET_CARDS.get("roh") ?? []];
  } else if (modifier.setSeason) {
    source = [...CARDS_BY_SEASON.get(Number(modifier.setSeason)) ?? []];
  } else if (modifier.audible) {
    source = cardsFromIds(spin?.respin?.cardIds);
  } else {
    source = cardsFromIds(spin?.cardIds);
  }
  return sampleWeighted(rng, legendRng, source, held, count).map((card) => card.id);
}
export function jerryReel(plan, slot, held) {
  const rng = mulberry32(fnv(`jerry|${plan.seed}|${slot}`));
  const legendRng = mulberry32(fnv(`jerry-legend|${plan.seed}|${slot}|${held}`));
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const season = PLAYABLE_SEASONS[Math.floor(rng() * PLAYABLE_SEASONS.length)];
    const pool = (CARDS_BY_SEASON.get(season) ?? []).filter((card) => fits(card, slot));
    if (pool.length >= 4) return sampleWeighted(rng, legendRng, pool, held, 4).map((card) => card.id);
  }
  const pool = (CARDS_BY_SLOT.get(slot) ?? []).filter((card) => card.rating >= 58);
  return sampleWeighted(rng, legendRng, pool, held, 4).map((card) => card.id);
}
export function reelView(plan, spinIndex, held, modifier = {}) {
  const spin = plan.spins[spinIndex];
  const cardIds = shownReel(plan, spinIndex, held, modifier);
  let label = spin?.label ?? "";
  let kind = spin?.kind ?? "season";
  if (modifier.audible) {
    label = `Audible: ${spin?.respin?.label ?? ""}`;
    kind = "audible";
  } else if (modifier.ring) {
    label = "Ring of Honor";
    kind = "ring";
  } else if (modifier.setSeason) {
    label = `Set the Season: ${modifier.setSeason}`;
    kind = "season";
  } else if (modifier.positionSlot) {
    label = `Position Call: ${modifier.positionSlot}`;
    kind = "position";
  }
  return { index: spinIndex, label, kind, cardIds };
}
function applyAlpha(seed, roster, playerId) {
  const next = { ...roster };
  const slot = SLOTS.find((item) => next[item.id]?.playerId === playerId);
  if (!slot) return next;
  const current = next[slot.id];
  const peak = cardById(current.peakId);
  if (!peak || !fits(peak, slot.id) || peak.id === current.id) return next;
  if (!isLegend(peak)) {
    next[slot.id] = peak;
    return next;
  }
  const held = SLOTS.filter((item) => item.id !== slot.id && isLegend(next[item.id])).length;
  const roll = mulberry32(fnv(`alpha|${seed}|${playerId}|${held}`))();
  if (roll < legendChance(held)) {
    next[slot.id] = peak;
    return next;
  }
  let fallback = null;
  for (const card of CARDS_BY_SLOT.get(slot.id) ?? []) {
    if (card.playerId !== playerId || isLegend(card)) continue;
    if (!fallback || card.rating > fallback.rating) fallback = card;
  }
  if (fallback && fallback.rating > current.rating) next[slot.id] = fallback;
  return next;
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
    pool.map((season) => ({ item: season, weight: seasonWeight(season) * coverageWeight(season) * (recent.has(season) ? 0.22 : 1) }))
  );
}
function usableBuckets() {
  return BUCKETS.map((bucket) => bucket.id).filter((id) => (BUCKET_CARDS.get(id)?.length ?? 0) >= 8);
}
function derivePlan(seed, mode, recentSeasons = [], recentCardIds = []) {
  const rng = mulberry32(fnv(`plan|${seed}`));
  const recent = new Set(mode === "daily" ? [] : recentSeasons);
  const recentCards = new Set(mode === "daily" ? [] : recentCardIds);
  const chosen = /* @__PURE__ */ new Set();
  const seasonPicks = [];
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
  const bucketPicks = [];
  while (bucketPicks.length < 2 && buckets.length) {
    const bucket = weighted(rng, buckets.filter((id) => !bucketPicks.includes(id)).map((id) => ({ item: id, weight: id === "roh" ? 1.3 : 1 })));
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
  const spins = sides.slice(0, 8).map((side, index) => {
    let respin = null;
    for (let attempt = 0; attempt < 12 && !respin; attempt += 1) {
      if (rng() < 0.7) {
        const season = pickSeason(rng, /* @__PURE__ */ new Set([...side.season ? [side.season] : []]), recent);
        if (season) respin = seasonSide(season, recentCards);
      } else if (buckets.length) {
        const bucket = buckets[Math.floor(rng() * buckets.length)];
        if (bucket !== side.bucket) respin = bucketSide(bucket, recentCards);
      }
    }
    return { index, ...side, respin: respin ?? side };
  });
  const positionCall = {};
  for (const slot of SLOTS) {
    const pool = (CARDS_BY_SLOT.get(slot.id) ?? []).filter((card) => card.rating >= 58);
    const picked = [];
    const usedPlayers = /* @__PURE__ */ new Set();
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
  const jerry = {};
  for (const slot of SLOTS) {
    let ids = [];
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
  });
  return { seed, mode, spins, positionCall, jerry, slateId: slate.id, bossIds };
}
function teamReport(roster) {
  const offense = roster.QB.rating * 0.35 + roster.WR.rating * 0.15 + roster.FLEX.rating * 0.15 + roster.RB.rating * 0.15 + roster.OL.rating * 0.2;
  const defense = roster.F7.rating * 0.5 + roster.SEC.rating * 0.5;
  const coach = Math.max(-3, Math.min(3, (roster.HC.rating - 76) * 0.08));
  const synergyBits = synergy(roster);
  const rawSynergy = synergyBits.reduce((sum, bit) => sum + bit.bonus, 0);
  const synergyTotal = Math.min(6, rawSynergy);
  const weakest = SLOTS.map((slot) => roster[slot.id]).reduce((low, card) => card.rating < low.rating ? card : low);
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
  return { delta: 0, edge: "none", note: "" };
}
function winProb(power, opponent) {
  const exponent = (power - opponent) / 6.9;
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
function simulate(seed, roster, slateId, bossIds, challenge, injury = null) {
  const report = teamReport(roster);
  const slate = slateDelta(slateId, roster);
  const key = rosterKey(roster);
  const power = report.power + slate.delta;
  let afterPower = power;
  let afterRoster = roster;
  if (injury?.replacement) {
    afterRoster = { ...roster, [injury.slot]: injury.replacement };
    afterPower = teamReport(afterRoster).power + slateDelta(slateId, afterRoster).delta;
  }
  const games = SCHEDULE.map((opponent, index) => ({ win: roll(seed, key, `reg-${index}`) < winProb(injury && index + 1 >= injury.week ? afterPower : power, opponent) }));
  const wins = games.filter((game) => game.win).length;
  const bosses = [];
  let playoffWins = 0;
  let challengeLeft = challenge;
  const bossNotes = [];
  if (wins >= 10) {
    for (const bossId of bossIds) {
      const boss = BOSSES.find((item) => item.id === bossId);
      if (!boss) continue;
      const effect = bossDelta(boss, afterRoster);
      const chance = winProb(afterPower + effect.delta, boss.rating);
      let win = roll(seed, key, `boss-${boss.id}`) < chance;
      let rematch = false;
      if (!win && challengeLeft) {
        challengeLeft = false;
        rematch = true;
        win = roll(seed, key, `rematch-${boss.id}`) < chance * 0.72;
      }
      bosses.push({
        id: boss.id,
        name: boss.name,
        round: boss.round,
        rating: boss.rating,
        record: boss.record,
        scout: boss.scout,
        vulnerability: boss.vulnerability,
        counter: boss.counter,
        win,
        rematch,
        edge: effect.edge,
        matchup: effect.note
      });
      if (effect.note) bossNotes.push(effect.note);
      if (!win) break;
      playoffWins += 1;
    }
  }
  const perfect = wins === 17 && playoffWins === 3;
  const tier = tierName(wins, playoffWins, bosses);
  const note = bossNotes.filter(Boolean).slice(-1)[0] || slate.notes[0] || `${report.weakest.name} was the slot opponents kept attacking.`;
  const nearMiss = wins === 16 ? "One game from 17-0." : bosses.length && !bosses[bosses.length - 1].win ? `Lost the ${bosses[bosses.length - 1].round} to the ${bosses[bosses.length - 1].name}.` : "";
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
    injury: injury ? { slot: injury.slot, week: injury.week, name: injury.name, season: injury.season, note: injury.note, replacementId: injury.replacement?.id, replacementName: injury.replacement?.name, replacementSeason: injury.replacement?.season, shareLine: `Lost ${injury.name} in Week ${injury.week}, rode ${injury.replacement?.name}.` } : null
  };
}
function scoreRun(wins, playoffWins, perfect) {
  return wins * 10 + playoffWins * 40 + (wins === 17 ? 30 : 0) + (perfect ? 400 : 0);
}
function tierName(wins, playoffWins, bosses) {
  if (wins === 17 && playoffWins === 3) return "20-0";
  if (playoffWins === 3) return "Super Bowl champion";
  const last = bosses[bosses.length - 1];
  if (last && !last.win && last.round === "Super Bowl") return "Super Bowl loss";
  if (last && !last.win && last.round === "NFC Championship") return "NFC Championship loss";
  if (last && !last.win && last.round === "Divisional") return "Divisional loss";
  if (wins <= 4) return "1989 vibes";
  return "Missed the playoffs";
}
function spinModifier(actions, index) {
  const hits = [];
  if (actions.positionCall?.spinIndex === index) hits.push({ positionSlot: actions.positionCall.slot });
  if (actions.ringSpinIndex === index) hits.push({ ring: true });
  if (actions.setSeason?.spinIndex === index) hits.push({ setSeason: actions.setSeason.season });
  if (actions.audibleSpinIndex === index) hits.push({ audible: true });
  if (hits.length > 1) return { error: "One spin can take only one reel change." };
  return { modifier: hits[0] ?? {} };
}
function resolveRoster(plan, wildcards, actions) {
  if (wildcards.length !== 2 || new Set(wildcards).size !== 2) return { ok: false, error: "Pick exactly 2 Wild Cards." };
  const owned = new Set(wildcards);
  if (actions.audibleSpinIndex !== void 0 && !owned.has("audible")) return { ok: false, error: "Audible is not in this loadout." };
  if (actions.setSeason) {
    if (!owned.has("set-season")) return { ok: false, error: "Set the Season is not in this loadout." };
    const seasonCards = CARDS_BY_SEASON.get(actions.setSeason.season) ?? [];
    if (actions.setSeason.season < 1966 || actions.setSeason.season > 2025 || !seasonCards.length) {
      return { ok: false, error: "That season is outside the Cowboys pool." };
    }
  }
  if (actions.ringSpinIndex !== void 0 && !owned.has("ring")) return { ok: false, error: "Ring of Honor is not in this loadout." };
  if (actions.positionCall && !owned.has("position-call")) return { ok: false, error: "Position Call is not in this loadout." };
  const pools = plan.spins.map((spin, index) => {
    const choice = spinModifier(actions, index);
    if (choice.error) return { error: choice.error };
    const held = legendsBefore(actions.picks, index);
    const pool = shownReel(plan, index, held, choice.modifier);
    if (choice.modifier.positionSlot) {
      const called = actions.positionCall?.cardId;
      if (!pool.includes(called)) return { error: "That card was not one of the three Position Call spins." };
    }
    const tag = choice.modifier.positionSlot ? "position" : choice.modifier.ring ? "ring" : choice.modifier.setSeason ? "season" : choice.modifier.audible ? "audible" : "";
    return { pool, tag };
  });
  const broken = pools.find((pool) => pool.error);
  if (broken) return { ok: false, error: broken.error };
  if (actions.picks.length !== 8) return { ok: false, error: "The roster needs 8 picks." };
  let roster = {};
  const seenSlots = /* @__PURE__ */ new Set();
  const seenPlayers = /* @__PURE__ */ new Set();
  const uses = /* @__PURE__ */ new Map();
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
    roster = applyAlpha(plan.seed, roster, actions.alphaPlayerId);
  }
  if (actions.jerry) {
    if (!owned.has("jerry")) return { ok: false, error: "Jerry Pick is not in this loadout." };
    const held = SLOTS.filter((slot) => slot.id !== actions.jerry.slot && isLegend(roster[slot.id])).length;
    const options = jerryReel(plan, actions.jerry.slot, held);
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
function modKey(mod) {
  return [mod.audible ?? "", mod.ring ?? "", mod.setSeason ?? "", mod.positionSpin ?? "", mod.positionSlot ?? "", mod.doubleDip ?? ""].join("|");
}
function spinTaken(mod, index) {
  return mod.audible === index || mod.ring === index || mod.setSeason === index || mod.positionSpin === index;
}
function bestMods(wildcards) {
  let mods = [{}];
  for (const card of wildcards) {
    const next = [];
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
    const seen = /* @__PURE__ */ new Set();
    mods = next.filter((mod) => {
      const key = modKey(mod);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  return mods;
}
const seasonChoice = /* @__PURE__ */ new WeakMap();
function bestSeasonFor(plan, index) {
  let table = seasonChoice.get(plan);
  if (!table) {
    table = /* @__PURE__ */ new Map();
    seasonChoice.set(plan, table);
  }
  if (table.has(index)) return table.get(index);
  let bestSeason = PLAYABLE_SEASONS[0];
  let bestRating = -1;
  for (const season of PLAYABLE_SEASONS) {
    const ids = shownReel(plan, index, 0, { setSeason: season });
    let rating = 0;
    for (const id of ids) rating = Math.max(rating, cardById(id)?.rating ?? 0);
    if (rating > bestRating) {
      bestRating = rating;
      bestSeason = season;
    }
  }
  table.set(index, bestSeason);
  return bestSeason;
}
function poolsFor(plan, mod) {
  return plan.spins.map((spin, index) => {
    let modifier = {};
    if (mod.audible === index) modifier = { audible: true };
    if (mod.ring === index) modifier = { ring: true };
    if (mod.setSeason === index) modifier = { setSeason: bestSeasonFor(plan, index) };
    if (mod.positionSpin === index && mod.positionSlot) modifier = { positionSlot: mod.positionSlot };
    const ids = shownReel(plan, index, 0, modifier);
    const cards = ids.map((id) => cardById(id)).filter((card) => Boolean(card));
    return { uses: mod.doubleDip === index && mod.positionSpin !== index ? 2 : 1, cards, spin };
  });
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
function withAlpha(seed, roster) {
  let best = roster;
  let power = teamReport(roster).power;
  for (const slot of SLOTS) {
    const next = applyAlpha(seed, roster, roster[slot.id].playerId);
    const nextPower = teamReport(next).power;
    if (nextPower > power) {
      best = next;
      power = nextPower;
    }
  }
  return best;
}
function withJerry(plan, roster) {
  let best = roster;
  let power = teamReport(roster).power;
  for (const slot of SLOTS) {
    const held = SLOTS.filter((item) => item.id !== slot.id && isLegend(roster[item.id])).length;
    for (const id of jerryReel(plan, slot.id, held)) {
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
function bestRoster(plan, wildcards) {
  let best = null;
  let power = -Infinity;
  for (const mod of bestMods(wildcards)) {
    const filled = searchFill(poolsFor(plan, mod));
    if (!filled) continue;
    let roster = filled;
    if (wildcards.includes("alpha")) roster = withAlpha(plan.seed, roster);
    if (wildcards.includes("jerry")) roster = withJerry(plan, roster);
    const nextPower = teamReport(roster).power;
    if (nextPower > power) {
      power = nextPower;
      best = roster;
    }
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
function evaluate(plan, wildcards, actions) {
  const resolved = resolveRoster(plan, wildcards, actions);
  if (!resolved.ok) return resolved;
  const event = injuryEvent(plan.seed, resolved.roster);
  let injury = null;
  if (event) {
    if (!actions.injuryReplacementId || !event.optionIds.includes(actions.injuryReplacementId)) return { ok: false, error: 'Pick a backup from the injury reel.' };
    injury = { ...event, replacement: cardById(actions.injuryReplacementId) };
  } else if (actions.injuryReplacementId) return { ok: false, error: 'No injury happened in this run.' };
  const sim = simulate(plan.seed, resolved.roster, plan.slateId, plan.bossIds, Boolean(actions.coachChallenge), injury);
  const best = bestRoster(plan, wildcards);
  const bestSim = best ? simulate(plan.seed, best, plan.slateId, plan.bossIds, wildcards.includes("challenge")) : null;
  return { ok: true, roster: resolved.roster, sim, best, bestSim };
}
export {
  BOSSES,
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
