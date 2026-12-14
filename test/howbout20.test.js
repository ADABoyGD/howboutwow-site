import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARDS, SLOTS, cardById, fits } from '../lib/howbout20/data.js';
import { BOSSES, bossDelta, chicagoDate, derivePlan, evaluate, resolveRoster, scoreRun, simulate, synergy, teamReport, weekKey } from '../lib/howbout20/engine.js';
import { adminExport, issueSeed, publicBoard, submitRun } from '../lib/howbout20/http.js';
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

function greedy(plan, wildcards = ['audible', 'alpha']) {
  const open = new Set(SLOTS.map((slot) => slot.id));
  const used = new Set();
  const picks = [];
  for (const spin of plan.spins) {
    if (!open.size) break;
    let best = null;
    for (const id of spin.cardIds) {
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
  return resolved.ok ? actions : null;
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
      for (let index = 1; index < 30; index += 1) {
        const plan = derivePlan(`seed-${index}`, 'unlimited');
        const actions = greedy(plan);
        if (actions) return { plan, actions };
      }
      throw new Error('no legal greedy roster');
    }
    const { plan, actions } = playablePlan();
    const tampered = { picks: actions.picks.map((pick, index) => (index === 0 ? { ...pick, cardId: '1995-emmitt-smith' } : pick)) };
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], tampered).ok, false);

    const first = actions.picks[0];
    const usedPlayers = new Set(actions.picks.filter((pick) => pick.spinIndex !== first.spinIndex).map((pick) => card(pick.cardId).playerId));
    const respin = plan.spins[first.spinIndex].respin.cardIds
      .map((id) => card(id))
      .find((item) => !plan.spins[first.spinIndex].cardIds.includes(item.id) && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    assert.ok(respin);
    const audiblePicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: respin.id } : pick));
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: audiblePicks, audibleSpinIndex: first.spinIndex }).ok, true);
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: audiblePicks, audibleSpinIndex: first.spinIndex, ringSpinIndex: first.spinIndex }).ok, false);

    const seasonCard = CARDS.find((item) => item.season === 1995 && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    assert.ok(seasonCard);
    const seasonPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: seasonCard.id } : pick));
    assert.equal(resolveRoster(plan, ['set-season', 'alpha'], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: 1995 } }).ok, true);
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: 1995 } }).ok, false);

    const ringCard = CARDS.find((item) => item.buckets.includes('roh') && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    assert.ok(ringCard);
    const ringPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: ringCard.id } : pick));
    assert.equal(resolveRoster(plan, ['ring', 'alpha'], { picks: ringPicks, ringSpinIndex: first.spinIndex }).ok, true);
    const plain = CARDS.find((item) => !item.buckets.includes('roh') && fits(item, first.slot));
    const badRing = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: plain.id } : pick));
    assert.equal(resolveRoster(plan, ['ring', 'alpha'], { picks: badRing, ringSpinIndex: first.spinIndex }).ok, false);

    const called = plan.positionCall[first.slot].find((id) => !usedPlayers.has(card(id).playerId)) ?? plan.positionCall[first.slot][0];
    const callPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: called } : pick));
    assert.equal(resolveRoster(plan, ['position-call', 'alpha'], { picks: callPicks, positionCall: { spinIndex: first.spinIndex, slot: first.slot, cardId: called } }).ok, true);

    const alpha = resolveRoster(plan, ['alpha', 'audible'], { picks: actions.picks, alphaPlayerId: card(first.cardId).playerId });
    assert.equal(alpha.ok, true);
    if (alpha.ok) assert.equal(alpha.roster[first.slot].id, card(first.cardId).peakId);

    const jerryId = plan.jerry[first.slot]?.find((id) => !usedPlayers.has(card(id).playerId));
    assert.ok(jerryId);
    const jerry = resolveRoster(plan, ['jerry', 'audible'], { picks: actions.picks, jerry: { slot: first.slot, cardId: jerryId } });
    assert.equal(jerry.ok, true);
    if (jerry.ok) assert.equal(jerry.roster[first.slot].id, jerryId);

    const spin = plan.spins.find((item) => {
      const pool = item.cardIds.map((id) => card(id));
      return pool.some((itemCard) => fits(itemCard, 'WR')) && pool.some((itemCard) => fits(itemCard, 'RB') && itemCard.playerId !== pool.find((candidate) => fits(candidate, 'WR'))?.playerId);
    });
    assert.ok(spin);
    const dipA = spin.cardIds.map((id) => card(id)).find((item) => fits(item, 'WR'));
    const dipB = spin.cardIds.map((id) => card(id)).find((item) => fits(item, 'RB') && item.playerId !== dipA.playerId);
    const open = new Set(SLOTS.map((slot) => slot.id).filter((id) => id !== 'WR' && id !== 'RB'));
    const dipPicks = [
      { spinIndex: spin.index, cardId: dipA.id, slot: 'WR' },
      { spinIndex: spin.index, cardId: dipB.id, slot: 'RB' },
    ];
    const dipUsed = new Set([dipA.playerId, dipB.playerId]);
    for (const other of plan.spins) {
      if (!open.size) break;
      if (other.index === spin.index) continue;
      const choice = other.cardIds.map((id) => card(id)).find((item) => !dipUsed.has(item.playerId) && SLOTS.some((slot) => open.has(slot.id) && fits(item, slot.id)));
      if (!choice) continue;
      const slot = SLOTS.find((entry) => open.has(entry.id) && fits(choice, entry.id));
      dipPicks.push({ spinIndex: other.index, cardId: choice.id, slot: slot.id });
      open.delete(slot.id);
      dipUsed.add(choice.playerId);
    }
    assert.equal(dipPicks.length, 8);
    assert.equal(resolveRoster(plan, ['double-dip', 'alpha'], { picks: dipPicks }).ok, true);
    assert.equal(resolveRoster(plan, ['audible', 'alpha'], { picks: dipPicks }).ok, false);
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
    let plan = issued.body.plan;
    let actions = issued.status === 200 ? greedy(plan) : null;
    for (let attempt = 0; attempt < 8 && !actions; attempt += 1) {
      issued = await issueSeed({ mode: 'unlimited', email: 'fan@howboutwow.com', wildcards: ['audible', 'alpha'] });
      plan = issued.body.plan;
      actions = issued.status === 200 ? greedy(plan) : null;
    }
    assert.equal(issued.status, 200);
    assert.ok(actions);
    const signature = issued.body.signature;
    const seed = issued.body.seed;
    const submitted = await submitRun({
      seed,
      signature,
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
      seed,
      signature,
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
    assert.equal(daily.seed, `daily:${chicagoDate()}`);
    const listed = await boardRoute(new Request('http://localhost/api/howbout20-0/leaderboard'));
    const listedBody = await listed.json();
    assert.equal(JSON.stringify(listedBody).includes('fan@howboutwow.com'), false);
    const closed = await exportRoute(new Request('http://localhost/api/howbout20-0/admin/export'));
    assert.equal(closed.status, 401);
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
