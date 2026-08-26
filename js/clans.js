// Vanside Arena — Clan + Clan War demo system
// Uses localStorage so the demo behaves like a small real application.

const CLAN_KEY = 'vanside-clans';
const WAR_KEY = 'vanside-clan-wars';
const MY_CLAN_KEY = 'vanside-my-clan';

const DEMO_CLANS = [
  {id:'clan-raven',name:'RavenX',tag:'RVX',game:'valorant',leader:'RexNova',members:5,maxMembers:5,wins:42,losses:9,points:4820,status:'Recruiting'},
  {id:'clan-titans',name:'TitanCore',tag:'TTC',game:'bgmi',leader:'Kairo',members:12,maxMembers:16,wins:58,losses:14,points:5310,status:'Recruiting'},
  {id:'clan-phantom',name:'Phantom Unit',tag:'PHU',game:'freefire',leader:'ZayR',members:9,maxMembers:12,wins:51,losses:18,points:4470,status:'Recruiting'},
  {id:'clan-vortex',name:'Vortex Five',tag:'VTX',game:'cs2',leader:'NexV',members:5,maxMembers:5,wins:37,losses:11,points:4260,status:'Full'},
  {id:'clan-legends',name:'Apex Legends',tag:'APX',game:'apex',leader:'Vanta',members:8,maxMembers:12,wins:44,losses:16,points:4580,status:'Recruiting'}
];

const DEMO_WARS = [
  {id:'war-valorant-1',clanA:'RavenX',clanB:'Vortex Five',game:'valorant',format:'5v5',date:'2026-08-29',time:'20:00',entryFee:0,reward:'500 Clan Points',status:'Open'},
  {id:'war-bgmi-1',clanA:'TitanCore',clanB:'Phantom Unit',game:'bgmi',format:'Squad',date:'2026-08-30',time:'18:00',entryFee:10,reward:'1,000 Clan Points',status:'Open'},
  {id:'war-cs2-1',clanA:'Vortex Five',clanB:'RavenX',game:'cs2',format:'5v5',date:'2026-08-31',time:'21:00',entryFee:0,reward:'750 Clan Points',status:'Open'},
  {id:'war-apex-1',clanA:'Apex Legends',clanB:'TitanCore',game:'apex',format:'Trios',date:'2026-09-01',time:'19:30',entryFee:5,reward:'900 Clan Points',status:'Open'}
];

const GAME_NAMES = {
  valorant:'Valorant', freefire:'Free Fire', cs2:'CS2', bgmi:'BGMI', apex:'Apex'
};

function clanUser() {
  try { return JSON.parse(localStorage.getItem('vansideUser') || 'null'); }
  catch { return null; }
}

function getClans() {
  const saved = localStorage.getItem(CLAN_KEY);
  if (!saved) {
    localStorage.setItem(CLAN_KEY, JSON.stringify(DEMO_CLANS));
    return [...DEMO_CLANS];
  }
  try { return JSON.parse(saved); } catch { return [...DEMO_CLANS]; }
}

function saveClans(data) {
  localStorage.setItem(CLAN_KEY, JSON.stringify(data));
}

function getWars() {
  const saved = localStorage.getItem(WAR_KEY);
  if (!saved) {
    localStorage.setItem(WAR_KEY, JSON.stringify(DEMO_WARS));
    return [...DEMO_WARS];
  }
  try { return JSON.parse(saved); } catch { return [...DEMO_WARS]; }
}

function saveWars(data) {
  localStorage.setItem(WAR_KEY, JSON.stringify(data));
}

function gameName(key) {
  return GAME_NAMES[key] || key;
}

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'
  }[ch]));
}

function clanToast(message) {
  if (typeof toast === 'function') toast(message);
  else {
    const el = document.querySelector('.toast');
    if (el) { el.textContent = message; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2200); }
  }
}

