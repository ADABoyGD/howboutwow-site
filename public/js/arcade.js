// Shared Arcade profile: local play stays first. Scores post in the background.
// Email is optional and never written into public board markup.
(() => {
  const PLAYER_KEY = 'hbw-arcade-player';
  const NAME_KEY = 'hbw-arcade-name';
  const GAMES = [
    ['overall', 'Overall'],
    ['word', 'Word'],
    ['runner', 'Runner'],
    ['punchout', 'Punchout'],
    ['twenty', '20-0'],
    ['genie', 'Genie'],
  ];

  const uuid = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const n = Math.random() * 16 | 0;
      return (c === 'x' ? n : (n & 0x3 | 0x8)).toString(16);
    });
  };

  const read = (key, fallback = '') => {
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  };

  function playerId() {
    let id = read(PLAYER_KEY);
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      id = uuid();
      write(PLAYER_KEY, id);
    }
    return id;
  }

  function displayName() {
    return read(NAME_KEY);
  }

  function collectSaves() {
    const saves = {};
    try {
      const word = JSON.parse(localStorage.getItem('howbout-word-stats') || 'null');
      if (word) saves.word = word;
    } catch { /* ignore */ }
    const runnerBest = Number(localStorage.getItem('howboutRunnerBest') || 0);
    if (runnerBest) saves.runnerBest = runnerBest;
    try {
      const board = JSON.parse(localStorage.getItem('hbw-punchout-leaderboard') || 'null');
      if (Array.isArray(board)) saves.punchoutBoard = board;
    } catch { /* ignore */ }
    try {
      const genie = JSON.parse(localStorage.getItem('hbw-genie-stats') || 'null');
      if (genie) saves.genie = genie;
    } catch { /* ignore */ }
    try {
      const twenty = JSON.parse(localStorage.getItem('howbout20-profile') || 'null');
      if (twenty?.displayName) saves.twentyName = twenty.displayName;
    } catch { /* ignore */ }
    return saves;
  }

  function applySaves(saves) {
    if (!saves || typeof saves !== 'object') return;
    try {
      if (saves.word) localStorage.setItem('howbout-word-stats', JSON.stringify(saves.word));
      if (saves.runnerBest) localStorage.setItem('howboutRunnerBest', String(saves.runnerBest));
      if (Array.isArray(saves.punchoutBoard)) localStorage.setItem('hbw-punchout-leaderboard', JSON.stringify(saves.punchoutBoard));
      if (saves.genie) localStorage.setItem('hbw-genie-stats', JSON.stringify(saves.genie));
    } catch { /* ignore */ }
  }

  async function post(path, body) {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The Arcade board did not save that.');
    return data;
  }

  async function report(game, payload, runId) {
    try {
      return await post('/api/arcade/score', {
        playerId: playerId(),
        displayName: displayName(),
        game,
        runId,
        payload,
        saves: collectSaves(),
      });
    } catch {
      return null;
    }
  }

  function saveMarkup(compact) {
    return `
      <form class="arcade-save" data-arcade-save>
        <h3>${compact ? 'Save progress' : 'Save or restore progress'}</h3>
        <p>Play stays open with no login. A display name is public. Email is optional, stays private, and restores this Arcade profile on another device.</p>
        <label>Display name or handle<input name="displayName" maxlength="24" autocomplete="nickname" value="${escapeAttr(displayName())}" placeholder="Fan handle"></label>
        <label>Email, optional<input name="email" type="email" maxlength="120" autocomplete="email" placeholder="Email to restore"></label>
        <div class="arcade-actions">
          <button type="submit">Save progress</button>
          <button type="button" data-arcade-restore>Restore with email</button>
          <a href="/arcade/leaderboard/" target="_parent">Arcade board</a>
        </div>
        <p class="msg" data-arcade-msg role="status"></p>
      </form>`;
  }

  function escapeAttr(value) {
    return String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function bindSave(root) {
    const form = root.querySelector('[data-arcade-save]');
    if (!form || form.dataset.bound) return;
    form.dataset.bound = '1';
    const msg = form.querySelector('[data-arcade-msg]');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const displayNameValue = form.displayName.value.trim();
      const email = form.email.value.trim();
      msg.textContent = 'Saving progress';
      try {
        const data = await post('/api/arcade/save', {
          playerId: playerId(),
          displayName: displayNameValue,
          email,
          saves: collectSaves(),
        });
        if (data.restoredPlayerId) write(PLAYER_KEY, data.restoredPlayerId);
        write(NAME_KEY, data.displayName || displayNameValue);
        applySaves(data.saves);
        form.email.value = '';
        msg.textContent = email ? 'Progress saved. Email stays private.' : 'Display name saved on this Arcade profile.';
      } catch (error) {
        msg.textContent = error.message;
      }
    });
    form.querySelector('[data-arcade-restore]')?.addEventListener('click', async () => {
      const email = form.email.value.trim();
      msg.textContent = 'Restoring progress';
      try {
        const data = await post('/api/arcade/restore', { email });
        write(PLAYER_KEY, data.restoredPlayerId || data.playerId);
        write(NAME_KEY, data.displayName || '');
        applySaves(data.saves);
        form.displayName.value = data.displayName || '';
        form.email.value = '';
        msg.textContent = 'Progress restored on this device.';
      } catch (error) {
        msg.textContent = error.message;
      }
    });
  }

  function mountSave(target, compact = false) {
    const node = typeof target === 'string' ? document.querySelector(target) : target;
    if (!node) return;
    node.innerHTML = saveMarkup(compact);
    bindSave(node);
  }

  function boardRow(game, row) {
    if (game === 'overall') {
      return `<li><span class="rk">${row.rank}</span><span class="who">${escapeAttr(row.displayName)}<span class="sub">Word ${row.ratings?.word || 0} · Runner ${row.ratings?.runner || 0} · Punchout ${row.ratings?.punchout || 0} · 20-0 ${row.ratings?.twenty || 0} · Genie ${row.ratings?.genie || 0}</span></span><span class="pts">${row.overall}</span></li>`;
    }
    return `<li><span class="rk">${row.rank}</span><span class="who">${escapeAttr(row.displayName)}<span class="sub">${escapeAttr(row.extra || row.label || '')}</span></span><span class="pts">${row.stat}</span></li>`;
  }

  async function loadBoard(root, game) {
    const list = root.querySelector('[data-arcade-list]');
    const note = root.querySelector('[data-arcade-note]');
    list.innerHTML = '<li class="arcade-empty">Loading the board.</li>';
    try {
      const response = await fetch(`/api/arcade/leaderboard?game=${encodeURIComponent(game)}`);
      const data = await response.json();
      const rows = Array.isArray(data.rows) ? data.rows : [];
      list.innerHTML = rows.length ? rows.map((row) => boardRow(game, row)).join('') : '<li class="arcade-empty">No scores posted yet. Finish a game to take the first spot.</li>';
      if (note) {
        note.textContent = game === 'overall'
          ? 'Overall rating adds each game, and each game is capped at 400 so one title cannot run away with the board.'
          : `${(data.games || []).find((item) => item.id === game)?.name || 'Game'} ranks by that game's best result.`;
      }
    } catch {
      list.innerHTML = '<li class="arcade-empty">The Arcade board did not load.</li>';
    }
  }

  function mountBoard(target) {
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) return;
    root.classList.add('arcade-board');
    root.innerHTML = `
      <div class="arcade-tabs" role="tablist" aria-label="Arcade leaderboard views">
        ${GAMES.map(([id, label], index) => `<button type="button" role="tab" data-game="${id}" aria-selected="${index === 0 ? 'true' : 'false'}">${label}</button>`).join('')}
      </div>
      <p class="arcade-note" data-arcade-note></p>
      <ol class="arcade-list" data-arcade-list></ol>`;
    const select = (game) => {
      root.querySelectorAll('[data-game]').forEach((button) => button.setAttribute('aria-selected', button.dataset.game === game ? 'true' : 'false'));
      loadBoard(root, game);
    };
    root.querySelector('.arcade-tabs').addEventListener('click', (event) => {
      const button = event.target.closest('[data-game]');
      if (button) select(button.dataset.game);
    });
    select('overall');
  }

  window.HBWArcade = { playerId, displayName, report, mountSave, mountBoard, collectSaves, applySaves };

  document.querySelectorAll('[data-arcade-save-root]').forEach((node) => mountSave(node, node.dataset.arcadeSaveRoot === 'compact'));
  document.querySelectorAll('[data-arcade-board]').forEach((node) => mountBoard(node));
})();
