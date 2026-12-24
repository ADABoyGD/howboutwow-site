import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARDS, SLOTS, cardById, fits } from '../lib/howbout20/data.js';
import { BOSSES, bossDelta, chicagoDate, derivePlan, evaluate, injuryEvent, isBackup, isLegend, mulberry32, reelView, resolveRoster, scoreRun, shownReel, simulate, synergy, teamReport, weekKey } from '../lib/howbout20/engine.js';
import { adminExport, issueInjury, issueReel, issueSeed, publicBoard, submitRun } from '../lib/howbout20/http.js';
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

function greedy(plan) {
  const open = new Set(SLOTS.map((slot) => slot.id));
  const used = new Set();
  const picks = [];
  for (const spin of plan.spins) {
    if (!open.size) break;
    const ids = shownReel(plan, spin.index, heldBefore(picks, spin.index), false, picks);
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
  const resolved = resolveRoster(plan, actions);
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

  it('rejects off-reel picks, second picks from one spin, and removed moves', () => {
    let plan; let actions;
    for (let index = 1; index < 40 && !actions; index += 1) {
      plan = derivePlan(`seed-${index}`, 'unlimited');
      actions = greedy(plan);
    }
    assert.ok(actions);
    const first = actions.picks[0];
    const held = heldBefore(actions.picks, first.spinIndex);
    const baseIds = shownReel(plan, first.spinIndex, held);
    assert.ok(baseIds.includes(first.cardId));
    const outsider = CARDS.find((item) => fits(item, first.slot) && !baseIds.includes(item.id));
    const tampered = { picks: actions.picks.map((pick, index) => (index === 0 ? { ...pick, cardId: outsider.id } : pick)) };
    assert.equal(resolveRoster(plan, tampered).ok, false);
    const doubled = { picks: actions.picks.map((pick, index) => (index === 1 ? { ...pick, spinIndex: first.spinIndex } : pick)) };
    assert.equal(resolveRoster(plan, doubled).ok, false);
    for (const removed of [
      { audibleSpinIndex: first.spinIndex },
      { setSeason: { spinIndex: first.spinIndex, season: 1995 } },
      { ringSpinIndex: first.spinIndex },
      { positionCall: { spinIndex: first.spinIndex, slot: first.slot, cardId: first.cardId } },
      { alphaPlayerId: card(first.cardId).playerId },
      { jerry: { slot: first.slot, cardId: first.cardId } },
      { coachChallenge: true },
    ]) {
      assert.equal(resolveRoster(plan, { picks: actions.picks, ...removed }).ok, false);
    }
    assert.equal(resolveRoster(plan, actions).ok, true);
  });

  it('repeats the same record for the same roster and seed', () => {
    let plan;
    let actions;
    for (let index = 1; index < 30 && !actions; index += 1) {
      plan = derivePlan(`same-${index}`, 'unlimited');
      actions = greedy(plan);
    }
    const first = evaluate(plan, actions);
    const second = evaluate(plan, actions);
    assert.equal(first.ok && second.ok, true);
    assert.equal(second.sim.wins, first.sim.wins);
    assert.equal(second.sim.playoffWins, first.sim.playoffWins);
    assert.equal(second.sim.points, scoreRun(first.sim.wins, first.sim.playoffWins, first.sim.perfect, first.sim.bosses, first.sim.champion));
    assert.ok(first.best);
  });


  it('final record counts regular season and playoff games', () => {
    let sawPlayoffLoss = false;
    let sawChampion = false;
    for (let index = 1; index <= 300; index += 1) {
      const plan = derivePlan(`final-record-${index}`, 'unlimited');
      const actions = greedy(plan);
      if (!actions) continue;
      const graded = evaluate(plan, actions);
      assert.equal(graded.ok, true);
      for (const sim of [graded.sim, graded.bestSim]) {
        assert.equal(sim.finalWins, sim.regularWins + sim.playoffWins);
        assert.equal(sim.finalLosses, sim.regularLosses + sim.playoffLosses);
        assert.equal(sim.finalRecord, `${sim.finalWins}-${sim.finalLosses}`);
        assert.equal(sim.finalWins + sim.finalLosses, 17 + sim.bosses.length);
        assert.equal(sim.perfect, sim.finalRecord === '20-0');
        if (sim.regularWins === 17 && sim.bosses.length === 1 && !sim.bosses[0].win) assert.equal(sim.finalRecord, '17-1');
        if (sim.regularWins === 12 && sim.bosses[0]?.round === 'Wild Card' && !sim.bosses[0].win) assert.equal(sim.finalRecord, '12-6');
      }
      if (graded.sim.playoffLosses) sawPlayoffLoss = true;
      if (graded.sim.champion) {
        sawChampion = true;
        assert.equal(graded.sim.finalWins, graded.sim.regularWins + (graded.sim.bye ? 3 : 4));
      }
    }
    assert.equal(sawPlayoffLoss, true);
    assert.equal(sawChampion, true);
  });

  it('records a verified run, hides emails, and gates the admin export', async () => {
    let issued = await issueSeed({ mode: 'unlimited' });
    assert.equal(issued.body.plan.spins, undefined);
    assert.equal(JSON.stringify(issued.body.plan).includes('cardIds'), false);
    assert.ok(issued.body.reel.cardIds.length >= 3);
    assert.equal(issued.body.reel.index, 0);
    let plan = derivePlan(openPayload(issued.body.token).seed, 'unlimited');
    let actions = issued.status === 200 ? greedy(plan) : null;
    for (let attempt = 0; attempt < 8 && !actions; attempt += 1) {
      issued = await issueSeed({ mode: 'unlimited' });
      plan = derivePlan(openPayload(issued.body.token).seed, 'unlimited');
      actions = issued.status === 200 ? greedy(plan) : null;
    }
    assert.equal(issued.status, 200);
    assert.ok(actions);
    const peeked = await issueReel({
      token: issued.body.token,
      mode: 'unlimited',
      email: 'fan@howboutwow.com',
      spinIndex: 3,
      picks: [],
      passes: [],
    });
    assert.equal(peeked.status, 400);
    const submitted = await submitRun({
      token: issued.body.token,
      mode: 'unlimited',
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
    assert.equal(submitted.body.graded.sim.finalRecord, `${submitted.body.graded.sim.finalWins}-${submitted.body.graded.sim.finalLosses}`);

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
      email: 'fan@howboutwow.com',
      displayName: '@FanHandle',
      actions,
    });
    assert.equal(again.body && 'duplicate' in again.body && again.body.duplicate, true);

    const route = await seedRoute(new Request('http://localhost/api/howbout20-0/seed', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'daily' }),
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
      const resolved = resolveRoster(plan, actions);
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
      const actions = greedy(plan);
      if (!actions) continue;
      const graded = resolveRoster(plan, actions);
      if (!graded.ok) continue;
      const sim = simulate(plan.seed, graded.roster, plan.slateId, plan.bossIds);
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
      const openIds = shownReel(plan, 1, 0);
      const heldIds = shownReel(plan, 1, 3);
      trials += 1;
      if (openIds.some((id) => isLegend(card(id)))) openHits += 1;
      if (heldIds.some((id) => isLegend(card(id)))) heldHits += 1;
      if (!deepHit && shownReel(plan, 2, 4).some((id) => isLegend(card(id)))) deepHit = true;
    }
    assert.ok(openHits / trials < 0.62, `open legend reels ${openHits}/${trials}`);
    assert.ok(heldHits <= openHits * 0.55 + 3, `held ${heldHits} vs open ${openHits}`);
    assert.equal(deepHit, true);

  });

  it('keeps heartbreak bosses and adds 12 elite teams with both matchup edges', () => {
    const heartbreak = ['2007-giants', '2014-packers', '2016-packers', '1981-49ers', '1994-49ers', '1975-steelers', '1978-steelers'];
    for (const id of heartbreak) assert.ok(BOSSES.some((boss) => boss.id === id && boss.elite === false));
    const elites = BOSSES.filter((boss) => boss.elite);
    assert.ok(elites.length >= 7);
    const shell = (rating) => Object.fromEntries(SLOTS.map((slot) => [slot.id, { name: slot.label, rating }]));
    for (const boss of elites) {
      if (boss.round === 'Divisional') assert.ok(boss.rating >= 88 && boss.rating <= 91, boss.id);
      if (boss.round === 'NFC Championship') assert.ok(boss.rating >= 92 && boss.rating <= 94, boss.id);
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

  it('keeps playoff conferences straight and deals diverse seasons and opponents', () => {
    assert.ok(BOSSES.length >= 90);
    for (const boss of BOSSES) {
      if (boss.group < 3) assert.equal(boss.conference, 'NFC', boss.id);
      else assert.equal(boss.conference, 'AFC', boss.id);
    }
    assert.equal(BOSSES.find((b) => b.id === '2019-chiefs').round, 'Super Bowl');
    const dealt = new Set(); const opponents = new Set();
    for (let i = 0; i < 600; i += 1) {
      const plan = derivePlan(`diverse-${i}`, 'unlimited');
      const seasons = plan.spins.map((spin) => spin.season).filter(Boolean);
      assert.equal(new Set(seasons).size, seasons.length);
      seasons.forEach((season) => dealt.add(season));
      plan.bossIds.forEach((id) => opponents.add(id));
      plan.bossIds.forEach((id, group) => assert.equal(BOSSES.find((b) => b.id === id).group, group));
    }
    assert.ok(dealt.size >= 55, `dealt seasons ${dealt.size}`);
    assert.ok(opponents.size >= 85, `opponents ${opponents.size}`);
  });

  it('links HOWBOUT 20-0 from the site nav and ships the data pack without an em dash', () => {
    const src = readFileSync(new URL('../tools/build-site.js', import.meta.url), 'utf8');
    assert.match(src, /href="\/howbout20-0\/"/);
    assert.match(src, /HOWBOUT 20-0/);
    assert.match(src, /howbout20-0\/index\.html/);
    assert.match(src, /extraHead/);
    assert.match(src, /howbout20\.css\?v=8/);
    const client = readFileSync(new URL('../public/js/howbout20.js', import.meta.url), 'utf8');
    assert.equal(client.includes('Pick 2 Wild Cards'), false);
    assert.equal(client.includes('☆'), false);
    assert.match(client, /aria-label="\$\{count\} stars"/);
    assert.equal((client.match(/stars\(item\)/g) || []).length, 1, 'stars only on drafted roster/results, not draft or injury choices');
    assert.match(client, /item\.tier === 'Legend' \? ' legend'/, 'legendary draft cards glow orange, stars still hidden');
    assert.match(client, /Stars stay hidden while you are choosing/);
    assert.match(client, /Schedule difficulty/);
    assert.match(client, /level \$\{rank\} of 4/);
    assert.match(client, /Board points already include schedule difficulty/);
    assert.match(client, /Best possible from these rounds/);
    assert.match(client, /final record counts every game/);
    assert.match(client, /17-0 team that loses its first playoff game finishes 17-1/);
    assert.match(client, /12-5 team that loses in the Wild Card round finishes 12-6/);
    assert.match(client, /sim\.games \|\| \[\]\), \.\.\.\(sim\.bosses/);
    assert.match(client, /players and seasons that would have done it/);
    assert.match(client, /Instead of your/);
    assert.equal(client.includes('Different slots:'), false);
    for (const label of ['Soft','Tough','Brutal','Legendary']) assert.match(client, new RegExp(label));
    assert.match(client, /Draft 8 Cowboys, simulate the season, faceoff with legendary playoff opponents and see if you can return this franchise to glory\./);
    assert.match(client, /data-act="reroll"/);
    assert.equal(client.includes('Scouting note:'), false);
    assert.equal(client.includes('esc(sim.note)'), false);
    assert.equal(client.includes('<p class="kicker">${esc(slate'), false);
    assert.equal(client.includes('Playoff path'), false);
    assert.equal(client.includes('Points:'), false);
    assert.equal(client.includes('data-act="wild"'), false);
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

  it('gives one server checked Reroll and rejects a bad reroll index', () => {
    let plan; let actions;
    for (let index = 1; index < 60 && !actions; index += 1) {
      plan = derivePlan(`reroll-${index}`, 'unlimited');
      const open = new Set(SLOTS.map((slot) => slot.id));
      const used = new Set(); const picks = [];
      for (const spin of plan.spins) {
        const ids = shownReel(plan, spin.index, heldBefore(picks, spin.index), spin.index === 0, picks);
        let best = null;
        for (const id of ids) { const item = cardById(id); if (!item || used.has(item.playerId)) continue; const slot = SLOTS.find((e)=>open.has(e.id)&&fits(item,e.id)); if (slot && (!best || item.rating > best.rating)) best = {id:item.id,slot:slot.id,rating:item.rating,playerId:item.playerId}; }
        if (!best) break;
        picks.push({spinIndex:spin.index,cardId:best.id,slot:best.slot}); open.delete(best.slot); used.add(best.playerId);
      }
      if (picks.length === 8) actions = { picks, rerollSpinIndex: 0 };
    }
    assert.ok(actions);
    assert.equal(resolveRoster(plan, actions).ok, true);
    assert.equal(resolveRoster(plan, { ...actions, rerollSpinIndex: 99 }).ok, false);
    assert.notDeepEqual(shownReel(plan, 0, 0, true), shownReel(plan, 0, 0, false));
  });

  it('never deals a dead end reel, including the Reroll round', () => {
    // Random drafts, Reroll spent at every possible round position.
    for (let seed = 0; seed < 160; seed += 1) {
      const plan = derivePlan(`deadend-${seed}`, 'unlimited');
      const rerollSpinIndex = seed % 8;
      const rng = mulberry32(seed * 7919 + 13);
      const open = new Set(SLOTS.map((slot) => slot.id));
      const used = new Set();
      const picks = [];
      for (const spin of plan.spins) {
        const ids = shownReel(plan, spin.index, heldBefore(picks, spin.index), spin.index === rerollSpinIndex, picks);
        const eligible = ids.map((id) => cardById(id)).filter((item) => item && !used.has(item.playerId) && item.slots.some((slot) => open.has(slot)));
        assert.ok(eligible.length >= 1, `seed ${seed} round ${spin.index + 1} open ${[...open].join(',')} dealt no eligible card`);
        const item = eligible[Math.floor(rng() * eligible.length)];
        const slots = item.slots.filter((slot) => open.has(slot));
        const slot = slots[Math.floor(rng() * slots.length)];
        picks.push({ spinIndex: spin.index, cardId: item.id, slot });
        open.delete(slot);
        used.add(item.playerId);
      }
      assert.equal(picks.length, 8);
      assert.equal(resolveRoster(plan, { picks, rerollSpinIndex }).ok, true, `seed ${seed} roster did not verify`);
    }
  });

  it('keeps dealing reels after a rerolled round is drafted', async () => {
    const seed = await issueSeed({});
    assert.equal(seed.status, 200);
    const token = seed.body.token;
    const rerolled = await issueReel({ token, spinIndex: 0, picks: [], passes: [], rerollSpinIndex: 0 });
    assert.equal(rerolled.status, 200);
    const first = card(rerolled.body.reel.cardIds[0]);
    const picks = [{ spinIndex: 0, cardId: first.id, slot: first.slots[0] }];
    // The client keeps sending rerollSpinIndex on later requests. That must
    // not be rejected as "already drafted" and strand the player.
    const next = await issueReel({ token, spinIndex: 1, picks, passes: [], rerollSpinIndex: 0 });
    assert.equal(next.status, 200, next.body.error);
    assert.equal(next.body.reel.index, 1);
    const eligible = next.body.reel.cardIds.map((id) => cardById(id)).filter((item) => item && item.playerId !== first.playerId && item.slots.some((slot) => slot !== first.slots[0]));
    assert.ok(eligible.length >= 1);
  });

  it('finishes full drafts with the Reroll spent in every round and never asks for pick 9', async () => {
    for (let rerollAt = 0; rerollAt < 8; rerollAt += 1) {
      const seed = await issueSeed({});
      assert.equal(seed.status, 200);
      let reel = seed.body.reel;
      const picks = [];
      const used = new Set();
      const open = new Set(SLOTS.map((slot) => slot.id));
      for (let spin = 0; spin < 8; spin += 1) {
        if (spin === rerollAt) {
          const rerolled = await issueReel({ token: seed.body.token, spinIndex: spin, picks, passes: [], rerollSpinIndex: rerollAt });
          assert.equal(rerolled.status, 200, rerolled.body.error);
          reel = rerolled.body.reel;
        }
        assert.equal(reel.index, spin);
        const options = reel.cardIds.map((id) => cardById(id)).filter((item) => item && !used.has(item.playerId) && item.slots.some((slot) => open.has(slot)));
        assert.ok(options.length >= 1, `reroll ${rerollAt} round ${spin + 1} dead end`);
        const item = options[0];
        const slot = item.slots.find((entry) => open.has(entry));
        picks.push({ spinIndex: spin, cardId: item.id, slot });
        used.add(item.playerId);
        open.delete(slot);
        if (spin < 7) {
          const next = await issueReel({ token: seed.body.token, spinIndex: spin + 1, picks, passes: [], rerollSpinIndex: spin >= rerollAt ? rerollAt : null });
          assert.equal(next.status, 200, next.body.error);
          reel = next.body.reel;
        }
      }
      assert.equal(picks.length, 8);
      const actions = { picks, rerollSpinIndex: rerollAt };
      const injury = await issueInjury({ token: seed.body.token, actions });
      assert.equal(injury.status, 200, injury.body.error);
      if (injury.body.injury) actions.injuryReplacementId = injury.body.injury.optionIds[0];
      const submitted = await submitRun({ token: seed.body.token, email: `pick9-${rerollAt}@example.com`, displayName: 'Pick Nine Test', actions });
      assert.equal(submitted.status, 200, submitted.body.error);
      assert.ok(submitted.body.graded?.sim?.tier);
    }
    // A stale or double-clicked client cannot deal itself a ninth pick.
    const seed = await issueSeed({});
    const outOfSync = await issueReel({ token: seed.body.token, spinIndex: 1, picks: [], passes: [], rerollSpinIndex: null });
    assert.equal(outOfSync.status, 400);
    const client = readFileSync(new URL('../public/js/howbout20.js', import.meta.url), 'utf8');
    assert.match(client, /state\.picks\.length >= 8/);
    assert.match(client, /Math\.min\(state\.picks\.length \+ 1, 8\)/);
    assert.match(client, /state\.phase = 'email';/);
    assert.equal(client.includes('Pick ${state.picks.length + 1} of 8'), false);
    const build = readFileSync(new URL('../tools/build-site.js', import.meta.url), 'utf8');
    assert.match(build, /howbout20\.js\?v=18/);
  });

  it('deals an eligible card for every possible set of open slots', () => {
    const plan = derivePlan('deadend-subsets', 'unlimited');
    for (let mask = 1; mask < 256; mask += 1) {
      const open = SLOTS.filter((slot, index) => mask & (1 << index)).map((slot) => slot.id);
      const filled = SLOTS.filter((slot) => !open.includes(slot.id));
      const used = new Set();
      const picks = filled.map((slot, index) => {
        const item = CARDS.find((entry) => fits(entry, slot.id) && !used.has(entry.playerId));
        used.add(item.playerId);
        return { spinIndex: index, cardId: item.id, slot: slot.id };
      });
      for (const rerolled of [false, true]) {
        const reel = reelView(plan, 7, 0, rerolled, picks);
        const eligible = reel.cardIds.map((id) => cardById(id)).filter((item) => item && !used.has(item.playerId) && item.slots.some((slot) => open.includes(slot)));
        assert.ok(eligible.length >= 1, `open ${open.join(',')} rerolled ${rerolled} dealt no eligible card`);
      }
    }
  });

  it('an injury backup does not sink a strong roster to 1989 vibes', () => {
    // Regression: 2020 Dak lost in Week 5, rode 1972 Craig Morton (rated 50),
    // and a roster with Dorsett, Witten, Larry Allen, and Landry went 3-14.
    const ids = { QB:'2020-dak-prescott', RB:'1983-tony-dorsett', WR:'2016-cole-beasley', FLEX:'2004-jason-witten', OL:'1996-larry-allen', F7:'1976-harvey-martin', SEC:'2003-darren-woodson', HC:'1970-tom-landry' };
    const roster = Object.fromEntries(Object.entries(ids).map(([slot, id]) => [slot, cardById(id)]));
    const injury = { slot:'QB', week:5, name:'Dak Prescott', season:2020, replacement:cardById('1972-craig-morton') };
    let wins = 0; let bottom = 0; const trials = 600;
    for (let i = 0; i < trials; i += 1) {
      const sim = simulate(`injury-floor-${i}`, roster, '2014-air', [], injury);
      wins += sim.wins; if (sim.wins <= 4) bottom += 1;
    }
    assert.ok(wins / trials > 10, `expected wins ${wins / trials}`);
    assert.ok(bottom / trials < 0.02, `bottom finishes ${bottom}/${trials}`);
    assert.ok(teamReport({ ...roster, QB:cardById('1972-craig-morton') }).weakPenalty <= 3.5);
  });

  it('can crown a champion without 20-0 and pays far more for legendary difficulty', () => {
    const weakPath = [
      {round:'Wild Card',rating:62,win:true},{round:'Divisional',rating:74,win:true},
      {round:'NFC Championship',rating:80,win:true},{round:'Super Bowl',rating:83,win:true}];
    const legendPath = [
      {round:'Divisional',rating:90,win:true},{round:'NFC Championship',rating:93,win:true},{round:'Super Bowl',rating:96,win:true}];
    const weakPerfect = [
      {round:'Divisional',rating:74,win:true},{round:'NFC Championship',rating:80,win:true},{round:'Super Bowl',rating:83,win:true}];
    assert.ok(scoreRun(12,4,false,weakPath,true) > 0);
    assert.ok(scoreRun(17,3,true,legendPath,true) > scoreRun(17,3,true,weakPerfect,true) + 300);
    let weakDraws = [0,0,0,0]; let trials = 0;
    for (let i=0;i<600;i+=1) { const plan=derivePlan(`weak-${i}`,'unlimited'); trials+=1; plan.bossIds.forEach((id,g)=>{ if(BOSSES.find(b=>b.id===id)?.weak) weakDraws[g]+=1; }); }
    assert.ok(weakDraws[0]/trials > 0.4); assert.ok(weakDraws[1]/trials > 0.15 && weakDraws[1]/trials < 0.4);
    assert.ok(weakDraws[2]/trials < 0.18); assert.ok(weakDraws[3]/trials < 0.15);
  });
});
