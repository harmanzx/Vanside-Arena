function createSlidebar() {
  if (document.querySelector('.slidebar-wrap')) return;
  const wrap = document.createElement('div'); wrap.className = 'slidebar-wrap';
  const bar = document.createElement('aside'); bar.className = 'slidebar';

  function buildContent() {
    const u = getUser();
    const userSection = u ? `
      <div style="display:flex;align-items:center;gap:12px;justify-content:space-between">
        <div><strong style="font-size:1rem">${u.name}</strong><div class="muted">◈ ${u.coins ?? 0}</div></div>
        <button class="btn btn-outline signout">Sign out</button>
      </div>` : `
      <a class="btn btn-primary" href="login.html">Sign in / Sign up</a>`;

    return `<button class="close" aria-label="Close">✕</button>
      <div class="eyebrow">More</div>
      <h3>Quick Links</h3>
      <p class="muted">Navigate quickly to key areas of Vanside Arena.</p>
      <div style="margin:10px 0">${userSection}</div>
      <nav class="menu">
        <a href="index.html">Home</a>
        <a href="games.html">Games</a>
        <a href="leaderboard.html">Leaderboard</a>
        <a href="matchmaking.html">Play</a>
        <a href="host_matches.html">Host Matches</a>
        <a href="coins.html">Coins</a>
        <a href="profile.html">Profile</a>
        <a href="help.html">Help</a>
        <a href="middleman.html">Middleman</a>
        ${u && u.isAdmin ? '<a href="admin.html">Admin Dashboard</a>' : ''}
      </nav>
      <div class="footer-note">Tip: Sign in to claim your rewards and save progress.</div>`;
  }

  bar.innerHTML = buildContent();
  wrap.appendChild(bar); document.body.appendChild(wrap);

  function bind() {
    const close = bar.querySelector('.close'); close?.addEventListener('click', () => wrap.classList.remove('open'));
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.classList.remove('open') });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') wrap.classList.remove('open') });
    const signout = bar.querySelector('.signout');
    if (signout) { signout.addEventListener('click', () => { localStorage.removeItem('vansideUser'); document.dispatchEvent(new CustomEvent('vanside:userchange')); toast('Signed out'); updateCoins(); }); }
  }

  bind();

  document.addEventListener('vanside:userchange', () => {
    bar.innerHTML = buildContent();
    bind();
  });

  // Intercept More nav links and open the slidebar.
  document.querySelectorAll('.nav-link[data-page="more"]').forEach(a => {
    a.addEventListener('click', e => { e.preventDefault(); wrap.classList.add('open') });
  });
}

// Ensure slidebar exists and open it. Use from delegated handlers.
function openSlidebar() {
  if (!document.querySelector('.slidebar-wrap')) createSlidebar();
  const wrap = document.querySelector('.slidebar-wrap');
  if (wrap) wrap.classList.add('open');
}
