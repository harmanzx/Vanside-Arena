// Vanside Arena — leaderboard data/UI
// Demo data only. Replace with backend data when the real API exists.

const VANSIDE_LEADERBOARDS = {
  valorant: [
    ['RexNova','Radiant',31,38,9840], ['NexV','Immortal III',29,37,9420],
    ['Vanta','Ascendant III',27,36,8760], ['Kairo','Immortal I',25,35,8420],
    ['ZayR','Ascendant II',24,34,8110]
  ],
  freefire: [
    ['ZayR','Master',34,41,9410], ['RexNova','Heroic',31,39,9020],
    ['NovaX','Grandmaster',29,38,8760], ['Kairo','Master',27,37,8310],
    ['Vanta','Heroic',25,36,7980]
  ],
  cs2: [
    ['NexV','Global Elite',30,36,9650], ['RexNova','Supreme',28,35,9180],
    ['Kairo','Faceit 10',27,34,8840], ['Vanta','Faceit 9',25,33,8420],
    ['NovaX','Faceit 9',23,32,8010]
  ],
  bgmi: [
    ['Kairo','Conqueror',33,40,9620], ['RexNova','Ace Master',30,38,9250],
    ['ZayR','Conqueror',28,37,8890], ['Vanta','Ace Dominator',26,35,8460],
    ['NexV','Ace Master',24,34,8110]
  ],
  apex: [
    ['Vanta','Master',32,39,9510], ['NexV','Predator',30,37,9260],
    ['RexNova','Master',28,36,8910], ['NovaX','Diamond I',26,35,8470],
    ['Kairo','Diamond II',24,34,8030]
  ]
};

const VANSIDE_GAME_NAMES = {
  valorant: 'Valorant',
  freefire: 'Free Fire',
  cs2: 'CS2',
  bgmi: 'BGMI',
  apex: 'Apex'
};

function leaderboardInitials(name) {
  return name.split(/\s+/).map(x => x[0]).join('').slice(0,2).toUpperCase();
}

function getLeaderboardRows(game) {
  if (game === 'all') {
    return Object.entries(VANSIDE_LEADERBOARDS)
      .flatMap(([key, rows]) => rows.map(row => ({ key, row })))
      .sort((a,b) => b.row[4] - a.row[4])
      .slice(0, 25);
  }
  return (VANSIDE_LEADERBOARDS[game] || []).map(row => ({ key: game, row }));
}

function renderVansideLeaderboard(game = 'all') {
  const list = document.getElementById('leaderboardList');
  if (!list) return;

  const rows = getLeaderboardRows(game);

  list.innerHTML = rows.map((item, index) => {
    const [name, tier, wins, matches, points] = item.row;
    const rate = Math.round((wins / matches) * 100);
    const rank = String(index + 1).padStart(2, '0');

    return `
      <div class="leaderboard-row">
        <div class="rank">${rank}</div>
        <div class="leaderboard-player">
          <div class="avatar">${leaderboardInitials(name)}</div>
          <div>
            <div class="user-name">${name}</div>
            <div class="muted small">${tier} · ${VANSIDE_GAME_NAMES[item.key]}</div>
          </div>
        </div>
        <div class="leaderboard-number">${wins}</div>
        <div class="leaderboard-number">${matches}</div>
        <div class="leaderboard-number">${rate}%</div>
        <div class="score">${points.toLocaleString()}</div>
      </div>
    `;
  }).join('');

  const topPoints = rows.length ? rows[0].row[4] : 0;
  const gameName = game === 'all' ? 'All Games' : VANSIDE_GAME_NAMES[game];

  const summaryGame = document.getElementById('summaryGame');
  const summaryPoints = document.getElementById('summaryPoints');
  const summaryPlayers = document.getElementById('summaryPlayers');

  if (summaryGame) summaryGame.textContent = gameName;
  if (summaryPoints) summaryPoints.textContent = topPoints.toLocaleString();
  if (summaryPlayers) summaryPlayers.textContent = rows.length;

  const rank = game === 'all' ? 248 : (Math.floor(Math.random() * 80) + 12);
  const yourRank = document.getElementById('yourRank');
  const yourRankText = document.getElementById('yourRankText');
  const progress = document.getElementById('yourProgress');

  if (yourRank) yourRank.textContent = `#${rank}`;
  if (yourRankText) {
    yourRankText.textContent = rank <= 200
      ? 'You are inside the top 200.'
      : 'Keep playing to enter the top 200.';
  }
  if (progress) progress.style.width = `${Math.max(12, Math.min(96, 100 - (rank / 3)))}%`;
}

function setLeaderboardGame(game) {
  const select = document.getElementById('leaderboardGame');
  if (select) select.value = game;

  document.querySelectorAll('.leaderboard-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.game === game);
  });

  renderVansideLeaderboard(game);
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('leaderboardList')) return;

  const select = document.getElementById('leaderboardGame');
  select?.addEventListener('change', e => setLeaderboardGame(e.target.value));

  document.querySelectorAll('.leaderboard-tab').forEach(tab => {
    tab.addEventListener('click', () => setLeaderboardGame(tab.dataset.game));
  });

  setLeaderboardGame('all');
});
