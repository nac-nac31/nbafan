// ---------- Bu hafta: maç yayını görünümü (render_page bu dosyayı body içindeki /*__WEEK__*/ yerine koyar) ----------
const WX=EN?{
  cat:{PTS:'Points',REB:'Rebounds',AST:'Assists',STL:'Steals',BLK:'Blocks','3PM':'Threes','FG%':'FG%','FT%':'FT%',TO:'Turnovers',FPTS:'Fantasy points'},
  days:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],pct:n=>n+'%',wk:n=>`Week ${n}`,
  pick:'Which team is yours?',pickSub:'Pick once and the site opens with your matchup on this device.',skip:'Look around first',cancel:'Cancel',
  change:'Change team',choose:'Pick your team',back:'Back to my matchup',
  fav:o=>`You're favored against ${o}`,even:o=>`A toss-up with ${o}`,dog:o=>`You need an upset against ${o}`,vs:(a,b)=>`${a} meet ${b}`,plain:o=>`You're up against ${o}`,
  won:(o,s)=>`You beat ${o} ${s}`,lost:(o,s)=>`You lost to ${o} ${s}`,tied:(o,s)=>`You tied ${o} ${s}`,
  proj:'projected',now:'right now',fin:'final',bugProj:'Projected',bugNow:'Live score',bugFin:'Final',
  odds:n=>`Win probability ${n}`,end:(a,b)=>`Projected final ${a}-${b}`,
  cats:n=>n===1?'The numbers':`How the ${n} categories look`,
  noteP:c=>`Bars show the chance to win each category.${c?` Closest one: ${c}.`:''}`,noteL:c=>`Big numbers are the current totals, small ones the projected finish. Bars show the chance to win each category.${c?` Closest one: ${c}.`:''}`,
  noteF:'The colored side took the category.',noteTo:' Fewer turnovers wins.',
  dh:'Players on the floor each day',de:n=>`${n} player games left for each team.`,dn:(a,x,b,y)=>`${a} have ${x} player games left, ${b} have ${y}.`,
  others:'Other matchups',open:(a,b)=>`Open ${a} vs ${b}`,roster:n=>`${n} roster`,g:n=>n===1?'1 game':`${n} games`,none:'no games'
}:{
  cat:{PTS:'Sayı',REB:'Ribaund',AST:'Asist',STL:'Top çalma',BLK:'Blok','3PM':'Üçlük','FG%':'Şut %','FT%':'Serbest %',TO:'Top kaybı',FPTS:'Fantezi puanı'},
  days:['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],pct:n=>'%'+n,wk:n=>`${n}. hafta`,
  pick:'Hangi takım senin?',pickSub:'Bir kez seç, site bu cihazda hep kendi maçınla açılsın.',skip:'Seçmeden bak',cancel:'Vazgeç',
  change:'Takımı değiştir',choose:'Takımını seç',back:'Kendi maçıma dön',
  fav:o=>`${o} karşısında favorisin`,even:o=>`${o} ile başa baş bir hafta`,dog:o=>`${o} karşısında sürpriz lazım`,vs:(a,b)=>`${a} ve ${b} karşı karşıya`,plain:o=>`Bu hafta rakibin ${o}`,
  won:(o,s)=>`${o} maçı ${s} senin`,lost:(o,s)=>`${o} maçı ${s} rakibin`,tied:(o,s)=>`${o} maçı ${s} berabere`,
  proj:'tahmini skor',now:'şu an',fin:'maç sonucu',bugProj:'Tahmini skor',bugNow:'Şu anki skor',bugFin:'Maç bitti',
  odds:n=>`Kazanma ihtimali ${n}`,end:(a,b)=>`Tahmini son ${a}-${b}`,
  cats:n=>n===1?'Puan durumu':`${n===9?'Dokuz':n} kategoride durum`,
  noteP:c=>`Çubuklar kategoriyi kazanma ihtimalini gösterir.${c?` En yakın kategori: ${c}.`:''}`,noteL:c=>`Büyük sayılar şu anki durum, küçükler hafta sonu tahmini. Çubuklar kategoriyi kazanma ihtimalini gösterir.${c?` En yakın kategori: ${c}.`:''}`,
  noteF:'Renkli taraf kategoriyi aldı.',noteTo:' Top kaybında az olan kazanır.',
  dh:'Hangi gün kaç oyuncu sahada',de:n=>`İki takımın da ${n} oyuncu maçı var.`,dn:(a,x,b,y)=>`Kalan oyuncu maçı: ${a} ${x}, ${b} ${y}.`,
  others:'Ligin diğer maçları',open:(a,b)=>`${a} - ${b} maçını aç`,roster:n=>`${n} kadrosu`,g:n=>`${n} maç`,none:'maçı yok'
};
// Takımların kendi rengi: hepsi beyaz yazıyla okunur. Takım numarasına göre dağıtılır, sezon boyu değişmez.
const TEAM_COLORS=['#2F6B1F','#0067A8','#B84A00','#3A3A3F','#B31166','#006D77','#7A5F00','#0B4FC4','#B3122E','#0F5B46','#6E3F1F','#6B21A8','#1E3A8A','#7C2D12','#4A5A12','#8A2C6B'];
const TCOL=Object.fromEntries([...T].sort((a,b)=>a.id-b.id).map((t,i)=>[t.id,TEAM_COLORS[i%TEAM_COLORS.length]]));
// NBA forma renkleri: zemin, yazı, şerit. ESPN takım numarası sırasıyla; Sleeper kısaltma kullanır.
const PRO_AB=['ATL','BOS','NOP','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MIA','MIL','MIN','BKN','NYK','ORL','PHI','PHX','POR','SAC','SAS','OKC','UTA','WAS','TOR','MEM','CHA'];
const PRO_COL=['C8102E fff FDB927','007A33 fff fff','0C2340 fff C8102E','CE1141 fff 000','6F263D FFB81C FFB81C','0053BC fff 00285E','0E2240 FEC524 FEC524','1D42BA fff C8102E','1D428A FFC72C FFC72C','CE1141 fff 000','002D62 FDBB30 FDBB30','C8102E fff 1D428A','FDB927 552583 552583','98002E fff F9A01B','00471B EEE1C6 EEE1C6','0C2340 fff 78BE20','111 fff fff','006BB6 fff F58426','0077C0 fff 000','006BB6 fff ED174C','1D1160 fff E56020','E03A3E fff 000','5A2D81 fff 9AA3A8','C4CED4 000 000','007AC1 fff EF3B24','002B5C fff F9A01B','E31837 fff 002B5C','CE1141 fff 000','5D76A9 fff 12173F','00788C fff 1D1160'];
const jerseyName=n=>{const w=n.split(' ');while(w.length>1&&/^(jr|sr|ii|iii|iv)\.?$/i.test(w[w.length-1]))w.pop();return w.length>2&&/^(da|de|van|von)$/i.test(w[w.length-2])?w.slice(-2).join(' '):w[w.length-1]};
function jersey(p){const i=typeof p.pro==='number'?p.pro-1:PRO_AB.indexOf(p.pro),[bg,fg,tr]=(PRO_COL[i]||'555 fff fff').split(' ').map(x=>'#'+x),n=jerseyName(p.name);
  return `<svg class="w-j" viewBox="-2 -2 104 120" aria-hidden="true"><path d="M30 4 L38 2 Q50 12 62 2 L70 4 Q72 28 92 38 L92 111 Q50 117 8 111 L8 38 Q28 28 30 4Z" fill="${bg}" stroke="#fff" stroke-width="3"/><path d="M38 3 Q50 13 62 3 M31 5 Q29 29 9 39 M69 5 Q71 29 91 39 M9 104 Q50 110 91 104" fill="none" stroke="${tr}" stroke-width="3.5"/><text x="50" y="47" text-anchor="middle" font-size="${n.length>14?9.5:n.length>10?12:n.length>7?15:18}" font-weight="700" fill="${fg}">${esc(n.toLocaleUpperCase('en'))}</text>${p.no!=null?`<text x="50" y="93" text-anchor="middle" font-size="52" font-weight="900" fill="${fg}">${esc(p.no)}</text>`:''}</svg>`}
const isOut=p=>['Sakat','Out','IR','Ceza','Susp.'].includes(p.inj)||p.slot==='IR';
const squad=id=>P.filter(p=>p.team===id).sort((a,b)=>b.val-a.val);
const stars=id=>{const all=squad(id),fit=all.filter(p=>!isOut(p)&&p.left!==0);return (fit.length>2?fit:all).slice(0,3)};

const WK={view:null,last:false,pick:false,skip:false};
function weekPicker(my){
  return `<section class="w-pick"><div class="w-in w-lead"><div><h2 class="w-h1">${WX.pick}</h2><p>${WX.pickSub}</p></div><button type="button" class="w-btn" data-wk="${my!=null?'cancel':'skip'}">${my!=null?WX.cancel:WX.skip}</button></div>
  <div class="w-teams">${[...T].sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(t=>`<button type="button" data-pick="${t.id}" style="background:${TCOL[t.id]}"><span><b>${esc(t.name)}</b>${rec(t.mrec)}</span>${squad(t.id).slice(0,1).map(jersey).join('')}</button>`).join('')}</div></section>`}

// Maçı seçilen takımın tarafından okur: önce o takım, sonra rakibi.
function weekMatch(ms,id){const m=ms.find(x=>x.home===id||x.away===id);if(!m)return null;const f=m.away===id,P2=m.proj,two=a=>f?[a[1],a[0]]:[a[0],a[1]];
  return {A:byId[id],B:byId[f?m.home:m.away],score:two(m.score),win:P2?(f?1-P2.win:P2.win):null,pscore:P2?two(P2.score):null,
    cats:m.cats.map(k=>({c:k.c,a:f?k.a:k.h,b:f?k.h:k.a,r:k.r==='T'?0:(k.r==='H')!==f?1:-1,q:P2?(f?1-P2.pc[k.c]:P2.pc[k.c]):null,mu:P2?two(P2.mu).map(x=>x[k.c]):null}))}}

function weekTop(started){
  const my=getMy()??memMy;
  if(WK.pick||(my==null&&!WK.skip))return {pick:true,html:weekPicker(my)};
  const prev=DATA.lastWeek&&DATA.lastWeek.matchups.length?DATA.lastWeek:null, last=WK.last&&!!prev, src=last?prev:CUR, ms=src.matchups;
  const tight=ms[0].proj?[...ms].sort((a,b)=>Math.abs(a.proj.win-.5)-Math.abs(b.proj.win-.5))[0]:ms[0];
  const m=weekMatch(ms,WK.view??my)||weekMatch(ms,my)||weekMatch(ms,tight.home), A=m.A,B=m.B,ca=TCOL[A.id],cb=TCOL[B.id];
  const own=A.id===my, pre=!last&&!started&&m.pscore, s=pre?m.pscore:m.score, st=last?WX.fin:pre?WX.proj:WX.now;
  const p=m.win==null?null:Math.round(m.win*100), sc=s[0]+'-'+s[1];
  const lead=!own?(last?`${A.name} ${sc} ${B.name}`:WX.vs(A.name,B.name)):last?(s[0]>s[1]?WX.won:s[0]<s[1]?WX.lost:WX.tied)(B.name,sc):p==null?WX.plain(B.name):(p>=60?WX.fav:p>40?WX.even:WX.dog)(B.name);
  const side=(t,v,cls)=>`<div class="w-side ${cls}" style="background:${cls==='b'?cb:ca}"><div class="w-nm"><h3><a href="${link(t)}">${esc(t.name)}</a></h3><p>${rec(t.mrec)}, ${st}</p></div><div class="w-big${String(v).length>2?' sm':''}">${v}</div><div class="w-js">${stars(t.id).map(jersey).join('')}</div></div>`;
  const cl=NC>1&&!last&&p!=null?[...m.cats].sort((x,y)=>Math.abs(x.q-.5)-Math.abs(y.q-.5))[0]:null, cname=c=>WX.cat[c]||c;
  const to=last&&m.cats.some(k=>k.c==='TO')?WX.noteTo:'';
  const row=k=>{const bar=!last&&k.q!=null, x=bar?k.q*100:k.a/Math.max(k.a,k.b,1e-9)*100, y=bar?100-x:k.b/Math.max(k.a,k.b,1e-9)*100;
    const la=bar?k.q>=.5:k.r>=0, lb=bar?k.q<=.5:k.r<=0, v=pre?k.mu:[k.a,k.b], sub=i=>!last&&!pre&&k.mu?`<small>${fmt(k.c,k.mu[i])}</small>`:'';
    const da=pre?la:k.r>=0, db=pre?lb:k.r<=0;
    return `<li><b class="${da?'':'lo'}">${fmt(k.c,v[0])}${sub(0)}</b><i class="l" style="width:${x.toFixed(1)}%;${la?`background:${ca}`:''}"></i><span>${esc(cname(k.c))}${bar?`<em class="vh">${WX.odds(WX.pct(Math.round(x)))}</em>`:''}</span><i style="width:${y.toFixed(1)}%;${lb?`background:${cb}`:''}"></i><b class="r${db?'':' lo'}">${fmt(k.c,v[1])}${sub(1)}</b></li>`};
  const others=ms.filter(x=>x.home!==A.id&&x.away!==A.id).map(x=>{const h=byId[x.home],a=byId[x.away],pj=x.proj&&!last&&!started,v=pj?[WX.pct(Math.round(x.proj.win*100)),WX.pct(100-Math.round(x.proj.win*100))]:x.score;
    return `<button type="button" data-wv="${x.home===my||x.away===my?my:x.home}" aria-label="${esc(WX.open(h.name,a.name))}"><span style="background:${TCOL[h.id]}">${esc(h.name)}<b>${v[0]}</b></span><span style="background:${TCOL[a.id]}">${esc(a.name)}<b>${v[1]}</b></span></button>`}).join('');
  const tag=q=>isOut(q)?`<small class="out">${esc(q.inj||'IR')}</small>`:last||q.left==null?'':`<small>${q.inj?esc(q.inj)+', ':''}${q.left?WX.g(q.left):WX.none}</small>`;
  const roster=squad(A.id);
  return {html:`<section class="w-top"><div class="w-in w-lead"><h2 class="w-h1">${esc(lead)}</h2><div class="w-act">${prev?`<div class="w-seg" role="group"><button type="button" data-wk="last" aria-pressed="${last}">${WX.wk(prev.week)}</button><button type="button" data-wk="now" aria-pressed="${!last}">${WX.wk(CUR.week)}</button></div>`:''}<button type="button" class="w-btn" data-wk="${my!=null&&!own?'mine':'pick'}">${my==null?WX.choose:own?WX.change:WX.back}</button></div></div>
   <div class="w-hero" id="w-hero">${side(A,s[0],'a')}${side(B,s[1],'b')}<svg class="w-court" viewBox="0 0 1360 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M680 0V480"/><circle cx="680" cy="150" r="58"/></svg></div>
   ${last||p==null?'':`<div class="w-odds"><div style="width:${Math.min(76,Math.max(24,p))}%">${p>=40?WX.odds(WX.pct(p)):WX.pct(p)}</div><div>${pre?'':`<span>${WX.end(...m.pscore)}</span>`}${WX.pct(100-p)}</div></div>`}</section>
  <div class="w-in w-two"><section class="w-tape"><h2>${WX.cats(NC)}</h2><p>${last?WX.noteF+to:p==null?'':(pre?WX.noteP:WX.noteL)(cl?(EN&&cl.c.includes('%')?cl.c:cname(cl.c).toLocaleLowerCase(EN?'en':'tr')):'')}</p><ul>${m.cats.map(row).join('')}</ul></section>${last?'':weekDays(A,B)}</div>
  ${others?`<section class="w-oth"><div class="w-in"><h2>${WX.others}</h2><div>${others}</div></div></section>`:''}
  ${roster.length?`<section class="w-in w-ros"><h2>${esc(WX.roster(A.name))}</h2><ul>${roster.map(q=>`<li>${jersey(q)}<b>${esc(q.name)}</b>${tag(q)}</li>`).join('')}</ul></section>`:''}
  <a class="w-bug" id="w-bug" href="#bu-hafta" hidden><span style="background:${ca}">${esc(A.abbrev||A.name.slice(0,4))} <b>${s[0]}</b></span><span style="background:${cb}">${esc(B.abbrev||B.name.slice(0,4))} <b>${s[1]}</b></span><span>${last?WX.bugFin:pre?WX.bugProj:WX.bugNow}</span></a>`}}

// Kalan günlerde sahaya çıkacak oyuncu sayısı: haftalık tahminle aynı kural (sakatlar hariç, günde en fazla ilk 10)
function weekDays(A,B){const S=DATA.weekSim;if(!S||!S.days||!S.days.length)return '';const out=new Set(S.out),end=(CUR.days||S.days).slice(-1)[0];
  const cnt=t=>{const l=squad(t.id).filter(p=>!out.has(p.id));return S.days.map(d=>Math.min(S.slots,l.filter(p=>(S.games[p.pro]||[]).includes(d)).length))};
  const a=cnt(A),b=cnt(B),sum=x=>x.reduce((p,c)=>p+c,0),mx=Math.max(1,...a,...b),bar=(n,c)=>`<div><b>${n}</b><i style="height:${Math.round(n/mx*220)}px;background:${c}"></i></div>`;
  return `<section class="w-days"><h2>${WX.dh}</h2><p>${sum(a)===sum(b)?WX.de(sum(a)):esc(WX.dn(A.name,sum(a),B.name,sum(b)))}</p><div style="grid-template-columns:repeat(${S.days.length},minmax(0,1fr))">${S.days.map((d,i)=>`<div><div class="p">${bar(a[i],TCOL[A.id])}${bar(b[i],TCOL[B.id])}</div><span>${WX.days[(((6-(end-d))%7)+7)%7]}</span></div>`).join('')}</div></section>`}

let weekObs=null;
function weekBind(v){if(weekObs){weekObs.disconnect();weekObs=null}
  if(v!=='bu-hafta')return;
  const go=()=>{render();window.scrollTo(0,0)};
  app.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>{const k=b.dataset.wk;
    if(k==='last'||k==='now'){WK.last=k==='last';render();return}
    if(k==='skip')WK.skip=true;if(k==='mine')WK.view=null;WK.pick=k==='pick';go()});
  app.querySelectorAll('[data-wv]').forEach(b=>b.onclick=()=>{WK.view=+b.dataset.wv;go()});
  app.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{WK.pick=false;WK.view=null},{capture:true}));
  const hero=document.getElementById('w-hero'),bug=document.getElementById('w-bug');
  if(!hero||!bug)return;
  bug.onclick=e=>{e.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
  if('IntersectionObserver' in window){weekObs=new IntersectionObserver(([x])=>{bug.hidden=x.isIntersecting});weekObs.observe(hero)}}
