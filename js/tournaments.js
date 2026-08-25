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
