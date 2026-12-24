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
  const SLATES = [
    { id: '1978-gap', name: '1978 Ground-and-Pound', blurb: 'Heavy fronts. The run game sets the terms.' },
    { id: '1995-balance', name: '1995 Balanced Dynasty', blurb: 'A complete roster. One hole shows up fast.' },
    { id: '2007-rush', name: '2007 Pass-Rush Gauntlet', blurb: 'The quarterback is under siege all afternoon.' },
    { id: '2014-air', name: '2014 Air Raid', blurb: 'The ball is in the air. The secondary has to travel.' },
    { id: '2023-shootout', name: '2023 Modern Shootout', blurb: 'Points are cheap. Explosives decide it.' },
  ];
  const PROFILE_KEY = 'howbout20-profile';
  const RECENT_KEY = 'howbout20-recent';
  const STREAK_KEY = 'howbout20-streak';

  const finalRecord = (sim) => sim?.finalRecord || `${(sim?.wins || 0) + (sim?.playoffWins || 0)}-${(sim?.losses || 0) + (sim?.bosses || []).filter((boss) => !boss.win).length}`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };

  const state = {
    phase: 'lobby',
    profile: null,
    email: '',
    displayName: '',
    mode: 'unlimited',
    plan: null,
    reel: null,
    passes: [], rerollSpinIndex: null,
    token: '', injury: null, injuryReplacementId: undefined,
    recent: { seasons: [], cards: [], bosses: [], buckets: [] },
    spinIndex: 0,
    picks: [],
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
  function stars(card) {
    const count = card.rating >= 90 ? 5 : card.rating >= 82 ? 4 : card.rating >= 72 ? 3 : card.rating >= 60 ? 2 : 1;
    return `<span class="stars" aria-label="${count} stars">${'★'.repeat(count)}</span>`;
  }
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
  function poolLabel() {
    return state.reel?.label || '';
  }
  function currentPool() {
    return (state.reel?.cardIds ?? []).map((id) => cardById(id)).filter(Boolean);
  }

  function render() {
    const slate = SLATES.find((item) => item.id === state.plan?.slateId);
    const error = state.error ? `<p class="error">${esc(state.error)}</p>` : '';
    const nearTop = state.phase === 'draft' || state.phase === 'result';
    root.innerHTML = `
      <div class="game-top">
        <div class="game-brand"><img src="/img/howbout20-logo.webp?v=official1" alt="HOWBOUT 20-0 official logo" width="96" height="96"><div><p class="kicker">Cowboys only</p><p class="game-title">HOWBOUT 20-0</p></div></div>
        <div class="chip-row">
          <button class="ghost" type="button" data-act="play">Play</button>
          <button class="ghost" type="button" data-act="board">Board</button>
          <button class="ghost" type="button" data-act="rules">Rules</button>
        </div>
      </div>
      ${error}
      <div id="hb-view">${view(slate)}</div>`;
    if (nearTop) window.scrollTo(0, 0);
    if (state.phase === 'result' && window.HBWArcade) window.HBWArcade.mountSave('[data-arcade-save-root]', true);
  }

  const DIFFICULTY_LEVELS = [
    ['Soft', 'Easiest path. Weaker playoff opponents, fewer leaderboard points.'],
    ['Tough', 'Solid playoff opponents. More points than a Soft path.'],
    ['Brutal', 'Strong playoff opponents. Big points for wins.'],
    ['Legendary', 'Hardest path. Historic great teams and the most points.'],
  ];
  function difficultyGuide(current = '') {
    const rank = DIFFICULTY_LEVELS.findIndex(([label]) => label === current) + 1;
    return `<section class="difficulty-guide" aria-label="Schedule difficulty scale">
      <h3>Schedule difficulty${current ? `: ${esc(current)}${rank ? `, level ${rank} of 4` : ''}` : ''}</h3>
      <p>Difficulty ranks how hard your path was, from easiest to hardest. It is based mostly on the strength of your playoff opponents, with the regular season schedule counting for a smaller part. Beating tougher teams earns more leaderboard points. A 20-0 run on a Legendary path is worth far more than 20-0 on a Soft path.</p>
      <ol class="difficulty-scale">
        ${DIFFICULTY_LEVELS.map(([label, note], index) => `<li class="${label === current ? 'current' : ''}"${label === current ? ' aria-current="true"' : ''}><strong>${index + 1}. ${label}</strong><span>${note}</span></li>`).join('')}
      </ol>
    </section>`;
  }

  function view(slate) {
    if (state.phase === 'email') return `
      <form class="stack panel" data-act="save-profile">
        <p class="kicker">Last step</p>
        <h2>Post your run to the board</h2>
        <p class="meta">Add your email to make this run eligible for the weekly leaderboard and prizes. Your email stays private and is never shown on the public board. A display name or X handle is what other players see.</p>
        <label class="field">Email<input data-field="email" value="${esc(state.email)}" type="email" required autocomplete="email" maxlength="120"></label>
        <label class="field">Display name or X handle<input data-field="displayName" value="${esc(state.displayName)}" maxlength="24" placeholder="@handle"></label>
        <button class="primary" type="submit" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Posting your run' : 'Post to the board'}</button>
        <button class="ghost" type="button" data-act="replay" ${state.busy ? 'disabled' : ''}>Restart run</button>
      </form>`;
    if (state.phase === 'lobby') return `
      <section class="stack start-panel panel">
        <p class="kicker">Same rules for everybody</p>
        <h2>Draft 8. Chase 20-0.</h2>
        <div class="rule-strip" aria-label="Game rules">
          <span><strong>8</strong> rounds</span><span><strong>1966-2025</strong> Cowboys</span><span><strong>1</strong> Reroll</span><span><strong>3</strong> playoff wins for 20-0</span>
        </div>
        <p class="start-copy">Draft 8 Cowboys, simulate the season, faceoff with legendary playoff opponents and see if you can return this franchise to glory.</p>
        <p class="meta">Play first. Email is the last step, after the draft, and it makes your run eligible for the weekly leaderboard and prizes.</p>
        <p class="meta">Fresh rounds every run. Play as much as you want and keep chasing 20-0.</p>
        <button class="primary start-button" type="button" data-act="start" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Shuffling the reel' : 'Start the draft'}</button>
      </section>`;
    if (state.phase === 'draft' && state.plan && state.picks.length >= 8) return `<section class="stack panel"><h2>Checking the roster</h2><p class="meta">Eight picks are in. The server is grading the roster and the playoff bosses.</p></section>`;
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
        <p class="meta">Board points already include schedule difficulty, so the same record can be worth different points. Tougher playoff wins and a 20-0 finish earn more.</p>
        ${difficultyGuide()}
      </section>`;
    if (state.phase === 'rules') return `
      <section class="rules stack panel">
        <h2>Rules</h2>
        <p>Eight slots: QB, RB, WR, WR/TE, OL Anchor, Front 7, Secondary, Head Coach. Six season rounds and two Cowboys bucket rounds. One pick per round, plus one Reroll for the whole run. You only see the current reel. Legend seasons are uncommon, and each one you draft makes the next one rarer. Stars stay hidden while you are choosing. They show on your roster after you make the pick. Legendary seasons glow orange on the draft board.</p>
        <p>Everybody plays the same rules, including the one Reroll. 20-0 means 17-0 and three playoff wins. 10 wins gets you into the playoffs. 14 wins earns a bye. You can win the Super Bowl without going 20-0. Your final record counts every game, regular season and playoffs. A 17-0 team that loses its first playoff game finishes 17-1. A 12-5 team that loses in the Wild Card round finishes 12-6.</p>
        <p>Playoff opponents are simulated fresh every run. Weak historic teams show up most in the Wild Card round, less in the Divisional round, and rarely in the conference title game or Super Bowl. Beating tougher teams earns more leaderboard points. A 20-0 run against legendary opponents is worth far more than a soft path.</p>
        ${difficultyGuide()}
        <p>One play style for everybody. Fresh rounds every run, no play cap, play as much as you want to try to win. Points and 20-0 wins are checked on the server. Email is the last step after the draft. Adding it makes your run eligible for the weekly leaderboard and prizes. The public board never shows emails.</p>
        <p>Unofficial fan game. Not affiliated with the Dallas Cowboys or the NFL.</p>
      </section>`;
    return '';
  }

  function draftView(slate) {
    const open = openSlots();
    const used = usedPlayers();
    const pool = currentPool().filter((item) => !used.has(item.playerId) && item.slots.some((slot) => open.includes(slot)));
    return `
      <section class="board">
        <div class="stack">
          <button class="${state.spinning ? 'banner spin' : 'banner'}" type="button" data-act="skip">
            <div class="tier">Round ${state.spinIndex + 1} of ${state.plan.spinCount || 8} · ${esc(slate?.name || 'Target Season')}</div>
            <h2>${esc(poolLabel())}</h2>
            <p class="meta">${esc(slate?.blurb || '')} Tap to skip the reel. ${pool.length} cards fit an open slot.${state.reel?.rescued ? ' Fresh reel: the last one had nobody who fit. This one is free and does not use your Reroll.' : ''}</p>
          </button>
          <div class="player-list">
            ${pool.map((item) => `
              <div class="player${item.tier === 'Legend' ? ' legend' : ''}">
                <strong>${esc(item.season)} ${esc(item.name)}</strong>
                <span class="meta">${esc(item.statLine)}</span>
                <div class="chip-row">
                  ${SLOTS.filter((slot) => open.includes(slot.id) && fits(item, slot.id)).map((slot) => `<button class="chip" type="button" data-act="pick" data-card="${esc(item.id)}" data-slot="${esc(slot.id)}" ${state.busy ? 'disabled' : ''}>${esc(slot.label)}</button>`).join('')}
                </div>
              </div>`).join('')}
          </div>
          <div class="dock chip-row">
            <span class="dock-note">${state.busy ? 'Loading the next round.' : `Pick ${Math.min(state.picks.length + 1, 8)} of 8. One pick from this reel.`}</span>
            <button class="ghost" type="button" data-act="reroll" ${state.rerollSpinIndex !== null || state.busy ? 'disabled' : ''}>${state.rerollSpinIndex !== null ? 'Reroll used' : 'Reroll'}</button>
            <button class="ghost" type="button" data-act="replay" ${state.busy ? 'disabled' : ''}>Restart run</button>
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
      return `<div class="${!roster && open.includes(slot.id) ? 'slot ready' : 'slot'}"><span class="tier">${esc(slot.label)}</span><strong>${item ? `${esc(item.season)} ${esc(item.name)}` : 'Open'}</strong><span class="meta">${item ? stars(item) + ' ' + esc(item.statLine) + esc(bestNote) : esc(slot.hint)}</span></div>`;
    }).join('');
  }

  function injuryView() {
    const injury = state.injury;
    const options = (injury?.optionIds ?? []).map((id)=>cardById(id)).filter(Boolean);
    return `<section class="stack panel"><p class="kicker">Week ${esc(injury?.week)} injury</p><h2>${esc(injury?.season)} ${esc(injury?.name)} is down</h2><p>${esc(injury?.note)}</p><p class="meta">Pick a real Cowboys backup season. The rest of the run rides with him.</p><div class="player-list">${options.map((item)=>`<div class="player"><strong>${esc(item.season)} ${esc(item.name)}</strong><span class="meta">${esc(item.statLine)} Starts: ${esc(item.starts)}.</span><button class="chip" type="button" data-act="injury-pick" data-card="${esc(item.id)}">Ride ${esc(item.name)}</button></div>`).join('')}</div></section>`;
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
      ? `<ul class="boss-list">${sim.bosses.map((boss) => `<li>${esc(boss.round)}: ${boss.win ? 'Beat' : 'Lost to'} the ${esc(boss.name)}, ${esc(boss.cowboysScore)}-${esc(boss.opponentScore)}.</li>`).join('')}</ul>`
      : '<p>Missed the playoffs.</p>';
    const dots = [...(sim.games || []), ...(sim.bosses || [])].map((game) => `<li class="${game.win ? 'win' : 'loss'}"></li>`).join('');
    const best = graded.bestSim ? bestBoard(graded) : '';
    return `
      <section class="stack">
        <p class="record">${esc(finalRecord(sim))}</p>
        <h2>${esc(sim.tier)}</h2>
        ${dots ? `<ol class="dots" aria-label="All games, regular season and playoffs">${dots}</ol>` : ''}
        ${sim.nearMiss ? `<p>${esc(sim.nearMiss)}</p>` : ''}${sim.injury ? `<p>${esc(sim.injury.shareLine)}</p>` : ''}
        ${bosses}
        ${sim.difficulty ? difficultyGuide(sim.difficulty.label) : ''}
        ${sim.synergy >= 4 && sim.synergyNames?.length ? `<p>Chemistry bonus: ${esc(sim.synergyNames.join(', '))}.</p>` : ''}
        ${best}
        <p class="${state.savedNote.startsWith('Verified') ? 'error' : 'ok'}">${esc(state.savedNote)}</p>
        <div class="chip-row">
          <button class="primary" type="button" data-act="share">Share result</button>
          <button class="ghost" type="button" data-act="replay">Run it back</button>
          <a class="ghost" href="/arcade/leaderboard/">Arcade board</a>
        </div>
        <div data-arcade-save-root="compact"></div>
        <div class="slot-grid">${slotCards([], graded.roster)}</div>
      </section>`;
  }

  function bestBoard(graded) {
    const heading = `Best possible from these rounds: ${esc(finalRecord(graded.bestSim))}, ${esc(graded.bestSim.tier)}`;
    if (!graded.best) return `<p>${heading}.</p>`;
    const rows = SLOTS.map((slot) => {
      const best = graded.best[slot.id];
      const yours = graded.roster[slot.id];
      if (!best) return '';
      const same = best.id === yours?.id;
      return `<li class="${same ? 'same' : 'different'}"><span class="best-slot">${esc(slot.label)}</span><strong>${esc(best.season)} ${esc(best.name)}</strong> ${stars(best)}<span>${same ? 'Same as your pick' : `Instead of your ${esc(yours.season)} ${esc(yours.name)} ${stars(yours)}`}</span></li>`;
    }).join('');
    return `<section class="best-board" aria-label="Best possible board">
      <h3>${heading}</h3>
      <p>These are the players and seasons that would have done it from the rounds you were dealt.</p>
      <ul>${rows}</ul>
    </section>`;
  }

  function runBody(extra = {}) {
    return {
      token: state.token,
      mode: state.mode,
      recentSeasons: state.recent.seasons,
      recentCardIds: state.recent.cards,
      recentBossIds: state.recent.bosses || [],
      recentBuckets: state.recent.buckets || [],
      spinIndex: state.spinIndex,
      picks: state.picks,
      passes: state.passes, rerollSpinIndex: state.rerollSpinIndex,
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
    if (!body.reel || body.reel.index !== state.spinIndex || !Array.isArray(body.reel.cardIds)) {
      state.error = 'The reel got out of sync. Try that pick again.';
      return false;
    }
    state.reel = body.reel;
    if (body.reel.kind === 'season' && /^\d{4}$/.test(body.reel.label)) state.seenSeasons = [...new Set([Number(body.reel.label), ...(state.seenSeasons || [])])];
    if (body.reel.kind === 'bucket') state.seenBuckets = [...new Set([body.reel.label, ...(state.seenBuckets || [])])];
    return true;
  }

  async function afterDraftAdvance() {
    if (state.picks.length >= 8) { await finish(); return; }
    render();
  }

  async function take(cardId, slot) {
    if (state.busy) return;
    const card = cardById(cardId);
    const open = openSlots();
    if (!state.plan || !state.reel || state.reel.index !== state.spinIndex || state.spinIndex !== state.picks.length || state.picks.length >= 8) return;
    if (!card || usedPlayers().has(card.playerId) || !fits(card, slot) || !open.includes(slot)) return;
    if (!(state.reel.cardIds || []).includes(card.id)) return;
    const previousPicks = state.picks;
    const previousSpinIndex = state.spinIndex;
    const previousReel = state.reel;
    state.busy = true;
    state.error = '';
    state.picks = [...state.picks, { spinIndex: state.spinIndex, cardId: card.id, slot }];
    if (state.picks.length >= 8) {
      state.busy = false;
      await afterDraftAdvance();
      return;
    }
    state.spinIndex += 1;
    state.spinning = true;
    render();
    const ok = await loadReel();
    state.busy = false;
    if (!ok) {
      // Do not leave a stale reel on screen for the next round. Roll the
      // pick back so the player can retry from a known state.
      state.picks = previousPicks;
      state.spinIndex = previousSpinIndex;
      state.reel = previousReel;
    }
    render();
  }

  async function startRun() {
    if (state.busy) return;
    state.busy = true;
    state.error = '';
    render();
    try {
      const response = await fetch('/api/howbout20-0/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: state.mode,
          recentSeasons: state.recent.seasons,
          recentCardIds: state.recent.cards,
          recentBossIds: state.recent.bosses || [],
          recentBuckets: state.recent.buckets || [],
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
      state.seenSeasons = body.reel?.kind === 'season' && /^\d{4}$/.test(body.reel.label) ? [Number(body.reel.label)] : [];
      state.seenBuckets = body.reel?.kind === 'bucket' ? [body.reel.label] : [];
      state.token = body.token; state.injury = null; state.injuryReplacementId = undefined; state.injuryChecked = false;
      state.spinIndex = 0;
      state.passes = []; state.rerollSpinIndex = null;
      state.picks = [];
      state.spinning = true;
      state.graded = null;
      state.savedNote = '';
      state.emailReady = false;
      state.phase = 'draft';
    } catch {
      state.error = 'The run could not start.';
    }
    state.busy = false;
    render();
  }

  async function finish(extra = {}) {
    if (!state.plan || state.busy) return;
    state.busy = true;
    state.error = '';
    render();
    const actions = { picks: state.picks, rerollSpinIndex: state.rerollSpinIndex };
    try {
      if (!state.injuryReplacementId && !state.injuryChecked) {
        const check = await fetch('/api/howbout20-0/injury', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: state.token, actions }) });
        const checkBody = await check.json();
        if (!check.ok) {
          state.busy = false;
          state.emailReady = false;
          state.phase = 'email';
          state.error = checkBody.error || 'The server rejected the roster.';
          render();
          return;
        }
        state.injuryChecked = true;
        if (check.ok && checkBody.injury) { state.injury = checkBody.injury; state.busy = false; state.phase = 'injury'; render(); return; }
      }
      if (!state.emailReady) { state.busy = false; state.phase = 'email'; render(); return; }
      actions.injuryReplacementId = state.injuryReplacementId;
      const response = await fetch('/api/howbout20-0/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: state.token,
          mode: state.mode,
              email: state.profile.email,
          displayName: state.profile.displayName,
          recentSeasons: state.recent.seasons,
          recentCardIds: state.recent.cards,
          recentBossIds: state.recent.bosses || [],
          recentBuckets: state.recent.buckets || [],
          actions,
        }),
      });
      const body = await response.json();
      state.busy = false;
      if (!response.ok) {
        state.error = body.error || 'The server rejected the roster.';
        state.emailReady = false;
        state.phase = 'email';
        render();
        return;
      }
      if (body.graded) state.graded = body.graded;
      state.savedNote = body.duplicate
        ? 'This seed was already on the board. The first result stands.'
        : body.warning
          ? `Verified, but the leaderboard did not record this run. ${body.warning}`
          : 'Recorded on the weekly board.';
      const seasons = [...(state.seenSeasons || []), ...state.picks.map((pick) => cardById(pick.cardId)?.season).filter(Boolean)];
      const cards = state.picks.map((pick) => pick.cardId);
      const bosses = body.graded?.bossIds || [];
      state.recent = { seasons: [...new Set([...seasons, ...state.recent.seasons])].slice(0, 48), cards: [...cards, ...state.recent.cards].slice(0, 96), bosses: [...bosses, ...(state.recent.bosses || [])].slice(0, 32), buckets: [...(state.seenBuckets || []), ...(state.recent.buckets || [])].slice(0, 16) };
      localStorage.setItem(RECENT_KEY, JSON.stringify(state.recent));
      if (false) {
        const dailyDate = chicagoToday();
        const stored = readJson(STREAK_KEY, {});
        let count = 1;
        if (stored.date === dailyDate) count = stored.count || 1;
        else if (stored.date && daysBetween(stored.date, dailyDate) === 1) count = (stored.count || 0) + 1;
        localStorage.setItem(STREAK_KEY, JSON.stringify({ date: dailyDate, count }));
        state.streak = count;
      }
      state.phase = 'result';
      const gradedSim = body.graded?.sim || body.result || {};
      if (window.HBWArcade) {
        window.HBWArcade.report('twenty', {
          points: Number(gradedSim.points) || 0,
          wins: Number(gradedSim.wins) || 0,
          playoffWins: Number(gradedSim.playoffWins) || 0,
          perfect: Boolean(gradedSim.perfect),
          champion: Boolean(gradedSim.champion),
        }, 'twenty-' + Date.now());
      }
    } catch {
      state.busy = false;
      state.error = 'The server rejected the roster.';
      if (state.picks.length >= 8) {
        state.emailReady = false;
        state.phase = 'email';
      }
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
      : graded.sim.champion
        ? `I went ${finalRecord(graded.sim)} and won the Super Bowl.`
      : boss && !boss.win
        ? `I went ${finalRecord(graded.sim)} and lost the ${boss.round} to the ${boss.name}.`
        : `I went ${finalRecord(graded.sim)}.`;
    const best = graded.bestSim ? ` Best possible: ${finalRecord(graded.bestSim)}.` : '';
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
    const logo = new Image();
    logo.src = '/img/howbout20-logo.webp?v=official1';
    try { await logo.decode(); } catch { /* share card still works without the logo */ }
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
    ctx.fillText(finalRecord(graded.sim), 64, 168);
    ctx.font = '600 36px Oswald, sans-serif';
    ctx.fillText(graded.sim.tier, 460, 156);
    if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, 812, 18, 204, 204);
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
    ctx.fillText(`Difficulty: ${graded.sim.difficulty?.label || 'Tough'}`, 64, 1024);
    if (graded.bestSim) ctx.fillText(`Best possible ${finalRecord(graded.bestSim)}`, 64, 1068);
    
    ctx.fillText(String(graded.sim.injury?.shareLine || '').slice(0, 90), 64, 1180);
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
    if (field) state[field] = event.target.value;
  }

  async function onClick(event) {
    const button = event.target.closest('[data-act]');
    if (!button || button.disabled) return;
    const act = button.dataset.act;
    if (act === 'skip') { state.spinning = false; render(); return; }
    if (act === 'play') { state.phase = 'lobby'; state.error = ''; render(); return; }
    if (act === 'rules') { state.phase = 'rules'; state.error = ''; render(); return; }
    if (act === 'board') { await loadBoard(); return; }
    if (act === 'mode') { state.mode = button.dataset.mode; state.phase = 'lobby'; render(); return; }
    if (act === 'clear-profile') {
      localStorage.removeItem(PROFILE_KEY);
      state.profile = null;
      state.phase = 'lobby';
      render();
      return;
    }
    if (act === 'start') { await startRun(); return; }
    if (act === 'pick') { if (!state.busy) await take(button.dataset.card, button.dataset.slot); return; }
    if (act === 'reroll') {
      if (state.rerollSpinIndex !== null || state.busy || state.picks.length >= 8 || state.spinIndex !== state.picks.length) return;
      const previousReel = state.reel;
      state.busy = true;
      state.error = '';
      state.rerollSpinIndex = state.spinIndex;
      state.spinning = true;
      render();
      const ok = await loadReel();
      state.busy = false;
      if (!ok) {
        state.rerollSpinIndex = null;
        state.reel = previousReel;
      }
      render();
      return;
    }
    if (act === 'replay') { if (state.busy) return; state.phase = 'lobby'; state.error = ''; state.graded = null; render(); return; }
    if (act === 'injury-pick') { state.injuryReplacementId = button.dataset.card; state.phase = 'draft'; await finish(); return; }
    if (act === 'share') { await share(); return; }
  }

  async function onSubmit(event) {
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
    state.emailReady = true;
    state.phase = 'draft';
    await finish();
  }

  root.addEventListener('click', (event) => { void onClick(event); });
  root.addEventListener('input', onField);
  root.addEventListener('change', onField);
  root.addEventListener('submit', (event) => { void onSubmit(event); });

  const stored = readJson(PROFILE_KEY, null);
  if (stored?.email) {
    state.profile = { email: String(stored.email), displayName: String(stored.displayName || '') };
    state.email = state.profile.email;
    state.displayName = state.profile.displayName;
  }
  state.recent = { seasons: [], cards: [], bosses: [], buckets: [], ...readJson(RECENT_KEY, {}) };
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
