import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARDS, SLOTS, cardById, fits } from '../lib/howbout20/data.js';
import { BOSSES, bossDelta, chicagoDate, derivePlan, evaluate, injuryEvent, isBackup, isLegend, jerryReel, resolveRoster, scoreRun, shownReel, simulate, synergy, teamReport, weekKey } from '../lib/howbout20/engine.js';
import { adminExport, issueReel, issueSeed, publicBoard, submitRun } from '../lib/howbout20/http.js';
import { openPayload } from '../lib/howbout20/sign.js';
import { resetStore } from '../lib/howbout20/storage.js';
import { POST as seedRoute } from '../api/howbout20-0/seed.js';
import { GET as boardRoute } from '../api/howbout20-0/leaderboard.js';
import { GET as exportRoute } from '../api/howbout20-0/admin/export.js';

delete process.env.DATABASE_URL;
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

afterEach(() => {
  resetStore();
  delete process.env.HOWBOUT20_ADMIN_SECRET;
});

function matchObject(actual, expected) {
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(actual[key], value);
}

function card(id) {
  const found = cardById(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

function rosterFrom(ids) {
  const used = new Set();
  const roster = {};
  for (const slot of SLOTS) {
    const chosen = ids[slot.id]
      ? card(ids[slot.id])
      : CARDS.find((item) => fits(item, slot.id) && item.rating >= 75 && !used.has(item.playerId));
    if (!chosen || used.has(chosen.playerId)) throw new Error(`no unique card for ${slot.id}`);
    used.add(chosen.playerId);
    roster[slot.id] = chosen;
  }
  return roster;
}

function heldBefore(picks, spinIndex) {
  return picks.filter((pick) => pick.spinIndex < spinIndex && isLegend(card(pick.cardId))).length;
}

function greedy(plan, wildcards = ['audible', 'alpha']) {
  const open = new Set(SLOTS.map((slot) => slot.id));
  const used = new Set();
  const picks = [];
  for (const spin of plan.spins) {
    if (!open.size) break;
    const ids = shownReel(plan, spin.index, heldBefore(picks, spin.index), {});
    let best = null;
    for (const id of ids) {
      const item = cardById(id);
      if (!item || used.has(item.playerId)) continue;
      const slot = SLOTS.find((entry) => open.has(entry.id) && fits(item, entry.id));
      if (!slot) continue;
      if (!best || item.rating > best.rating) best = { id: item.id, slot: slot.id, rating: item.rating, playerId: item.playerId };
    }
    if (!best) continue;
    picks.push({ spinIndex: spin.index, cardId: best.id, slot: best.slot });
    open.delete(best.slot);
    used.add(best.playerId);
  }
  if (picks.length !== 8) return null;
  const actions = { picks };
  const resolved = resolveRoster(plan, wildcards, actions);
  if (!resolved.ok) return null;
  const event = injuryEvent(plan.seed, resolved.roster);
  if (event) actions.injuryReplacementId = event.optionIds[0];
  return actions;
}

describe('howbout20-0', { concurrency: false }, () => {
  it('keeps the locked trap and legend lines', () => {
    assert.equal(CARDS.length, 1053);
    matchObject(card('1989-michael-irvin').stats, { rec: 26, recYds: 378, games: 6 });
    assert.equal(card('1989-michael-irvin').tier, 'Whammy');
    matchObject(card('1989-herschel-walker').stats, { games: 5, rushAtt: 81, rushYds: 246 });
    matchObject(card('2000-troy-aikman').stats, { games: 11, passYds: 1632, passTd: 7, passInt: 14 });
    assert.equal(card('2000-troy-aikman').tier, 'Whammy');
    matchObject(card('2001-ryan-leaf').stats, { games: 4, passYds: 494, passTd: 1, passInt: 3 });
    assert.match(card('2003-quincy-carter').tier, /Whammy|Role/);
    matchObject(card('1995-emmitt-smith').stats, { rushYds: 1773, rushTd: 25 });
    assert.equal(card('1995-emmitt-smith').tier, 'Legend');
    assert.equal(card('1995-michael-irvin').peakId, '1995-michael-irvin');
    assert.equal(card('1989-michael-irvin').peakId, '1995-michael-irvin');
    assert.equal(card('2008-demarcus-ware').tier, 'Legend');
    assert.equal(new Set(CARDS.map((item) => item.season)).size, 60);
  });

  it('awards the Triplets and Doomsday, then caps the stack', () => {
    const roster = rosterFrom({
      QB: CARDS.find((item) => item.playerId === 'troy-aikman' && item.season >= 1992 && item.season <= 1995 && fits(item, 'QB'))?.id,
      RB: CARDS.find((item) => item.playerId === 'emmitt-smith' && item.season >= 1992 && item.season <= 1995)?.id,
      WR: '1995-michael-irvin',
      F7: CARDS.find((item) => fits(item, 'F7') && item.season >= 1971 && item.season <= 1977)?.id,
      SEC: CARDS.find((item) => fits(item, 'SEC') && item.season >= 1971 && item.season <= 1977)?.id,
    });
    const names = synergy(roster).map((bit) => bit.name);
    assert.ok(names.includes('The Triplets'));
    assert.ok(names.includes('Doomsday'));
    assert.ok(teamReport(roster).synergy <= 6);
    assert.equal(teamReport(roster).synergy, 6);
  });

  it('does not give the Triplets for seasons outside the window', () => {
    const early = CARDS.find((item) => item.playerId === 'emmitt-smith' && item.season < 1990);
    const late = CARDS.find((item) => item.playerId === 'emmitt-smith' && item.season > 1999);
    const aikman = CARDS.find((item) => item.playerId === 'troy-aikman' && item.season >= 1992 && item.season <= 1995 && fits(item, 'QB'));
    const roster = rosterFrom({ QB: aikman.id, RB: (early || late).id, WR: '1995-michael-irvin' });
    assert.equal(synergy(roster).some((bit) => bit.name === 'The Triplets'), false);
  });

  it('rejects a pick that was not in the spin and applies each Wild Card only when selected', () => {
    function playablePlan() {
      for (let index = 1; index < 40; index += 1) {
        const plan = derivePlan(`seed-${index}`, 'unlimited');
        const actions = greedy(plan);
        if (actions) return { plan, actions };
      }
      throw new Error('no legal greedy roster');
    }
    const { plan, actions } = playablePlan();
    const first = actions.picks[0];
    const held = heldBefore(actions.picks, first.spinIndex);
    const baseIds = shownReel(plan, first.spinIndex, held, {});
    assert.ok(baseIds.includes(first.cardId));
    const outsider = CARDS.find((item) => fits(item, first.slot) && !baseIds.includes(item.id));
    assert.ok(outsider);
    const tampered = { picks: actions.picks.map((pick, index) => (index === 0 ? { ...pick, cardId: outsider.id } : pick)) };
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], tampered).ok, false);

    const usedPlayers = new Set(actions.picks.filter((pick) => pick.spinIndex !== first.spinIndex).map((pick) => card(pick.cardId).playerId));
    const audibleIds = shownReel(plan, first.spinIndex, held, { audible: true });
    const respin = audibleIds.map((id) => card(id)).find((item) => fits(item, first.slot) && !usedPlayers.has(item.playerId));
    assert.ok(respin);
    const audiblePicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: respin.id } : pick));
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: audiblePicks, audibleSpinIndex: first.spinIndex }).ok, true);
    const offAudible = CARDS.find((item) => fits(item, first.slot) && !audibleIds.includes(item.id) && !usedPlayers.has(item.playerId));
    const badAudible = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: offAudible.id } : pick));
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: badAudible, audibleSpinIndex: first.spinIndex }).ok, false);
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: audiblePicks, audibleSpinIndex: first.spinIndex, ringSpinIndex: first.spinIndex }).ok, false);

    let seasonCard = null;
    let seasonYear = 0;
    let seasonIds = [];
    for (const year of [1995, 1992, 1977, 2016, 2007, 1994, 2014]) {
      const ids = shownReel(plan, first.spinIndex, held, { setSeason: year });
      const found = ids.map((id) => card(id)).find((item) => fits(item, first.slot) && !usedPlayers.has(item.playerId));
      if (found) { seasonCard = found; seasonYear = year; seasonIds = ids; break; }
    }
    assert.ok(seasonCard);
    const seasonPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: seasonCard.id } : pick));
    assert.equal(resolveRoster(plan, ['set-season', 'alpha'], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: seasonYear } }).ok, true);
    const hiddenSeason = CARDS.find((item) => item.season === seasonYear && fits(item, first.slot) && !seasonIds.includes(item.id) && !usedPlayers.has(item.playerId));
    if (hiddenSeason) {
      const hiddenPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: hiddenSeason.id } : pick));
      assert.equal(resolveRoster(plan, ['set-season', 'alpha'], { picks: hiddenPicks, setSeason: { spinIndex: first.spinIndex, season: seasonYear } }).ok, false);
    }
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: seasonYear } }).ok, false);

    const ringIds = shownReel(plan, first.spinIndex, held, { ring: true });
    const ringCard = ringIds.map((id) => card(id)).find((item) => fits(item, first.slot) && !usedPlayers.has(item.playerId));
    assert.ok(ringCard);
    const ringPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: ringCard.id } : pick));
    assert.equal(resolveRoster(plan, ['ring', 'alpha'], { picks: ringPicks, ringSpinIndex: first.spinIndex }).ok, true);
    const offRing = CARDS.find((item) => fits(item, first.slot) && !ringIds.includes(item.id) && !usedPlayers.has(item.playerId));
    const badRing = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: offRing.id } : pick));
    assert.equal(resolveRoster(plan, ['ring', 'alpha'], { picks: badRing, ringSpinIndex: first.spinIndex }).ok, false);

    const posIds = shownReel(plan, first.spinIndex, held, { positionSlot: first.slot });
    const called = posIds.find((id) => !usedPlayers.has(card(id).playerId)) ?? posIds[0];
    assert.ok(called);
    const callPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: called } : pick));
    assert.equal(resolveRoster(plan, ['position-call', 'alpha'], { picks: callPicks, positionCall: { spinIndex: first.spinIndex, slot: first.slot, cardId: called } }).ok, true);

    const alpha = resolveRoster(plan, ['alpha', 'audible'], { picks: actions.picks, alphaPlayerId: card(first.cardId).playerId });
    const alphaAgain = resolveRoster(plan, ['alpha', 'audible'], { picks: actions.picks, alphaPlayerId: card(first.cardId).playerId });
    assert.equal(alpha.ok, true);
    if (alpha.ok && alphaAgain.ok) assert.equal(alpha.roster[first.slot].id, alphaAgain.roster[first.slot].id);

    const jerryHeld = heldBefore(actions.picks.filter((pick) => pick.slot !== first.slot), 99);
    const jerryIds = jerryReel(plan, first.slot, jerryHeld);
    const jerryId = jerryIds.find((id) => !usedPlayers.has(card(id).playerId));
    assert.ok(jerryId);
    const jerry = resolveRoster(plan, ['jerry', 'audible'], { picks: actions.picks, jerry: { slot: first.slot, cardId: jerryId } });
    assert.equal(jerry.ok, true);
    if (jerry.ok) assert.equal(jerry.roster[first.slot].id, jerryId);
    const offJerry = CARDS.find((item) => fits(item, first.slot) && !jerryIds.includes(item.id) && !usedPlayers.has(item.playerId));
    assert.equal(resolveRoster(plan, ['jerry', 'audible'], { picks: actions.picks, jerry: { slot: first.slot, cardId: offJerry.id } }).ok, false);

    let dip = null;
    for (let index = 1; index < 80 && !dip; index += 1) {
      const dipPlan = derivePlan(`dip-${index}`, 'unlimited');
      const ids = shownReel(dipPlan, 0, 0, {});
      const pool = ids.map((id) => card(id));
      const dipA = pool.find((item) => fits(item, 'WR'));
      const dipB = pool.find((item) => fits(item, 'RB') && item.playerId !== dipA?.playerId);
      if (!dipA || !dipB) continue;
      const dipPicks = [
        { spinIndex: 0, cardId: dipA.id, slot: 'WR' },
        { spinIndex: 0, cardId: dipB.id, slot: 'RB' },
      ];
      const dipUsed = new Set([dipA.playerId, dipB.playerId]);
      const open = new Set(SLOTS.map((slot) => slot.id).filter((id) => id !== 'WR' && id !== 'RB'));
      for (const other of dipPlan.spins) {
        if (!open.size) break;
        if (other.index === 0) continue;
        const choice = shownReel(dipPlan, other.index, heldBefore(dipPicks, other.index), {}).map((id) => card(id)).find((item) => !dipUsed.has(item.playerId) && [...open].some((slot) => fits(item, slot)));
        if (!choice) continue;
        const slot = [...open].find((id) => fits(choice, id));
        dipPicks.push({ spinIndex: other.index, cardId: choice.id, slot });
        open.delete(slot);
        dipUsed.add(choice.playerId);
      }
      if (dipPicks.length === 8) dip = { dipPlan, dipPicks };
    }
    assert.ok(dip);
    assert.equal(resolveRoster(dip.dipPlan, ['double-dip', 'alpha'], { picks: dip.dipPicks }).ok, true);
    assert.equal(resolveRoster(dip.dipPlan, ['audible', 'alpha'], { picks: dip.dipPicks }).ok, false);
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: actions.picks, coachChallenge: true }).ok, false);
    assert.equal(resolveRoster(plan, ['challenge', 'alpha'], { picks: actions.picks, coachChallenge: true }).ok, true);
  });

  it('repeats the same record for the same roster and seed', () => {
    let plan;
    let actions;
    for (let index = 1; index < 30 && !actions; index += 1) {
      plan = derivePlan(`same-${index}`, 'unlimited');
      actions = greedy(plan);
    }
    const first = evaluate(plan, ['audible', 'alpha'], actions);
    const second = evaluate(plan, ['audible', 'alpha'], actions);
    assert.equal(first.ok && second.ok, true);
    assert.equal(second.sim.wins, first.sim.wins);
    assert.equal(second.sim.playoffWins, first.sim.playoffWins);
    assert.equal(second.sim.points, scoreRun(first.sim.wins, first.sim.playoffWins, first.sim.perfect));
    assert.ok(first.best);
  });

  it('records a verified run, hides emails, and gates the admin export', async () => {
    let issued = await issueSeed({ mode: 'unlimited', email: 'fan@howboutwow.com', wildcards: ['audible', 'alpha'] });
    assert.equal(issued.body.plan.spins, undefined);
    assert.equal(JSON.stringify(issued.body.plan).includes('cardIds'), false);
    assert.ok(issued.body.reel.cardIds.length >= 3);
    assert.equal(issued.body.reel.index, 0);
    let plan = derivePlan(openPayload(issued.body.token).seed, 'unlimited');
    let actions = issued.status === 200 ? greedy(plan) : null;
    for (let attempt = 0; attempt < 8 && !actions; attempt += 1) {
      issued = await issueSeed({ mode: 'unlimited', email: 'fan@howboutwow.com', wildcards: ['audible', 'alpha'] });
      plan = derivePlan(openPayload(issued.body.token).seed, 'unlimited');
      actions = issued.status === 200 ? greedy(plan) : null;
    }
    assert.equal(issued.status, 200);
    assert.ok(actions);
    const peeked = await issueReel({
      token: issued.body.token,
      mode: 'unlimited',
      wildcards: ['audible', 'alpha'],
      email: 'fan@howboutwow.com',
      spinIndex: 3,
      picks: [],
      passes: [],
    });
    assert.equal(peeked.status, 400);
    const submitted = await submitRun({
      token: issued.body.token,
      mode: 'unlimited',
      wildcards: ['audible', 'alpha'],
      email: 'fan@howboutwow.com',
      displayName: '@FanHandle',
      actions,
    });
    assert.equal(submitted.status, 200);
    if ('error' in submitted.body) throw new Error(String(submitted.body.error));
    assert.equal(submitted.body.saved, true);
    assert.equal(submitted.body.duplicate, false);
    const board = await publicBoard('current');
    assert.equal(JSON.stringify(board).includes('fan@howboutwow.com'), false);
    assert.equal(board.rows[0]?.displayName, '@FanHandle');
    assert.ok(board.rows[0]?.points > 0);

    const locked = await adminExport(null, 'current');
    assert.equal(locked.status, 503);
    process.env.HOWBOUT20_ADMIN_SECRET = 'merch-week';
    const denied = await adminExport('nope', 'current');
    assert.equal(denied.status, 401);
    const exported = await adminExport('merch-week', 'current');
    assert.equal(exported.status, 200);
    assert.equal(JSON.stringify(exported.body).includes('fan@howboutwow.com'), true);

    const again = await submitRun({
      token: issued.body.token,
      mode: 'unlimited',
      wildcards: ['audible', 'alpha'],
      email: 'fan@howboutwow.com',
      displayName: '@FanHandle',
      actions,
    });
    assert.equal(again.body && 'duplicate' in again.body && again.body.duplicate, true);

    const route = await seedRoute(new Request('http://localhost/api/howbout20-0/seed', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'fan@howboutwow.com', wildcards: ['audible', 'alpha'], mode: 'daily' }),
    }));
    assert.equal(route.status, 200);
    const daily = await route.json();
    assert.equal(daily.seed, undefined); assert.ok(daily.token);
    const listed = await boardRoute(new Request('http://localhost/api/howbout20-0/leaderboard'));
    const listedBody = await listed.json();
    assert.equal(JSON.stringify(listedBody).includes('fan@howboutwow.com'), false);
    const closed = await exportRoute(new Request('http://localhost/api/howbout20-0/admin/export'));
    assert.equal(closed.status, 401);
  });

  it('injury backups were not regular starters', () => {
    let seen = 0;
    for (let index = 1; index < 200; index += 1) {
      const plan = derivePlan(`injury-${index}`, 'unlimited');
      const actions = greedy(plan);
      if (!actions?.injuryReplacementId) continue;
      const resolved = resolveRoster(plan, ['audible','alpha'], actions);
      const event = injuryEvent(plan.seed, resolved.roster);
      for (const id of event.optionIds) { assert.equal(isBackup(card(id), event.slot), true); assert.ok(card(id).starts == null || card(id).starts <= 5); }
      seen += 1;
      if (seen >= 5) break;
    }
    assert.ok(seen >= 1);
  });

  it('buckets Monday through Sunday in America/Chicago', () => {
    assert.equal(weekKey(new Date('2026-12-13T18:00:00Z')), '2026-12-07');
    assert.equal(weekKey(new Date('2026-12-14T05:30:00Z')), '2026-12-07');
    assert.equal(weekKey(new Date('2026-12-14T06:30:00Z')), '2026-12-14');
    assert.equal(chicagoDate(new Date('2026-12-13T18:00:00Z')), '2026-12-13');
  });

  it('keeps random-greedy results in a chaseable band', () => {
    const wins = [];
    let perfects = 0;
    for (let index = 0; index < 80; index += 1) {
      const plan = derivePlan(`band-${index}`, 'unlimited');
      const actions = greedy(plan, ['audible', 'challenge']);
      if (!actions) continue;
      const graded = resolveRoster(plan, ['audible', 'challenge'], actions);
      if (!graded.ok) continue;
      const sim = simulate(plan.seed, graded.roster, plan.slateId, plan.bossIds, false);
      wins.push(sim.wins);
      if (sim.perfect) perfects += 1;
    }
    wins.sort((a, b) => a - b);
    const median = wins[Math.floor(wins.length / 2)] ?? 0;
    assert.ok(wins.length > 50);
    assert.ok(median >= 6);
    assert.ok(median <= 15);
    assert.ok(perfects / wins.length < 0.2);
  });

  it('makes legend seasons rare, rarer as you hold them, and does not cap them', () => {
    assert.equal(isLegend(card('1995-emmitt-smith')), true);
    assert.equal(isLegend(card('1989-michael-irvin')), false);
    let openHits = 0;
    let heldHits = 0;
    let trials = 0;
    let deepHit = false;
    for (let index = 0; index < 240; index += 1) {
      const plan = derivePlan(`legend-${index}`, 'unlimited');
      const openIds = shownReel(plan, 1, 0, {});
      const heldIds = shownReel(plan, 1, 3, {});
      trials += 1;
      if (openIds.some((id) => isLegend(card(id)))) openHits += 1;
      if (heldIds.some((id) => isLegend(card(id)))) heldHits += 1;
      if (!deepHit && shownReel(plan, 2, 4, {}).some((id) => isLegend(card(id)))) deepHit = true;
    }
    assert.ok(openHits / trials < 0.62, `open legend reels ${openHits}/${trials}`);
    assert.ok(heldHits <= openHits * 0.55 + 3, `held ${heldHits} vs open ${openHits}`);
    assert.equal(deepHit, true);

    let ringLegend = 0;
    let ringCount = 0;
    let alphaLegend = 0;
    let alphaTries = 0;
    for (let index = 0; index < 80; index += 1) {
      const plan = derivePlan(`wild-rare-${index}`, 'unlimited');
      for (const id of shownReel(plan, 0, 0, { ring: true })) {
        ringCount += 1;
        if (isLegend(card(id))) ringLegend += 1;
      }
      const actions = greedy(plan, ['alpha', 'audible']);
      if (!actions) continue;
      const graded = resolveRoster(plan, ['alpha', 'audible'], { picks: actions.picks, alphaPlayerId: card(actions.picks[0].cardId).playerId });
      if (!graded.ok) continue;
      alphaTries += 1;
      const before = card(actions.picks[0].cardId);
      const after = graded.roster[actions.picks[0].slot];
      if (before.id !== after.id && isLegend(after) && !isLegend(before)) alphaLegend += 1;
    }
    assert.ok(ringCount > 0);
    assert.ok(ringLegend / ringCount < 0.4, `ring legend share ${ringLegend}/${ringCount}`);
    assert.ok(alphaTries > 20);
    assert.ok(alphaLegend / alphaTries < 0.55, `alpha legend upgrades ${alphaLegend}/${alphaTries}`);
  });

  it('keeps heartbreak bosses and adds 12 elite teams with both matchup edges', () => {
    const heartbreak = ['2007-giants', '2014-packers', '2016-packers', '1981-49ers', '1994-49ers', '1975-steelers', '1978-steelers'];
    for (const id of heartbreak) assert.ok(BOSSES.some((boss) => boss.id === id && boss.elite === false));
    const elites = BOSSES.filter((boss) => boss.elite);
    assert.equal(elites.length, 12);
    const shell = (rating) => Object.fromEntries(SLOTS.map((slot) => [slot.id, { name: slot.label, rating }]));
    for (const boss of elites) {
      if (boss.round === 'Divisional') assert.ok(boss.rating >= 88 && boss.rating <= 91, boss.id);
      if (boss.round === 'NFC Championship') assert.ok(boss.rating >= 92 && boss.rating <= 93, boss.id);
      if (boss.round === 'Super Bowl') assert.ok(boss.rating >= 94 && boss.rating <= 97, boss.id);
      assert.ok(boss.record && boss.scout && boss.vulnerability && boss.counter, boss.id);
      assert.equal(`${boss.record}${boss.scout}${boss.vulnerability}${boss.counter}`.includes('\u2014'), false);
      assert.equal(bossDelta(boss, shell(94)).edge, 'vulnerability', boss.id);
      assert.equal(bossDelta(boss, shell(70)).edge, 'counter', boss.id);
      assert.equal(bossDelta(boss, shell(80)).edge, 'none', boss.id);
    }
    assert.match(BOSSES.find((boss) => boss.id === '1972-dolphins').record, /17-0/);
    assert.match(BOSSES.find((boss) => boss.id === '1967-packers').record, /21-17/);
    assert.match(BOSSES.find((boss) => boss.id === '1985-bears').scout, /38-24/);
  });

  it('links HOWBOUT 20-0 from the site nav and ships the data pack without an em dash', () => {
    const src = readFileSync(new URL('../tools/build-site.js', import.meta.url), 'utf8');
    assert.match(src, /\/howbout20-0\/', 'HOWBOUT 20-0'/);
    assert.match(src, /howbout20-0\/index\.html/);
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    assert.match(readme, /## howbout20-0 Data Pack/);
    assert.match(readme, /## 11\. Locked-In v1 Updates/);
    assert.match(readme, /1989 Irvin/);
    const files = [
      '../README.md',
      '../public/js/howbout20.js',
      '../public/css/howbout20.css',
      '../lib/howbout20/engine.js',
      '../lib/howbout20/http.js',
      '../tools/build-site.js',
    ];
    for (const file of files) {
      const text = readFileSync(new URL(file, import.meta.url), 'utf8');
      assert.equal(text.includes('\u2014'), false, `${file} has an em dash`);
      assert.equal(text.includes('\u2013'), false, `${file} has an en dash`);
    }
  });
});
