(() => {
  const $ = id => document.getElementById(id);
  const read = (key, fallback=[]) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const notify = msg => typeof toast === 'function' ? toast(msg) : alert(msg);
  const user = () => { try { return JSON.parse(localStorage.getItem('vansideUser') || 'null'); } catch { return null; } };

  const me = user();
  if (!me || !me.isAdmin) {
    location.replace('login.html');
    return;
  }

  const state = {
    tab: 'overview',
    security: JSON.parse(localStorage.getItem('vanside-security') || '{"antiCheat":true,"antiBot":true,"antiScam":true}')
  };

  const tabMeta = {
    overview:['ADMIN / OVERVIEW','Command Center','Manage players, tournaments, matches, clans and platform operations.'],
    users:['ADMIN / USERS','Users','Create, review and manage player accounts.'],
    tournaments:['ADMIN / TOURNAMENTS','Tournaments','Create and manage competitions across every game.'],
    matches:['ADMIN / MATCHES','Matches','Review hosted matches and submitted match data.'],
    clans:['ADMIN / CLANS','Clans','Review the community clan ecosystem.'],
    wallet:['ADMIN / WALLET','Wallet','Manage player coin balances and the local transaction ledger.'],
    reports:['ADMIN / REPORTS','Reports','Review player-submitted result and match reports.'],
    security:['ADMIN / SECURITY','Security','Control platform safety switches and review security state.'],
    analytics:['ADMIN / ANALYTICS','Analytics','Inspect local platform data and export backups.']
  };

  function gameLabel(g) {
    return ({valorant:'Valorant',freefire:'Free Fire',cs2:'CS2',bgmi:'BGMI',apex:'Apex'})[g] || g || 'Arena';
  }

  function showTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.admin-nav').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.admin-tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
    const meta = tabMeta[tab];
    $('adminEyebrow').textContent = meta[0];
    $('adminTitle').textContent = meta[1];
    $('adminSubtitle').textContent = meta[2];
    renderAll();
  }

  document.querySelectorAll('.admin-nav').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.jump)));

  $('adminSignOut').addEventListener('click', () => {
    const u = user();
    if (u) { u.isAdmin = false; localStorage.setItem('vansideUser', JSON.stringify(u)); }
    location.href = 'index.html';
  });

  function renderOverview() {
    const users = read('vanside-users');
    const tournaments = read('vanside-tournaments');
    const matches = read('vanside-hostmatches');
    const reports = read('vanside-reports');
    const clans = read('vanside-clans');
    const wallet = read('vanside-wallet');

    $('metricUsers').textContent = users.length;
    $('metricTournaments').textContent = tournaments.length;
    $('metricMatches').textContent = matches.length;
    $('metricCoins').textContent = users.reduce((s,u) => s + Number(u.coins || 0), 0).toLocaleString();

    $('adminName').textContent = me.name || 'Administrator';

    $('overviewTournaments').innerHTML = tournaments.length
      ? tournaments.slice(0,5).map(t => `
        <div class="admin-list-row">
          <div class="list-icon">T</div>
          <div class="list-main"><strong>${esc(t.name)}</strong><span>${esc(gameLabel(t.game))} · ${Number(t.entryFee || 0) ? `${t.entryFee} coins` : 'Free'} · ${(t.players || []).length}/${t.maxPlayers || t.slots || 0}</span></div>
          <button class="mini-btn" data-open-tab="tournaments">Open</button>
        </div>`).join('')
      : empty('No tournaments yet.');

    const pendingReports = reports.filter(r => String(r.status || 'pending').toLowerCase() === 'pending').length;
    const openMatches = matches.length;
    $('overviewAttention').innerHTML = `
      <div class="attention-row"><span>Result reports</span><strong>${pendingReports}</strong></div>
      <div class="attention-row"><span>Hosted matches</span><strong>${openMatches}</strong></div>
      <div class="attention-row"><span>Clans</span><strong>${Array.isArray(clans) ? clans.length : Object.values(clans || {}).flat().length}</strong></div>
      <div class="attention-row"><span>Wallet transactions</span><strong>${wallet.length}</strong></div>`;

    document.querySelectorAll('[data-open-tab]').forEach(b => b.onclick = () => showTab(b.dataset.openTab));
  }

  function empty(text) { return `<div class="empty-state"><span>◎</span>${esc(text)}</div>`; }

  function renderUsers() {
    const q = ($('userSearch').value || '').toLowerCase();
    const users = read('vanside-users').filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q));
    $('usersList').innerHTML = users.length ? users.map(u => `
      <div class="admin-list-row">
        <div class="list-avatar">${esc((u.name || '?').slice(0,2).toUpperCase())}</div>
        <div class="list-main"><strong>${esc(u.name || 'Unnamed')}</strong><span>${esc(u.email)} · ${esc(u.rank || 'Unranked')} · ${Number(u.coins || 0).toLocaleString()} coins</span></div>
        <div class="row-actions">
          <button class="mini-btn edit-user" data-email="${esc(u.email)}">Edit</button>
          <button class="mini-btn danger delete-user" data-email="${esc(u.email)}">Delete</button>
        </div>
      </div>`).join('') : empty('No matching users.');

    document.querySelectorAll('.delete-user').forEach(b => b.onclick = () => {
      const email = b.dataset.email;
      confirmAction(`Delete ${email}?`, () => {
        write('vanside-users', read('vanside-users').filter(u => u.email !== email));
        if (user()?.email === email) localStorage.removeItem('vansideUser');
        notify('User deleted');
        renderAll();
      });
    });

    document.querySelectorAll('.edit-user').forEach(b => b.onclick = () => {
      const u = read('vanside-users').find(x => x.email === b.dataset.email);
      if (!u) return;
      openModal('Edit player', `
        <input id="editName" class="admin-input" value="${esc(u.name)}" placeholder="Name">
        <input id="editRank" class="admin-input" value="${esc(u.rank || '')}" placeholder="Rank">
        <input id="editCoins" class="admin-input" type="number" value="${Number(u.coins || 0)}" placeholder="Coins">
        <div class="modal-actions"><button class="admin-btn ghost" data-close-modal>Cancel</button><button class="admin-btn primary" id="saveUserEdit">Save changes</button></div>`);
      $('saveUserEdit').onclick = () => {
        const users = read('vanside-users');
        const target = users.find(x => x.email === u.email);
        target.name = $('editName').value.trim() || target.name;
        target.rank = $('editRank').value.trim() || target.rank;
        target.coins = Number($('editCoins').value) || 0;
        write('vanside-users', users);
        if (user()?.email === target.email) localStorage.setItem('vansideUser', JSON.stringify({...user(), ...target}));
        closeModal(); notify('Player updated'); renderAll();
      };
    });
  }

  $('userSearch').addEventListener('input', renderUsers);

  $('createUser').onclick = () => {
    const name = $('newUserName').value.trim();
    const email = $('newUserEmail').value.trim().toLowerCase();
    if (!name || !email) return notify('Name and email are required.');
    const users = read('vanside-users');
    if (users.some(u => u.email === email)) return notify('That email already exists.');
    users.push({name,email,coins:1000,rank:'Silver II',wins:0,matches:0});
    write('vanside-users', users);
    $('newUserName').value=''; $('newUserEmail').value='';
    notify('Player created'); renderAll();
  };

  function renderTournaments() {
    const tournaments = read('vanside-tournaments');
    $('tournamentsList').innerHTML = tournaments.length ? tournaments.map(t => {
      const players = Array.isArray(t.players) ? t.players : [];
      return `<div class="admin-list-row">
        <div class="list-icon game">${esc((t.game || 'A').slice(0,1).toUpperCase())}</div>
        <div class="list-main"><strong>${esc(t.name || 'Unnamed')}</strong><span>${esc(gameLabel(t.game))} · ${esc(t.format || 'Custom')} · ${players.length}/${t.maxPlayers || t.slots || 0} · ${Number(t.entryFee || t.fee || 0) ? `${t.entryFee || t.fee} coins` : 'Free'}</span></div>
        <div class="row-actions"><button class="mini-btn edit-tournament" data-id="${esc(t.id)}">Edit</button><button class="mini-btn danger delete-tournament" data-id="${esc(t.id)}">Delete</button></div>
      </div>`;
    }).join('') : empty('No tournaments created.');
    document.querySelectorAll('.delete-tournament').forEach(b => b.onclick = () => confirmAction('Delete this tournament?', () => {
      write('vanside-tournaments', read('vanside-tournaments').filter(t => String(t.id) !== String(b.dataset.id)));
      notify('Tournament deleted'); renderAll();
    }));
    document.querySelectorAll('.edit-tournament').forEach(b => b.onclick = () => {
      const t = read('vanside-tournaments').find(x => String(x.id) === String(b.dataset.id));
      if (!t) return;
      openModal('Tournament details', `
        <div class="modal-info"><strong>${esc(t.name)}</strong><span>${esc(gameLabel(t.game))} · ${esc(t.format || 'Custom')}</span><span>${Array.isArray(t.players) ? t.players.length : 0}/${t.maxPlayers || t.slots || 0} players</span></div>
        <div class="modal-actions"><button class="admin-btn ghost" data-close-modal>Close</button></div>`);
    });
  }

  $('createTournament').onclick = () => {
    const name = $('tName').value.trim();
    if (!name) return notify('Tournament name is required.');
    const t = {
      id:`admin-${Date.now()}`, game:$('tGame').value, name, format:$('tFormat').value,
      date:$('tDate').value || new Date().toISOString().slice(0,10),
      time:$('tTime').value || '20:00', timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,
      entryFee:Number($('tFee').value)||0, prize:$('tPrize').value.trim() || 'Leaderboard Points',
      maxPlayers:Number($('tSlots').value)||10, players:[], host:me.name || 'Admin',
      description:'Tournament created from the Vanside Arena admin dashboard.'
    };
    const list=read('vanside-tournaments'); list.unshift(t); write('vanside-tournaments',list);
    $('tName').value=''; $('tPrize').value='';
    notify('Tournament created'); renderAll();
  };

  $('seedTournament').onclick = () => {
    const list=read('vanside-tournaments');
    list.unshift({id:`sample-${Date.now()}`,game:'valorant',name:'Admin Practice Cup',format:'5v5',date:new Date().toISOString().slice(0,10),time:'20:00',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,entryFee:0,prize:'Leaderboard Points',maxPlayers:10,players:[],host:me.name||'Admin',description:'Sample tournament.'});
    write('vanside-tournaments',list); notify('Sample tournament added'); renderAll();
  };

  function renderMatches() {
    const list=read('vanside-hostmatches');
    $('matchesList').innerHTML=list.length ? list.map((m,i)=>`
      <div class="admin-list-row">
        <div class="list-icon">M</div>
        <div class="list-main"><strong>${esc(m.title || m.name || `Match ${i+1}`)}</strong><span>${esc(m.game || 'Arena')} · ${esc(m.slot || m.format || 'Open')} · ${esc(m.host || m.createdBy || 'Player')}</span></div>
        <span class="status-pill">${esc(m.status || 'OPEN')}</span>
      </div>`).join('') : empty('No hosted matches yet.');
  }

  function normalizeClans() {
    const raw=read('vanside-clans',[]);
    if (Array.isArray(raw)) return raw;
    return Object.entries(raw || {}).flatMap(([game,arr]) => (arr || []).map(c => ({...c,game})));
  }

  function renderClans() {
    const clans=normalizeClans();
    $('clansList').innerHTML=clans.length ? clans.map(c=>`
      <div class="admin-list-row">
        <div class="list-avatar">${esc((c.tag || c.name || 'CL').replace('#','').slice(0,2).toUpperCase())}</div>
        <div class="list-main"><strong>${esc(c.name)}</strong><span>${esc(gameLabel(c.game))} · ${Number(c.members || 0)}/${Number(c.maxMembers || 0)} members · ${Number(c.points || 0).toLocaleString()} points</span></div>
        <span class="status-pill">${esc(c.status || 'ACTIVE')}</span>
      </div>`).join('') : empty('No clans found.');
  }

  function renderWallet() {
    const tx=read('vanside-wallet');
    $('walletList').innerHTML=tx.length ? tx.slice(0,40).map(t=>`
      <div class="admin-list-row">
        <div class="list-icon">${Number(t.amount)>=0 ? '+' : '−'}</div>
        <div class="list-main"><strong>${esc(t.email || 'Unknown')}</strong><span>${esc(t.note || 'Transaction')} · ${new Date(t.ts || Date.now()).toLocaleString()}</span></div>
        <strong class="${Number(t.amount)>=0?'positive':'negative'}">${Number(t.amount)>=0?'+':''}${Number(t.amount||0).toLocaleString()}</strong>
      </div>`).join('') : empty('No wallet transactions.');
  }

  $('adjustWallet').onclick=()=>{
    const email=$('walletEmail').value.trim().toLowerCase();
    const amount=Number($('walletAmount').value);
    const note=$('walletNote').value.trim() || 'Admin adjustment';
    if(!email || !amount) return notify('Enter an email and non-zero amount.');
    const users=read('vanside-users'); const target=users.find(u=>u.email===email);
    if(!target) return notify('Player not found.');
    target.coins=Math.max(0,Number(target.coins||0)+amount);
    write('vanside-users',users);
    const tx=read('vanside-wallet'); tx.unshift({email,amount,note,ts:Date.now()}); write('vanside-wallet',tx);
    if(user()?.email===email) localStorage.setItem('vansideUser',JSON.stringify({...user(),coins:target.coins}));
    notify('Wallet adjusted'); renderAll();
  };

  function renderReports() {
    const list=read('vanside-reports');
    $('reportsList').innerHTML=list.length ? list.map((r,i)=>`
      <div class="admin-list-row report-row">
        <div class="list-icon">!</div>
        <div class="list-main"><strong>${esc(r.matchId || `Report ${i+1}`)}</strong><span>${esc(r.player || r.email || 'Unknown')} · ${esc(r.status || 'PENDING')}</span><small>${esc(r.proof || 'No proof text submitted')}</small></div>
        <div class="row-actions"><button class="mini-btn approve-report" data-index="${i}">Approve</button><button class="mini-btn danger reject-report" data-index="${i}">Reject</button></div>
      </div>`).join('') : empty('No reports submitted.');

    document.querySelectorAll('.approve-report').forEach(b=>b.onclick=()=>setReportStatus(Number(b.dataset.index),'approved'));
    document.querySelectorAll('.reject-report').forEach(b=>b.onclick=()=>setReportStatus(Number(b.dataset.index),'rejected'));
  }

  function setReportStatus(index,status){
    const list=read('vanside-reports'); if(!list[index]) return;
    list[index].status=status; list[index].reviewedAt=Date.now(); list[index].reviewedBy=me.email;
    write('vanside-reports',list); notify(`Report ${status}`); renderAll();
  }

  function renderSecurity(){
    Object.entries(state.security).forEach(([key,val])=>{
      const card=document.querySelector(`[data-security="${key}"]`);
      if(!card)return;
      card.classList.toggle('active',val);
      card.querySelector('strong').textContent=val?'ON':'OFF';
    });
    $('securityLog').innerHTML=Object.entries(state.security).map(([k,v])=>`<div class="admin-list-row"><div class="list-icon">✓</div><div class="list-main"><strong>${esc(k)}</strong><span>Protection is currently ${v?'enabled':'disabled'}.</span></div><span class="status-pill">${v?'ON':'OFF'}</span></div>`).join('');
  }

  document.querySelectorAll('[data-security]').forEach(card=>card.onclick=()=>{
    const key=card.dataset.security; state.security[key]=!state.security[key];
    localStorage.setItem('vanside-security',JSON.stringify(state.security));
    notify(`${key} ${state.security[key]?'enabled':'disabled'}`); renderSecurity();
  });

  function renderAnalytics(){
    const users=read('vanside-users'), reports=read('vanside-reports'), tx=read('vanside-wallet'), clans=normalizeClans();
    $('analyticsUsers').textContent=users.length;
    $('analyticsClanMembers').textContent=clans.reduce((s,c)=>s+Number(c.members||0),0).toLocaleString();
    $('analyticsReports').textContent=reports.length;
    $('analyticsVolume').textContent=tx.reduce((s,t)=>s+Math.abs(Number(t.amount)||0),0).toLocaleString();
  }

  $('exportData').onclick=()=>{
    const keys=['vansideUser','vanside-users','vanside-tournaments','vanside-hostmatches','vanside-clans','vanside-wallet','vanside-reports','vanside-security','vanside-leagues','vanside-events'];
    const dump={}; keys.forEach(k=>dump[k]=read(k,null));
    const blob=new Blob([JSON.stringify(dump,null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`vanside-backup-${Date.now()}.json`; a.click(); URL.revokeObjectURL(a.href);
    notify('Backup exported');
  };

  $('importData').onclick=async()=>{
    const file=$('importFile').files[0]; if(!file)return notify('Choose a JSON backup first.');
    try{
      const data=JSON.parse(await file.text());
      Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));
      notify('Backup imported'); location.reload();
    }catch{notify('Invalid JSON backup.');}
  };

  function openModal(title,body){
    $('adminModal').innerHTML=`<div class="modal-backdrop"><div class="admin-modal-card"><button class="modal-x" data-close-modal>×</button><div class="eyebrow">ADMIN ACTION</div><h2>${esc(title)}</h2><div class="modal-body">${body}</div></div></div>`;
    $('adminModal').setAttribute('aria-hidden','false');
    $('adminModal').querySelectorAll('[data-close-modal]').forEach(b=>b.onclick=closeModal);
  }
  function closeModal(){ $('adminModal').innerHTML=''; $('adminModal').setAttribute('aria-hidden','true'); }
  function confirmAction(message,fn){
    openModal('Confirm action',`<p class="muted">${esc(message)}</p><div class="modal-actions"><button class="admin-btn ghost" data-close-modal>Cancel</button><button class="admin-btn danger" id="confirmAction">Confirm</button></div>`);
    $('confirmAction').onclick=()=>{closeModal();fn();};
  }

  function renderAll(){
    renderOverview(); renderUsers(); renderTournaments(); renderMatches(); renderClans();
    renderWallet(); renderReports(); renderSecurity(); renderAnalytics();
  }

  renderAll();
  showTab('overview');
})();