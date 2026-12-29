/* THE FORGE – read-only Season Final player view. No league writes. */
export const GRAND_SCORE_FIELD='grandScoreLiveJson';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canonical=n=>{const k=String(n??'').normalize('NFKC').trim().toLowerCase();return ({toni:'sheriff',brocki:'brocksen',tobi:'twobeers'}[k]||k)};
const signed=n=>n>0?'+'+n:String(n);
const modes={hs:'HS',x01:'301',gotcha:'Gotcha',bermuda:'Berm.'};
const phases=['throw-order','result','mode','joker','playing','finished','reset'];
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=100;
const validRev=n=>Number.isSafeInteger(n)&&n>=1;
const index=i=>Number.isInteger(i)&&i>=0&&i<6;
const text=(s,n=250)=>typeof s==='string'&&s.length>0&&s.length<=n;
export function decodeGrandScore(raw){
  if(typeof raw!=='string'||raw.length>300000)return null;
  try{
    const s=JSON.parse(raw);
    if(s.schema!==1||!validId(s.eventId)||!validRev(s.revision)||!phases.includes(s.phase))return null;
    if(s.phase==='reset')return s;
    if(!Array.isArray(s.teams)||s.teams.length!==6||!s.teams.every(t=>text(t.name,60)&&Array.isArray(t.members)&&t.members.length>=2&&t.members.length<=3&&t.members.every(m=>text(m.name,60)&&typeof m.guest==='boolean')))return null;
    if(!Array.isArray(s.rounds)||!s.rounds.length||s.rounds.length>100||!s.rounds.every(r=>Object.hasOwn(modes,r.mode)&&text(r.name,100)&&text(r.detail,160)&&r.sign===(r.mode==='x01'?-1:1)))return null;
    if(!Array.isArray(s.results)||s.results.length>s.rounds.length||!s.results.every((r,i)=>r.index===i&&Array.isArray(r.delta)&&r.delta.length===6&&r.delta.every(Number.isSafeInteger)))return null;
    if(s.phase==='finished' ? s.results.length!==s.rounds.length : s.results.length>=s.rounds.length)return null;
    if(!Array.isArray(s.order)||!(s.order.length===0||s.order.length===6&&s.order.every(index)&&new Set(s.order).size===6))return null;
    if(s.joker!==null&&(!s.joker||!index(s.joker.owner)||!text(s.joker.name,100)||!text(s.joker.rule,2500)||!['power','debuff'].includes(s.joker.type)||typeof s.joker.used!=='boolean'))return null;
    if(s.jokerOwner!==null&&!index(s.jokerOwner))return null;
    if(s.phase==='finished'&&(s.joker||s.order.length))return null;
    return s;
  }catch{return null}
}
// Optimistic single-writer protection. No empty draft may clear an existing event;
// only a confirmed reset of the matching local event can replace it.
export function decideGrandScoreWrite(remoteRaw,nextRaw){
  const next=decodeGrandScore(nextRaw),remote=decodeGrandScore(remoteRaw);
  if(!next)throw Error('Ungültiger Turnierstand.');
  if(!remote){if(remoteRaw)throw Error('Unbekannter Cloud-Turnierstand.');return true;}
  if(remote.eventId===next.eventId){
    if(next.revision<remote.revision||remote.phase==='reset'&&next.phase!=='reset')throw Error('Ein neuerer Turnierstand existiert bereits. Bitte das ursprüngliche Admin-Gerät verwenden.');
    if(next.revision===remote.revision){if(remoteRaw===nextRaw)return false;throw Error('Abweichender Turnierstand mit gleicher Revision.');}
    return true;
  }
  if(next.phase!=='reset'&&next.replaces?.eventId===remote.eventId&&validRev(next.replaces.revision)&&next.replaces.revision>=remote.revision&&(remote.phase==='reset'||next.replaces.revision>remote.revision))return true;
  throw Error('Ein anderes Turnier wurde bereits veröffentlicht. Bitte das ursprüngliche Admin-Gerät verwenden und dort ggf. zurücksetzen.');
}
export function grandScoreRankings(s){
  const a=s.teams.map((team,i)=>({i,team,total:s.results.reduce((n,r)=>n+r.delta[i],0)})).sort((a,b)=>b.total-a.total||a.i-b.i);
  return a.map(t=>({...t,rank:a.findIndex(x=>x.total===t.total)+1}));
}
export function ownGrandScoreTeam(s,name){const k=canonical(name);return k?s.teams.findIndex(t=>t.members.some(m=>!m.guest&&canonical(m.name)===k)):-1;}
const trophy='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v6M7 21h10"/></svg>';
const bolt='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m13 2-9 12h7l-1 8 10-12h-7z"/></svg>';
const roundName=r=>r.mode==='gotcha'?'Gotcha 301 DO':r.mode==='x01'?'301 Master Out':r.name;
const phaseText={ 'throw-order':'Ausbullen','result':'Rundenwechsel','mode':'Nächste Runde','joker':'Jokerwahl','playing':'Runde läuft','finished':'Abgeschlossen' };
const memberNames=t=>t.members.map(m=>esc(m.name)+(m.guest?' <span class="gs-guest">(Gast)</span>':'')).join(' · ');
const status=(s,cached)=>cached?'<span class="gs-live-label">OFFLINE · Letzter Stand</span>':s.phase==='finished'?'<span class="gs-live-label">ABGESCHLOSSEN</span>':'<span class="gs-live-label"><span class="gs-live-dot"></span>LIVE</span>';
function podium(s,rank){
  if(s.phase!=='finished')return '';
  const leaders=rank.filter(t=>t.rank===1);
  return `<section class="gs-panel gs-podium"><div class="gs-section-label">TURNIERERGEBNIS</div><h3>${leaders.length===1?'🏆 '+esc(leaders[0].team.name)+' gewinnt!':'Gleichstand an der Spitze · Decider erforderlich'}</h3><div class="gs-podium-grid">${rank.filter(t=>t.rank<=3).map(t=>`<div class="gs-podium-place gs-place-${t.rank}"><b>${t.rank}.</b><strong>${esc(t.team.name)}</strong><small>${t.total} PKT</small></div>`).join('')}</div></section>`;
}
export function grandScoreDashboardHTML(s,name,cached=false){
  const current=s.rounds[s.results.length],ranking=grandScoreRankings(s),own=ownGrandScoreTeam(s,name),mine=ranking.find(t=>t.i===own),done=s.phase==='finished';
  return `<button type="button" class="gs-dashboard-card" data-gs-open aria-label="The Grand Score – ${done?'Turnierergebnis':'Live-Übersicht'} öffnen"><span class="gs-live-label">${cached?'OFFLINE · Letzter Stand':done?'TURNIER ABGESCHLOSSEN':'<span class="gs-live-dot"></span>TURNIER LÄUFT'}</span><span class="gs-hero-row"><span><strong>THE GRAND SCORE</strong><small>Saisonabschlussturnier · 29.12.2026</small></span>${trophy}</span><span class="gs-summary"><span>${done?'Runden abgeschlossen':'Runde'} <b>${done?s.rounds.length:s.results.length+1} / ${s.rounds.length}</b></span><b>${done?'Endstand':esc(roundName(current))}</b></span>${mine?`<span class="gs-own-overview">Dein Team: ${esc(mine.team.name)}${s.results.length?' · Platz '+mine.rank:''}</span>`:''}<span class="gs-cta">${done?'Zum Turnierergebnis':'Zur Live-Übersicht'} <span aria-hidden="true">→</span></span></button>`;
}
export function grandScoreDetailHTML(s,name,cached=false,tab='score'){
  const rank=grandScoreRankings(s),own=ownGrandScoreTeam(s,name),done=s.phase==='finished',n=s.results.length,r=s.rounds[n];
  const heading=`<button type="button" class="gs-back" data-gs-close>← Dashboard</button><header class="gs-heading"><h2>THE GRAND SCORE</h2>${status(s,cached)}</header>`;
  const progress=`<section class="gs-panel gs-round"><div class="gs-round-top"><div><small>${done?'TURNIER ABGESCHLOSSEN':'RUNDE '+(n+1)+' VON '+s.rounds.length+' · '+phaseText[s.phase].toUpperCase()}</small><div class="gs-round-title">${done?'Alle Runden gewertet':esc(roundName(r))}</div></div>${done?'':`<span class="gs-sign ${r.sign<0?'negative':''}">${r.sign<0?'− Restpunkte':'+ Punkte'}</span>`}</div><div class="gs-round-track" aria-label="Spielplan">${s.rounds.map((m,i)=>`<span class="gs-step ${i<n?'done':i===n?'now':''}" ${i===n?'aria-current="step"':''} aria-label="Runde ${i+1}: ${esc(roundName(m))}"><b>${i<n?'✓':i+1}</b>${modes[m.mode]} ${m.sign>0?'+':'−'}</span>`).join('')}</div></section>`;
  const joker=done?'':s.joker?`<section class="gs-panel gs-joker ${s.joker.type==='debuff'?'gs-debuff':''}"><span class="gs-joker-icon">${bolt}</span><div><small>UNDERDOG PRIVILEGE · ${esc(s.teams[s.joker.owner].name)}</small><strong>${esc(s.joker.name)}${s.joker.used?' · verbraucht':''}</strong><p>${esc(s.joker.rule)}</p></div></section>`:n>0&&s.jokerOwner!==null?`<section class="gs-panel gs-joker"><span class="gs-joker-icon">${bolt}</span><div><small>UNDERDOG PRIVILEGE · ${esc(s.teams[s.jokerOwner].name)}</small><strong>Jokerwahl steht an</strong><p>Das Team wählt einen von drei zufälligen Jokern.</p></div></section>`:'';
  const order=done?'':`<section class="gs-panel gs-order"><h3 class="gs-section-label">ANWURFREIHENFOLGE</h3>${s.order.length?`<div class="gs-order-grid">${s.order.map((i,p)=>`<div><b>${p+1}</b><span>${esc(s.teams[i].name)}</span></div>`).join('')}</div>`:'<p>Die Teams bullen gerade aus.</p>'}</section>`;
  const tabs=[['score','Live-Wertung'],['teams','Teams'],['rounds','Ergebnisse']].map(([key,label])=>`<button type="button" role="tab" data-gs-tab="${key}" aria-selected="${tab===key}" aria-controls="gs-tab-content">${done&&key==='score'?'Endwertung':label}</button>`).join('');
  const scores=`<section class="gs-panel gs-rank"><div class="gs-rank-head"><span>#</span><span>TEAM</span><span>PKT</span></div>${rank.map(t=>`<div class="gs-rank-row ${t.i===own?'mine':''} ${n&&t.rank===1?'leader':''}"><span class="gs-rank-pos">${n?t.rank:'–'}</span><span><strong>${esc(t.team.name)}${t.i===own?' <small class="gs-own">· DEIN TEAM</small>':''}</strong><small class="gs-member">${memberNames(t.team)}</small></span><b class="gs-points">${t.total}</b></div>`).join('')}<p class="gs-rank-note">${done?'Offizielle Turnierwertung':n?'Stand nach Runde '+n+' · Aktualisierung nach jeder Runde':'Noch keine Runde gewertet'}</p></section>`;
  const teams=`<section class="gs-panel gs-team-grid">${s.teams.map((t,i)=>`<article class="gs-team-box ${i===own?'mine':''}"><strong>${esc(t.name)}</strong>${t.members.map(m=>`<div>${esc(m.name)}${m.guest?' <small class="gs-guest">Gast</small>':''}</div>`).join('')}${i===own?'<small class="gs-own">DEIN TEAM</small>':''}</article>`).join('')}</section>`;
  const results=`<section class="gs-panel gs-history"><h3>Abgeschlossene Runden</h3>${n?`<div class="gs-history-scroll" tabindex="0" aria-label="Rundenergebnisse, horizontal scrollbar"><table><thead><tr><th>Team</th>${s.results.map((a,i)=>`<th title="${esc(roundName(s.rounds[i]))}">R${i+1}<small>${modes[s.rounds[i].mode]}</small></th>`).join('')}<th>Gesamt</th></tr></thead><tbody>${rank.map(t=>`<tr><th scope="row">${esc(t.team.name)}</th>${s.results.map(a=>`<td class="${a.delta[t.i]<0?'negative':'positive'}">${signed(a.delta[t.i])}</td>`).join('')}<td><b>${t.total}</b></td></tr>`).join('')}</tbody></table></div>`:'<p>Noch keine Ergebnisse.</p>'}</section>`;
  return `${heading}${progress}${podium(s,rank)}${joker}${order}<div class="gs-tabbar" role="tablist" aria-label="Turnierübersicht">${tabs}</div><div id="gs-tab-content" role="tabpanel" aria-label="${tab==='score'?'Wertung':tab==='teams'?'Teams':'Ergebnisse'}">${tab==='teams'?teams:tab==='rounds'?results:scores}</div>`;
}
// The only user actions change local screen/tab selection. Data enters via the app's read listener.
export function mountGrandScorePlayer({tile,detail,dashboard,ownName,onOpen=()=>window.scrollTo(0,0)}){
  let snapshot=null,cached=false,tab='score',opened=false,lastRaw=null,lastName='';
  function paint(){
    const visible=!!snapshot&&snapshot.phase!=='reset';
    if(!visible){opened=false;tile.hidden=true;detail.hidden=true;dashboard.classList.remove('forge-grand-score-active');tile.replaceChildren();detail.replaceChildren();return;}
    const name=ownName();tile.hidden=opened;detail.hidden=!opened;dashboard.classList.toggle('forge-grand-score-active',opened);
    tile.innerHTML=grandScoreDashboardHTML(snapshot,name,cached);
    if(opened)detail.innerHTML=grandScoreDetailHTML(snapshot,name,cached,tab);
    lastName=name;
  }
  const close=()=>{if(opened){opened=false;paint();onOpen();}};
  tile.addEventListener('click',e=>{if(snapshot&&snapshot.phase!=='reset'&&e.target.closest('[data-gs-open]')){opened=true;tab='score';paint();onOpen();detail.querySelector('[data-gs-close]')?.focus({preventScroll:true});}});
  detail.addEventListener('click',e=>{if(e.target.closest('[data-gs-close]')){close();tile.querySelector('[data-gs-open]')?.focus({preventScroll:true});return;}const b=e.target.closest('[data-gs-tab]');if(b&&['score','teams','rounds'].includes(b.dataset.gsTab)){tab=b.dataset.gsTab;paint();detail.querySelector('[data-gs-tab="'+tab+'"]')?.focus({preventScroll:true});}});
  return {set(raw,offline=false){if(raw===lastRaw&&offline===cached&&ownName()===lastName)return;lastRaw=raw;cached=offline;snapshot=decodeGrandScore(raw);paint();},clear(){lastRaw=null;lastName='';snapshot=null;cached=false;tab='score';opened=false;paint();},close,refresh(){if(snapshot&&ownName()!==lastName)paint();},markOffline(){if(snapshot&&!cached){cached=true;paint();}}};
}
