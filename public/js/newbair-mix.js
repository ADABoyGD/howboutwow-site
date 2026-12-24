/* Newbair draft stories from /mock-draft/news_hub_feed.json.
   Homepage NFL Draft Central tab lists every draft story on its own.
   The Cowboys News Feed tab stays Cowboys-only.
   The /news/ archive still mixes both feeds. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const time = v => {
    const s = String(v || '');
    const t = Date.parse(s.length === 10 ? s + 'T12:00:00-06:00' : s);
    return isNaN(t) ? 0 : t;
  };
  const fmt = v => {
    const t = new Date(time(v));
    return isNaN(t) ? '' : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
  };
  const href = id => 'https://nfldraftcaster.com/#news/' + encodeURIComponent(id);
  const avatar = '/mock-draft/newbair-avatar.jpg';
  const face = `<span class="newbair-face"><img src="${avatar}" alt="" width="22" height="22"></span>`;

  const homeItem = story => `<li class="newbair-head" data-news-kind="newbair" data-date="${esc(story.published)}">
    <span class="tag">${esc(story.category || 'Draft News')}</span>
    <a href="${esc(href(story.id))}" target="_blank" rel="noopener noreferrer"><strong>${esc(story.title)}</strong></a>
    <p class="newbair-attr">${face} By Newbair <span class="ai-pill">AI REPORTER</span></p>
    <p>${esc((story.blurb || '').slice(0, 90))}</p>
  </li>`;

  const cardItem = story => `<li class="card newbair-card" data-news-kind="newbair" data-date="${esc(story.published)}"><a href="${esc(href(story.id))}" target="_blank" rel="noopener noreferrer">
    <img src="${avatar}" alt="Newbair" loading="lazy" width="512" height="288">
    <span class="card-cat">Draft News</span>
    <span class="card-title">${esc(story.title)}</span>
    <span class="card-meta newbair-attr">${face} By Newbair <span class="ai-pill">AI REPORTER</span> · ${esc(fmt(story.published))}</span>
  </a></li>`;

  function mix() {
    const roots = document.querySelectorAll('[data-news-mix]');
    if (!roots.length) return;
    fetch('/mock-draft/news_hub_feed.json', { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error('feed');
      return r.json();
    }).then(feed => {
      if (!feed) throw new Error('feed');
      const draft = [
        ...(feed.blogs || []).map(b => ({ id: b.id, title: b.title, blurb: (b.body_markdown || '').split('\n')[0], published: b.published, category: 'Column' })),
        ...(feed.briefs || []).map(b => ({ id: b.id, title: b.headline, blurb: b.brief, published: b.published, category: b.category || 'Draft News' }))
      ].sort((a, b) => time(b.published) - time(a.published));
      roots.forEach(root => {
        const mode = root.dataset.newsMix;
        if (mode === 'draft') {
          const status = document.querySelector('[data-draft-status]');
          root.innerHTML = draft.map(homeItem).join('');
          if (status) {
            status.hidden = draft.length > 0;
            if (!draft.length) status.textContent = 'No NFL Draft stories in this edition.';
          }
          return;
        }
        if (mode === 'home' || mode === 'cowboys') return;
        const existing = [...root.children].map(li => ({ html: li.outerHTML, t: time(li.dataset.date), kind: li.dataset.newsKind || 'site' }));
        const mixed = existing.concat(draft.map(s => ({ html: cardItem(s), t: time(s.published), kind: 'newbair' })))
          .sort((a, b) => b.t - a.t || a.kind.localeCompare(b.kind));
        root.innerHTML = mixed.map(x => x.html).join('');
      });
    }).catch(() => {
      const status = document.querySelector('[data-draft-status]');
      if (status && document.querySelector('[data-news-mix="draft"]')) {
        status.hidden = false;
        status.textContent = 'Draft stories did not load. Open News Central for the full archive.';
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mix);
  else mix();
})();
