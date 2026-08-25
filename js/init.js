function updateAuthBoxVisibility() {
  const u = getUser();
  document.querySelectorAll('.auth-box').forEach(el => {
    el.style.display = u ? 'none' : '';
  });
}

function initApp() {

  // inject SVG sprite for coin icon so it scales with font-size (uses currentColor)
  if (!document.getElementById('vanside-sprite')) {
    const s = document.createElement('div');
    s.id = 'vanside-sprite';
    s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    s.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <symbol id="icon-coin" viewBox="0 0 120 120">
          <path fill="currentColor" d="M60 6 L76 48 L118 60 L76 72 L60 114 L44 72 L2 60 L44 48 Z"/>
        </symbol>
      </svg>`;
    document.body.appendChild(s);
  }

  injectNavbar(); initNav(); createSlidebar(); renderGames(); auth(); initCoinButtons(); profile(); initHostMatches();
  updateAuthBoxVisibility();
  document.addEventListener('vanside:userchange', updateAuthBoxVisibility);
  const g = document.body.dataset.game;
  if (g) initGamePage(g);
  initBanner();
  // filter buttons on games page
  document.querySelectorAll('.filter').forEach(b => {
    b.addEventListener('click', (e) => {
      document.querySelectorAll('.filter').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const txt = (b.textContent || '').trim();
      renderGames('gameGrid', txt);
      // optional demo toast
      if (b.dataset.demo) toast(b.dataset.demo);
    });
  });
  // delegated handler: open slidebar when any nav anchor or link referencing More is clicked
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const text = (a.textContent || '').trim().toLowerCase();
    if (a.dataset && a.dataset.page === 'more') { e.preventDefault(); openSlidebar(); }
    else if (text === 'more') { e.preventDefault(); openSlidebar(); }
    else if (href.includes('login.html')) { e.preventDefault(); /* ensure navigation works even if another handler interferes */ location.href = href; }
  });
  document.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => toast(b.dataset.demo)));
}
