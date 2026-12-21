/* Mix Newbair draft stories from /mock-draft/news_hub_feed.json into the regular news area. */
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
  const href = id => '/draftcaster/#news/' + encodeURIComponent(id);
  const avatar = '/mock-draft/newbair-avatar.jpg';
  const face = `<span class="newbair-face"><img src="${avatar}" alt="" width="22" height="22"></span>`;

  const homeItem = story => `<li class="newbair-head" data-news-kind="newbair" data-date="${esc(story.published)}">
    <span class="tag">Draft News</span>
    <a href="${esc(href(story.id))}"><strong>${esc(story.title)}</strong></a>
    <p class="newbair-attr">${face} By Newbair <span class="ai-pill">AI REPORTER</span></p>
    <p>${esc((story.blurb || '').slice(0, 90))}</p>
  </li>`;

  const cardItem = story => `<li class="card newbair-card" data-news-kind="newbair" data-date="${esc(story.published)}"><a href="${esc(href(story.id))}">
    <img src="${avatar}" alt="Newbair" loading="lazy" width="512" height="288">
    <span class="card-cat">Draft News</span>
    <span class="card-title">${esc(story.title)}</span>
    <span class="card-meta newbair-attr">${face} By Newbair <span class="ai-pill">AI REPORTER</span> · ${esc(fmt(story.published))}</span>
  </a></li>`;

  function mix() {
    const roots = document.querySelectorAll('[data-news-mix]');
    if (!roots.length) return;
    fetch('/mock-draft/news_hub_feed.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(feed => {
      if (!feed) return;
      const draft = [
        ...(feed.blogs || []).map(b => ({ id: b.id, title: b.title, blurb: (b.body_markdown || '').split('\n')[0], published: b.published })),
        ...(feed.briefs || []).map(b => ({ id: b.id, title: b.headline, blurb: b.brief, published: b.published }))
      ];
      roots.forEach(root => {
        const mode = root.dataset.newsMix;
        const existing = [...root.children].map(li => ({ html: li.outerHTML, t: time(li.dataset.date), kind: li.dataset.newsKind || 'site' }));
        const mixed = existing.concat(draft.map(s => ({ html: mode === 'home' ? homeItem(s) : cardItem(s), t: time(s.published), kind: 'newbair' })))
          .sort((a, b) => b.t - a.t || a.kind.localeCompare(b.kind));
        let keep = mixed;
        if (mode === 'home') {
          const top = mixed.slice(0, 5);
          if (!top.some(x => x.kind === 'newbair')) {
            const reserved = mixed.filter(x => x.kind === 'newbair').slice(0, 2);
            const site = mixed.filter(x => x.kind !== 'newbair').slice(0, Math.max(0, 5 - reserved.length));
            keep = site.concat(reserved).sort((a, b) => b.t - a.t || a.kind.localeCompare(b.kind));
          } else keep = top;
        }
        root.innerHTML = keep.map(x => x.html).join('');
      });
    }).catch(() => {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mix);
  else mix();
})();
