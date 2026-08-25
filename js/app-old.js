
const games = [
  { name: 'Valorant', cls: 'val', type: 'FPS', desc: 'Tactical 5v5 competitive shooter.' },
  { name: 'Free Fire', cls: 'ff', type: 'BATTLE ROYALE', desc: 'Fast matches, squads and ranked play.' },
  { name: 'CS2', cls: 'cs', type: 'FPS', desc: 'Classic tactical competitive action.' },
  { name: 'BGMI', cls: 'bg', type: 'BATTLE ROYALE', desc: 'Squads, custom rooms and tournaments.' },
  { name: 'Apex', cls: 'apex', type: 'BATTLE ROYALE', desc: 'Legends, squads and high-speed combat.' },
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
        <div class="portrait-art ${g.cls}" aria-label="${g.name} game art"></div>
        <div class="portrait-body">
          <div class="eyebrow">${g.type}</div>
          <div class="game-name">${g.name}</div>
          <div class="muted small">${g.desc}</div>
        </div>
      </a>
    </article>`;
  }).join('');
}
function auth() {
  const form = document.getElementById('authForm'); if (!form) return;
  const loginBtn = document.getElementById('loginMode'), signupBtn = document.getElementById('signupMode');
  const title = document.getElementById('authTitle'), action = document.getElementById('authAction');
  let mode = 'login';
  function setMode(m) {
    mode = m; loginBtn.classList.toggle('active', m === 'login'); signupBtn.classList.toggle('active', m === 'signup');
    title.textContent = m === 'login' ? 'Welcome back' : 'Create your account';
    action.textContent = m === 'login' ? 'Login' : 'Sign up';
    document.getElementById('nameGroup').style.display = m === 'signup' ? 'block' : 'none';
  }
  loginBtn?.addEventListener('click', () => setMode('login'));
  signupBtn?.addEventListener('click', () => setMode('signup'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const nameField = document.getElementById('name');
    const name = nameField ? nameField.value.trim() || email.split('@')[0] : email.split('@')[0];
    if (mode === 'login' && email === 'admin@local' && password === 'admin') {
      setUser({ name: 'Admin', email, coins: 0, rank: 'Admin', wins: 0, matches: 0, isAdmin: true });
      registerUser(getUser());
      toast('Admin logged in successfully');
      setTimeout(() => location.href = 'admin.html', 500);
      return;
    }
    // if a user already exists in localStorage and matches this email, keep it (don't overwrite coins)
    const existing = getUser();
    if (existing && existing.email === email) {
      setUser(existing);
    } else {
      // give a 1000 coins starter grant for new accounts
      setUser({ name, email, coins: 1000, rank: 'Silver II', wins: 12, matches: 38 });
    }
    registerUser(getUser());
    toast(mode === 'login' ? 'Logged in successfully' : 'Account created — welcome to Vanside');
    setTimeout(() => location.href = 'index.html', 500);
  });
}
function buyCoins(amount, price) {
  const u = getUser();
  if (!u) {
    toast('Please sign in to buy coins');
    setTimeout(() => { location.href = 'login.html'; }, 400);
    return;
  }
  u.coins = (u.coins || 0) + amount; setUser(u); updateCoins(); toast(`${amount} coins added for ₹${price} (demo)`);
}
function initCoinButtons() {
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyCoins(+b.dataset.buy, +b.dataset.price)));
}
function profile() {
  const u = getUser() || { name: 'Guest Player', email: 'Sign in to save your profile', coins: 0, rank: 'Silver II', wins: 12, matches: 38 };
  document.querySelectorAll('[data-name]').forEach(e => e.textContent = u.name);
  document.querySelectorAll('[data-email]').forEach(e => e.textContent = u.email);
  document.querySelectorAll('[data-rank]').forEach(e => e.textContent = u.rank);
  document.querySelectorAll('[data-wins]').forEach(e => e.textContent = u.wins);
  document.querySelectorAll('[data-matches]').forEach(e => e.textContent = u.matches);
}

function initHostMatches() {
  const hostForm = document.getElementById('hostMatchForm');
  const resultForm = document.getElementById('resultForm');
  const matchesEl = document.getElementById('hostedMatches');
  if (!hostForm && !resultForm && !matchesEl) return;
  const getMatches = () => JSON.parse(localStorage.getItem('vanside-hostmatches') || '[]');
  const saveMatches = matches => localStorage.setItem('vanside-hostmatches', JSON.stringify(matches));
  function render() {
    if (!matchesEl) return;
    const matches = getMatches();
    matchesEl.innerHTML = matches.length ? matches.map(match => `<div class="list-row"><div class="avatar">${match.game[0]}</div><div><strong>${match.title}</strong><div class="muted small">${match.game} • ${match.mode} • ${match.joined}/${match.slots} players</div><div class="muted small">ID: ${match.id}</div></div><button class="btn btn-primary small join-match" data-id="${match.id}">Join</button></div>`).join('') : '<p class="muted">No matches hosted yet.</p>';
    matchesEl.querySelectorAll('.join-match').forEach(button => button.onclick = () => { const match = getMatches().find(item => item.id === button.dataset.id); if (!match) return; match.joined = Math.min(match.slots, match.joined + 1); saveMatches(getMatches().map(item => item.id === match.id ? match : item)); showRoom(match); render(); });
  }
  function showRoom(match) { let room = document.getElementById('matchRoom'); if (!room) { room = document.createElement('div'); room.id = 'matchRoom'; room.className = 'card mt'; matchesEl.parentElement.prepend(room); } room.innerHTML = `<h3>${match.title}</h3><p class="muted">Use these credentials in the game client.</p><div class="room-code"><strong>Room code</strong><span>${match.roomCode}</span></div><div class="room-code"><strong>Password</strong><span>${match.roomPassword || 'None'}</span></div>`; }
  hostForm?.addEventListener('submit', event => { event.preventDefault(); if (!getUser()) return location.href = 'login.html'; const data = Object.fromEntries(new FormData(hostForm)); const match = { ...data, id: `match-${Date.now()}`, joined: 1, slots: Number(data.slots), host: getUser().name, createdAt: new Date().toISOString() }; saveMatches([match, ...getMatches()]); hostForm.reset(); toast('Match published'); render(); });
  resultForm?.addEventListener('submit', event => { event.preventDefault(); if (!getUser()) return location.href = 'login.html'; const report = { ...Object.fromEntries(new FormData(resultForm)), id: `report-${Date.now()}`, player: getUser().name, status: 'Pending review', createdAt: new Date().toISOString() }; const reports = JSON.parse(localStorage.getItem('vanside-reports') || '[]'); localStorage.setItem('vanside-reports', JSON.stringify([report, ...reports])); resultForm.reset(); toast('Report submitted for review'); });
  render();
}

// TOURNAMENT SYSTEM

const DEMO_TOURNAMENTS = [
  {
    id: 'demo-valorant',
    game: 'valorant',
    name: 'Vanside Community Cup',
    format: '5v5',
    date: '2026-08-30',
    time: '19:30',
    timezone: 'Asia/Kolkata',
    entryFee: 0,
    prize: 'Leaderboard Points',
    maxPlayers: 10,
    players: [],
    host: 'Vanside Arena',
    description: 'Free Valorant practice tournament.'
  },

  {
    id: 'demo-apex',
    game: 'apex',
    name: 'Vanside Apex Cup',
    format: 'Trios',
    date: '2026-08-30',
    time: '18:00',
    timezone: 'Asia/Kolkata',
    entryFee: 0,
    prize: 'Leaderboard Points',
    maxPlayers: 18,
    players: [],
    host: 'Vanside Arena',
    description: 'Free Apex practice tournament.'
  },

  {
    id: 'demo-bgmi',
    game: 'bgmi',
    name: 'Vanside BGMI Cup',
    format: 'Squad',
    date: '2026-08-30',
    time: '17:00',
    timezone: 'Asia/Kolkata',
    entryFee: 0,
    prize: 'Leaderboard Points',
    maxPlayers: 16,
    players: [],
    host: 'Vanside Arena',
    description: 'Free BGMI practice tournament.'
  },

  {
    id: 'demo-cs2',
    game: 'cs2',
    name: 'Vanside CS2 Cup',
    format: '5v5',
    date: '2026-08-30',
    time: '20:00',
    timezone: 'Asia/Kolkata',
    entryFee: 0,
    prize: 'Leaderboard Points',
    maxPlayers: 10,
    players: [],
    host: 'Vanside Arena',
    description: 'Free CS2 practice tournament.'
  },

  {
    id: 'demo-freefire',
    game: 'freefire',
    name: 'Vanside Free Fire Cup',
    format: 'Squad',
    date: '2026-08-30',
    time: '19:00',
    timezone: 'Asia/Kolkata',
    entryFee: 0,
    prize: 'Leaderboard Points',
    maxPlayers: 12,
    players: [],
    host: 'Vanside Arena',
    description: 'Free Free Fire practice tournament.'
  }
];

function getTournaments() {

  const saved = localStorage.getItem(
    'vanside-tournaments'
  );

  // First visit: create all demo tournaments
  if (!saved) {

    const firstData = [...DEMO_TOURNAMENTS];

    localStorage.setItem(
      'vanside-tournaments',
      JSON.stringify(firstData)
    );

    return firstData;
  }

  try {

    const tournaments =
      JSON.parse(saved);

    if (!Array.isArray(tournaments)) {
      throw new Error('Invalid tournament data');
    }

    // Add any missing demo tournaments
    // without deleting player-created tournaments
    const existingIds =
      new Set(
        tournaments.map(
          tournament => tournament.id
        )
      );

    const missingDemos =
      DEMO_TOURNAMENTS.filter(
        tournament =>
          !existingIds.has(tournament.id)
      );

    if (missingDemos.length > 0) {

      const merged =
        [
          ...tournaments,
          ...missingDemos
        ];

      localStorage.setItem(
        'vanside-tournaments',
        JSON.stringify(merged)
      );

      return merged;
    }

    return tournaments;

  } catch {

    const firstData =
      [...DEMO_TOURNAMENTS];

    localStorage.setItem(
      'vanside-tournaments',
      JSON.stringify(firstData)
    );

    return firstData;
  }
}


function saveTournaments(tournaments) {

  localStorage.setItem(
    'vanside-tournaments',
    JSON.stringify(tournaments)
  );

}


function getJoinedTournaments() {

  try {

    return JSON.parse(
      localStorage.getItem(
        'vanside-joined-tournaments'
      ) || '[]'
    );

  } catch {

    return [];

  }

}


function saveJoinedTournaments(list) {

  localStorage.setItem(
    'vanside-joined-tournaments',
    JSON.stringify(list)
  );

}


// ==========================================
// USER TIMEZONE
// ==========================================

function getUserTimezone() {

  return (
    Intl.DateTimeFormat()
      .resolvedOptions()
      .timeZone || 'UTC'
  );

}


// ==========================================
// TOURNAMENT TIME
// ==========================================

function formatTournamentTime(tournament) {

  if (tournament.startAt) {

    return new Intl.DateTimeFormat(
      undefined,
      {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short'
      }
    ).format(
      new Date(tournament.startAt)
    );

  }

  return `${tournament.date} ${tournament.time}`;
}

function getTournamentStatus(tournament) {

  if (!tournament.startAt) {
    return 'UPCOMING';
  }

  const start =
    new Date(tournament.startAt);

  const end =
    new Date(
      start.getTime() +
      3 * 60 * 60 * 1000
    );

  const now = new Date();

  if (now < start) {
    return 'UPCOMING';
  }

  if (now < end) {
    return 'LIVE';
  }

  return 'COMPLETED';
}


// ==========================================
// INIT GAME PAGE
// ==========================================

function initGamePage(gameKey) {

  const tournamentList =
    document.getElementById(
      'tournamentList'
    );

  if (!tournamentList) return;

  const tournaments =
    getTournaments().filter(
      tournament =>
        tournament.game === gameKey
    );

  const joined =
    getJoinedTournaments();

  // ----------------------------------------
  // NO TOURNAMENTS
  // ----------------------------------------

  if (!tournaments.length) {

    tournamentList.innerHTML = `
      <div class="card">
        <strong>No tournaments yet.</strong>

        <p class="muted small mt">
          Be the first person to host one.
        </p>
      </div>
    `;

  }

  // ----------------------------------------
  // TOURNAMENT CARDS
  // ----------------------------------------

  else {

    tournamentList.innerHTML =
      tournaments.map(tournament => {

        const isJoined =
          joined.includes(
            tournament.id
          );

        const players =
          Array.isArray(tournament.players)
            ? tournament.players
            : [];

        const full =
          players.length >=
          Number(tournament.maxPlayers);

        return `

          <div class="list-row">

            <div class="avatar">
              ${tournament.game
            .charAt(0)
            .toUpperCase()}
            </div>

            <div style="flex:1">

              <strong>
                ${escapeHTML(tournament.name)}
              </strong>

              <div class="muted small">
                📅
                ${formatTournamentTime(tournament)}
              </div>

              <div class="muted small">
                🎮 ${escapeHTML(tournament.format)}
                ·
                👥 ${players.length}/${tournament.maxPlayers}
              </div>

              <div class="muted small">

                ${Number(tournament.entryFee) > 0
            ? `🪙 ${tournament.entryFee} coins`
            : '🆓 Free'
          }

                · ${getTournamentStatus(tournament)}

              </div>

            </div>

            <button
              class="btn btn-primary"
              onclick="
                showTournamentDetails(
                  '${tournament.id}'
                )
              "
            >
              ${isJoined
            ? 'Joined'
            : full
              ? 'Full'
              : 'View'
          }
            </button>

          </div>

        `;

      }).join('');

  }

}


// ==========================================
// HOST TOURNAMENT FORM
// ==========================================

function showHostTournamentForm(gameKey) {

  const detail =
    document.getElementById(
      'tournamentDetail'
    );

  if (!detail) return;

  detail.style.display = 'block';

  detail.innerHTML = `

    <div class="section-head">

      <div>

        <div class="eyebrow">
          HOST TOURNAMENT
        </div>

        <h3>
          Create Tournament
        </h3>

      </div>

    </div>

    <div class="form-group">

      <label>Tournament Name</label>

      <input
        id="hostTournamentName"
        class="input"
        placeholder="Friday Night Cup"
      >

    </div>


    <div class="form-group">

      <label>Game</label>

      <select
        id="hostTournamentGame"
        class="input"
      >

        <option value="valorant"
          ${gameKey === 'valorant' ? 'selected' : ''}>
          VALORANT
        </option>

        <option value="freefire"
          ${gameKey === 'freefire' ? 'selected' : ''}>
          Free Fire
        </option>

        <option value="cs2"
          ${gameKey === 'cs2' ? 'selected' : ''}>
          CS2
        </option>

        <option value="bgmi"
          ${gameKey === 'bgmi' ? 'selected' : ''}>
          BGMI
        </option>

        <option value="apex"
          ${gameKey === 'apex' ? 'selected' : ''}>
          Apex Legends
        </option>

      </select>

    </div>


    <div class="form-group">

      <label>Format</label>

      <select
        id="hostTournamentFormat"
        class="input"
      >

        <option>1v1</option>
        <option>2v2</option>
        <option>3v3</option>
        <option>5v5</option>
        <option>Squad</option>
        <option>Trios</option>

      </select>

    </div>


    <div class="form-group">

      <label>Date</label>

      <input
        id="hostTournamentDate"
        class="input"
        type="date"
      >

    </div>


    <div class="form-group">

      <label>Start Time</label>

      <input
        id="hostTournamentTime"
        class="input"
        type="time"
      >

    </div>


    <div class="form-group">

      <label>Timezone</label>

      <input
        class="input"
        value="${getUserTimezone()}"
        disabled
      >

    </div>


    <div class="form-group">

      <label>Maximum Players</label>

      <input
        id="hostTournamentSlots"
        class="input"
        type="number"
        min="2"
        value="10"
      >

    </div>


    <div class="form-group">

      <label>Entry Type</label>

      <select
        id="hostTournamentFeeType"
        class="input"
      >

        <option value="free">
          Free Tournament
        </option>

        <option value="paid">
          Paid Tournament
        </option>

      </select>

    </div>


    <div
      id="paidFeeGroup"
      class="form-group"
      style="display:none"
    >

      <label>Entry Fee</label>

      <input
        id="hostTournamentFee"
        class="input"
        type="number"
        min="1"
        value="500"
      >

      <p class="muted small">
        60% goes to the host and 40% goes
        to Vanside Arena.
      </p>

    </div>


    <div class="form-group">

      <label>Prize / Reward</label>

      <input
        id="hostTournamentPrize"
        class="input"
        placeholder="Winner Prize"
      >

    </div>


    <div class="form-group">

      <label>Description</label>

      <textarea
        id="hostTournamentDescription"
        class="input"
        rows="4"
        placeholder="Tell players about your tournament..."
      ></textarea>

    </div>


    <div
      style="
        display:flex;
        gap:10px;
        margin-top:18px;
      "
    >

      <button
        class="btn btn-outline"
        onclick="
          closeTournamentDetail()
        "
      >
        Cancel
      </button>

      <button
        class="btn btn-primary"
        onclick="
          createTournament()
        "
      >
        Create Tournament
      </button>

    </div>

  `;


  document
    .getElementById(
      'hostTournamentFeeType'
    )
    .addEventListener(
      'change',
      function () {

        document.getElementById(
          'paidFeeGroup'
        ).style.display =
          this.value === 'paid'
            ? 'block'
            : 'none';

      }
    );

}


// ==========================================
// CREATE TOURNAMENT
// ==========================================

function createTournament() {

  const user = getUser();

  if (!user) {

    location.href =
      'login.html';

    return;

  }


  const name =
    document.getElementById(
      'hostTournamentName'
    ).value.trim();

  const game =
    document.getElementById(
      'hostTournamentGame'
    ).value;

  const format =
    document.getElementById(
      'hostTournamentFormat'
    ).value;

  const date =
    document.getElementById(
      'hostTournamentDate'
    ).value;

  const time =
    document.getElementById(
      'hostTournamentTime'
    ).value;

  const slots =
    Number(
      document.getElementById(
        'hostTournamentSlots'
      ).value
    );

  const feeType =
    document.getElementById(
      'hostTournamentFeeType'
    ).value;

  const fee =
    feeType === 'paid'
      ? Number(
        document.getElementById(
          'hostTournamentFee'
        ).value
      )
      : 0;

  const prize =
    document.getElementById(
      'hostTournamentPrize'
    ).value.trim();

  const description =
    document.getElementById(
      'hostTournamentDescription'
    ).value.trim();


  if (!name) {

    toast(
      'Enter a tournament name.'
    );

    return;

  }


  if (!date || !time) {

    toast(
      'Choose a date and time.'
    );

    return;

  }


  if (slots < 2) {

    toast(
      'Players must be at least 2.'
    );

    return;

  }


  if (feeType === 'paid' && fee <= 0) {

    toast(
      'Enter a valid entry fee.'
    );

    return;

  }


  // Browser converts the host's local
  // date/time into a real UTC timestamp.
  const startAt =
    new Date(
      `${date}T${time}:00`
    ).toISOString();


  const tournament = {

    id:
      `tournament-${Date.now()}`,

    game,

    name,

    format,

    date,

    time,

    timezone:
      getUserTimezone(),

    startAt,

    entryFee:
      fee,

    prize:
      prize ||
      (
        fee > 0
          ? 'Winner Prize'
          : 'Leaderboard Points'
      ),

    maxPlayers:
      slots,

    players: [],

    host:
      user.name ||
      'Player',

    description:
      description ||
      'Community tournament hosted on Vanside Arena.'

  };


  const tournaments =
    getTournaments();

  tournaments.unshift(
    tournament
  );

  saveTournaments(
    tournaments
  );


  closeTournamentDetail();

  toast(
    'Tournament created!'
  );


  // Show the game where the tournament
  // was created.
  initGamePage(game);

}


// ==========================================
// SHOW TOURNAMENT DETAILS
// ==========================================

function showTournamentDetails(id) {

  const tournament =
    getTournaments().find(
      item => item.id === id
    );

  if (!tournament) return;


  const detail =
    document.getElementById(
      'tournamentDetail'
    );

  if (!detail) return;


  const players =
    Array.isArray(tournament.players)
      ? tournament.players
      : [];


  const joined =
    getJoinedTournaments()
      .includes(
        tournament.id
      );


  const full =
    players.length >=
    Number(tournament.maxPlayers);


  detail.style.display =
    'block';


  detail.innerHTML = `

    <div class="section-head">

      <div>

        <div class="eyebrow">
          ${escapeHTML(
    tournament.game.toUpperCase()
  )}
        </div>

        <h3>
          ${escapeHTML(
    tournament.name
  )}
        </h3>

      </div>

      <span class="badge">
        ${getTournamentStatus(tournament)}
      </span>

    </div>


    <p class="muted">
      ${escapeHTML(
    tournament.description
  )}
    </p>


    <div class="card mt">

      <div>
        📅
        <strong>
          ${formatTournamentTime(tournament)}
        </strong>
      </div>

      <div class="muted small mt">
        Timezone:
        ${escapeHTML(
    tournament.timezone || 'UTC'
  )}
      </div>

      <div class="mt">
        🎮 Format:
        <strong>
          ${escapeHTML(
    tournament.format
  )}
        </strong>
      </div>

      <div class="mt">
        👥 Players:
        <strong>
          ${players.length}/${tournament.maxPlayers}
        </strong>
      </div>

      <div class="mt">
        👤 Host:
        <strong>
          ${escapeHTML(
    tournament.host
  )}
        </strong>
      </div>

      <div class="mt">
        🏆 Prize:
        <strong>
          ${escapeHTML(
    tournament.prize
  )}
        </strong>
      </div>

      <div class="mt">

        ${Number(tournament.entryFee) > 0

      ? `
              🪙 Entry:
              <strong>
                ${tournament.entryFee} coins
              </strong>

              <div class="muted small mt">
                Host receives 60%.
                Vanside Arena keeps 40%.
              </div>
            `

      : `
              🆓
              <strong>
                Free Entry
              </strong>

              <div class="muted small mt">
                Free tournaments are for
                practice and leaderboard points.
              </div>
            `
    }

      </div>

    </div>


    <div
      style="
        display:flex;
        gap:10px;
        margin-top:18px;
      "
    >

      <button
        class="btn btn-outline"
        onclick="
          closeTournamentDetail()
        "
      >
        Close
      </button>


      ${joined

      ? `
            <button
              class="btn btn-primary"
              disabled
            >
              ✓ Joined
            </button>
          `

      : full

        ? `
            <button
              class="btn btn-primary"
              disabled
            >
              Tournament Full
            </button>
          `

        : `
           <button
    type="button"
    class="btn btn-primary"
    id="joinTournamentBtn"
>
    ${Number(tournament.entryFee) > 0
        ? `Join for ${tournament.entryFee} Coins`
        : 'Join Free Tournament'}
</button>
          `
    }

    </div>

  `;

  const joinButton = document.getElementById('joinTournamentBtn');

  if (joinButton) {
    joinButton.addEventListener('click', () => {
      confirmTournamentJoin(tournament.id);
    });
  }

}


// ==========================================
// JOIN TOURNAMENT
// ==========================================

function confirmTournamentJoin(id) {

  const user =
    getUser();

  if (!user) {

    location.href =
      'login.html';

    return;

  }


  const tournaments =
    getTournaments();

  const tournament =
    tournaments.find(
      item => item.id === id
    );

  if (!tournament) return;


  const fee =
    Number(
      tournament.entryFee || 0
    );


  const balance =
    Number(
      user.coins || 0
    );


  if (fee > balance) {

    toast(
      `You need ${fee} coins. You have ${balance}.`
    );

    return;

  }


  const question =
    fee > 0

      ? `Join ${tournament.name}?\n\n` +
      `Entry fee: ${fee} coins\n` +
      `Your balance: ${balance} coins`

      : `Join ${tournament.name}?\n\n` +
      `This is a FREE tournament for leaderboard points.`;


  showConfirm(
    question,
    () => {

      const current =
        getTournaments().find(
          item => item.id === id
        );

      if (!current) return;


      const players =
        Array.isArray(current.players)
          ? current.players
          : [];


      if (
        players.length >=
        Number(current.maxPlayers)
      ) {

        toast(
          'Tournament is full.'
        );

        return;

      }


      const playerName =
        user.name ||
        'Player';


      if (
        players.includes(
          playerName
        )
      ) {

        toast(
          'You already joined.'
        );

        return;

      }


      // Deduct demo coins for paid entry.
      user.coins =
        balance - fee;

      setUser(user);

      updateCoins();


      players.push(
        playerName
      );


      current.players =
        players;


      saveTournaments(
        tournaments
      );


      const joined =
        getJoinedTournaments();


      if (!joined.includes(id)) {

        joined.push(id);

        saveJoinedTournaments(
          joined
        );

      }


      closeTournamentDetail();

      toast(
        fee > 0
          ? `Joined for ${fee} coins!`
          : 'Joined tournament!'
      );


      initGamePage(
        current.game
      );

    }
  );

}


// ==========================================
// CONFIRM / CANCEL MODAL
// ==========================================

function showConfirm(message, onConfirm) {

  const modal =
    document.getElementById(
      'confirmModal'
    );

  if (!modal) {

    if (
      window.confirm(message)
    ) {
      onConfirm();
    }

    return;

  }


  modal.style.display =
    'flex';


  modal.innerHTML = `

    <div class="modal-card">

      <h3>
        Confirm Entry
      </h3>

      <p class="muted">
        ${escapeHTML(message).replace(
    /\n/g,
    '<br>'
  )}
      </p>

      <div
        style="
          display:flex;
          gap:10px;
          margin-top:18px;
        "
      >

        <button
          class="btn btn-outline"
          onclick="
            closeConfirm()
          "
        >
          Cancel
        </button>

        <button
          class="btn btn-primary"
          id="confirmJoinBtn"
        >
          Confirm
        </button>

      </div>

    </div>

  `;


  document
    .getElementById(
      'confirmJoinBtn'
    )
    .onclick = () => {

      closeConfirm();

      onConfirm();

    };

}


function closeConfirm() {

  const modal =
    document.getElementById(
      'confirmModal'
    );

  if (modal) {

    modal.style.display =
      'none';

    modal.innerHTML = '';

  }

}


function closeTournamentDetail() {

  const detail =
    document.getElementById(
      'tournamentDetail'
    );

  if (detail) {

    detail.style.display =
      'none';

    detail.innerHTML = '';

  }

}
function escapeHTML(value) {

  return String(value ?? '')
    .replace(
      /&/g,
      '&amp;'
    )
    .replace(
      /</g,
      '&lt;'
    )
    .replace(
      />/g,
      '&gt;'
    )
    .replace(
      /"/g,
      '&quot;'
    )
    .replace(
      /'/g,
      '&#039;'
    );

}
function updateAuthBoxVisibility() {
  const u = getUser();
  document.querySelectorAll('.auth-box').forEach(el => {
    el.style.display = u ? 'none' : '';
  });
}
document.addEventListener('DOMContentLoaded', () => {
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
});

// Banner carousel: render slides from `games` and enable navigation + autoplay
function initBanner() {
  const banner = document.getElementById('gameBanner'); if (!banner) return;
  const pageMap = {
    'Valorant': 'valorant.html',
    'Free Fire': 'freefire.html',
    'CS2': 'cs2.html',
    'BGMI': 'bgmi.html',
    'Apex': 'apex.html'
  };

  const track = document.createElement('div'); track.className = 'carousel-track';
  banner.appendChild(track);

  games.forEach(g => {
    const slide = document.createElement('article'); slide.className = 'carousel-slide';
    const art = document.createElement('div'); art.className = 'slide-art';
    // use a subtle gradient + text overlay as a sample image
    art.classList.add(g.cls);
    const body = document.createElement('div'); body.className = 'slide-body';
    body.innerHTML = `<div class="eyebrow">${g.type}</div><h3>${g.name}</h3><p class="muted">${g.desc}</p><div class="slide-cta"><a class="btn btn-primary" href="${pageMap[g.name] || '#'}">Open</a></div>`;
    slide.appendChild(art); slide.appendChild(body);
    track.appendChild(slide);
  });

  let index = 0; const slides = track.children;
  function show(i) {
    index = (i + slides.length) % slides.length;
    const offset = -index * slides[0].getBoundingClientRect().width;
    track.style.transform = `translateX(${offset}px)`;
  }

  const prevBtn = document.querySelector('.banner-carousel .carousel-btn.prev');
  const nextBtn = document.querySelector('.banner-carousel .carousel-btn.next');
  prevBtn?.addEventListener('click', () => { show(index - 1); resetAuto(); });
  nextBtn?.addEventListener('click', () => { show(index + 1); resetAuto(); });

  // autoplay
  let timer = setInterval(() => show(index + 1), 4500);
  function resetAuto() { clearInterval(timer); timer = setInterval(() => show(index + 1), 4500); }

  // initial layout after images load
  window.addEventListener('resize', () => show(index));
  setTimeout(() => show(0), 50);
}