function renderClans(filter='all') {
  const grid = document.getElementById('clanGrid');
  if (!grid) return;

  const clans = getClans().filter(c => filter === 'all' || c.game === filter);

  grid.innerHTML = clans.map(c => `
    <article class="clan-card">
      <div class="clan-card-top">
        <div class="clan-logo">${safeText(c.tag.slice(0,3))}</div>
        <span class="badge">${safeText(c.status)}</span>
      </div>
      <div class="eyebrow">${safeText(gameName(c.game))}</div>
      <h3>${safeText(c.name)}</h3>
      <p class="muted">Leader: ${safeText(c.leader)}</p>
      <div class="clan-stats">
        <div><strong>${c.members}/${c.maxMembers}</strong><span>Members</span></div>
        <div><strong>${c.wins}</strong><span>Wins</span></div>
        <div><strong>${c.points.toLocaleString()}</strong><span>Points</span></div>
      </div>
      <button class="btn btn-outline clan-join" data-id="${safeText(c.id)}">
        ${c.members >= c.maxMembers ? 'Full' : 'Join Clan'}
      </button>
    </article>
  `).join('') || '<div class="card"><p class="muted">No clans found for this game.</p></div>';

  grid.querySelectorAll('.clan-join').forEach(btn => {
    btn.addEventListener('click', () => joinClan(btn.dataset.id));
  });
}

function joinClan(id) {
  const clans = getClans();
  const clan = clans.find(c => c.id === id);
  if (!clan) return;

  if (clan.members >= clan.maxMembers) {
    clanToast('That clan is full.');
    return;
  }

  const user = clanUser();
  if (!user) {
    clanToast('Please sign in before joining a clan.');
    setTimeout(() => location.href = 'login.html', 400);
    return;
  }

  const current = localStorage.getItem(MY_CLAN_KEY);
  if (current && current !== id) {
    clanToast('You are already in a clan.');
    return;
  }

  if (current === id) {
    clanToast('You are already a member of this clan.');
    return;
  }

  clan.members += 1;
  saveClans(clans);
  localStorage.setItem(MY_CLAN_KEY, id);
  clanToast(`Joined ${clan.name}!`);
  renderClans(document.getElementById('clanGameFilter')?.value || 'all');
  renderMyClan();
}

