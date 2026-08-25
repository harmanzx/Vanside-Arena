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
