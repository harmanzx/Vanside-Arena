(() => {
  const $=id=>document.getElementById(id);
  const read=(k,fallback=[])=>{try{return JSON.parse(localStorage.getItem(k)) ?? fallback}catch{return fallback}};
  const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const notify=m=>typeof toast==='function'?toast(m):alert(m);

  function currentUser(){try{return JSON.parse(localStorage.getItem('vansideUser')||'null')}catch{return null}}
  const guest={name:'Guest Player',email:'Sign in to save your profile',coins:0,rank:'Silver II',wins:0,matches:0};
  let u=currentUser()||guest;

  function initials(name){return (name||'VA').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase()||'VA'}

  function syncUserToUsers(){
    if(!u.email || u.email.includes('Sign in')) return;
    const users=read('vanside-users');
    const i=users.findIndex(x=>x.email===u.email);
    if(i>=0) users[i]={...users[i],...u}; else users.push({...u});
    write('vanside-users',users);
  }

  function rankXP(rank){
    const map={'Bronze I':250,'Bronze II':350,'Bronze III':450,'Silver I':520,'Silver II':640,'Silver III':760,'Gold I':820,'Gold II':900,'Gold III':950,'Platinum I':1000};
    return map[rank] ?? 640;
  }

  function renderHeader(){
    $('profileAvatar').textContent=initials(u.name);
    $('profileName').textContent=u.name||'Guest Player';
    $('profileEmail').textContent=u.email||guest.email;
    $('profileRank').textContent=u.rank||'Unranked';
    $('profileMember').textContent=u.isAdmin?'ADMIN':'PLAYER';
    $('statRank').textContent=u.rank||'Unranked';
    $('statWins').textContent=Number(u.wins||0);
    $('statMatches').textContent=Number(u.matches||0);
    $('statCoins').textContent=Number(u.coins||0).toLocaleString();
    $('accountName').textContent=u.name||'Guest Player';
    $('accountCoins').textContent=Number(u.coins||0).toLocaleString();

    const xp=rankXP(u.rank);
    const pct=Math.max(0,Math.min(100,Math.round((xp/1000)*100)));
    $('xpBar').style.width=`${pct}%`;
    $('xpPercent').textContent=`${pct}%`;
    $('xpText').textContent=`${xp} / 1000 XP`;
    $('rankProgressTitle').textContent=`${u.rank||'Unranked'} → Next rank`;
  }

  function renderActivity(){
    const rows=[];
    const tournaments=read('vanside-tournaments');
    const joined=read('vanside-joined-tournaments',[]);
    const name=u.name;

    tournaments.filter(t=>Array.isArray(t.players)&&t.players.includes(name)).slice(0,5).forEach(t=>{
      rows.push({icon:'T',title:`Joined ${t.name}`,sub:`${gameName(t.game)} · ${t.entryFee?'Paid entry':'Free entry'}`,value:t.entryFee?`-${t.entryFee}`:'JOINED'});
    });

    const matches=read('vanside-hostmatches');
    matches.filter(m=>m.host===name||m.createdBy===name).slice(0,4).forEach(m=>{
      rows.push({icon:'M',title:m.title||m.name||'Hosted match',sub:`${m.game||'Arena'} · Hosted`,value:'HOST'});
    });

    const wallet=read('vanside-wallet').filter(t=>t.email===u.email).slice(0,5);
    wallet.forEach(t=>rows.push({icon:Number(t.amount)>=0?'+':'−',title:t.note||'Wallet transaction',sub:new Date(t.ts||Date.now()).toLocaleString(),value:`${Number(t.amount)>=0?'+':''}${Number(t.amount||0)}`}));

    if(!rows.length){
      rows.push(
        {icon:'W',title:'Welcome to Vanside Arena',sub:'Your activity will appear here as you play.',value:'START'},
        {icon:'L',title:'Explore the leaderboard',sub:'See how you rank against other players.',value:'VIEW'}
      );
    }

    $('activityList').innerHTML=rows.slice(0,8).map(r=>`
      <div class="profile-list-row"><div class="activity-icon">${esc(r.icon)}</div><div class="profile-list-main"><strong>${esc(r.title)}</strong><span>${esc(r.sub)}</span></div><b>${esc(r.value)}</b></div>`).join('');
  }

  function gameName(g){return ({valorant:'Valorant',freefire:'Free Fire',cs2:'CS2',bgmi:'BGMI',apex:'Apex'})[g]||g||'Arena'}

  function renderTournaments(){
    const tournaments=read('vanside-tournaments');
    const name=u.name;
    const joined=tournaments.filter(t=>Array.isArray(t.players)&&t.players.includes(name));
    $('tournamentList').innerHTML=joined.length?joined.slice(0,8).map(t=>`
      <div class="profile-list-row"><div class="activity-icon">T</div><div class="profile-list-main"><strong>${esc(t.name)}</strong><span>${esc(gameName(t.game))} · ${esc(t.format||'Custom')} · ${t.date||'Scheduled'}</span></div><span class="status-pill">${esc(t.status||'JOINED')}</span></div>`).join(''):`
      <div class="empty-profile"><span>◎</span><strong>No tournaments joined yet.</strong><p class="muted">Join a tournament and it will appear here.</p><a href="games.html" class="admin-btn primary">Browse games</a></div>`;
  }

  function normalizeClans(){
    const raw=read('vanside-clans',[]);
    if(Array.isArray(raw)) return raw;
    return Object.entries(raw||{}).flatMap(([game,arr])=>(arr||[]).map(c=>({...c,game})));
  }

  function renderClan(){
    const id=localStorage.getItem('vanside-my-clan');
    const clans=normalizeClans();
    const clan=clans.find(c=>c.id===id);
    if(!clan){
      $('myClanCard').innerHTML=`<div class="clan-empty"><div class="mini-clan-logo">+</div><strong>No clan yet</strong><p class="muted">Join or create a clan to start competing in Clan Wars.</p><a href="clans.html" class="admin-btn ghost">Open Clans</a></div>`;
      return;
    }
    $('myClanCard').innerHTML=`<div class="mini-clan-head"><div class="mini-clan-logo">${esc((clan.tag||clan.name).replace('#','').slice(0,3).toUpperCase())}</div><div><strong>${esc(clan.name)}</strong><span>${esc(gameName(clan.game))}</span></div></div><div class="mini-clan-stats"><span><b>${Number(clan.members||0)}/${Number(clan.maxMembers||0)}</b> members</span><span><b>${Number(clan.points||0).toLocaleString()}</b> points</span></div><a href="clans.html" class="text-btn">Manage clan →</a>`;
  }

  function openEdit(){
    if(!currentUser()){location.href='login.html';return}
    $('profileModal').innerHTML=`<div class="modal-backdrop"><div class="profile-modal-card"><button class="modal-x" id="closeProfileModal">×</button><div class="eyebrow">ACCOUNT</div><h2>Edit profile</h2><label>Display name</label><input id="profileEditName" class="admin-input" value="${esc(u.name||'')}"><label>Rank</label><select id="profileEditRank" class="admin-input">${['Bronze I','Bronze II','Bronze III','Silver I','Silver II','Silver III','Gold I','Gold II','Gold III','Platinum I'].map(r=>`<option ${r===u.rank?'selected':''}>${r}</option>`).join('')}</select><div class="modal-actions"><button class="admin-btn ghost" id="cancelProfileEdit">Cancel</button><button class="admin-btn primary" id="saveProfileEdit">Save changes</button></div></div></div>`;
    $('profileModal').setAttribute('aria-hidden','false');
    $('closeProfileModal').onclick=closeEdit;$('cancelProfileEdit').onclick=closeEdit;
    $('saveProfileEdit').onclick=()=>{
      const name=$('profileEditName').value.trim(); if(!name)return notify('Enter a display name.');
      u={...u,name,rank:$('profileEditRank').value};
      localStorage.setItem('vansideUser',JSON.stringify(u)); syncUserToUsers(); closeEdit(); notify('Profile updated'); renderAll();
    };
  }

  function closeEdit(){$('profileModal').innerHTML='';$('profileModal').setAttribute('aria-hidden','true')}

  $('editProfile').onclick=openEdit;
  $('editNameBtn').onclick=openEdit;
  $('refreshProfile').onclick=()=>{u=currentUser()||guest;renderAll();notify('Profile refreshed')};

  $('profileSignOut').onclick=()=>{
    if(!currentUser()) return location.href='login.html';
    localStorage.removeItem('vansideUser');
    notify('Signed out');
    setTimeout(()=>location.href='index.html',250);
  };

  function renderAll(){renderHeader();renderActivity();renderTournaments();renderClan()}
  renderAll();
})();