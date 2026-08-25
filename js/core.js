const games = [
  {
    name: 'Valorant',
    cls: 'val',
    type: 'FPS',
    desc: 'Tactical 5v5 competitive shooter.',
    image: 'valo.jpg'
  },
  {
    name: 'Free Fire',
    cls: 'ff',
    type: 'BATTLE ROYALE',
    desc: 'Fast matches, squads and ranked play.',
    image: 'freefire.png'
  },
  {
    name: 'CS2',
    cls: 'cs',
    type: 'FPS',
    desc: 'Classic tactical competitive action.',
    image: 'cs2.png'
  },
  {
    name: 'BGMI',
    cls: 'bg',
    type: 'BATTLE ROYALE',
    desc: 'Squads, custom rooms and tournaments.',
    image: 'bgmi.jpg'
  },
  {
    name: 'Apex',
    cls: 'apex',
    type: 'BATTLE ROYALE',
    desc: 'Legends, squads and high-speed combat.',
    image: 'apex.png'
  }
];

function getUser() {
  return JSON.parse(localStorage.getItem('vansideUser') || 'null');
}
function injectNavbar() {
  // build navbar HTML once and insert/replace into pages
  const u = getUser();
  const adminLink = u && u.isAdmin ? `<a class="nav-link" data-page="admin" href="admin.html">Admin</a>` : '';
  const html = `
  <header class="navbar">
    <div class="container nav-inner">
      <a class="brand" href="index.html">VANSIDE <span>ARENA</span></a>
      <button class="menu-btn" aria-label="Menu">☰</button>
      <nav class="nav-links">
        <a class="nav-link" data-page="home" href="index.html">Home</a>
        <a class="nav-link" data-page="games" href="games.html">Games</a>
        <a class="nav-link" data-page="leaderboard" href="leaderboard.html">Leaderboard</a>
        <a class="nav-link" data-page="matchmaking" href="matchmaking.html">Play</a>
        <a class="nav-link" data-page="more" href="help.html">More</a>
        ${adminLink}
      </nav>
      <div class="nav-actions">
        <a class="coin-pill" href="coins.html"><svg class="coin" aria-hidden="true"><use href="#icon-coin"></use></svg> <span data-coins>0</span></a>
        <a class="btn btn-outline" href="profile.html">Profile</a>
      </div>
    </div>
  </header>`;

  const existing = document.querySelector('header.navbar, #site-navbar');
  if (existing) {
    const wrapper = document.createElement('div'); wrapper.innerHTML = html;
    existing.replaceWith(wrapper.firstElementChild);
  } else {
    document.body.insertAdjacentHTML('afterbegin', html);
  }
}
function setUser(user) { localStorage.setItem('vansideUser', JSON.stringify(user)); document.dispatchEvent(new CustomEvent('vanside:userchange')); }
function registerUser(user) {
  const users = JSON.parse(localStorage.getItem('vanside-users') || '[]');
  const index = users.findIndex(item => item.email === user.email);
  if (index >= 0) users[index] = { ...users[index], ...user };
  else users.push({ ...user });
  localStorage.setItem('vanside-users', JSON.stringify(users));
}
function coins() {
  const u = getUser(); return u?.coins ?? 0;
}
function updateCoins() {
  document.querySelectorAll('[data-coins]').forEach(e => e.textContent = coins());
}
function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t) }
  t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200);
}
function initNav() {
  const btn = document.querySelector('.menu-btn'), links = document.querySelector('.nav-links');
  if (btn) btn.addEventListener('click', () => links.classList.toggle('open'));
  const page = document.body.dataset.page;
  document.querySelectorAll('.nav-link').forEach(a => {
    if (a.dataset.page === page) a.classList.add('active');
  });
  updateCoins();
}
