// howbout20-0 client. The server signs the seed and grades the roster. This file only drafts and draws.
const root = document.getElementById('howbout20');
if (root) {
  const SLOTS = [
    { id: 'QB', label: 'QB', hint: 'Quarterback' },
    { id: 'RB', label: 'RB', hint: 'Running back' },
    { id: 'WR', label: 'WR', hint: 'Wide receiver' },
    { id: 'FLEX', label: 'WR/TE', hint: 'Flex receiver' },
    { id: 'OL', label: 'OL Anchor', hint: 'Offensive line' },
    { id: 'F7', label: 'Front 7', hint: 'Front seven' },
    { id: 'SEC', label: 'Secondary', hint: 'Secondary' },
    { id: 'HC', label: 'Head Coach', hint: 'Head coach' },
  ];
  const WILD_CARDS = [
    { id: 'set-season', name: 'Set the Season', detail: 'Override one spin and choose any Cowboys season from 1966 to 2025. Legend seasons in that year stay rare.' },
    { id: 'audible', name: 'Audible', detail: 'Re-spin the current reel once before you lock a pick.' },
    { id: 'alpha', name: 'Alpha Season', detail: 'Try to upgrade a drafted player toward their best season. A legend peak uses the same rare odds and is not guaranteed.' },
    { id: 'jerry', name: 'Jerry Pick', detail: 'At the end of the draft, swap one player for a fresh spin at the same position.' },
    { id: 'double-dip', name: 'Double Dip', detail: 'Draft two players from one single spin.' },
    { id: 'ring', name: 'Ring of Honor', detail: 'Turn one spin into a Ring of Honor pool. Legend seasons in that pool stay rare.' },
    { id: 'position-call', name: 'Position Call', detail: 'Pick one open slot and spin three Cowboys seasons at that position.' },
    { id: 'challenge', name: "Coach's Challenge", detail: 'If you lose a Playoff Boss game, force one rematch.' },
  ];
  const SLATES = [
    { id: '1978-gap', name: '1978 Ground-and-Pound', blurb: 'Heavy fronts. The run game sets the terms.' },
    { id: '1995-balance', name: '1995 Balanced Dynasty', blurb: 'A complete roster. One hole shows up fast.' },
    { id: '2007-rush', name: '2007 Pass-Rush Gauntlet', blurb: 'The quarterback is under siege all afternoon.' },
    { id: '2014-air', name: '2014 Air Raid', blurb: 'The ball is in the air. The secondary has to travel.' },
    { id: '2023-shootout', name: '2023 Modern Shootout', blurb: 'Points are cheap. Explosives decide it.' },
  ];
  const SEASONS = Array.from({ length: 60 }, (_, index) => 1966 + index);
  const PROFILE_KEY = 'howbout20-profile';
  const RECENT_KEY = 'howbout20-recent';
  const STREAK_KEY = 'howbout20-streak';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };

  const state = {
    phase: 'gate',
    profile: null,
    email: '',
    displayName: '',
    mode: 'unlimited',
    wildcards: [],
    plan: null,
    reel: null,
    passes: [],
    jerryPools: {},
    token: '', injury: null, injuryReplacementId: undefined,
    recent: { seasons: [], cards: [] },
    spinIndex: 0,
    picks: [],
    audibleSpin: undefined,
    setSeason: undefined,
    ringSpin: undefined,
    positionCall: undefined,
    alphaPlayerId: undefined,
    jerry: undefined,
    doubleLeft: 0,
    seasonChoice: 1995,
    callSlot: '',
    showAlpha: false,
    showJerry: false,
    spinning: true,
    busy: false,
    error: '',
    graded: null,
    savedNote: '',
    board: [],
    week: '',
    streak: 0,
    cards: [],
    byId: new Map(),
  };

  function cardById(id) { return state.byId.get(id); }
  function fits(card, slot) { return card.slots.includes(slot); }
  function owned(id) { return state.wildcards.includes(id); }
  function chicagoToday() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${value.year}-${value.month}-${value.day}`;
  }
  function dailyNumber(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  }
  function daysBetween(from, to) {
    const [fy, fm, fd] = from.split('-').map(Number);
    const [ty, tm, td] = to.split('-').map(Number);
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  }
  function openSlots() {
    return SLOTS.map((slot) => slot.id).filter((id) => !state.picks.some((pick) => pick.slot === id));
  }
  function usedPlayers() {
    return new Set(state.picks.map((pick) => cardById(pick.cardId)?.playerId).filter(Boolean));
  }
  function reelChanged(index) {
    return state.audibleSpin === index || state.ringSpin === index || state.setSeason?.spinIndex === index || state.positionCall?.spinIndex === index;
  }
  function poolLabel() {
    return state.reel?.label || '';
  }
  function currentPool() {
    return (state.reel?.cardIds ?? []).map((id) => cardById(id)).filter(Boolean);
  }
  function canPass() {
    const spinCount = state.plan?.spinCount || 8;
    if (!state.plan || state.spinIndex >= spinCount - 1) return false;
    const needed = 8 - state.picks.length;
    const future = spinCount - state.spinIndex - 1;
    const doubled = state.picks.some((pick, _, all) => all.filter((item) => item.spinIndex === pick.spinIndex).length > 1);
    const extra = owned('double-dip') && !doubled && state.doubleLeft === 0 ? 1 : 0;
    return needed <= future + extra;
  }

  function render() {
    const slate = SLATES.find((item) => item.id === state.plan?.slateId);
    const error = state.error ? `<p class="error">${esc(state.error)}</p>` : '';
    const nearTop = state.phase === 'draft' || state.phase === 'result';
    root.innerHTML = `
      <div class="game-top">
        <div class="game-brand"><img src="/img/howbout20-logo.webp" alt="HOWBOUT 20-0 logo" width="72" height="72"><div><p class="kicker">Cowboys only</p><h1>HOWBOUT 20-0</h1></div></div>
        <div class="chip-row">
          <button class="ghost" type="button" data-act="play">Play</button>
          <button class="ghost" type="button" data-act="board">Board</button>
          <button class="ghost" type="button" data-act="rules">Rules</button>
        </div>
      </div>
      ${error}
      <div id="hb-view">${view(slate)}</div>`;
    if (nearTop) window.scrollTo(0, 0);
  }

  function view(slate) {
    if (state.phase === 'gate') return `
      <form class="stack panel" data-act="save-profile">
        <h2>Email gate</h2>
        <p class="meta">An email keeps your weekly points honest. A display name or X handle is what the public board shows.</p>
        <label class="field">Email<input data-field="email" value="${esc(state.email)}" type="email" required autocomplete="email" maxlength="120"></label>
        <label class="field">Display name or X handle<input data-field="displayName" value="${esc(state.displayName)}" maxlength="24" placeholder="@handle"></label>
        <button class="primary" type="submit">Save and play</button>
      </form>`;
    if (state.phase === 'lobby' && state.profile) return `
      <section class="stack">
        <p class="meta">Playing as ${esc(state.profile.displayName || state.profile.email)}. Daily streak: ${esc(state.streak)}.</p>
        <div class="mode-row">
          <button class="choice" type="button" data-act="mode" data-mode="unlimited">Unlimited</button>
          <button class="choice" type="button" data-act="mode" data-mode="daily">Daily challenge</button>
        </div>
        <button class="ghost" type="button" data-act="clear-profile">Use a different email</button>
      </section>`;
    if (state.phase === 'loadout') return `
      <section class="stack">
        <h2>Pick 2 Wild Cards</h2>
        <p class="meta">${state.mode === 'daily' ? `Shared daily ${dailyNumber(chicagoToday())}, America/Chicago.` : 'Fresh spins. No play cap.'} Selected ${state.wildcards.length} of 2.</p>
        <div class="wild-grid">
          ${WILD_CARDS.map((card) => `<button class="${state.wildcards.includes(card.id) ? 'choice selected' : 'choice'}" type="button" data-act="wild" data-id="${esc(card.id)}"><strong>${esc(card.name)}</strong><div class="meta">${esc(card.detail)}</div></button>`).join('')}
        </div>
        <button class="primary" type="button" data-act="start" ${state.wildcards.length !== 2 || state.busy ? 'disabled' : ''}>${state.busy ? 'Shuffling the reel' : 'Start the draft'}</button>
      </section>`;
    if (state.phase === 'draft' && state.plan && state.busy) return `<section class="stack panel"><h2>Checking the roster</h2><p class="meta">The server is grading the eight picks, the Target Season, and the playoff bosses.</p></section>`;
    if (state.phase === 'draft' && state.plan) return draftView(slate);
    if (state.phase === 'injury') return injuryView();
    if (state.phase === 'result') return resultView(slate);
    if (state.phase === 'board') return `
      <section class="stack">
        <h2>Weekly board</h2>
        <p class="meta">Week of ${esc(state.week)}, Monday to Sunday, America/Chicago. Names and handles only.</p>
        <table>
          <thead><tr><th>Name</th><th>20-0</th><th>Points</th><th>Runs</th></tr></thead>
          <tbody>
            ${state.board.length ? state.board.map((row) => `<tr><td>${esc(row.displayName)}</td><td>${esc(row.perfects)}</td><td>${esc(row.points)}</td><td>${esc(row.runs)}</td></tr>`).join('') : '<tr><td colspan="4">No verified runs yet this week.</td></tr>'}
          </tbody>
        </table>
      </section>`;
    if (state.phase === 'rules') return `
      <section class="rules stack panel">
        <h2>Rules</h2>
        <p>Eight slots: QB, RB, WR, WR/TE, OL Anchor, Front 7, Secondary, Head Coach. Six season spins and two Cowboys bucket spins. One pick per spin unless you brought Double Dip. You only see the current reel. Legend seasons are rare, and each one you draft makes the next one rarer. Alpha Season, Ring of Honor, and Set the Season use those same odds.</p>
        <p>Before the run, pick 2 Wild Cards. Each can be used once. 20-0 means 17-0 and three playoff wins. 10 wins gets you into the gauntlet.</p>
        <p>Triplets chemistry covers Aikman, Emmitt, and Irvin, plus the other Cowboys trios who shared a window. Doomsday stacks the 1970s front and secondary. A Target Season slate sets the regular season. The gauntlet mixes Cowboys heartbreak bosses with all-time greats. Divisional ratings sit in the high 80s. The NFC Championship is tougher. A Super Bowl can be an elite team in the mid 90s. The scouting note after the game tells you the vulnerability or the counter you found.</p>
        <p>Unlimited runs are free. The daily uses one shared seed for the America/Chicago date. Points and 20-0 wins are checked on the server. The public board never shows emails.</p>
        <p>Unofficial fan game. Not affiliated with the Dallas Cowboys or the NFL.</p>
      </section>`;
    return '';
  }

  function draftView(slate) {
    const open = openSlots();
    const used = usedPlayers();
    const pool = currentPool().filter((item) => !used.has(item.playerId) && item.slots.some((slot) => open.includes(slot)));
    const changed = reelChanged(state.spinIndex);
    const picksOnSpin = state.picks.filter((pick) => pick.spinIndex === state.spinIndex).length;
    const alreadyDoubled = state.picks.some((pick, _, all) => all.filter((item) => item.spinIndex === pick.spinIndex).length > 1);
    return `
      <section class="board">
        <div class="stack">
          <button class="${state.spinning ? 'banner spin' : 'banner'}" type="button" data-act="skip">
            <div class="tier">Spin ${state.spinIndex + 1} of ${state.plan.spinCount || 8} · ${esc(slate?.name || 'Target Season')}</div>
            <h2>${esc(poolLabel())}</h2>
            <p class="meta">${esc(slate?.blurb || '')} Tap to skip the reel. ${pool.length} cards fit an open slot.</p>
          </button>
          ${state.showAlpha ? alphaPanel() : ''}
          ${state.showJerry ? jerryPanel() : ''}
          <div class="player-list">
            ${pool.map((item) => `
              <div class="player ${esc(item.tier || '').toLowerCase()}">
                <strong>${esc(item.season)} ${esc(item.name)}</strong>
                <span class="tier">${esc(item.tier)} · ${esc(item.rating)}</span>
                <span class="meta">${esc(item.statLine)}</span>
                <div class="chip-row">
                  ${SLOTS.filter((slot) => open.includes(slot.id) && fits(item, slot.id)).map((slot) => `<button class="chip" type="button" data-act="pick" data-card="${esc(item.id)}" data-slot="${esc(slot.id)}">${esc(slot.label)}</button>`).join('')}
                </div>
              </div>`).join('')}
          </div>
          <div class="dock chip-row">
            ${owned('audible') ? `<button class="chip" type="button" data-act="audible" ${state.audibleSpin !== undefined || changed ? 'disabled' : ''}>Audible</button>` : ''}
            ${owned('ring') ? `<button class="chip" type="button" data-act="ring" ${state.ringSpin !== undefined || changed ? 'disabled' : ''}>Ring of Honor</button>` : ''}
            ${owned('set-season') ? `<select data-field="seasonChoice" aria-label="Season">${SEASONS.map((season) => `<option value="${season}" ${Number(state.seasonChoice) === season ? 'selected' : ''}>${season}</option>`).join('')}</select><button class="chip" type="button" data-act="set-season" ${state.setSeason || changed ? 'disabled' : ''}>Set the Season</button>` : ''}
            ${owned('position-call') && !state.positionCall ? `<select data-field="callSlot" aria-label="Call a slot"><option value="">Call a slot</option>${SLOTS.filter((slot) => open.includes(slot.id)).map((slot) => `<option value="${esc(slot.id)}" ${state.callSlot === slot.id ? 'selected' : ''}>${esc(slot.label)}</option>`).join('')}</select><button class="chip" type="button" data-act="position-call" ${!state.callSlot || changed ? 'disabled' : ''}>Position Call</button>` : ''}
            ${owned('double-dip') ? `<button class="chip" type="button" data-act="double" ${state.doubleLeft > 0 || picksOnSpin > 0 || alreadyDoubled || state.positionCall?.spinIndex === state.spinIndex ? 'disabled' : ''}>Double Dip</button>` : ''}
            ${owned('alpha') && state.picks.length && !state.alphaPlayerId ? `<button class="chip" type="button" data-act="alpha-open">Alpha Season</button>` : ''}
            <button class="ghost" type="button" data-act="pass" ${canPass() ? '' : 'disabled'}>Pass this reel</button>
            <button class="ghost" type="button" data-act="replay">Wild Cards</button>
          </div>
        </div>
        <div class="slot-grid">${slotCards(open)}</div>
      </section>`;
  }

  function slotCards(open = openSlots(), roster) {
    return SLOTS.map((slot) => {
      const pick = state.picks.find((item) => item.slot === slot.id);
      const item = roster ? roster[slot.id] : pick ? cardById(pick.cardId) : undefined;
      const best = state.graded?.best?.[slot.id];
      const bestNote = best && item && best.id !== item.id ? ` Best: ${best.season} ${best.name}` : '';
      return `<div class="${!roster && open.includes(slot.id) ? 'slot ready' : 'slot'}"><span class="tier">${esc(slot.label)}</span><strong>${item ? `${esc(item.season)} ${esc(item.name)}` : 'Open'}</strong><span class="meta">${item ? esc(item.statLine) + esc(bestNote) : esc(slot.hint)}</span></div>`;
    }).join('');
  }

  function alphaPanel() {
    const buttons = state.picks.map((pick) => {
      const item = cardById(pick.cardId);
      const peak = item ? cardById(item.peakId) : undefined;
      if (!item || !peak) return '';
      const peakNote = peak && peak.id !== item.id ? ` Peak on file: ${peak.season}. A legend peak is a roll, not a promise.` : '';
      return `<button class="choice" type="button" data-act="alpha" data-player="${esc(item.playerId)}">Try Alpha on ${esc(item.name)}${esc(peakNote)}</button>`;
    }).join('');
    return `<div class="panel stack"><h3>Alpha Season</h3>${buttons}</div>`;
  }

  function jerryPanel() {
    const blocks = SLOTS.filter((slot) => state.picks.some((pick) => pick.slot === slot.id)).map((slot) => {
      const chips = (state.jerryPools[slot.id] ?? []).map((id) => {
        const item = cardById(id);
        if (!item) return '';
        return `<button class="chip" type="button" data-act="jerry" data-slot="${esc(slot.id)}" data-card="${esc(id)}">${esc(item.season)} ${esc(item.name)}</button>`;
      }).join('');
      return `<div><strong>${esc(slot.label)}</strong><div class="chip-row">${chips}</div></div>`;
    }).join('');
    return `<div class="panel stack"><h3>Jerry Pick</h3>${blocks}<button class="ghost" type="button" data-act="jerry-skip">Skip Jerry Pick</button></div>`;
  }

  function injuryView() {
    const injury = state.injury;
    const options = (injury?.optionIds ?? []).map((id)=>cardById(id)).filter(Boolean);
    return `<section class="stack panel"><p class="kicker">Week ${esc(injury?.week)} injury</p><h2>${esc(injury?.season)} ${esc(injury?.name)} is down</h2><p>${esc(injury?.note)}</p><p class="meta">Pick a real Cowboys backup season. The rest of the run rides with him.</p><div class="player-list">${options.map((item)=>`<div class="player"><strong>${esc(item.season)} ${esc(item.name)}</strong><span class="tier">${esc(item.rating)}</span><span class="meta">${esc(item.statLine)} Starts: ${esc(item.starts)}.</span><button class="chip" type="button" data-act="injury-pick" data-card="${esc(item.id)}">Ride ${esc(item.name)}</button></div>`).join('')}</div></section>`;
  }
  function resultView(slate) {
    const graded = state.graded;
    if (!graded) return `
      <section class="stack panel">
        <h2>Recorded result</h2>
        <p class="note">${esc(state.savedNote || 'This seed was already on the board. The first result stands.')}</p>
        <button class="ghost" type="button" data-act="replay">Run it back</button>
      </section>`;
    const sim = graded.sim;
    const bosses = sim.bosses?.length
      ? `<ul class="boss-list">${sim.bosses.map((boss) => `<li>${boss.win ? 'Beat' : 'Lost to'} the ${esc(boss.name)} in the ${esc(boss.round)}${boss.rematch ? ' (rematch)' : ''}.${boss.record ? ` <span class="meta">${esc(boss.record)}.</span>` : ''}${boss.scout ? ` <span class="meta">Scout: ${esc(boss.scout)}</span>` : ''}${boss.edge === 'vulnerability' ? ` <span class="meta">Vulnerability: ${esc(boss.vulnerability || boss.matchup)}</span>` : ''}${boss.edge === 'counter' ? ` <span class="meta">Counter: ${esc(boss.counter || boss.matchup)}</span>` : ''}</li>`).join('')}</ul>`
      : '<p>Missed the gauntlet.</p>';
    const dots = (sim.games || []).map((game) => `<li class="${game.win ? 'win' : 'loss'}"></li>`).join('');
    const best = graded.bestSim ? `<p>Best possible from these spins: ${esc(graded.bestSim.wins)}-${esc(graded.bestSim.losses)}, ${esc(graded.bestSim.tier)}.${esc(bestGap(graded))}</p>` : '';
    const challenge = owned('challenge') && sim.bosses?.some((boss) => !boss.win && !boss.rematch)
      ? `<button class="chip" type="button" data-act="challenge" ${state.busy ? 'disabled' : ''}>Coach's Challenge</button>` : '';
    return `
      <section class="stack">
        <p class="kicker">${esc(slate?.name || 'Target Season')}</p>
        <p class="record">${esc(sim.wins)}-${esc(sim.losses)}</p>
        <h2>${esc(sim.tier)}</h2>
        ${dots ? `<ol class="dots" aria-label="Regular season">${dots}</ol>` : ''}
        <p class="note">Scouting note: ${esc(sim.note)}</p>
        ${sim.nearMiss ? `<p>${esc(sim.nearMiss)}</p>` : ''}${sim.injury ? `<p>${esc(sim.injury.shareLine)}</p>` : ''}
        <p>Playoff path</p>
        ${bosses}
        <p>Weakest link: ${esc(sim.weakestName)} at ${esc(sim.weakestSlot)}.</p>
        <p>Points: ${esc(sim.points)}. ${sim.synergyNames?.length ? `Chemistry: ${esc(sim.synergyNames.join(', '))}.` : 'No chemistry bonus.'}</p>
        ${best}
        <p class="${state.savedNote.startsWith('Verified') ? 'error' : 'ok'}">${esc(state.savedNote)}</p>
        <div class="chip-row">
          <button class="primary" type="button" data-act="share">Share result</button>
          ${challenge}
          <button class="ghost" type="button" data-act="replay">Run it back</button>
        </div>
        <div class="slot-grid">${slotCards([], graded.roster)}</div>
      </section>`;
  }

  function bestGap(graded) {
    if (!graded.best) return '';
    const diffs = SLOTS.filter((slot) => graded.best?.[slot.id]?.id !== graded.roster[slot.id].id).map((slot) => slot.label);
    return diffs.length ? ` Different slots: ${diffs.join(', ')}.` : ' You matched the best board.';
  }

  function runBody(extra = {}) {
    return {
      token: state.token,
      mode: state.mode,
      wildcards: state.wildcards,
      email: state.profile.email,
      recentSeasons: state.recent.seasons,
      recentCardIds: state.recent.cards,
      spinIndex: state.spinIndex,
      picks: state.picks,
      passes: state.passes,
      audibleSpinIndex: state.audibleSpin,
      setSeason: state.setSeason,
      ringSpinIndex: state.ringSpin,
      positionCall: state.positionCall,
      ...extra,
    };
  }

  async function loadReel(extra = {}) {
    const response = await fetch('/api/howbout20-0/reel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(runBody(extra)),
    });
    const body = await response.json();
    if (!response.ok) {
      state.error = body.error || 'The reel did not open.';
      return false;
    }
    if (extra.jerrySlot) state.jerryPools[extra.jerrySlot] = body.reel.cardIds;
    else state.reel = body.reel;
    return true;
  }

  async function afterDraftAdvance() {
    if (state.picks.length >= 8) {
      if (owned('jerry') && !state.jerry) {
        state.showJerry = true;
        state.jerryPools = {};
        for (const slot of SLOTS) {
          if (!state.picks.some((pick) => pick.slot === slot.id)) continue;
          await loadReel({ jerrySlot: slot.id });
        }
      } else if (owned('alpha') && !state.alphaPlayerId) state.showAlpha = true;
      else {
        await finish();
        return;
      }
      render();
      return;
    }
    render();
  }

  async function take(cardId, slot) {
    if (state.busy) return;
    const card = cardById(cardId);
    const open = openSlots();
    if (!state.plan || !state.reel || !card || usedPlayers().has(card.playerId) || !fits(card, slot) || !open.includes(slot)) return;
    if (!(state.reel.cardIds || []).includes(card.id)) return;
    state.picks = [...state.picks, { spinIndex: state.spinIndex, cardId: card.id, slot }];
    const staying = state.doubleLeft > 0 && owned('double-dip');
    if (staying) state.doubleLeft = 0;
    if (state.picks.length >= 8) {
      await afterDraftAdvance();
      return;
    }
    if (!staying) {
      state.spinIndex += 1;
      state.spinning = true;
      state.callSlot = '';
      await loadReel();
    }
    render();
  }

  async function startRun() {
    if (!state.profile || state.wildcards.length !== 2 || state.busy) return;
    state.busy = true;
    state.error = '';
    render();
    try {
      const response = await fetch('/api/howbout20-0/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: state.mode,
          wildcards: state.wildcards,
          email: state.profile.email,
          recentSeasons: state.recent.seasons,
          recentCardIds: state.recent.cards,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        state.error = body.error || 'The run could not start.';
        state.busy = false;
        render();
        return;
      }
      state.plan = body.plan;
      state.reel = body.reel;
      state.token = body.token; state.injury = null; state.injuryReplacementId = undefined;
      state.spinIndex = 0;
      state.passes = [];
      state.jerryPools = {};
      state.picks = [];
      state.audibleSpin = undefined;
      state.setSeason = undefined;
      state.ringSpin = undefined;
      state.positionCall = undefined;
      state.alphaPlayerId = undefined;
      state.jerry = undefined;
      state.doubleLeft = 0;
      state.showAlpha = false;
      state.showJerry = false;
      state.spinning = true;
      state.graded = null;
      state.savedNote = '';
      state.phase = 'draft';
    } catch {
      state.error = 'The run could not start.';
    }
    state.busy = false;
    render();
  }

  async function finish(extra = {}) {
    if (!state.plan || !state.profile || state.busy) return;
    if (extra.alphaPlayerId) state.alphaPlayerId = extra.alphaPlayerId;
    if (extra.jerry) state.jerry = extra.jerry;
    const coachChallenge = extra.coachChallenge ?? false;
    state.busy = true;
    state.error = '';
    state.showAlpha = false;
    state.showJerry = false;
    render();
    const actions = {
      picks: state.picks,
      audibleSpinIndex: state.audibleSpin,
      setSeason: state.setSeason,
      ringSpinIndex: state.ringSpin,
      positionCall: state.positionCall,
      alphaPlayerId: state.alphaPlayerId,
      jerry: state.jerry,
      coachChallenge,
    };
    try {
      if (!coachChallenge && !state.injuryReplacementId && !state.injuryChecked) {
        const check = await fetch('/api/howbout20-0/injury', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: state.token, actions }) });
        const checkBody = await check.json();
        state.injuryChecked = true;
        if (check.ok && checkBody.injury) { state.injury = checkBody.injury; state.busy = false; state.phase = 'injury'; render(); return; }
      }
      actions.injuryReplacementId = state.injuryReplacementId;
      const response = await fetch('/api/howbout20-0/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: state.token,
          mode: state.mode,
          wildcards: state.wildcards,
          email: state.profile.email,
          displayName: state.profile.displayName,
          recentSeasons: state.recent.seasons,
          recentCardIds: state.recent.cards,
          actions,
        }),
      });
      const body = await response.json();
      state.busy = false;
      if (!response.ok) {
        state.error = body.error || 'The server rejected the roster.';
        render();
        return;
      }
      if (body.graded) state.graded = body.graded;
      state.savedNote = body.duplicate
        ? 'This seed was already on the board. The first result stands.'
        : body.warning
          ? `Verified, but the leaderboard did not record this run. ${body.warning}`
          : 'Recorded on the weekly board.';
      const seasons = state.picks.map((pick) => cardById(pick.cardId)?.season).filter(Boolean);
      const cards = state.picks.map((pick) => pick.cardId);
      state.recent = { seasons: [...seasons, ...state.recent.seasons].slice(0, 16), cards: [...cards, ...state.recent.cards].slice(0, 30) };
      localStorage.setItem(RECENT_KEY, JSON.stringify(state.recent));
      if (state.mode === 'daily' && !body.duplicate) {
        const dailyDate = chicagoToday();
        const stored = readJson(STREAK_KEY, {});
        let count = 1;
        if (stored.date === dailyDate) count = stored.count || 1;
        else if (stored.date && daysBetween(stored.date, dailyDate) === 1) count = (stored.count || 0) + 1;
        localStorage.setItem(STREAK_KEY, JSON.stringify({ date: dailyDate, count }));
        state.streak = count;
      }
      state.showAlpha = false;
      state.showJerry = false;
      state.phase = 'result';
    } catch {
      state.busy = false;
      state.error = 'The server rejected the roster.';
    }
    render();
  }

  async function loadBoard() {
    state.error = '';
    try {
      const response = await fetch('/api/howbout20-0/leaderboard');
      const body = await response.json();
      state.board = body.rows ?? [];
      state.week = body.weekKey ?? '';
      state.phase = 'board';
    } catch {
      state.error = 'The weekly board did not load.';
    }
    render();
  }

  function shareText(graded) {
    const boss = graded.sim.bosses?.[graded.sim.bosses.length - 1];
    const ending = graded.sim.perfect
      ? 'I went 20-0.'
      : boss && !boss.win
        ? `I went ${graded.sim.wins}-${graded.sim.losses} and lost the ${boss.round} to the ${boss.name}.`
        : `I went ${graded.sim.wins}-${graded.sim.losses}.`;
    const best = graded.bestSim ? ` Best possible: ${graded.bestSim.wins}-${graded.bestSim.losses}.` : '';
    return `${ending}${graded.sim.injury ? ` ${graded.sim.injury.shareLine}` : ''}${best} Can you go 20-0? howboutwow.com`;
  }

  async function share() {
    const graded = state.graded;
    if (!graded) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try { await document.fonts?.load('700 92px Oswald'); } catch { /* draw with the fallback face */ }
    ctx.fillStyle = '#050c18';
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.translate(540, 700);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#d9e2ee';
    ctx.font = '700 72px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('howboutwow.com', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#12315f';
    ctx.fillRect(0, 0, 1080, 230);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '600 28px Oswald, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HOWBOUT 20-0', 64, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 92px Oswald, sans-serif';
    ctx.fillText(`${graded.sim.wins}-${graded.sim.losses}`, 64, 168);
    ctx.font = '600 36px Oswald, sans-serif';
    ctx.fillText(graded.sim.tier, 460, 156);
    ctx.font = '28px Inter, sans-serif';
    SLOTS.forEach((slot, index) => {
      const item = graded.roster[slot.id];
      ctx.fillStyle = '#9fb0c8';
      ctx.fillText(slot.label, 64, 300 + index * 78);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${item.season} ${item.name}`, 280, 300 + index * 78);
    });
    const boss = graded.sim.bosses?.[graded.sim.bosses.length - 1];
    const path = boss ? `${boss.win ? 'Beat' : 'Lost to'} the ${boss.name}` : 'Missed the gauntlet';
    ctx.fillStyle = '#d9e2ee';
    ctx.font = '24px Inter, sans-serif';
    ctx.fillText(path, 64, 980);
    ctx.fillText(`Weak link: ${graded.sim.weakestName}`, 64, 1024);
    if (graded.bestSim) ctx.fillText(`Best possible ${graded.bestSim.wins}-${graded.bestSim.losses}`, 64, 1068);
    if (state.mode === 'daily') ctx.fillText(`Daily ${dailyNumber(chicagoToday())}`, 64, 1112);
    ctx.fillText(String(graded.sim.injury?.shareLine || graded.sim.note || '').slice(0, 90), 64, 1180);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '700 36px Oswald, sans-serif';
    ctx.fillText('howboutwow.com', 64, 1280);
    const text = shareText(graded);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'howbout20-0.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text, title: 'howbout20-0' }); return; } catch { /* download instead */ }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'howbout20-0.png';
    link.click();
    try { await navigator.clipboard?.writeText(text); } catch { /* the image still downloaded */ }
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function onField(event) {
    const field = event.target?.dataset?.field;
    if (!field) return;
    state[field] = event.target.value;
    if (field === 'callSlot' || field === 'seasonChoice') {
      const button = field === 'callSlot'
        ? root.querySelector('[data-act="position-call"]')
        : null;
      if (button) button.disabled = !state.callSlot || reelChanged(state.spinIndex);
    }
  }

  async function onClick(event) {
    const button = event.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const act = button.dataset.act;
    if (act === 'skip') { state.spinning = false; render(); return; }
    if (act === 'play') { state.phase = state.profile ? 'lobby' : 'gate'; state.error = ''; render(); return; }
    if (act === 'rules') { state.phase = 'rules'; state.error = ''; render(); return; }
    if (act === 'board') { await loadBoard(); return; }
    if (act === 'mode') { state.mode = button.dataset.mode; state.phase = 'loadout'; render(); return; }
    if (act === 'clear-profile') {
      localStorage.removeItem(PROFILE_KEY);
      state.profile = null;
      state.phase = 'gate';
      render();
      return;
    }
    if (act === 'wild') {
      const id = button.dataset.id;
      if (state.wildcards.includes(id)) state.wildcards = state.wildcards.filter((item) => item !== id);
      else if (state.wildcards.length < 2) state.wildcards = [...state.wildcards, id];
      render();
      return;
    }
    if (act === 'start') { await startRun(); return; }
    if (act === 'pick') { await take(button.dataset.card, button.dataset.slot); return; }
    if (act === 'audible') { state.audibleSpin = state.spinIndex; state.spinning = true; await loadReel(); render(); return; }
    if (act === 'ring') { state.ringSpin = state.spinIndex; state.spinning = true; await loadReel(); render(); return; }
    if (act === 'set-season') {
      state.setSeason = { spinIndex: state.spinIndex, season: Number(state.seasonChoice) };
      state.spinning = true;
      await loadReel();
      render();
      return;
    }
    if (act === 'position-call' && state.callSlot) {
      state.positionCall = { spinIndex: state.spinIndex, slot: state.callSlot, cardId: '' };
      state.spinning = true;
      await loadReel();
      if (state.reel?.cardIds?.[0]) state.positionCall.cardId = state.reel.cardIds[0];
      render();
      return;
    }
    if (act === 'double') { state.doubleLeft = 1; render(); return; }
    if (act === 'pass') {
      if (!canPass()) return;
      state.passes = [...state.passes, state.spinIndex];
      state.doubleLeft = 0;
      state.spinIndex += 1;
      state.spinning = true;
      state.callSlot = '';
      await loadReel();
      render();
      return;
    }
    if (act === 'replay') { state.phase = 'loadout'; state.error = ''; state.showAlpha = false; state.showJerry = false; render(); return; }
    if (act === 'alpha-open') { state.showAlpha = true; state.showJerry = false; render(); return; }
    if (act === 'alpha') {
      state.alphaPlayerId = button.dataset.player;
      state.showAlpha = false;
      if (state.picks.length >= 8) await finish({ alphaPlayerId: state.alphaPlayerId });
      else render();
      return;
    }
    if (act === 'jerry') {
      state.jerry = { slot: button.dataset.slot, cardId: button.dataset.card };
      state.showJerry = false;
      if (owned('alpha') && !state.alphaPlayerId) { state.showAlpha = true; render(); return; }
      await finish({ jerry: state.jerry });
      return;
    }
    if (act === 'jerry-skip') {
      state.showJerry = false;
      if (owned('alpha') && !state.alphaPlayerId) { state.showAlpha = true; render(); return; }
      await finish();
      return;
    }
    if (act === 'injury-pick') { state.injuryReplacementId = button.dataset.card; state.phase = 'draft'; await finish(); return; }
      if (act === 'share') { await share(); return; }
    if (act === 'challenge') { await finish({ coachChallenge: true }); }
  }

  function onSubmit(event) {
    const form = event.target.closest('[data-act="save-profile"]');
    if (!form) return;
    event.preventDefault();
    state.email = form.querySelector('[data-field="email"]')?.value ?? state.email;
    state.displayName = form.querySelector('[data-field="displayName"]')?.value ?? state.displayName;
    const email = state.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state.error = 'Enter a real email address.';
      render();
      return;
    }
    state.profile = { email, displayName: state.displayName.trim() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
    state.error = '';
    state.phase = 'lobby';
    render();
  }

  root.addEventListener('click', (event) => { void onClick(event); });
  root.addEventListener('input', onField);
  root.addEventListener('change', onField);
  root.addEventListener('submit', onSubmit);

  const stored = readJson(PROFILE_KEY, null);
  if (stored?.email) {
    state.profile = { email: String(stored.email), displayName: String(stored.displayName || '') };
    state.email = state.profile.email;
    state.displayName = state.profile.displayName;
    state.phase = 'lobby';
  }
  state.recent = readJson(RECENT_KEY, { seasons: [], cards: [] });
  state.streak = Number(readJson(STREAK_KEY, {}).count) || 0;

  fetch(root.dataset.cards || '/data/howbout20/cards.json')
    .then((response) => { if (!response.ok) throw new Error('The card book did not load.'); return response.json(); })
    .then((cards) => {
      state.cards = cards;
      state.byId = new Map(cards.map((card) => [card.id, card]));
      render();
    })
    .catch((error) => {
      root.innerHTML = `<p class="error">${esc(error.message || 'The card book did not load.')}</p>`;
    });
}
