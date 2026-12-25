// How Bout Wow site script: menu, click-to-play YouTube, live video wall, newsletter and contact forms.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Homepage news tabs: Cowboys News Feed and NFL Draft Central.
  const feedTabs = document.querySelector('[data-feed-tabs]');
  if (feedTabs) {
    const tabs = [...feedTabs.querySelectorAll('[role="tab"]')];
    const panelFor = name => document.getElementById(name === 'draft' ? 'panel-draft' : 'panel-cowboys');
    const wanted = () => {
      const hash = (location.hash || '').replace(/^#/, '').toLowerCase();
      const feed = (new URLSearchParams(location.search).get('feed') || '').toLowerCase();
      return hash === 'draft-central' || feed === 'draft' || feed === 'draft-central' ? 'draft' : 'cowboys';
    };
    const select = (name, updateHash) => {
      tabs.forEach(tab => {
        const on = tab.dataset.feed === name;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
      });
      ['cowboys', 'draft'].forEach(key => {
        const panel = panelFor(key);
        if (!panel) return;
        const on = key === name;
        panel.hidden = !on;
        if (on) panel.removeAttribute('aria-hidden');
        else panel.setAttribute('aria-hidden', 'true');
      });
      if (!updateHash) return;
      const url = new URL(location.href);
      if (name === 'draft') url.hash = 'draft-central';
      else {
        if (url.hash === '#draft-central') url.hash = '';
        const feed = (url.searchParams.get('feed') || '').toLowerCase();
        if (feed === 'draft' || feed === 'draft-central') url.searchParams.delete('feed');
      }
      const next = url.pathname + url.search + url.hash;
      if (next !== location.pathname + location.search + location.hash) history.replaceState(null, '', next);
    };
    feedTabs.addEventListener('click', e => {
      const tab = e.target.closest('[role="tab"]');
      if (!tab || !feedTabs.contains(tab)) return;
      select(tab.dataset.feed, true);
    });
    feedTabs.addEventListener('keydown', e => {
      const tab = e.target.closest('[role="tab"]');
      if (!tab) return;
      const i = tabs.indexOf(tab);
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      else if (e.key === 'Enter') { select(tab.dataset.feed, true); return; }
      if (!next) return;
      e.preventDefault();
      select(next.dataset.feed, true);
      next.focus();
    });
    window.addEventListener('hashchange', () => select(wanted(), false));
    select(wanted(), false);
  }

  // mobile menu
  const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
  const setMenu = open => {
    if (!menu || !nav) return;
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-open', open);
    if (open) nav.scrollTop = 0;
  };
  menu?.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav?.classList.contains('open')) setMenu(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 900 && nav?.classList.contains('open')) setMenu(false); });

  // Click to play. The visitor's own tap starts YouTube's embedded player, which is what counts the view
  // on the How Bout Wow channel. Nothing autoplays, nothing is re-uploaded.
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-yt]');
    if (!b) return;
    const id = b.dataset.yt, extra = b.dataset.q ? '&' + b.dataset.q : '';
    const f = document.createElement('iframe');
    f.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1${extra}`;
    f.title = b.getAttribute('aria-label') || 'How Bout Wow on YouTube';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    b.replaceWith(f);
  });

  // Live wall: refresh the screens with whatever is newest on YouTube right now.
  const walls = document.querySelectorAll('[data-wall]');
  if (walls.length) {
    const fmt = d => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
    const tile = v => `<li class="tile"><div class="screen"><button class="yt" type="button" data-yt="${esc(v.id)}" aria-label="Play ${esc(v.title)}">
      <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span class="play" aria-hidden="true"></span></button></div>
      <p class="tile-title">${esc(v.title)}</p><p class="tile-date">${esc(fmt(v.published))}</p></li>`;
    const paint = data => walls.forEach(w => {
      const list = data[w.dataset.wall] || [];
      if (!list.length) return;
      const skip = document.body.classList.contains('home') && w.dataset.wall === 'episodes' ? 1 : 0; // home jumbotron shows #1
      w.innerHTML = list.slice(skip, skip + Number(w.dataset.limit || 12)).map(tile).join('');
    });
    const fresh = d => d && (d.episodes?.length || d.shorts?.length);
    fetch('/api/videos').then(r => r.ok ? r.json() : null).catch(() => null)
      .then(d => fresh(d) ? d : fetch('/data/videos.json').then(r => r.json()).catch(() => null))
      .then(d => {
        if (!fresh(d)) return;
        paint(d);
        const top = d.episodes?.[0], jumbo = document.querySelector('.stadium .jumbo button[data-yt]');
        if (top && jumbo && jumbo.dataset.yt !== top.id) {
          jumbo.dataset.yt = top.id; jumbo.setAttribute('aria-label', 'Play ' + top.title);
          jumbo.querySelector('img').src = `https://i.ytimg.com/vi/${top.id}/hqdefault.jpg`;
          const h = document.querySelector('.stadium .now'); if (h) h.textContent = top.title;
        }
      });
  }

  // newsletter (the store's subscriber list)
  document.querySelectorAll('form[data-signup]').forEach(form => form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = form.querySelector('.signup-msg'), email = form.email.value.trim();
    msg.textContent = 'Signing you up...';
    try {
      const r = await fetch('/store/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, source: 'site-footer' }) });
      const d = await r.json().catch(() => ({}));
      msg.textContent = r.ok && d.ok !== false ? "You're in. Welcome to the crew." : r.status === 503 ? 'Signups open soon. Follow along on YouTube for now.' : (d.error || "That didn't take. Try again?");
      if (r.ok) form.reset();
    } catch { msg.textContent = "That didn't take. Try again?"; }
  }));

  // contact
  const contact = document.querySelector('form[data-contact]');
  contact?.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = contact.querySelector('.contact-msg');
    msg.textContent = 'Sending...';
    const body = Object.fromEntries(new FormData(contact));
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { contact.reset(); msg.textContent = "Got it. We'll get into it soon."; } else msg.textContent = d.error || "That didn't send. Try again?";
    } catch { msg.textContent = "That didn't send. Try again?"; }
  });
})();
