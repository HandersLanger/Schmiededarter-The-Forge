/* THE FORGE – The Grand Score. Isolated admin-only, manually scored event. */
export const rounds = [
  {name:'Highscore', detail:'12 Darts · 4 Aufnahmen je Team', mode:'hs', max:720, sign:1, end:'Nach vier Aufnahmen je Team'},
  {name:'301 Master Out', detail:'301 MO · Restscore', mode:'x01', max:301, sign:-1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'Gotcha 301', detail:'301 Double Out · Endscore', mode:'gotcha', max:301, sign:1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'301 Master Out', detail:'301 MO · Restscore', mode:'x01', max:301, sign:-1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'Bermuda', detail:'Reguläre Runden · Endscore', mode:'bermuda', max:999999, sign:1, end:'Nach der letzten regulären Runde'},
  {name:'Highscore-Finale', detail:'18 Darts · 6 Aufnahmen je Team', mode:'hs', max:1080, sign:1, end:'Nach sechs Aufnahmen je Team'}
];
const ALL=['hs','x01','gotcha','bermuda'], POS=['hs','gotcha','bermuda'], OPEN=['hs','x01','gotcha'];
const card=(id,name,type,modes,rule,extra={})=>({id,name,type,modes,rule,...extra});
export const deck=[
  card(1,'Iron Shield','power',['x01'],'Nur die Hälfte des eigenen Restscores wird abgezogen (abrunden).'),
  card(2,'Golden Reserve','power',ALL,'75 Turnierpunkte zusätzlich.'),
  card(3,'Fireproof','power',['x01'],'Bis zu 100 eigene Restpunkte bleiben straffrei.'),
  card(4,'Overdrive','power',POS,'25 % zusätzliche eigene erspielte Punkte (auf ganze Punkte gerundet).'),
  card(5,'Last Strike','debuff',['hs'],'Die letzte Aufnahme des Joker-Teams zählt auch normal zum eigenen Highscore und wird ALLEN Gegnern jeweils abgezogen.',{extra:'Letzte Aufnahme des Joker-Teams',max:180}),
  card(6,'Safety Net','power',POS,'Mindestens 100 Punkte für das Joker-Team in dieser Disziplin.'),
  card(7,'Extra Ammunition','power',['hs'],'Nach Spielende drei zusätzliche Darts; deren Score wird dem Joker-Team gutgeschrieben.',{extra:'Score der Zusatzaufnahme',max:180}),
  card(8,'Easy Finish','power',['x01'],'Straight Out statt Master Out. Noch nicht in die Auslosung aufgenommen: Autodarts erkennt das individuelle Checkout nicht.',{unavailable:true}),
  card(9,'Second Chance','power',ALL,'Einmalig direkt nach der eigenen Aufnahme und vor dem Teamwechsel entscheiden: Aufnahme zurücksetzen, alle drei Darts erneut werfen. Nur die Wiederholung zählt. Bei bereits beendeter Partie nicht mehr einsetzbar.'),
  card(10,'Lucky Seven','power',ALL,'Sieben Bonuspunkte pro eigenem Treffer im 7er-Segment. Noch nicht in die Auslosung aufgenommen: zusätzliche Trefferliste nötig.',{unavailable:true}),
  card(11,'Blackout 20','debuff',OPEN,'Single, Double und Triple 20 sind für alle Gegner gesperrt. Treffer als Miss erfassen.'),
  card(12,'Blackout 19','debuff',OPEN,'Single, Double und Triple 19 sind für alle Gegner gesperrt. Treffer als Miss erfassen.'),
  card(13,'Blackout 18','debuff',OPEN,'Single, Double und Triple 18 sind für alle Gegner gesperrt. Treffer als Miss erfassen.'),
  card(14,'Triple Lock','debuff',OPEN,'Alle Triple-Felder sind für alle Gegner gesperrt. Treffer als Miss erfassen.'),
  card(15,'Double Trouble','debuff',['x01'],'Alle Gegner dürfen nur mit einem Double (inkl. Bullseye) auschecken. Ungültigen Finish-Dart als Miss korrigieren, bevor das Spiel beendet wird.'),
  card(16,'Bull Lock','debuff',OPEN,'Single Bull und Bullseye zählen für alle Gegner als Miss.'),
  card(17,'Dead Zone','debuff',OPEN,'Alle Treffer auf 1 bis 5 (Single, Double, Triple) zählen für alle Gegner als Miss.'),
  card(18,'Cold Steel','debuff',POS,'Alle Gegner erhalten 85 % ihres erspielten Endstands (auf ganze Punkte gerundet).'),
  card(19,'Broken Arrow','debuff',ALL,'Der erste Dart jeder gegnerischen Aufnahme wird direkt als Miss erfasst.'),
  card(20,'Bull Challenge','power',ALL,'Vor Spielbeginn drei Würfe aufs Bull: Single Bull +25, Bullseye +50, Rest 0. Bonus außerhalb von Autodarts.',{extra:'Erzielter Bull-Bonus (0–150)',max:150,step:25}),
  card(21,'Left Hand Curse','debuff',ALL,'Der erste Dart jeder gegnerischen Aufnahme wird mit der ungewohnten Hand geworfen.'),
  card(22,'Tax Collector','debuff',ALL,'Allen Gegnern werden jeweils 50 Turnierpunkte abgezogen.'),
  card(23,'Double Lock','debuff',['hs'],'Alle Double-Felder zählen für alle Gegner als Miss; nur Highscore, damit kein Checkout blockiert wird.'),
  card(24,'Odd World','debuff',['hs'],'Alle ungeraden Zahlensegmente zählen für alle Gegner als Miss. Bull bleibt erlaubt. Nur Highscore.'),
  card(25,'Even Hell','debuff',['hs'],'Alle geraden Zahlensegmente zählen für alle Gegner als Miss. Bull bleibt erlaubt. Nur Highscore.'),
  card(26,'Cold Start','debuff',ALL,'Gegner beginnen nur ihre erste Aufnahme mit zwei Miss; danach normal weiterspielen.',{candidate:true}),
  card(27,'Triple or Nothing','debuff',OPEN,'In der ersten gegnerischen Aufnahme zählen nur Triple-Treffer. Danach normal weiterspielen.',{candidate:true}),
  card(28,'Reload','power',ALL,'Einmalig einen einzelnen Dart unmittelbar wiederholen. Noch nicht freigegeben: Einzelwurf-Wiederholung nicht bestätigt.',{candidate:true,unavailable:true})
];
const byId=id=>deck.find(c=>c.id===id);
const pick=(arr,random=Math.random)=>{const copy=[...arr];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy};
const emptyResults=()=>Array(6).fill('');
const canonical=name=>{const key=String(name??'').normalize('NFKC').trim().toLowerCase();return key==='toni'?'sheriff':key==='brocki'?'brocksen':key==='tobi'?'twobeers':key};
const emptySignup=()=>({loaded:false,players:[],guests:[],knownGuests:[]});
/* Tournament attendance is chosen exclusively by the administrator. */
export function rosterSelection(source,previous=emptySignup()){
  const roster=new Map(),old=new Map((previous.players||[]).map(p=>[canonical(p.name),p]));
  for(const name of source.roster||[])if(canonical(name)&&!roster.has(canonical(name)))roster.set(canonical(name),String(name).trim());
  const players=[...roster].map(([key,name])=>({key,name,selected:old.get(key)?.selected===true})).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const guests=(previous.guests||[]).filter(g=>g.included!==false&&(!String(g.id).startsWith('invite:')||String(g.name||'').trim())).map((g,i)=>({id:String(g.id).startsWith('invite:')?'manual:migrated:'+i:g.id,name:g.name||'',included:g.included!==false}));
  const knownGuests=[...new Set((source.knownGuests||[]).map(n=>String(n).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
  return {loaded:true,players,guests,knownGuests};
}
export function selectedParticipants(signup){
  if(!signup.loaded)throw Error('Bitte zuerst die Spielerübersicht laden.');
  const players=signup.players.filter(p=>p.selected).map(p=>({name:p.name.trim(),guest:false}));
  const guests=signup.guests.filter(g=>g.included).map(g=>({name:g.name.trim(),guest:true}));
  if(guests.some(g=>!g.name))throw Error('Bitte alle anwesenden Gäste namentlich eintragen oder als nicht erschienen markieren.');
  const roster=new Set(signup.players.map(p=>canonical(p.name)));
  if(guests.some(g=>roster.has(canonical(g.name))))throw Error('Ein Ligaspieler steht als Gast in der Liste. Bitte über die Teilnehmerauswahl hinzufügen.');
  const all=[...players,...guests];
  if(new Set(all.map(p=>canonical(p.name))).size!==all.length)throw Error('Bitte doppelte Teilnehmer- oder Gastnamen entfernen.');
  if(all.length<12||all.length>14)throw Error('Für sechs Teams sind 12–14 Teilnehmer erforderlich.');
  return all;
}
export function drawTeams(participants,random=Math.random){
  if(participants.length<12||participants.length>14||new Set(participants.map(p=>canonical(p.name))).size!==participants.length||participants.some(p=>!canonical(p.name)))throw Error('12–14 eindeutige Teilnehmer erforderlich.');
  const shuffled=pick(participants,random),extra=new Set(pick([0,1,2,3,4,5],random).slice(0,participants.length-12));
  let cursor=0;
  return Array.from({length:6},(_,i)=>({name:'Team '+(i+1),members:shuffled.slice(cursor,cursor+=extra.has(i)?3:2).map(p=>p.name)}));
}
export function newEvent(){
  return {version:1,setupMode:'selection',signup:emptySignup(),guestNames:[],teams:Array.from({length:6},(_,i)=>({name:'Team '+(i+1),members:['','','']})),started:false,order:[0,1,2,3,4,5],results:[],pending:null,enabled:deck.filter(c=>!c.unavailable).map(c=>c.id)};
}
export function rankings(state){
  const sums=Array(6).fill(0);
  for(const r of state.results) r.delta.forEach((v,i)=>{sums[i]+=v});
  return sums.map((total,i)=>({i,total})).sort((a,b)=>b.total-a.total||a.i-b.i);
}
export function makePending(state,random=Math.random){
  const index=state.results.length;
  if(index>=rounds.length)return null;
  let owner=null,offers=[];
  if(index){
    const standings=rankings(state), low=standings[standings.length-1].total;
    owner=pick(standings.filter(t=>t.total===low),random)[0].i;
    offers=pick(deck.filter(c=>!c.unavailable&&state.enabled.includes(c.id)&&c.modes.includes(rounds[index].mode)),random).slice(0,3).map(c=>c.id);
  }
  return {index,owner,offers,joker:null,raw:emptyResults(),extra:'',used:false};
}
export function calculate(round,raw,owner=null,joker=null,extra=0){
  const delta=raw.map(x=>x*round.sign);
  if(!joker)return delta;
  switch(joker){
    case 1:delta[owner]=-Math.floor(raw[owner]/2);break;
    case 2:delta[owner]+=75;break;
    case 3:delta[owner]=-Math.max(0,raw[owner]-100);break;
    case 4:delta[owner]=Math.round(raw[owner]*1.25);break;
    case 5:for(let i=0;i<6;i++)if(i!==owner)delta[i]-=extra;break;
    case 6:delta[owner]=Math.max(100,delta[owner]);break;
    case 7:case 20:delta[owner]+=extra;break;
    case 18:for(let i=0;i<6;i++)if(i!==owner)delta[i]=Math.round(delta[i]*.85);break;
    case 22:for(let i=0;i<6;i++)if(i!==owner)delta[i]-=50;break;
  }
  return delta.map(n=>n===0?0:n);
}
export function validateTeams(teams){
  const members=teams.flatMap(t=>t.members.map(s=>s.trim()).filter(Boolean));
  if(teams.some(t=>!t.name.trim()||t.members.filter(s=>s.trim()).length<2)||members.length<12||members.length>14)
    throw Error('Sechs feste Teams mit je 2–3 Personen und insgesamt 12–14 Spielern eintragen.');
  if(new Set(members.map(canonical)).size!==members.length)throw Error('Ein Spieler darf nur in einem Team stehen.');
  if(new Set(teams.map(t=>t.name.trim().toLocaleLowerCase('de-DE'))).size!==6)throw Error('Bitte eindeutige Teamnamen vergeben.');
}
function readRaw(value,max,label){
  if(String(value).trim()===''||!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>max)throw Error(label+': ganze Zahl von 0 bis '+max+' eintragen.');
  return Number(value);
}
export function finalize(state){
  const p=state.pending,round=rounds[p.index];
  if(p.index&&(!p.joker||!p.offers.includes(p.joker)))throw Error('Bitte zuerst einen der drei Joker auswählen.');
  const raw=p.raw.map((n,i)=>readRaw(n,round.max,state.teams[i].name));
  const c=byId(p.joker), extra=c?.extra?readRaw(p.extra,c.max,c.extra):0;
  if(c?.step&&extra%c.step!==0)throw Error('Der Bonus muss ein Vielfaches von '+c.step+' sein.');
  if(p.joker===5&&extra>raw[p.owner])throw Error('Letzte Aufnahme kann nicht größer als der gesamte Highscore sein.');
  return {index:p.index,raw,owner:p.owner,offers:[...p.offers],joker:p.joker,extra,used:p.used,delta:calculate(round,raw,p.owner,p.joker,extra)};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const signed=n=>n>0?'+'+n:String(n);
const styles=`
#seasonFinalPanel .sf-header{padding:18px;border:1px solid #875b3e;background:radial-gradient(ellipse at top right,#66351d80,transparent 65%),linear-gradient(135deg,#24292e,#111820);border-radius:8px;margin-bottom:16px}
#seasonFinalPanel h2{color:#e6b385;margin:4px 0;letter-spacing:1.6px}#seasonFinalPanel h3{margin:12px 0}#seasonFinalPanel .sf-eyebrow{font-size:11px;color:#dc9a66;text-transform:uppercase;letter-spacing:2px;font-weight:700}
#seasonFinalPanel .sf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:10px}
#seasonFinalPanel .sf-card{padding:12px;border:1px solid #665240;border-radius:8px;background:#1a2229;min-width:0}#seasonFinalPanel .sf-card p{margin:6px 0;font-size:13px}
#seasonFinalPanel .sf-card small{display:block;color:#ceaa8d}#seasonFinalPanel .sf-card input{margin:3px 0;padding:9px;min-width:0}#seasonFinalPanel .sf-card label{margin:4px 0;font-size:12px;color:#d6bb9f}
#seasonFinalPanel .sf-card input[type=checkbox]{width:auto;margin-right:8px}
#seasonFinalPanel .sf-title{font-size:17px;font-weight:800;color:#e3b18a}#seasonFinalPanel .sf-power{border-color:#9c7948}#seasonFinalPanel .sf-debuff{border-color:#a4584c}
#seasonFinalPanel .sf-power .sf-title{color:#e2c17c}#seasonFinalPanel .sf-debuff .sf-title{color:#e19b8b}
#seasonFinalPanel .sf-active{outline:2px solid #d59a64}#seasonFinalPanel .sf-chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}#seasonFinalPanel .sf-chip{border:1px solid #665240;border-radius:5px;padding:6px 8px;font-size:12px;color:#bfac9b}#seasonFinalPanel .sf-chip.current{border-color:#d59a64;color:#f0c49f;background:#6c3e25}
#seasonFinalPanel .sf-table{overflow:auto}#seasonFinalPanel table{width:100%;border-collapse:collapse;font-size:13px}#seasonFinalPanel th,#seasonFinalPanel td{padding:8px;text-align:right;border-bottom:1px solid #4d4238;white-space:nowrap}#seasonFinalPanel td:nth-child(2),#seasonFinalPanel th:nth-child(2){text-align:left}#seasonFinalPanel .sf-leader{color:#e4b46c;font-weight:bold}
#seasonFinalPanel .sf-actions{display:flex;flex-wrap:wrap;gap:8px}#seasonFinalPanel .sf-actions button{width:auto;flex:1;min-width:140px;}
#seasonFinalPanel .sf-danger{background:#562e2e;border-color:#98584f}#seasonFinalPanel .sf-secondary{background:#24323c;border-color:#6f7473}
#seasonFinalPanel .sf-note{font-size:13px;color:#c9b8a8}#seasonFinalPanel .sf-error{color:#fec5b2;background:#522a22;border-radius:5px;padding:8px;white-space:pre-wrap}
#seasonFinalPanel .sf-positive{color:#83cc9a}#seasonFinalPanel .sf-negative{color:#eda28e}
#seasonFinalPanel details{margin:16px 0;padding:10px;border:1px solid #63503e;border-radius:7px}#seasonFinalPanel summary{cursor:pointer;color:#e1b28b;font-weight:700}
#seasonFinalPanel .sf-player-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:7px;margin:12px 0}
#seasonFinalPanel .sf-person{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:100px;min-width:0;margin:0;padding:10px 5px;background:#24282d;border:1px solid #45494d;border-radius:8px;color:#d79565;font-size:13px;font-weight:600;cursor:pointer}
#seasonFinalPanel .sf-person svg{width:30px;height:30px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
#seasonFinalPanel .sf-person span{min-width:0;max-width:100%;overflow-wrap:anywhere;line-height:1.2;text-align:center}
#seasonFinalPanel .sf-person .sf-checkmark{height:16px;font-weight:700;color:inherit}
#seasonFinalPanel .sf-person[aria-pressed=true]{background:#29483a;border-color:#76b98c;color:#c1efd0}
#seasonFinalPanel .sf-person[aria-pressed=true] svg{color:#a6e2b6}
#seasonFinalPanel .sf-guest-head{display:flex;align-items:center;gap:8px;color:#e6b96e;font-weight:700}
#seasonFinalPanel .sf-guest-head svg{width:25px;height:25px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-counter{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:8px 0;font-weight:600;color:#e3b18a}
#seasonFinalPanel .sf-counter small{color:#cdbaa8;font-weight:400}
@media(min-width:700px){#seasonFinalPanel .sf-player-grid{grid-template-columns:repeat(6,minmax(0,1fr))}}
#seasonFinalPanel .sf-guest{color:#e6b96e;font-weight:700;font-size:11px}
#seasonFinalPanel input:disabled,#seasonFinalPanel button:disabled{opacity:.55;cursor:not-allowed}
`;
const modeNames={hs:'Highscore',x01:'301 MO',gotcha:'Gotcha DO',bermuda:'Bermuda'};
export function mountSeasonFinal(root,isAdmin,rosterProvider={}){
  if(!isAdmin())return;
  if(root.dataset.mounted)return;
  root.dataset.mounted='true';
  const key='forge-grand-score-2026-v1';
  let state=newEvent(),status='',storageWarning='',loading=false,loadRequest=0;
  try{const saved=localStorage.getItem(key);if(saved){const data=JSON.parse(saved);if(data.version!==1||!Array.isArray(data.teams)||data.teams.length!==6||!Array.isArray(data.results)||!Array.isArray(data.enabled))throw Error('Ungültiger Spielstand');state=data}}
  catch(err){storageWarning='Lokaler Spielstand konnte nicht geladen werden: '+err.message+'. Bitte vor dem Neustart prüfen.'}
  // Keep the existing local event; older manually prepared drafts remain editable.
  if(!state.setupMode)state.setupMode=state.teams.some(t=>t.members.some(Boolean))?'manual':'selection';
  if(!state.signup)state.signup=emptySignup();
  if(state.setupMode==='attendance'){
    // An unconfirmed registration import was not an explicit tournament selection.
    state.setupMode='selection';
    state.signup.players=(state.signup.players||[]).map(p=>({...p,selected:false}));
    state.signup.loaded=false;
  }
  if(!Array.isArray(state.guestNames))state.guestNames=[];
  // Migrate old attendance drafts without needing the attendance collection.
  if(typeof state.signup.loaded!=='boolean')state.signup={...state.signup,loaded:false};
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));storageWarning=''}catch(e){storageWarning='Speichern nicht möglich. Das Turnier bleibt nur bis zum Schließen der Seite im Arbeitsspeicher.'}};
  const teamName=i=>esc(state.teams[i].name);
  const isGuest=n=>state.guestNames.some(g=>canonical(g)===canonical(n));
  const memberLabel=n=>esc(n)+(isGuest(n)?' <span class="sf-guest">Gast</span>':'');
  const countSignup=()=>state.signup.players.filter(p=>p.selected).length+state.signup.guests.filter(g=>g.included).length;
  const personSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 16 0v2"/></svg>';
  function participantView(){
    const a=state.signup,loaded=a.loaded;
    const playerCount=a.players.filter(p=>p.selected).length,guestCount=a.guests.filter(g=>g.included).length;
    return `<h3>1 · Teilnehmer auswählen</h3>
      <div class="sf-counter"><span>${countSignup()} Teilnehmer</span><small>${playerCount} Spieler · ${guestCount} Gäste</small></div>
      ${loading?'<p class="sf-note" role="status">Lade Spielerliste …</p>':''}
      ${loaded?`<div class="sf-player-grid">${a.players.map((t,i)=>`<button type="button" class="sf-person" data-action="toggle-player" data-id="${i}" aria-pressed="${t.selected}" ${loading?'disabled':''}>${personSvg}<span>${esc(t.name)}</span><span class="sf-checkmark">${t.selected?'✓':''}</span></button>`).join('')}</div>
        ${!a.players.length?'<p class="sf-note">In der Spielerverwaltung sind keine aktiven Spieler vorhanden.</p>':''}
        <h3>Gäste</h3>
        <datalist id="sfKnownGuests">${a.knownGuests.map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
        <div class="sf-grid">${a.guests.map((g,i)=>`<article class="sf-card"><div class="sf-guest-head">${personSvg}Gast ${i+1}</div><label>Gastname<input data-guest-name="${i}" list="sfKnownGuests" maxlength="80" placeholder="Gast auswählen oder eintragen" value="${esc(g.name)}" ${loading?'disabled':''}></label><button class="sf-secondary" type="button" data-action="remove-guest" data-id="${i}" ${loading?'disabled':''}>Gast entfernen</button></article>`).join('')}</div>
        <button class="sf-secondary" type="button" data-action="add-guest" ${loading?'disabled':''}>＋ Gast hinzufügen</button>
        <button type="button" data-action="draw-teams" ${loading||countSignup()<12||countSignup()>14?'disabled':''}>Teilnehmer bestätigen &amp; Teams auslosen</button>
        <p class="sf-note">12 = 6 Zweierteams · 13 = 5 Zweierteams + 1 Dreierteam · 14 = 4 Zweierteams + 2 Dreierteams.</p>`:'<p class="sf-note">Die Auswahl erfolgt direkt aus der Spielerverwaltung. Es ist keine Anmeldung notwendig.</p>'}
      <button class="sf-secondary" type="button" data-action="load-roster" ${loading||!rosterProvider.load?'disabled':''}>${loaded?'Spielerliste aktualisieren':'Spielerliste laden'}</button>
      ${!loaded&&!loading?'<button class="sf-secondary" type="button" data-action="manual">Teams stattdessen manuell eintragen</button>':''}`;
  }
  async function loadRoster(){
    if(!isAdmin()||state.started||loading||!rosterProvider.load)return;
    const request=++loadRequest;loading=true;status='';render();
    try{
      const data=await rosterProvider.load();
      if(!isAdmin()||request!==loadRequest||state.started||state.setupMode!=='selection')return;
      state.signup=rosterSelection(data,state.signup);save();
    }catch(err){
      if(request===loadRequest&&isAdmin())status='Spielerliste konnte nicht geladen werden: '+err.message;
    }finally{if(request===loadRequest){loading=false;render()}}
  }
  const check=()=>{if(!isAdmin())throw Error('Nur für Administratoren.')};
  function render(){
    if(!isAdmin())return;
    const deckOpen=root.querySelector('[data-sf-details=deck]')?.open, rulesOpen=root.querySelector('[data-sf-details=rules]')?.open;
    const pending=state.pending, active=state.started&&pending, index=state.results.length, round=active?rounds[pending.index]:null, selected=active?byId(pending.joker):null;
    const names=state.teams.flatMap(t=>t.members).filter(s=>s.trim()).length;
    const standings=rankings(state);
    const enabled=deck.filter(c=>state.enabled.includes(c.id)&&!c.unavailable).length;
    const done=state.started&&index===rounds.length;
    const leaders=standings.filter(t=>t.total===standings[0].total);
    const jokerCard=(c,selectable=false)=>`<article class="sf-card sf-${c.type}${selected?.id===c.id?' sf-active':''}"><small>#${String(c.id).padStart(2,'0')} · ${c.type==='power'?'POWER-UP':'DEBUFF'}${c.candidate?' · Vorschlag':''}</small><div class="sf-title">${esc(c.name)}</div><p>${esc(c.rule)}</p><small>${c.modes.map(m=>modeNames[m]).join(' · ')}</small>${selectable?`<button data-action="choose" data-id="${c.id}" ${pending.joker?'disabled':''}>${pending.joker===c.id?'✓ Aktiviert':'Joker wählen'}</button>`:`<label><input type="checkbox" data-enable="${c.id}" ${state.enabled.includes(c.id)?'checked':''} ${c.unavailable||state.started?'disabled':''}>${c.unavailable?'Nicht freigegeben':'Im Los-Pool'}</label>`}</article>`;
    root.innerHTML=`<style>${styles}</style><div class="sf-header"><div class="sf-eyebrow">Season Final · Teamturnier 2026</div><h2>THE GRAND SCORE</h2><p>6 feste Teams · 6 Disziplinen · kumulative Punkte</p><p class="sf-note">Autodarts spielt die Partien. Hier werden ausschließlich Turnierdaten und Endstände manuell erfasst. Lokaler Spielstand – keine Ligadaten und keine Cloud-Synchronisierung.</p></div>
      <p class="sf-error" role="alert" ${status||storageWarning?'':'hidden'}>${esc([status,storageWarning].filter(Boolean).join('\n'))}</p>
      <div class="sf-chips">${rounds.map((r,i)=>`<span class="sf-chip ${active&&i===index?'current':''}">${i<index?'✓ ':''}${i+1}. ${esc(r.name)} ${r.sign===1?'+':'−'}</span>`).join('')}</div>
       ${!state.started?(state.setupMode==='selection'?participantView():`<h3>${state.setupMode==='drawn'?'2 · Ausgeloste Teams':'Feste Teams'} <small id="sfPlayerCount"> · ${names}/12–14 Spieler</small></h3>${state.setupMode==='drawn'?'<p class="sf-note">Zufallsauslosung gespeichert. Die Mitglieder bleiben beim Start des Turniers fest. Teamnamen könnt ihr noch vergeben.</p>':''}<div class="sf-grid">${state.teams.map((t,i)=>`<article class="sf-card"><label>Teamname<input type="text" maxlength="60" data-team="${i}" value="${esc(t.name)}"></label>${state.setupMode==='drawn'?t.members.filter(Boolean).map(m=>`<p>${memberLabel(m)}</p>`).join(''):t.members.map((m,j)=>`<label>Spieler ${j+1}${j===2?' (optional)':''}<input type="text" maxlength="60" data-member="${i}:${j}" value="${esc(m)}" placeholder="Profilname"></label>`).join('')}</article>`).join('')}</div><button data-action="start">Turnier starten &amp; Teams fixieren</button><button class="sf-secondary" data-action="selection-mode">Zurück zur Teilnehmerauswahl</button>`):
      `<h3>${done?(leaders.length===1?'🏆 '+teamName(leaders[0].i)+' gewinnt!':'Gleichstand an der Spitze · Decider erforderlich'):'Gesamtwertung · '+index+'/6 Disziplinen'}</h3>
      <div class="sf-table"><table><thead><tr><th>Pl.</th><th>Team</th>${state.results.map((r,i)=>`<th>R${i+1}</th>`).join('')}<th>Gesamt</th></tr></thead><tbody>${standings.map((t,i)=>`<tr class="${i===0&&index?'sf-leader':''}"><td>${standings.findIndex(x=>x.total===t.total)+1}</td><td>${teamName(t.i)}<br><small>${state.teams[t.i].members.filter(Boolean).map(memberLabel).join(' · ')}</small></td>${state.results.map(r=>`<td class="${r.delta[t.i]<0?'sf-negative':'sf-positive'}">${signed(r.delta[t.i])}</td>`).join('')}<td><strong>${t.total}</strong></td></tr>`).join('')}</tbody></table></div>`}
      ${active?`<h3>Runde ${index+1} · ${esc(round.name)}</h3><p class="sf-note">${esc(round.detail)} · ${esc(round.end)}. ${round.sign===-1?'Restpunkte werden abgezogen.':'Endpunkte werden addiert.'}</p><p class="sf-note">Anwurf: ${Array.from({length:6},(_,i)=>teamName(state.order[(index+i)%6])).join(' → ')}</p>
      ${index>0?`<h3>Underdog Joker · ${teamName(pending.owner)}</h3>${selected?`<div class="sf-grid">${jokerCard(selected,true)}</div>${selected.id===9?`<button data-action="used" ${pending.used?'disabled':''}>${pending.used?'✓ Second Chance verbraucht':'Second Chance als verbraucht markieren'}</button>`:''}`:`<p class="sf-note">Drei zufällige Karten passend zum Modus. Einmalig auswählen, dann starten.</p><div class="sf-grid">${pending.offers.map(id=>jokerCard(byId(id),true)).join('')}</div>`}`:'<p class="sf-note">In Runde 1 gibt es noch keinen Joker.</p>'}
      ${!index||selected?`<h3>Endstände aus Autodarts</h3><div class="sf-grid">${state.teams.map((t,i)=>`<article class="sf-card"><label>${teamName(i)} · ${round.sign===-1?'Restpunkte':'Endpunkte'}<input type="number" min="0" max="${round.max}" step="1" inputmode="numeric" data-raw="${i}" value="${esc(pending.raw[i])}" placeholder="0"></label></article>`).join('')}</div>${selected?.extra?`<label>${esc(selected.extra)}<input type="number" min="0" max="${selected.max}" step="${selected.step||1}" data-extra value="${esc(pending.extra)}" placeholder="0"></label>`:''}<div id="sfPreview" class="sf-note"></div><button data-action="submit">Runde werten &amp; abschließen</button>`:''}`:''
      }
      <details data-sf-details="deck" ${deckOpen?'open':''}><summary>Jokerpool · ${enabled} im Los</summary><p class="sf-note">Debuffs gelten für alle gegnerischen Teams. Trefferregeln werden in Autodarts als Miss kontrolliert. Nicht freigegebene Karten sind nur Entwürfe. Änderungen am Pool sind vor Turnierstart möglich.</p><div class="sf-grid">${deck.map(c=>jokerCard(c)).join('')}</div></details>
      <details data-sf-details="rules" ${rulesOpen?'open':''}><summary>Spielregeln &amp; Spielplan</summary><p class="sf-note">Erster Checkout beendet 301/Gotcha für alle sechs Teams. Endstände direkt übernehmen. Negative Gesamtpunkte sind erlaubt. Ein Joker je Runde ab Runde 2; bei Gleichstand auf dem letzten Platz entscheidet das Los. Zweier- und Dreierteams rotieren intern fortlaufend.</p>${rounds.map((r,i)=>`<p>${i+1}. <strong>${esc(r.name)}</strong> · ${esc(r.detail)} · ${r.sign>0?'addieren':'abziehen'}</p>`).join('')}</details>
      <div class="sf-actions">${state.results.length?`<button class="sf-secondary" data-action="undo">Letzte Wertung zurücknehmen</button>`:''}${state.started?`<button class="sf-secondary" data-action="export">Spielstand exportieren</button>`:''}<button class="sf-danger" data-action="reset">Neues Turnier / zurücksetzen</button></div>`;
    preview();
  }
  function preview(){
    const out=root.querySelector('#sfPreview');if(!out)return;
    try{const r=finalize(state);out.textContent='Wertungsvorschau: '+r.delta.map((n,i)=>state.teams[i].name+' '+signed(n)).join(' · ')}catch{out.textContent='Alle Endstände (auch 0) und ggf. Jokerwert eintragen.'}
  }
  root.addEventListener('input',e=>{
    if(!isAdmin())return;const el=e.target;
    if(el.matches('[data-guest-name]')&&!state.started&&!loading){state.signup.guests[Number(el.dataset.guestName)].name=el.value;}
    else if(el.matches('[data-team]'))state.teams[Number(el.dataset.team)].name=el.value;
    else if(el.matches('[data-member]')){const [i,j]=el.dataset.member.split(':').map(Number);state.teams[i].members[j]=el.value;}
    else if(el.matches('[data-raw]')&&state.pending)state.pending.raw[Number(el.dataset.raw)]=el.value;
    else if(el.matches('[data-extra]')&&state.pending)state.pending.extra=el.value;
    else return;
    save();preview();const count=root.querySelector('#sfPlayerCount');if(count)count.textContent=' · '+state.teams.flatMap(t=>t.members).filter(s=>s.trim()).length+'/12–14 Spieler';
  });
  root.addEventListener('change',e=>{
    if(!isAdmin()||state.started||loading)return;
    const target=e.target;
    if(!target.matches('[data-enable]'))return;
    const id=Number(e.target.dataset.enable),c=byId(id);if(!c||c.unavailable)return;
    state.enabled=e.target.checked?[...new Set([...state.enabled,id])]:state.enabled.filter(x=>x!==id);save();render();
  });
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-action]');if(!button||!isAdmin()||loading)return;
    try{
      check();status='';
      switch(button.dataset.action){
        case 'load-roster':void loadRoster();return;
        case 'toggle-player':{
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          const player=state.signup.players[Number(button.dataset.id)];if(!player)return;player.selected=!player.selected;break;
        }
        case 'remove-guest':
          if(state.started||state.setupMode!=='selection')return;
          state.signup.guests.splice(Number(button.dataset.id),1);break;
        case 'manual':state.setupMode='manual';state.guestNames=[];break;
        case 'selection-mode':
          if(state.started)return;
          if(state.teams.some(t=>t.members.some(Boolean))&&!confirm('Zur Teilnehmerauswahl zurückkehren? Die aktuelle Teameinteilung wird verworfen; Teilnehmerauswahl und Gastnamen bleiben erhalten.'))return;
          state.teams=newEvent().teams;state.guestNames=[];state.setupMode='selection';if(!state.signup.loaded&&rosterProvider.load){save();void loadRoster();return}break;
        case 'add-guest':
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          state.signup.guests.push({id:'manual:'+Date.now()+':'+state.signup.guests.length,name:'',included:true});break;
        case 'draw-teams':{
          if(state.started||state.setupMode!=='selection')return;
          const participants=selectedParticipants(state.signup);
          if(!confirm(participants.length+' Teilnehmer bestätigen und sechs feste Teams zufällig auslosen?'))return;
          state.teams=drawTeams(participants);state.guestNames=participants.filter(p=>p.guest).map(p=>p.name);state.setupMode='drawn';break;
        }
        case 'start':
          if(state.started||state.setupMode==='selection')return;
          validateTeams(state.teams);
          for(const m of ['hs','x01','gotcha','bermuda'])if(deck.filter(c=>state.enabled.includes(c.id)&&!c.unavailable&&c.modes.includes(m)).length<3)throw Error('Mindestens drei verfügbare Joker pro Spielmodus aktivieren.');
          if(!confirm('Turnier mit diesen sechs festen Teams starten?'))return;
          state.teams=state.teams.map(t=>({name:t.name.trim(),members:t.members.map(s=>s.trim())}));state.started=true;state.order=pick(state.order);state.pending=makePending(state);break;
        case 'choose':{
          const id=Number(button.dataset.id);if(!state.pending||state.pending.joker||!state.pending.offers.includes(id))return;
          if(!confirm(byId(id).name+' verbindlich aktivieren?'))return;state.pending.joker=id;break;
        }
        case 'used':if(state.pending?.joker===9)state.pending.used=true;break;
        case 'submit':{
          const r=finalize(state);if(!confirm('Endstände und Jokerwirkung verbindlich werten?'))return;
          state.results.push(r);state.pending=makePending(state);break;
        }
        case 'undo':{
          if(!state.results.length||!confirm('Letzte Wertung und gegebenenfalls bereits gezogenen Joker der folgenden Runde verwerfen?'))return;
          const previous=state.results.pop();state.pending={index:previous.index,owner:previous.owner,offers:previous.offers,joker:previous.joker,raw:previous.raw.map(String),extra:String(previous.extra),used:previous.used};break;
        }
        case 'reset':if(!confirm('Alle lokalen Turnierdaten unwiderruflich zurücksetzen?'))return;state=newEvent();save();if(rosterProvider.load){void loadRoster();return}break;
        case 'export':{
          const data=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
          const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download='THE-FORGE-Grand-Score-2026.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
        }
      }
      save();render();
      if(button.dataset.action==='toggle-player')root.querySelector('[data-action="toggle-player"][data-id="'+Number(button.dataset.id)+'"]')?.focus?.({preventScroll:true});
    }catch(err){status=err.message;render();}
  });
  render();
  if(!state.started&&state.setupMode==='selection'&&rosterProvider.load)void loadRoster();
}


