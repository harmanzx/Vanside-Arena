function renderGames(targetId = 'gameGrid', filter = '') {
  const el = document.getElementById(targetId); if (!el) return;
  const pageMap = {
    'Valorant': 'valorant.html',
    'Free Fire': 'freefire.html',
    'CS2': 'cs2.html',
    'BGMI': 'bgmi.html',
    'Apex': 'apex.html'
  };

  const normalizedFilter = (filter || '').toString().trim().toLowerCase();
  const items = games.filter(g => {
    if (!normalizedFilter || normalizedFilter === 'all') return true;
    // match common terms (allow 'battle royale' vs 'BATTLE ROYALE')
    return g.type.toLowerCase().includes(normalizedFilter) || g.name.toLowerCase().includes(normalizedFilter);
  });

  el.innerHTML = items.map(g => {
    const href = pageMap[g.name];
    return `
    <article class="portrait-card">
      <a class="portrait-link" href="${href}">
        <div class="portrait-art ${g.cls}"style="background-image: url('images/${g.image}');"aria-label="${g.name} game art"></div>
        <div class="portrait-body">
          <div class="eyebrow">${g.type}</div>
          <div class="game-name">${g.name}</div>
          <div class="muted small">${g.desc}</div>
        </div>
      </a>
    </article>`;
  }).join('');
}