function openClanModal() {
  const modal = document.getElementById('clanModal');
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-backdrop">
      <div class="card clan-modal">
        <button class="modal-close" id="closeClanModal">✕</button>
        <div class="eyebrow">NEW CLAN</div>
        <h3>Create your clan</h3>
        <div class="form-group">
          <label>Clan Name</label>
          <input id="newClanName" class="input" placeholder="Night Raiders">
        </div>
        <div class="form-group">
          <label>Clan Tag</label>
          <input id="newClanTag" class="input" maxlength="4" placeholder="NTR">
        </div>
        <div class="form-group">
          <label>Game</label>
          <select id="newClanGame" class="input">
            <option value="valorant">Valorant</option>
            <option value="freefire">Free Fire</option>
            <option value="cs2">CS2</option>
            <option value="bgmi">BGMI</option>
            <option value="apex">Apex</option>
          </select>
        </div>
        <div class="form-group">
          <label>Maximum Members</label>
          <select id="newClanSize" class="input">
            <option value="5">5</option>
            <option value="10" selected>10</option>
            <option value="16">16</option>
            <option value="20">20</option>
          </select>
        </div>
        <div class="clan-modal-actions">
          <button class="btn btn-outline" id="cancelClan">Cancel</button>
          <button class="btn btn-primary" id="saveClan">Create Clan</button>
        </div>
      </div>
    </div>
  `;

  modal.setAttribute('aria-hidden','false');

  const close = () => { modal.innerHTML=''; modal.setAttribute('aria-hidden','true'); };
  document.getElementById('closeClanModal')?.addEventListener('click', close);
  document.getElementById('cancelClan')?.addEventListener('click', close);

  document.getElementById('saveClan')?.addEventListener('click', () => {
    const user = clanUser();
    if (!user) {
      clanToast('Please sign in to create a clan.');
      return;
    }

    const name = document.getElementById('newClanName').value.trim();
    const tag = document.getElementById('newClanTag').value.trim().toUpperCase();
    const game = document.getElementById('newClanGame').value;
    const maxMembers = Number(document.getElementById('newClanSize').value);

    if (!name || tag.length < 2) {
      clanToast('Enter a clan name and a 2–4 character tag.');
      return;
    }

    const clans = getClans();
    const clan = {
      id:`clan-${Date.now()}`,
      name, tag, game,
      leader:user.name || 'Player',
      members:1, maxMembers,
      wins:0, losses:0, points:0,
      status:'Recruiting'
    };

    clans.unshift(clan);
    saveClans(clans);
    localStorage.setItem(MY_CLAN_KEY, clan.id);
    close();
    clanToast(`${name} created!`);
    renderClans(document.getElementById('clanGameFilter')?.value || 'all');
    renderMyClan();
  });
}

function renderWars() {
  const list = document.getElementById('warList');
  if (!list) return;

  list.innerHTML = getWars().map(w => `
    <article class="clan-war-card">
      <div class="clan-war-game">
        <div class="eyebrow">${safeText(gameName(w.game))}</div>
        <span class="badge">${safeText(w.status)}</span>
      </div>
      <div class="clan-war-vs">
        <strong>${safeText(w.clanA)}</strong>
        <span>VS</span>
        <strong>${safeText(w.clanB)}</strong>
      </div>
      <div class="muted small">📅 ${safeText(w.date)} · ${safeText(w.time)}</div>
      <div class="muted small">🎮 ${safeText(w.format)} · ${w.entryFee ? `🪙 ${w.entryFee} coins` : '🆓 Free'}</div>
      <div class="muted small">🏆 ${safeText(w.reward)}</div>
      <button class="btn btn-primary war-join" data-id="${safeText(w.id)}">View / Join</button>
    </article>
  `).join('');
  list.querySelectorAll('.war-join').forEach(btn => btn.addEventListener('click',()=>showWar(btn.dataset.id)));
}

function showWar(id) {
  const war = getWars().find(w=>w.id===id);
  const detail = document.getElementById('warDetail');
  if (!war || !detail) return;

  detail.style.display = 'block';
  detail.innerHTML = `
    <div class="section-head">
      <div>
        <div class="eyebrow">${safeText(gameName(war.game))} · CLAN WAR</div>
        <h3>${safeText(war.clanA)} <span class="muted">VS</span> ${safeText(war.clanB)}</h3>
      </div>
      <button class="btn btn-outline" id="closeWarDetail">Close</button>
    </div>
    <p class="muted">📅 ${safeText(war.date)} at ${safeText(war.time)} · ${safeText(war.format)}</p>
    <p>Reward: <strong>${safeText(war.reward)}</strong></p>
    <p>${war.entryFee ? `Entry: 🪙 ${war.entryFee} coins` : 'Entry: 🆓 Free'}</p>
    <button class="btn btn-primary" id="confirmWarJoin">Join Clan War</button>
  `;

  document.getElementById('closeWarDetail')?.addEventListener('click',()=>{
    detail.style.display='none'; detail.innerHTML='';
  });

  document.getElementById('confirmWarJoin')?.addEventListener('click',()=>{
    const user = clanUser();
    if (!user) {
      clanToast('Please sign in before joining a Clan War.');
      return;
    }

    const myClanId = localStorage.getItem(MY_CLAN_KEY);
    if (!myClanId) {
      clanToast('Join or create a clan first.');
      return;
    }

    const myClan = getClans().find(c=>c.id===myClanId);
    if (!myClan) {
      clanToast('Your clan could not be found.');
      return;
    }

    if (myClan.game !== war.game) {
      clanToast(`Your clan plays ${gameName(myClan.game)}.`);
      return;
    }

    clanToast(`${myClan.name} entered the Clan War!`);
  });
}

function openWarHost() {
  const detail = document.getElementById('warDetail');
  if (!detail) return;

  detail.style.display='block';
  detail.innerHTML=`
    <div class="section-head">
      <div>
        <div class="eyebrow">HOST CLAN WAR</div>
        <h3>Create Clan War</h3>
      </div>
      <button class="btn btn-outline" id="closeHostWar">Close</button>
    </div>

    <div class="form-group"><label>Game</label>
      <select id="warGame" class="input">
        <option value="valorant">Valorant</option><option value="freefire">Free Fire</option>
        <option value="cs2">CS2</option><option value="bgmi">BGMI</option><option value="apex">Apex</option>
      </select>
    </div>

    <div class="form-group"><label>Opponent Clan</label>
      <input id="warOpponent" class="input" placeholder="Opponent clan name">
    </div>

    <div class="form-group"><label>Format</label>
      <select id="warFormat" class="input"><option>1v1</option><option>3v3</option><option>5v5</option><option>Squad</option><option>Trios</option></select>
    </div>

    <div class="form-group"><label>Date</label><input id="warDate" class="input" type="date"></div>
    <div class="form-group"><label>Time</label><input id="warTime" class="input" type="time"></div>

    <div class="form-group"><label>Entry Fee (Coins)</label>
      <input id="warFee" class="input" type="number" min="0" value="0">
    </div>

    <div class="form-group"><label>Reward</label>
      <input id="warReward" class="input" placeholder="1,000 Clan Points">
    </div>

    <button class="btn btn-primary" id="saveWar">Create Clan War</button>
  `;

  document.getElementById('closeHostWar')?.addEventListener('click',()=>{
    detail.style.display='none'; detail.innerHTML='';
  });

  document.getElementById('saveWar')?.addEventListener('click',()=>{
    const myClanId = localStorage.getItem(MY_CLAN_KEY);
    const myClan = getClans().find(c=>c.id===myClanId);
    if (!myClan) { clanToast('Create or join a clan first.'); return; }

    const game = document.getElementById('warGame').value;
    if (myClan.game !== game) { clanToast(`Your clan plays ${gameName(myClan.game)}.`); return; }

    const opponent = document.getElementById('warOpponent').value.trim();
    const date = document.getElementById('warDate').value;
    const time = document.getElementById('warTime').value;
    if (!opponent || !date || !time) { clanToast('Fill in opponent, date and time.'); return; }

    const wars = getWars();
    wars.unshift({
      id:`war-${Date.now()}`,
      clanA:myClan.name,
      clanB:opponent,
      game,
      format:document.getElementById('warFormat').value,
      date,time,
      entryFee:Number(document.getElementById('warFee').value)||0,
      reward:document.getElementById('warReward').value.trim() || '500 Clan Points',
      status:'Open'
    });
    saveWars(wars);
    detail.style.display='none'; detail.innerHTML='';
    clanToast('Clan War created!');
    renderWars();
  });
}

function renderMyClan() {
  const panel=document.getElementById('myClanPanel');
  if (!panel) return;

  const id=localStorage.getItem(MY_CLAN_KEY);
  const clan=getClans().find(c=>c.id===id);

  if (!clan) {
    panel.innerHTML=`<div class="card"><div class="eyebrow">MY CLAN</div><h2>No clan yet.</h2><p class="muted">Create a clan or join one from the Clan Directory.</p><button class="btn btn-primary" id="myClanCreate">Create Clan</button></div>`;
    document.getElementById('myClanCreate')?.addEventListener('click',openClanModal);
    return;
  }

  panel.innerHTML=`
    <div class="card">
      <div class="clan-profile-head">
        <div class="clan-logo large">${safeText(clan.tag)}</div>
        <div><div class="eyebrow">${safeText(gameName(clan.game))}</div><h2>${safeText(clan.name)}</h2><p class="muted">Leader: ${safeText(clan.leader)}</p></div>
      </div>
      <div class="clan-stats clan-stats-large">
        <div><strong>${clan.members}/${clan.maxMembers}</strong><span>Members</span></div>
        <div><strong>${clan.wins}</strong><span>Wins</span></div>
        <div><strong>${clan.losses}</strong><span>Losses</span></div>
        <div><strong>${clan.points.toLocaleString()}</strong><span>Clan Points</span></div>
      </div>
    </div>
  `;
}

function showClanSection(section) {
  document.getElementById('clansSection').style.display = section==='clans' ? '' : 'none';
  document.getElementById('warsSection').style.display = section==='wars' ? '' : 'none';
  document.getElementById('myClanSection').style.display = section==='my-clan' ? '' : 'none';
  document.querySelectorAll('.clan-tab').forEach(t=>t.classList.toggle('active',t.dataset.section===section));
  if(section==='wars') renderWars();
  if(section==='my-clan') renderMyClan();
}

document.addEventListener('DOMContentLoaded',()=>{
  if(!document.getElementById('clanGrid')) return;

  document.getElementById('createClanBtn')?.addEventListener('click',openClanModal);
  document.getElementById('hostWarBtn')?.addEventListener('click',openWarHost);
  document.getElementById('clanGameFilter')?.addEventListener('change',e=>renderClans(e.target.value));

  document.querySelectorAll('.clan-tab').forEach(tab=>{
    tab.addEventListener('click',()=>showClanSection(tab.dataset.section));
  });

  renderClans('all');
  renderWars();
  renderMyClan();
});
