// ---------- Tahmin oyunu (render_page bu dosyayı /*__PREDICT__*/ yerine koyar; veri: scripts/predict.py) ----------
const PEN=document.documentElement.lang==='en';
const PD=DATA.predict||null;
const PX=PEN?{
  tab:'Picks',kicker:'Prediction game',title:'Pick the winners',
  intro:(u)=>`Pick who wins each matchup of the coming week. A correct pick is worth <b>1 point</b>, a correct upset (the model gave that team under ${u}%) is worth <b>2</b>. Picks lock at the week's first NBA tip-off and are revealed to everyone after that.`,
  you:'Playing as',name:'Nickname',namePh:'e.g. Kerem',team:'Your team (optional)',noTeam:'No team / just a fan',
  start:'Start playing',taken:'This nickname is already taken. Pick another one.',badName:'2-20 characters: letters, numbers, space, dot or dash.',
  move:'Use on another device',moveHint:'Copy this code and paste it on your other phone or computer. Anyone with the code can make picks as you, so keep it to yourself.',
  copy:'Copy code',copied:'Copied',login:'I have a code',loginPh:'Paste your code',loginBtn:'Sign in',badCode:'This code does not look right.',
  logout:'Sign out on this device',logoutQ:'Without the code, you cannot make picks as this nickname again. Sign out?',
  week:w=>`Week ${w}`,lockAt:t=>`Locks ${t}`,left:(d,h,m)=>d?`${d}d ${h}h left`:h?`${h}h ${m}m left`:`${m}m left`,locked:'Locked',
  model:'model',send:'Send picks',sending:'Sending…',resend:'Update picks',sent:t=>`Sent at ${t}. They enter the table at the next site update (within about 8 hours).`,
  inBoard:'Recorded in the table.',fail:'Could not send. Check your connection and try again.',pickAll:n=>`${n} matchup${n===1?'':'s'} left to pick.`,
  who:'Already in',nobody:'Nobody has picked yet. Be the first.',pending:'waiting for the update',
  board:'Leaderboard',boardHint:'Points from finished matchups. Ties: higher hit rate first. "Week wins" counts weeks with the most points.',
  pts:'Pts',hit:'Hit',wk:'Week wins',modelRow:'Model (always the favourite)',empty:'No finished weeks yet. The table fills up after the first locked week.',
  past:'Weeks',res:{H:'won',A:'won',T:'tie'},pend:'in progress',tie:'Tie',up:'upset',noPick:'—',score:'Score',
  nextSeason:'Next season: preseason standings and playoff picks.',offline:'No prediction data for this league yet.',
  you2:'you'
}:{
  tab:'Tahmin',kicker:'Tahmin oyunu',title:'Kazananı bil',
  intro:(u)=>`Sıradaki haftanın her maçında kimin kazanacağını seç. Doğru tahmin <b>1 puan</b>, modelin %${u}'ın altında gördüğü takımı doğru bilmek (sürpriz) <b>2 puan</b>. Tahminler haftanın ilk NBA maçıyla kilitlenir ve ondan sonra herkese açılır.`,
  you:'Oynayan',name:'Takma ad',namePh:'ör. Kerem',team:'Takımın (isteğe bağlı)',noTeam:'Takımım yok / izleyiciyim',
  start:'Oyuna başla',taken:'Bu takma ad alınmış. Başka bir ad seç.',badName:'2-20 karakter: harf, rakam, boşluk, nokta ya da tire.',
  move:'Başka cihazda kullan',moveHint:'Bu kodu kopyalayıp diğer telefonuna ya da bilgisayarına yapıştır. Kodu bilen senin adınla tahmin yapabilir, kimseyle paylaşma.',
  copy:'Kodu kopyala',copied:'Kopyalandı',login:'Kodum var',loginPh:'Kodu yapıştır',loginBtn:'Giriş yap',badCode:'Bu kod geçerli görünmüyor.',
  logout:'Bu cihazda çıkış yap',logoutQ:'Kod olmadan bu adla bir daha tahmin yapamazsın. Çıkış yapılsın mı?',
  week:w=>`${w}. hafta`,lockAt:t=>`Kilit: ${t}`,left:(d,h,m)=>d?`${d} gün ${h} saat kaldı`:h?`${h} saat ${m} dk kaldı`:`${m} dk kaldı`,locked:'Kilitlendi',
  model:'model',send:'Tahminleri gönder',sending:'Gönderiliyor…',resend:'Tahminleri güncelle',sent:t=>`Gönderildi (${t}). Sitenin bir sonraki güncellemesinde (en geç ~8 saat) tabloya girer.`,
  inBoard:'Tabloya işlendi.',fail:'Gönderilemedi. Bağlantını kontrol edip tekrar dene.',pickAll:n=>`${n} maç daha seçilmedi.`,
  who:'Tahmin yapanlar',nobody:'Henüz kimse tahmin yapmadı. İlk sen ol.',pending:'güncelleme bekleniyor',
  board:'Puan durumu',boardHint:'Biten maçlardan puanlar. Eşitlikte isabet oranı yüksek olan önde. "Hafta birinciliği" haftanın en çok puanını alan sayısı.',
  pts:'Puan',hit:'İsabet',wk:'Hafta 1.',modelRow:'Model (hep favoriyi seçer)',empty:'Henüz biten hafta yok. Tablo ilk kilitli hafta bitince dolar.',
  past:'Haftalar',res:{H:'kazandı',A:'kazandı',T:'berabere'},pend:'devam ediyor',tie:'Berabere',up:'sürpriz',noPick:'—',score:'Puan',
  nextSeason:'Gelecek sezon: sezon başı sıralama ve playoff tahminleri.',offline:'Bu lig için tahmin verisi henüz yok.',
  you2:'sen'
};
const PKEY='nbafan-tahmin-'+(PD?PD.topic:'');
const PS={wk:null,picks:{},status:{},live:null,past:null,login:false,move:false,err:''};
function pGet(){try{return JSON.parse(localStorage.getItem(PKEY)||'null')}catch(e){return null}}
function pSet(v){try{v?localStorage.setItem(PKEY,JSON.stringify(v)):localStorage.removeItem(PKEY)}catch(e){}}
let PME=pGet();
const nk=s=>s.trim().replace(/\s+/g,' ').toLowerCase(); // Python casefold ile aynı anahtar
const pFmt=ms=>new Date(ms).toLocaleString(PEN?'en-US':'tr-TR',{timeZone:'Europe/Istanbul',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const pTime=ms=>new Date(ms).toLocaleTimeString(PEN?'en-US':'tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});
function pLeft(ms){const s=Math.max(0,ms-Date.now())/1000,d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return PX.left(d,h,m)}
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ALG={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
async function pNewKey(){const kp=await crypto.subtle.generateKey({...ALG,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['sign','verify']);
  return crypto.subtle.exportKey('jwk',kp.privateKey)}
async function pSign(jwk,text){const k=await crypto.subtle.importKey('jwk',jwk,ALG,false,['sign']);
  return b64u(await crypto.subtle.sign(ALG,k,new TextEncoder().encode(text)))}
function pOpen(){return PD?PD.open.filter(o=>o.lock>Date.now()):[]}
function pSaved(cid){return ((PME&&PME.sent)||{})[cid]}

// ntfy önbelleğindeki (henüz işlenmemiş) tahminler: kimin gönderdiğini canlı göstermek için. İmza burada doğrulanmaz.
async function pLive(){if(!PD||PS.live)return;PS.live={};
  try{const r=await fetch(`${PD.server}/${PD.topic}/json?poll=1&since=all`);const tx=await r.text();
    for(const line of tx.split('\n')){try{const m=JSON.parse(line);if(m.event!=='message')continue;const b=JSON.parse(JSON.parse(m.message).d);
      if(b.c&&b.n)(PS.live[b.c]=PS.live[b.c]||{})[nk(b.n)]=b.n}catch(e){}}
    if(location.hash==='#tahmin')render()}catch(e){}}

function pTeamSel(){const my=getMy()??memMy;
  return `<select id="pteam"><option value="">${PX.noTeam}</option>${[...T].sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(t=>`<option value="${t.id}"${t.id===my?' selected':''}>${esc(t.name)}</option>`).join('')}</select>`}

function pIdentity(){
  if(!PME){
    if(PS.login)return `<div class="panel pform"><label>${PX.login}<textarea id="pcode" rows="3" placeholder="${PX.loginPh}"></textarea></label>
      ${PS.err?`<p class="perr">${PS.err}</p>`:''}<div class="pact"><button type="button" class="sbtn" data-pact="code">${PX.loginBtn}</button><button type="button" class="linkbtn" data-pact="cancel">×</button></div></div>`;
    return `<div class="panel pform"><label>${PX.name}<input id="pname" maxlength="20" autocomplete="nickname" placeholder="${PX.namePh}"></label>
      <label>${PX.team}${pTeamSel()}</label>${PS.err?`<p class="perr">${PS.err}</p>`:''}
      <div class="pact"><button type="button" class="sbtn" data-pact="start">${PX.start}</button><button type="button" class="linkbtn" data-pact="login">${PX.login}</button></div></div>`}
  const t=PME.team?byId[PME.team]:null;
  return `<div class="panel pme">${t?logo(t,32):''}<div class="pmn"><small>${PX.you}</small><b>${esc(PME.name)}</b></div>
    <button type="button" class="linkbtn" data-pact="move" aria-expanded="${PS.move}">${PX.move}</button>
    ${PS.move?`<div class="pmove"><p class="hint">${PX.moveHint}</p><textarea readonly rows="3" id="pexp">${esc(btoa(unescape(encodeURIComponent(JSON.stringify({name:PME.name,team:PME.team,k:PME.k})))))}</textarea>
      <div class="pact"><button type="button" class="sbtn ghost" data-pact="copy">${PX.copy}</button><button type="button" class="linkbtn" data-pact="logout">${PX.logout}</button></div></div>`:''}</div>`}

function pPct(p){return p==null?'':Math.round(p*100)}
function pGame(o,g,editable){const [h,a,ph]=g,key=h+'-'+a,pick=PS.picks[o.id]&&PS.picks[o.id][key];
  const side=(id,p,r)=>{const t=byId[id];return `<button type="button" class="pside${r?' r':''}"${editable?'':' disabled'} data-pg="${o.id}|${key}|${id}" aria-pressed="${pick===id}">
    ${logo(t,30)}<span class="nm">${esc(t.name)}</span><span class="ap">%${pPct(p)} ${PX.model}${p!=null&&p<PD.underdog?` · <b>2×</b>`:''}</span></button>`};
  return `<div class="pgame">${side(h,ph)}<span class="pvs">vs</span>${side(a,ph==null?null:1-ph,1)}</div>`}

function pOpenWeek(o){const picks=PS.picks[o.id]||(PS.picks[o.id]={...((pSaved(o.id)||{}).p||{})});
  const left=o.games.filter(g=>!picks[g[0]+'-'+g[1]]).length, sv=pSaved(o.id), st=PS.status[o.id];
  const W0=o.who||{},names=new Set(Object.keys(W0).map(k=>PD.names[k]||k));const live=(PS.live||{})[o.id]||{};
  const pend=Object.entries(live).filter(([k])=>!(k in W0)).map(([,n])=>n);
  const who=[...names].map(n=>`<span class="pill flat">${esc(n)}</span>`).join(' ')+pend.map(n=>` <span class="pill flat" title="${PX.pending}">${esc(n)} ·</span>`).join('');
  const inBoard=PME&&sv&&(W0[nk(PME.name)]||0)>=sv.t;
  return `<section class="sec"><div class="sec-h"><h2>${PX.week(o.week)}</h2><span class="pill up">${pLeft(o.lock)}</span></div>
    <p class="plock">${PX.lockAt(pFmt(o.lock))}</p>
    <div class="panel">${o.games.map(g=>pGame(o,g,!!PME)).join('')}</div>
    ${PME?`<div class="pact"><button type="button" class="sbtn" data-psend="${o.id}"${st==='sending'?' disabled':''}>${st==='sending'?PX.sending:sv?PX.resend:PX.send}</button>
      <span class="hint">${st==='fail'?`<span class="perr">${PX.fail}</span>`:left?PX.pickAll(left):sv?(inBoard?PX.inBoard:PX.sent(pTime(sv.t*1000))):''}</span></div>`:''}
    <p class="hint"><b>${PX.who}:</b> ${who||PX.nobody}</p></section>`}

function pBoard(){const B=PD.board.filter(b=>b.n>0);const md=PD.model;
  if(!B.length)return `<section class="sec"><h2>${PX.board}</h2><p class="hint" style="padding:4px 0"><b></b>${PX.empty}</p></section>`;
  const me=PME?nk(PME.name):null;
  const row=(i,b,cls)=>`<tr class="${cls||''}"><td class="c">${i}</td><td class="tn"><div class="pbn">${b.team&&byId[b.team]?logo(byId[b.team],24):''}<span>${esc(b.name)}</span></div></td><td class="c"><b>${b.pts}</b></td><td class="c">${b.ok}/${b.n}</td><td class="c">${b.best??''}</td></tr>`;
  return `<section class="sec"><h2>${PX.board}</h2><p class="hint">${PX.boardHint}</p>
    <div class="panel scroll"><table class="pboard"><thead><tr><th class="c">#</th><th></th><th class="c">${PX.pts}</th><th class="c">${PX.hit}</th><th class="c">${PX.wk}</th></tr></thead><tbody>
    ${B.map((b,i)=>row(i+1,b,nk(b.name)===me?'me':'')).join('')}${md.n?row('',{name:PX.modelRow,pts:md.pts,ok:md.ok,n:md.n,best:''},'pmodel'):''}</tbody></table></div></section>`}

function pPast(){const L=PD.weeks;if(!L.length)return '';
  const cur=L.find(w=>w.id===PS.past)||L[L.length-1];
  const chips=`<div class="chips">${L.map(w=>`<button type="button" data-ppast="${w.id}" aria-pressed="${w===cur}">${w.week}</button>`).join('')}</div>`;
  const names=PD.names, me=PME?nk(PME.name):null;
  const nm=k=>`<span class="pill ${k===me?'up':'flat'}">${esc(names[k]||k)}</span>`;
  const games=cur.games.map(([h,a,ph])=>{const key=h+'-'+a,r=cur.result[key],win=r==='H'?h:r==='A'?a:null;
    const by=id=>Object.entries(cur.picks).filter(([,p])=>p[key]===id).map(([k])=>nm(k)).join(' ')||`<span class="hint">${PX.noPick}</span>`;
    const side=(id,p)=>{const t=byId[id],up=win===id&&p!=null&&p<PD.underdog;return `<div class="pps${win===id?' w':r&&win!==id?' l':''}">
      <div class="ppt">${logo(t,28)}<b>${esc(t.name)}</b><small>%${pPct(p)}${up?` · ${PX.up}`:''}</small></div><div class="ppn">${by(id)}</div></div>`};
    return `<div class="ppg">${side(h,ph)}${side(a,ph==null?null:1-ph)}<div class="ppr">${r==='T'?PX.tie:r?'':PX.pend}</div></div>`}).join('');
  const sc=Object.entries(cur.score||{}).sort((a,b)=>b[1].pts-a[1].pts).map(([k,v])=>`${nm(k)} <b>${v.pts}</b>`).join(' · ');
  return `<section class="sec"><div class="sec-h"><h2>${PX.past}</h2></div>${chips}
    <div class="panel">${games}</div>${sc?`<p class="hint">${PX.score}: ${sc}${cur.model&&cur.model.n?` · ${PX.modelRow.split(' (')[0]} <b>${cur.model.pts}</b>`:''}</p>`:''}</section>`}

V.tahmin=()=>{if(!PD)return `<section class="sec"><h2>${PX.title}</h2><p class="hint" style="padding:4px 0"><b></b>${PX.offline}</p></section>`;
  pLive();const open=pOpen();
  return `<div class="hero"><span class="live">${PX.kicker}</span><h2>${PX.title}</h2><p class="hint" style="max-width:62ch"><b></b>${PX.intro(Math.round(PD.underdog*100))}</p></div>
   ${pIdentity()}
   <div class="cols"><div class="col-main">${open.map(pOpenWeek).join('')}${pPast()}</div>
   <div class="col-side">${pBoard()}<p class="hint">${PX.nextSeason}</p></div></div>`};

async function pSend(cid){const o=PD.open.find(x=>x.id===cid);if(!o||!PME)return;
  PS.status[cid]='sending';render();
  try{const body=JSON.stringify({v:1,a:'pick',c:cid,n:PME.name,tm:PME.team||null,p:PS.picks[cid]||{},t:Math.floor(Date.now()/1000)});
    const s=await pSign(PME.k,body);
    const r=await fetch(`${PD.server}/${PD.topic}`,{method:'POST',body:JSON.stringify({d:body,k:{kty:'RSA',n:PME.k.n,e:PME.k.e},s})});
    if(!r.ok)throw new Error(r.status);const j=await r.json();
    PME.sent=PME.sent||{};PME.sent[cid]={p:{...PS.picks[cid]},t:j.time||Math.floor(Date.now()/1000)};pSet(PME);
    PS.status[cid]='ok';const lv=PS.live||(PS.live={});(lv[cid]=lv[cid]||{})[nk(PME.name)]=PME.name}
  catch(e){PS.status[cid]='fail'}
  render()}

async function pAct(a){PS.err='';
  if(a==='start'){const name=document.getElementById('pname').value.trim().replace(/\s+/g,' '),tv=document.getElementById('pteam').value;
    if(!/^[\p{L}\p{N} .\-']{2,20}$/u.test(name)){PS.err=PX.badName;return render()}
    if(PD.names[nk(name)]){PS.err=PX.taken;return render()}
    const b=document.querySelector('[data-pact="start"]');b.disabled=true;b.textContent='…';
    PME={name,team:tv?+tv:null,k:await pNewKey(),sent:{}};pSet(PME)}
  else if(a==='login')PS.login=true;
  else if(a==='cancel')PS.login=false;
  else if(a==='code'){try{const v=JSON.parse(decodeURIComponent(escape(atob(document.getElementById('pcode').value.trim()))));
      if(!v.name||!v.k||!v.k.n||!v.k.d)throw 0;PME={name:v.name,team:v.team||null,k:v.k,sent:{}};pSet(PME);PS.login=false}
    catch(e){PS.err=PX.badCode}}
  else if(a==='move')PS.move=!PS.move;
  else if(a==='copy'){const el=document.getElementById('pexp');try{await navigator.clipboard.writeText(el.value)}catch(e){el.select();document.execCommand('copy')}
    const b=document.querySelector('[data-pact="copy"]');if(b)b.textContent=PX.copied;return}
  else if(a==='logout'){if(!confirm(PX.logoutQ))return;PME=null;pSet(null);PS.move=false;PS.picks={}}
  render()}

function predictBind(h){if(h!=='tahmin')return;
  app.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{const [cid,key,id]=b.dataset.pg.split('|');(PS.picks[cid]=PS.picks[cid]||{})[key]=+id;
    PS.status[cid]=null;app.querySelectorAll(`[data-pg^="${cid}|${key}|"]`).forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  app.querySelectorAll('[data-psend]').forEach(b=>b.onclick=()=>pSend(b.dataset.psend));
  app.querySelectorAll('[data-pact]').forEach(b=>b.onclick=()=>pAct(b.dataset.pact));
  app.querySelectorAll('[data-ppast]').forEach(b=>b.onclick=()=>{PS.past=b.dataset.ppast;render()});
  const n=document.getElementById('pname');if(n)n.onkeydown=e=>{if(e.key==='Enter')pAct('start')}}

if(!PD){const a=document.querySelector('nav.tabs a[data-v="tahmin"]');if(a)a.remove()}
