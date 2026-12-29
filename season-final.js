/* THE FORGE – The Grand Score. Admin-only scoring; public read-only projection. */
export const rounds = [
  {name:'Highscore', detail:'12 Darts · 4 Aufnahmen je Team', mode:'hs', max:720, sign:1, end:'Nach vier Aufnahmen je Team'},
  {name:'301 Master Out', detail:'301 MO · Restscore', mode:'x01', max:301, sign:-1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'Gotcha 301', detail:'301 Double Out · Endscore', mode:'gotcha', max:301, sign:1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'301 Master Out', detail:'301 MO · Restscore', mode:'x01', max:301, sign:-1, end:'Beim ersten gültigen Checkout (oder gemeinsamem Rundenlimit)'},
  {name:'Bermuda', detail:'Reguläre Runden · Endscore', mode:'bermuda', max:999999, sign:1, end:'Nach der letzten regulären Runde'},
  {name:'Highscore-Finale', detail:'18 Darts · 6 Aufnahmen je Team', mode:'hs', max:1080, sign:1, end:'Nach sechs Aufnahmen je Team'}
];
// The previous six-round schedule remains available for saved live events.
const legacyRoundPlan=rounds.map(r=>r.mode==='hs'?{mode:r.mode,darts:r.max/60}:{mode:r.mode});
const defaultRoundPlan=[...legacyRoundPlan.slice(0,5),{mode:'x01'},legacyRoundPlan[5]];
const copyPlan=plan=>plan.map(r=>({...r}));
export const validRoundPlan=plan=>Array.isArray(plan)&&plan.length>0&&plan.every(r=>r&&['hs','x01','gotcha','bermuda'].includes(r.mode)&&(r.mode!=='hs'||Number.isInteger(r.darts)&&r.darts>=3&&r.darts<=60&&r.darts%3===0));
export function eventRounds(state){
  if(!validRoundPlan(state.roundPlan))return rounds;
  return state.roundPlan.map((entry,i)=>{
    const base=rounds.find(r=>r.mode===entry.mode);
    if(entry.mode!=='hs')return {...base};
    return {...base,name:i===state.roundPlan.length-1&&i>0?'Highscore-Finale':'Highscore',detail:entry.darts+' Darts · '+entry.darts/3+' Aufnahmen je Team',max:entry.darts*60,end:'Nach '+entry.darts/3+' Aufnahmen je Team'};
  });
}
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
  card(8,'Easy Finish','power',['x01'],'Das Joker-Team darf Straight Out statt Master Out spielen. Erreicht es mit einem beliebigen gültigen Treffer exakt 0, endet die Runde sofort für alle. Falls Autodarts den Single-Checkout als Bust wertet, Runde manuell stoppen und für das Joker-Team 0 Restpunkte eintragen; übrige Reststände unverändert übernehmen.',{optIn:true}),
  card(9,'Second Chance','power',ALL,'Einmalig direkt nach der eigenen Aufnahme und vor dem Teamwechsel entscheiden: Aufnahme zurücksetzen, alle drei Darts erneut werfen. Nur die Wiederholung zählt. Bei bereits beendeter Partie nicht mehr einsetzbar.'),
  card(10,'Lucky Seven','power',ALL,'Jeder gültige eigene Dart in Single, Double oder Triple 7 zählt einmal als Treffer. Am Ende die Zahl dieser Treffer eintragen; pro Treffer erhält das Joker-Team 7 zusätzliche Turnierpunkte. Der normale Autodarts-Score bleibt bestehen.',{optIn:true,extra:'Anzahl gültiger 7er-Treffer des Joker-Teams',max:999}),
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
  card(28,'Reload','power',ALL,'Einmalig unmittelbar nach einem eigenen Dart und vor dem nächsten Wurf entscheiden: genau diesen Dart in Autodarts zurücksetzen und erneut werfen. Nur die Wiederholung zählt. Bei bereits beendeter Partie nicht mehr einsetzbar.',{optIn:true}),
  card(29,'Bullseye Only','debuff',['x01','gotcha'],'Alle fünf Gegnerteams dürfen ausschließlich mit dem Bullseye (50 Punkte) auschecken. Sie müssen sich 50 Restpunkte stellen; andere Treffer zählen beim normalen Scoring weiterhin. Nicht erlaubte Finish-Darts sofort in Autodarts als Miss korrigieren. Für das Joker-Team gelten die normalen Checkout-Regeln.')
];
const byId=id=>deck.find(c=>c.id===id);
const pick=(arr,random=Math.random)=>{const copy=[...arr];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy};
const emptyResults=()=>Array(6).fill('');
const canonical=name=>{const key=String(name??'').normalize('NFKC').trim().toLowerCase();return key==='toni'?'sheriff':key==='brocki'?'brocksen':key==='tobi'?'twobeers':key};
const emptySignup=()=>({loaded:false,players:[],guests:[],knownGuests:[]});
const TEAM_COUNT=6,MIN_TEAM_SIZE=2,MAX_TEAM_SIZE=3;
const MIN_PARTICIPANTS=TEAM_COUNT*MIN_TEAM_SIZE,MAX_PARTICIPANTS=TEAM_COUNT*MAX_TEAM_SIZE;
const PARTICIPANT_RANGE=MIN_PARTICIPANTS+'–'+MAX_PARTICIPANTS;
const validParticipantCount=n=>Number.isInteger(n)&&n>=MIN_PARTICIPANTS&&n<=MAX_PARTICIPANTS;
function teamSplitNote(n){
  const base=PARTICIPANT_RANGE+' Teilnehmer · 6 Teams mit je 2–3 Spielern.';
  if(!validParticipantCount(n))return base;
  const triples=n-MIN_PARTICIPANTS,pairs=TEAM_COUNT-triples;
  return base+' '+[pairs?pairs+' '+(pairs===1?'Zweierteam':'Zweierteams'):'',triples?triples+' '+(triples===1?'Dreierteam':'Dreierteams'):''].filter(Boolean).join(' + ')+'.';
}

/* Tournament attendance is chosen exclusively by the administrator. */
export function rosterSelection(source,previous=emptySignup()){
  const roster=new Map(),old=new Map((previous.players||[]).map(p=>[canonical(p.name),p]));
  for(const name of source.roster||[])if(canonical(name)&&!roster.has(canonical(name)))roster.set(canonical(name),String(name).trim());
  const players=[...roster].map(([key,name])=>({key,name,selected:old.get(key)?.selected===true})).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const guests=(previous.guests||[]).filter(g=>g.included!==false&&(!String(g.id).startsWith('invite:')||String(g.name||'').trim())).map((g,i)=>({id:String(g.id).startsWith('invite:')?'manual:migrated:'+i:g.id,name:g.name||'',included:g.included!==false}));
  const known=new Map();
  for(const name of [...(source.knownGuests||[]),...(previous.knownGuests||[])]){
    const key=canonical(name);if(key&&!roster.has(key)&&!known.has(key))known.set(key,String(name).trim());
  }
  // Existing named manual selections become selectable guest tiles as well.
  // Keep ambiguous or incomplete entries editable rather than silently dropping them.
  for(const guest of guests){
    const key=canonical(guest.name);
    if(!key||roster.has(key)||guests.filter(g=>canonical(g.name)===key).length!==1){if(String(guest.id).startsWith('known:'))guest.id='manual:repair:'+guests.indexOf(guest);continue;}
    if(!known.has(key))known.set(key,guest.name.trim());
    guest.name=known.get(key);guest.id='known:'+key;
  }
  const knownGuests=[...known.values()].sort((a,b)=>a.localeCompare(b,'de'));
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
  if(!validParticipantCount(all.length))throw Error('Für sechs Teams sind '+PARTICIPANT_RANGE+' Teilnehmer erforderlich.');
  return all;
}
export function drawTeams(participants,random=Math.random){
  if(!validParticipantCount(participants.length)||new Set(participants.map(p=>canonical(p.name))).size!==participants.length||participants.some(p=>!canonical(p.name)))throw Error(PARTICIPANT_RANGE+' eindeutige Teilnehmer erforderlich.');
  const shuffled=pick(participants,random),extra=new Set(pick(Array.from({length:TEAM_COUNT},(_,i)=>i),random).slice(0,participants.length-MIN_PARTICIPANTS));
  let cursor=0;
  return Array.from({length:TEAM_COUNT},(_,i)=>({name:'Team '+(i+1),members:shuffled.slice(cursor,cursor+=extra.has(i)?MAX_TEAM_SIZE:MIN_TEAM_SIZE).map(p=>p.name)}));
}
export function newEvent(){
  return {version:1,jokerPoolVersion:2,roundPlan:copyPlan(defaultRoundPlan),planEditor:null,setupMode:'selection',signup:emptySignup(),guestNames:[],naming:null,briefing:null,overviewOpen:false,teams:Array.from({length:6},(_,i)=>({name:'Team '+(i+1),members:['','','']})),started:false,order:[0,1,2,3,4,5],results:[],pending:null,transition:null,enabled:deck.filter(c=>!c.unavailable&&!c.optIn).map(c=>c.id)};
}
const newBriefing=()=>({page:0,open:true});
const normalizedTeamName=name=>String(name??'').normalize('NFKC').trim().toLocaleLowerCase('de-DE');
export function makeNaming(teams,preserveExisting=false){
  const drafts=teams.map((t,i)=>preserveExisting&&normalizedTeamName(t.name)!==normalizedTeamName('Team '+(i+1))?String(t.name??'').trim():'');
  const confirmed=drafts.map((n,i)=>!!n&&n.length<=60&&!drafts.some((x,j)=>j!==i&&normalizedTeamName(x)===normalizedTeamName(n)));
  const step=confirmed.findIndex(v=>!v);
  return {drafts,confirmed,step:step<0?6:step,open:step>=0};
}
export function namingIssue(naming,index=naming.step){
  const name=String(naming.drafts[index]??'').trim();
  if(!name)return 'Bitte einen Teamnamen eingeben.';
  if(name.length>60)return 'Maximal 60 Zeichen verwenden.';
  if(naming.drafts.some((n,i)=>i!==index&&normalizedTeamName(n)===normalizedTeamName(name)))return 'Dieser Teamname ist bereits vergeben.';
  return '';
}
export function namesComplete(state){
  return !!state.naming&&state.naming.confirmed.length===6&&state.naming.confirmed.every((v,i)=>v===true&&!namingIssue(state.naming,i)&&state.teams[i].name===state.naming.drafts[i].trim());
}
export function confirmTeamName(state){
  const n=state.naming;
  if(!n?.open||n.step<0||n.step>=6)throw Error('Kein Team zur Namensgebung geöffnet.');
  const issue=namingIssue(n);if(issue)throw Error(issue);
  const i=n.step;n.drafts[i]=n.drafts[i].trim();state.teams[i].name=n.drafts[i];n.confirmed[i]=true;
  if(i<5)n.step=i+1;
  else if(namesComplete(state)){n.step=6;n.open=false}
  else n.step=n.confirmed.findIndex((v,j)=>!v||namingIssue(n,j)||state.teams[j].name!==n.drafts[j].trim());
}
export function rankings(state){
  const sums=Array(6).fill(0);
  for(const r of state.results) r.delta.forEach((v,i)=>{sums[i]+=v});
  return sums.map((total,i)=>({i,total})).sort((a,b)=>b.total-a.total||a.i-b.i);
}
export function makePending(state,random=Math.random){
  const rounds=eventRounds(state),index=state.results.length;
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
    case 10:delta[owner]+=extra*7;break;
    case 18:for(let i=0;i<6;i++)if(i!==owner)delta[i]=Math.round(delta[i]*.85);break;
    case 22:for(let i=0;i<6;i++)if(i!==owner)delta[i]-=50;break;
  }
  return delta.map(n=>n===0?0:n);
}
export function validateTeams(teams){
  const members=teams.flatMap(t=>t.members.map(s=>s.trim()).filter(Boolean));
  if(teams.length!==TEAM_COUNT||teams.some(t=>{const size=t.members.filter(s=>s.trim()).length;return !t.name.trim()||size<MIN_TEAM_SIZE||size>MAX_TEAM_SIZE})||!validParticipantCount(members.length))
    throw Error('Sechs feste Teams mit je 2–3 Personen und insgesamt '+PARTICIPANT_RANGE+' Spielern eintragen.');
  if(new Set(members.map(canonical)).size!==members.length)throw Error('Ein Spieler darf nur in einem Team stehen.');
  if(new Set(teams.map(t=>t.name.trim().toLocaleLowerCase('de-DE'))).size!==6)throw Error('Bitte eindeutige Teamnamen vergeben.');
}
function readRaw(value,max,label){
  if(String(value).trim()===''||!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>max)throw Error(label+': ganze Zahl von 0 bis '+max+' eintragen.');
  return Number(value);
}
const jokerExtraMax=(round,c)=>c?.id===10&&round.mode==='hs'?round.max/60:c?.max;
export function finalize(state){
  const p=state.pending,round=eventRounds(state)[p.index];
  if(p.index&&(!p.joker||!p.offers.includes(p.joker)))throw Error('Bitte zuerst einen der drei Joker auswählen.');
  const raw=p.raw.map((n,i)=>readRaw(n,round.max,state.teams[i].name));
  const c=byId(p.joker), extra=c?.extra?readRaw(p.extra,jokerExtraMax(round,c),c.extra):0;
  if(c?.step&&extra%c.step!==0)throw Error('Der Bonus muss ein Vielfaches von '+c.step+' sein.');
  if(p.joker===5&&extra>raw[p.owner])throw Error('Letzte Aufnahme kann nicht größer als der gesamte Highscore sein.');
  return {index:p.index,raw,owner:p.owner,offers:[...p.offers],joker:p.joker,extra,used:p.used,delta:calculate(round,raw,p.owner,p.joker,extra)};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const signed=n=>n>0?'+'+n:String(n);
// Keep the existing per-round rotation, shared by every live score display.
const roundThrowOrder=(state,index=state.results.length)=>state.order.map((_,i)=>state.order[(index+i)%state.order.length]);
// Only confirmed results and public match information leave the admin device.
// Local signup, enabled Joker pool, offers, and unfinished score input stay private.
export function publicGrandScoreRecord(state){
  if(!state.started)return state.shareReset||null;
  const plan=eventRounds(state),n=state.results.length,p=state.pending,done=n===plan.length;
  const phase=done?'finished':(['throw-order','result','mode','joker'].includes(state.transition)?state.transition:'playing');
  const choice=done?null:byId(p?.joker),owner=done||!Number.isInteger(p?.owner)?null:p.owner;
  const body={phase,teams:state.teams.map(t=>({name:t.name,members:t.members.filter(m=>m.trim()).map(name=>({name,guest:(state.guestNames||[]).some(g=>canonical(g)===canonical(name))}))})),rounds:plan.map(r=>({name:r.name,detail:r.detail,mode:r.mode,sign:r.sign})),results:state.results.map(r=>({index:r.index,delta:[...r.delta]})),order:done||phase==='throw-order'?[]:roundThrowOrder(state,n),jokerOwner:owner,joker:choice&&owner!==null?{owner,name:choice.name,type:choice.type,rule:choice.rule,used:!!p.used}:null};
  const signature=JSON.stringify(body);
  if(!state.liveShare)state.liveShare={eventId:globalThis.crypto?.randomUUID?.()||'grand-score-'+Date.now()+'-'+Math.random().toString(36).slice(2),revision:0,signature:''};
  const meta=state.liveShare;
  if(meta.signature!==signature){meta.signature=signature;meta.revision++;}
  return {schema:1,eventId:meta.eventId,revision:meta.revision,...(state.shareReset?{replaces:{eventId:state.shareReset.eventId,revision:state.shareReset.revision}}:{}),...body};
}
export function resetGrandScoreRecord(state){
  if(!state.started)return state.shareReset||null;
  const p=publicGrandScoreRecord(state);
  return {schema:1,eventId:p.eventId,revision:p.revision+1,phase:'reset'};
}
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
#seasonFinalPanel .sf-draw-heading{text-align:center;padding:16px 8px 10px}
#seasonFinalPanel .sf-draw-heading h3{margin:8px 0;color:#e1ae83;font-size:20px;letter-spacing:1px}
#seasonFinalPanel .sf-draw-heading svg{width:37px;height:37px;stroke:#d49860;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-team-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
#seasonFinalPanel .sf-team-tile{padding:14px 10px;min-width:0;border:1px solid #805639;border-radius:8px;background:linear-gradient(145deg,#2c2d2e,#1a1d1f 65%);box-shadow:inset 0 1px 0 #b18b5f24,0 3px 12px #0004}
#seasonFinalPanel .sf-team-tile h4{margin:0;color:#d6a679;font-size:18px;text-align:center;letter-spacing:1px;overflow-wrap:anywhere;line-height:1.2}
#seasonFinalPanel .sf-team-tile h4 small{display:block;color:#b9a28d;font-size:11px;margin:0 0 4px;letter-spacing:1.5px}
#seasonFinalPanel .sf-team-tile hr{border:0;border-top:1px solid #69503e;margin:10px 0}
#seasonFinalPanel .sf-team-member{display:flex;align-items:center;gap:7px;min-width:0;padding:4px 0;font-size:13px;font-weight:600;overflow-wrap:anywhere}
#seasonFinalPanel .sf-team-member svg,#seasonFinalPanel .sf-name-member svg{width:22px;height:22px;flex-shrink:0;stroke:#d2ac8b;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-draw-status{text-align:center;color:#91bc91;font-weight:600;margin:12px 0}
#seasonFinalPanel .sf-name-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(460px,calc(100% - 24px));max-width:calc(100% - 24px);max-height:calc(100dvh - 24px);overflow:auto;border:2px solid #98613f;border-radius:14px;padding:20px;background:#141719;color:#e0e4e9;box-shadow:0 14px 60px #000c;z-index:1000}
#seasonFinalPanel .sf-name-dialog::backdrop{background:#08090bb8}
#seasonFinalPanel .sf-name-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:#d6a679;font-weight:700;letter-spacing:1.5px}
#seasonFinalPanel .sf-name-progress{display:flex;gap:5px;margin:14px 0 8px}
#seasonFinalPanel .sf-name-progress span{height:5px;border-radius:3px;flex:1;background:#3b3d3d}
#seasonFinalPanel .sf-name-progress span.done{background:#7fad83}
#seasonFinalPanel .sf-name-progress span.current{background:#d6a679}
#seasonFinalPanel .sf-name-plate{display:block;width:min(220px,100%);height:auto;margin:14px auto}
#seasonFinalPanel .sf-name-members{display:flex;justify-content:center;align-items:flex-start;gap:12px;flex-wrap:wrap;margin:15px 0}
#seasonFinalPanel .sf-name-member{text-align:center;flex:1;min-width:65px;max-width:100px;overflow-wrap:anywhere;font-weight:600;font-size:13px}
#seasonFinalPanel .sf-name-member svg{display:block;width:36px;height:36px;margin:0 auto 6px}
#seasonFinalPanel .sf-name-question{text-align:center;border-top:1px solid #71503a;padding-top:16px;margin-top:12px}
#seasonFinalPanel .sf-name-dialog input{margin:8px 0;border-color:#805639;background:#202529}
#seasonFinalPanel .sf-name-dialog .sf-name-hint{margin:0 0 6px;min-height:1.4em;font-size:12px;color:#eda28e}
#seasonFinalPanel .sf-name-dialog button{min-height:43px}
#seasonFinalPanel .sf-name-dialog .sf-ghost{background:transparent;border-color:transparent;color:#c9b8a8;box-shadow:none}
#seasonFinalPanel .sf-hero{position:relative;text-align:center;padding:24px 14px 18px;border:2px solid #98613f;border-radius:13px;margin:0 0 20px;overflow:hidden;background:radial-gradient(ellipse at 50% 20%,#823a1d6e,transparent 58%),linear-gradient(145deg,#27292a,#141719 55%,#24211f);box-shadow:inset 0 0 0 3px #201d1b,0 8px 28px #0007}
#seasonFinalPanel .sf-hero .sf-eyebrow{font-size:clamp(10px,2.4vw,14px);color:#cfa985;letter-spacing:2px;font-weight:700}
#seasonFinalPanel .sf-hero svg{display:block;width:min(100%,360px);height:auto;margin:2px auto}
#seasonFinalPanel .sf-hero h2{color:#e4b77d;font-size:clamp(29px,6.6vw,48px);font-weight:900;letter-spacing:1.5px;line-height:1.04;margin:2px 0 8px;text-shadow:0 2px 0 #694628,0 4px 14px #000b}
#seasonFinalPanel .sf-hero p{color:#ce9d70;font-size:clamp(12px,2.5vw,16px);font-weight:600;margin:8px 0 20px}
#seasonFinalPanel .sf-hero-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;border-top:1px solid #70503a;padding-top:14px}
#seasonFinalPanel .sf-hero-stats div{padding:10px 3px;background:linear-gradient(145deg,#32302e,#242526);border:1px solid #66503a;border-radius:6px;min-width:0}
#seasonFinalPanel .sf-hero-stats b{display:block;font-size:clamp(28px,5vw,40px);line-height:1.1;color:#d9ae75}
#seasonFinalPanel .sf-hero-stats small{font-size:10px;color:#c9b8a8;letter-spacing:1px;font-weight:700}
#seasonFinalPanel .sf-briefing{padding:clamp(10px,2.5vw,22px);border:1px solid #98613f;border-radius:12px;background:radial-gradient(ellipse at top,#64351d55,transparent 45%),#151819;box-shadow:0 6px 24px #0005}
#seasonFinalPanel .sf-brief-title{text-align:center;padding:12px 0 20px}
#seasonFinalPanel .sf-brief-title svg{display:block;width:48px;height:48px;margin:0 auto 10px;stroke:#d6a679;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-brief-title h3{margin:5px 0;font-size:clamp(24px,5vw,38px);font-weight:900;color:#e4b77d;letter-spacing:1px;line-height:1.12;overflow-wrap:anywhere}
#seasonFinalPanel .sf-brief-title p{margin:7px 0;color:#d0bca8;font-size:clamp(14px,2vw,17px)}
#seasonFinalPanel .sf-brief-progress{display:flex;justify-content:center;gap:6px;margin:0 auto 14px;max-width:180px}
#seasonFinalPanel .sf-brief-progress span{height:5px;flex:1;background:#3d3a35;border-radius:4px}#seasonFinalPanel .sf-brief-progress .on{background:#d6a679}
#seasonFinalPanel .sf-brief-rounds{display:grid;gap:9px}
#seasonFinalPanel .sf-brief-round{min-width:0;display:grid;grid-template-columns:48px minmax(0,1fr) 34px;gap:10px;align-items:center;padding:12px 9px;border:1px solid #67503b;border-radius:8px;background:linear-gradient(135deg,#2c2d2b,#1d2022)}
#seasonFinalPanel .sf-brief-icon{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:7px;background:#30302c;color:#d6a679}
#seasonFinalPanel .sf-brief-icon svg,#seasonFinalPanel .sf-brief-feature svg{width:29px;height:29px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
#seasonFinalPanel .sf-brief-round small{display:block;color:#c4aa92;font-size:10px;letter-spacing:1px}
#seasonFinalPanel .sf-brief-round strong{display:block;font-size:clamp(17px,3.8vw,22px);color:#f0e2d2;line-height:1.15;overflow-wrap:anywhere;margin:3px 0}
#seasonFinalPanel .sf-brief-round p{font-size:clamp(14px,1.8vw,16px);color:#e0d3c4;line-height:1.5;margin:6px 0 0}
#seasonFinalPanel .sf-brief-round p b{font-weight:750;color:#f3e5d4}
#seasonFinalPanel .sf-brief-points{display:block;font-size:13px;font-weight:750;line-height:1.35;margin-top:8px}
#seasonFinalPanel .sf-brief-round .sf-brief-sign{font-size:35px;font-weight:800;text-align:center}
#seasonFinalPanel .sf-brief-section-title{display:flex;align-items:center;gap:12px;margin:24px 0 12px;color:#d6a679;font-size:clamp(15px,2.4vw,20px);line-height:1.25;font-weight:850;letter-spacing:1px}
#seasonFinalPanel .sf-brief-section-title:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#98613f,transparent)}
#seasonFinalPanel .sf-brief-rule-grid,#seasonFinalPanel .sf-brief-feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr));gap:10px;margin:0 0 18px}
#seasonFinalPanel .sf-brief-rule{display:grid;grid-template-columns:42px minmax(0,1fr);align-items:start;gap:12px;padding:clamp(12px,2vw,18px);border:1px solid #78563e;border-radius:9px;background:linear-gradient(145deg,#302c28,#202426 75%);box-shadow:inset 0 1px 0 #d9b68518,0 3px 10px #0003;min-width:0}
#seasonFinalPanel .sf-brief-rule .sf-brief-icon{width:42px;height:42px;background:#83573826;border:1px solid #77563b}
#seasonFinalPanel .sf-brief-rule .sf-brief-icon svg{width:25px;height:25px}
#seasonFinalPanel .sf-brief-rule h5{margin:0 0 7px;font-size:clamp(17px,2.4vw,21px);line-height:1.2;color:#efc392;font-weight:850;overflow-wrap:anywhere}
#seasonFinalPanel .sf-brief-rule p{margin:0;color:#e0d3c4;font-size:clamp(14px,1.9vw,16px);line-height:1.5}
#seasonFinalPanel .sf-brief-rule p b{color:#f5e6d3;font-weight:750}
#seasonFinalPanel .sf-brief-feature{display:flex;gap:12px;align-items:flex-start;padding:16px;border:1px solid #70503a;border-radius:9px;background:linear-gradient(145deg,#302c28,#202426);color:#e4b77d}
#seasonFinalPanel .sf-brief-feature.debuff{color:#e39988;border-color:#805248}
#seasonFinalPanel .sf-brief-feature strong{display:block;font-size:19px;line-height:1.15}
#seasonFinalPanel .sf-brief-feature p{color:#e0d3c4;line-height:1.5;font-size:15px;margin:5px 0 0}
#seasonFinalPanel .sf-brief-joker-intro{max-width:620px;margin:12px auto 0}
#seasonFinalPanel .sf-brief-title .sf-brief-joker-intro strong{font-size:clamp(18px,3vw,23px);color:#f1d2a8;display:block;margin-bottom:8px}
#seasonFinalPanel .sf-brief-highlight{display:grid;grid-template-columns:1fr 1fr;gap:0;align-items:stretch}
#seasonFinalPanel .sf-brief-highlight>div{display:flex;flex-direction:column;justify-content:center;gap:4px;padding:0 8px;line-height:1.3}
#seasonFinalPanel .sf-brief-highlight>div+div{border-left:1px solid #8e653e}
#seasonFinalPanel .sf-brief-highlight b{font-size:clamp(36px,6vw,52px);line-height:1;color:#f1cb98;font-weight:900}
#seasonFinalPanel .sf-brief-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px;margin:12px 0 20px}
#seasonFinalPanel .sf-brief-card{display:flex;flex-direction:column;align-items:center;text-align:center;min-height:170px;padding:16px 10px 12px;border:1px solid #a47740;border-radius:10px;background:radial-gradient(ellipse at top,#70512b55,transparent 60%),linear-gradient(155deg,#34322e,#24282a);color:#edc382;min-width:0;box-shadow:inset 0 1px 0 #e6bf8430,0 3px 12px #0005}
#seasonFinalPanel .sf-brief-card.debuff{color:#e99c88;border-color:#a4584c;background:radial-gradient(ellipse at top,#71392f55,transparent 60%),linear-gradient(155deg,#392c29,#24282a)}
#seasonFinalPanel .sf-brief-card svg{width:38px;height:38px;margin-bottom:12px;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-brief-card strong{font-size:clamp(16px,2.1vw,19px);font-weight:850;line-height:1.2;overflow-wrap:anywhere}
#seasonFinalPanel .sf-brief-card p{color:#e0d3c4;font-size:14px;line-height:1.45;margin:9px 0 12px}
#seasonFinalPanel .sf-brief-card small{color:#cbb6a4;font-size:11px;line-height:1.4;margin-top:auto;padding-top:8px;width:100%;border-top:1px solid #ffffff20}
#seasonFinalPanel .sf-brief-deck-intro{font-size:15px;line-height:1.45;color:#e0d3c4;margin:0 0 12px}
#seasonFinalPanel .sf-brief-highlight{text-align:center;margin:16px 0;padding:18px 4px;border:1px solid #a47740;border-radius:9px;background:radial-gradient(ellipse at top,#573a24,#262622 75%);color:#e4b77d;font-size:clamp(15px,2.8vw,20px);font-weight:800;line-height:1.35}
#seasonFinalPanel .sf-brief-primary{min-height:54px;background:linear-gradient(125deg,#a76939,#633d27);border-color:#cf996b;font-size:18px;font-weight:800;letter-spacing:.5px}
@media(min-width:700px){#seasonFinalPanel .sf-brief-rounds{grid-template-columns:repeat(2,minmax(0,1fr))}#seasonFinalPanel .sf-brief-round{padding:16px;grid-template-columns:54px minmax(0,1fr) 36px}}
#seasonFinalPanel .sf-overview-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(1140px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;border:2px solid #98613f;border-radius:14px;padding:clamp(12px,2.4vw,25px);background:radial-gradient(ellipse at top,#64351d65,transparent 58%),#141719;color:#e0e4e9;box-shadow:0 14px 60px #000d}
#seasonFinalPanel .sf-overview-dialog::backdrop{background:#08090bc9}
#seasonFinalPanel .sf-overview-dialog .sf-draw-heading{padding:10px 0 15px}
#seasonFinalPanel .sf-overview-dialog .sf-draw-heading h3{font-size:clamp(22px,4vw,34px);line-height:1.15;letter-spacing:1.5px}
#seasonFinalPanel .sf-overview-dialog .sf-draw-heading svg{width:44px;height:44px}
#seasonFinalPanel .sf-overview-dialog .sf-draw-heading small{font-size:15px;color:#c9b8a8}
#seasonFinalPanel .sf-overview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:clamp(7px,1.8vw,15px);margin:0 0 14px}
#seasonFinalPanel .sf-overview-grid .sf-team-tile{min-height:188px;padding:clamp(10px,2vw,20px);border:1px solid #9a6a47;border-radius:10px;background:linear-gradient(145deg,#37322e,#24272a 50%,#1b1e20);box-shadow:inset 0 1px 0 #d9b68530,0 5px 15px #0006;display:flex;flex-direction:column;justify-content:flex-start}
#seasonFinalPanel .sf-overview-grid .sf-team-tile h4{font-size:clamp(20px,4vw,28px);font-weight:850;line-height:1.18}
#seasonFinalPanel .sf-overview-grid .sf-team-tile h4 small{font-size:11px;margin-bottom:5px}
#seasonFinalPanel .sf-overview-grid .sf-team-tile hr{margin:12px 0;border-color:#805a40;width:100%}
#seasonFinalPanel .sf-overview-grid .sf-team-member{font-size:clamp(15px,2.8vw,19px);line-height:1.2;padding:6px 0;gap:9px}
#seasonFinalPanel .sf-overview-grid .sf-team-member svg{width:clamp(26px,4vw,36px);height:clamp(26px,4vw,36px)}
#seasonFinalPanel .sf-overview-dialog .sf-draw-status{font-size:16px}
#seasonFinalPanel .sf-overview-dialog .sf-overview-primary{min-height:53px;background:linear-gradient(135deg,#a76939,#633d27);border-color:#cf996b;font-weight:800;font-size:17px}
#seasonFinalPanel .sf-overview-dialog .sf-ghost{background:transparent;border-color:transparent;color:#c9b8a8;box-shadow:none}
@media(min-width:850px){#seasonFinalPanel .sf-overview-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
/* Live Grand Score: isolated score wall and manual score entry. */
body.forge-admin.signed main:has(#seasonFinalPanel:not([hidden])){max-width:1280px}
#seasonFinalPanel .sf-scoreboard,#seasonFinalPanel .sf-round-panel{min-width:0;margin:20px 0;padding:clamp(10px,2vw,22px);border:1px solid #98613f;border-radius:12px;background:radial-gradient(ellipse at top right,#79421f38,transparent 58%),repeating-linear-gradient(0deg,#ffffff03 0 1px,transparent 1px 5px),linear-gradient(145deg,#282b2d,#171a1c 70%);box-shadow:inset 0 0 0 3px #151719,0 5px 16px #0005}
#seasonFinalPanel .sf-scoreboard,#seasonFinalPanel .sf-round-panel{container-type:inline-size}
#seasonFinalPanel .sf-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0 18px;padding-bottom:14px;border-bottom:1px solid #8e603d}
#seasonFinalPanel .sf-section-heading h3{margin:0;color:#edc18b;font-size:clamp(22px,3.3vw,34px);line-height:1.13;font-weight:900;letter-spacing:1px;text-transform:uppercase;overflow-wrap:anywhere;min-width:0}
#seasonFinalPanel .sf-section-heading p{margin:3px 0 0;color:#c9b8a8;font-size:15px;font-weight:650}
#seasonFinalPanel .sf-section-heading .sf-stage-count{padding:7px 10px;background:#1a1b1b;border:1px solid #79583e;border-radius:5px;color:#edc18b;font-size:13px;font-weight:750;white-space:nowrap}
#seasonFinalPanel .sf-scoreboard .sf-table{overflow:visible}
#seasonFinalPanel .sf-scoreboard table{width:100%;border-collapse:separate;border-spacing:0 6px;table-layout:auto;font-variant-numeric:tabular-nums;margin:0}
#seasonFinalPanel .sf-scoreboard th{border:0;padding:4px 8px 8px;color:#cebba7;font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:1px}
#seasonFinalPanel .sf-scoreboard th:first-child{text-align:center;width:52px}
#seasonFinalPanel .sf-scoreboard td{white-space:normal;background:linear-gradient(155deg,#343537,#24272a);padding:clamp(11px,1.9vw,22px) 8px;border-top:1px solid #66503e;border-bottom:1px solid #66503e;vertical-align:middle}
#seasonFinalPanel .sf-scoreboard td:first-child{border-left:1px solid #66503e;border-radius:7px 0 0 7px;text-align:center;padding-left:9px}
#seasonFinalPanel .sf-scoreboard td:last-child{border-right:1px solid #66503e;border-radius:0 7px 7px 0;padding-right:14px}
#seasonFinalPanel .sf-scoreboard tr.sf-leader td{background:linear-gradient(145deg,#493522,#2d2925);border-color:#b7834e}
#seasonFinalPanel .sf-scoreboard .sf-rank-plate{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 3px;border:1px solid #776152;border-radius:5px;color:#d9c6b3;font-size:18px;font-weight:850;background:linear-gradient(145deg,#534d46,#292a2b 75%);box-shadow:inset 0 1px 0 #ffffff17}
#seasonFinalPanel .sf-scoreboard .sf-leader .sf-rank-plate{background:linear-gradient(145deg,#d9af72,#946034);color:#191713;border-color:#efc18a}
#seasonFinalPanel .sf-scoreboard .sf-score-team{display:block;color:#f3e3d2;font-size:clamp(18px,2.4vw,25px);font-weight:850;line-height:1.16;letter-spacing:0;overflow-wrap:anywhere;word-break:normal}
#seasonFinalPanel .sf-scoreboard .sf-score-members{display:block;margin-top:5px;color:#cbb9a8;font-size:13px;font-weight:500;line-height:1.35;overflow-wrap:anywhere}
#seasonFinalPanel .sf-scoreboard .sf-round-delta{font-size:clamp(13px,1.4vw,17px);font-weight:700;white-space:nowrap;min-width:43px}
#seasonFinalPanel .sf-scoreboard .sf-total{font-size:clamp(24px,3.3vw,42px);line-height:1;font-weight:900;color:#edc18b;white-space:nowrap;text-shadow:0 2px 2px #0007;letter-spacing:-.7px}
#seasonFinalPanel .sf-scoreboard .sf-history-mobile{display:none}
@container(max-width:740px){
 #seasonFinalPanel .sf-scoreboard .sf-round-delta{display:none}
 #seasonFinalPanel .sf-scoreboard .sf-history-mobile{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
 #seasonFinalPanel .sf-scoreboard .sf-history-mobile span{font-size:11px;font-weight:700;white-space:nowrap;padding:3px 5px;background:#141719;border:1px solid #70604d;border-radius:4px}
 #seasonFinalPanel .sf-scoreboard .sf-history-mobile b{font-weight:500;color:#cbb9a8}
 #seasonFinalPanel .sf-scoreboard th:first-child{width:36px}
 #seasonFinalPanel .sf-scoreboard td:first-child{padding-left:5px;padding-right:5px}
 #seasonFinalPanel .sf-scoreboard td:last-child{padding-right:7px}
 #seasonFinalPanel .sf-scoreboard .sf-rank-plate{min-width:27px;height:30px;font-size:16px}
 #seasonFinalPanel .sf-scoreboard .sf-score-members{font-size:12px}
 #seasonFinalPanel .sf-scoreboard .sf-total{font-size:clamp(24px,5vw,36px)}
}
#seasonFinalPanel .sf-round-panel .sf-round-info{color:#d8cab9;line-height:1.45;font-size:15px;margin:6px 0 10px}
#seasonFinalPanel .sf-round-panel .sf-round-info b{font-weight:750}
#seasonFinalPanel .sf-round-panel .sf-stage-count.sf-positive{color:#83cc9a}
#seasonFinalPanel .sf-round-panel .sf-stage-count.sf-negative{color:#eda28e}
#seasonFinalPanel .sf-round-panel .sf-round-label{display:block;color:#d9a77d;font-size:12px;letter-spacing:1.3px;font-weight:800;text-transform:uppercase;margin-bottom:5px}
#seasonFinalPanel .sf-round-panel .sf-live-subheading{font-size:clamp(17px,2.2vw,21px);line-height:1.25;color:#e4b78e;letter-spacing:.6px;margin:22px 0 12px}
#seasonFinalPanel .sf-score-entry-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
@container(max-width:740px){#seasonFinalPanel .sf-score-entry-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container(max-width:460px){#seasonFinalPanel .sf-score-entry-grid{grid-template-columns:1fr}}
#seasonFinalPanel .sf-score-entry{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-width:0;padding:clamp(12px,1.8vw,20px);border:1px solid #996a47;border-radius:9px;background:radial-gradient(ellipse at top left,#ad6c3925,transparent 70%),repeating-linear-gradient(0deg,#ffffff04 0 1px,transparent 1px 4px),linear-gradient(145deg,#363433,#212426 70%);box-shadow:inset 0 1px 0 #d9b68530,0 4px 12px #0005}
#seasonFinalPanel .sf-score-entry:focus-within{border-color:#e9bb80;box-shadow:0 0 0 2px #dfab6d38,inset 0 1px 0 #d9b68530}
#seasonFinalPanel .sf-score-entry label{display:block;min-width:0;margin:0;color:#f1ddc7}
#seasonFinalPanel .sf-score-entry .sf-entry-team{display:block;font-size:clamp(19px,2.4vw,25px);font-weight:850;line-height:1.18;letter-spacing:0;overflow-wrap:anywhere}
#seasonFinalPanel .sf-score-entry .sf-entry-kind{display:block;color:#c9b8a8;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin:8px 0 6px}
#seasonFinalPanel .sf-score-entry input[type=number]{display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;height:70px;margin:0;padding:7px 12px;appearance:textfield;-moz-appearance:textfield;border:1px solid #956b49;border-radius:6px;background:linear-gradient(160deg,#111416,#1b1d1e);box-shadow:inset 0 2px 6px #0009;color:#f4d2a4;font-family:inherit;font-size:clamp(28px,4vw,40px);font-weight:900;line-height:1;text-align:right;font-variant-numeric:tabular-nums;letter-spacing:0}
#seasonFinalPanel .sf-score-entry input[type=number]::-webkit-inner-spin-button,#seasonFinalPanel .sf-score-entry input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
#seasonFinalPanel .sf-score-entry input:focus{outline:2px solid #e6b57c;outline-offset:1px}
#seasonFinalPanel .sf-score-entry input::placeholder{color:#9e8e7c;opacity:1}
#seasonFinalPanel .sf-score-extra{margin-top:12px}
#seasonFinalPanel .sf-round-panel .sf-score-preview{min-height:44px;display:flex;align-items:center;overflow-wrap:anywhere;margin:14px 0 10px;padding:11px 12px;border:1px solid #75583f;border-radius:6px;background:#171b1c;color:#d7c6b2;line-height:1.45;font-size:14px}
#seasonFinalPanel .sf-round-panel button[data-action=submit]{min-height:57px;margin:2px 0 0;color:#fff4e3;background:linear-gradient(145deg,#a56737,#674026);border:1px solid #ce9c6b;border-radius:7px;font-size:17px;font-weight:850;letter-spacing:.5px;box-shadow:inset 0 1px 0 #e7b87944,0 4px 12px #0007}
/* Live joker selection: reuse the briefing symbols, show rules on demand. */
#seasonFinalPanel .sf-joker-section{margin:22px 0 16px;padding:clamp(12px,2vw,20px);border:1px solid #8b5e3d;border-radius:10px;background:radial-gradient(ellipse at 50% 0,#82492135,transparent 58%),linear-gradient(145deg,#2c2926,#1c2022);box-shadow:inset 0 1px 0 #eab77b22,0 5px 16px #0005}
#seasonFinalPanel .sf-joker-heading{text-align:center;margin:0 0 16px;padding:4px 6px 12px;border-bottom:1px solid #77563b}
#seasonFinalPanel .sf-joker-heading .sf-joker-kicker{display:block;color:#ce9b71;font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;margin-bottom:6px}
#seasonFinalPanel .sf-joker-heading .sf-joker-team{color:#f3c58f;font-size:clamp(23px,3.8vw,38px);font-weight:900;line-height:1.13;margin:0;letter-spacing:.5px;overflow-wrap:anywhere}
#seasonFinalPanel .sf-joker-heading p{color:#efdfcf;font-size:clamp(15px,2vw,19px);font-weight:700;line-height:1.35;margin:8px 0 0}
#seasonFinalPanel .sf-live-joker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}
#seasonFinalPanel .sf-live-joker-grid.sf-picked{grid-template-columns:minmax(0,420px);justify-content:center}
#seasonFinalPanel .sf-live-joker{--joker-accent:#edc382;--joker-edge:#a47740;--joker-metal:#332e26;--joker-glow:#a477403a;display:flex;flex-direction:column;justify-content:flex-start;min-width:0;padding:14px;border:1px solid var(--joker-edge);border-radius:9px;color:var(--joker-accent);background:radial-gradient(ellipse at 50% 8%,var(--joker-glow),transparent 58%),repeating-linear-gradient(0deg,#ffffff03 0 1px,transparent 1px 4px),linear-gradient(150deg,var(--joker-metal),#242729 68%);box-shadow:inset 0 1px 0 #ffffff17,0 4px 12px #0006}
#seasonFinalPanel .sf-live-joker.sf-debuff{--joker-accent:#f0a28f;--joker-edge:#a4584c;--joker-metal:#392c29;--joker-glow:#a4584c3a}
#seasonFinalPanel .sf-live-joker.sf-activated{border-width:2px;box-shadow:0 0 0 2px var(--joker-glow),inset 0 1px 0 #ffffff17}
#seasonFinalPanel .sf-joker-face{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;min-width:0;padding:3px 0 12px}
#seasonFinalPanel .sf-joker-symbol{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:70px;height:70px;flex-shrink:0;border:1px solid var(--joker-edge);border-radius:12px;background:linear-gradient(145deg,var(--joker-glow),#17191b);box-shadow:inset 0 1px 0 #ffffff19,0 3px 8px #0005}
#seasonFinalPanel .sf-joker-symbol svg{width:45px;height:45px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-joker-labels{display:flex;flex-direction:column;gap:5px;min-width:0}
#seasonFinalPanel .sf-joker-kind{font-size:11px;color:var(--joker-accent);font-weight:800;letter-spacing:1.4px}
#seasonFinalPanel .sf-live-joker .sf-joker-name{min-height:2.24em;font-family:inherit;color:#f5e5d4;font-size:clamp(18px,2.4vw,25px);font-weight:900;line-height:1.12;letter-spacing:.15px;overflow-wrap:anywhere}
#seasonFinalPanel .sf-joker-hint{min-height:2.6em;color:#e3d1c0;font-size:14px;line-height:1.3}
#seasonFinalPanel .sf-live-joker details.sf-joker-rule{margin:0 0 10px;padding:0;border:0;border-top:1px solid var(--joker-edge);border-radius:0;background:transparent;box-shadow:none}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary{display:flex;align-items:center;justify-content:space-between;gap:8px;list-style:none;padding:11px 1px;color:#edddcd;font-size:14px;cursor:pointer;font-weight:750}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary::-webkit-details-marker{display:none}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary:after{content:'+';font-size:22px;color:var(--joker-accent);line-height:1}
#seasonFinalPanel .sf-live-joker .sf-joker-rule[open] summary:after{content:'−'}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary .sf-hide-on-open{display:inline}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary .sf-show-on-open{display:none}
#seasonFinalPanel .sf-live-joker .sf-joker-rule[open] summary .sf-hide-on-open{display:none}
#seasonFinalPanel .sf-live-joker .sf-joker-rule[open] summary .sf-show-on-open{display:inline}
#seasonFinalPanel .sf-live-joker .sf-joker-rule summary:focus-visible{outline:2px solid var(--joker-accent);outline-offset:3px}
#seasonFinalPanel .sf-live-joker .sf-joker-rule p{font-size:14px;color:#f0e2d2;line-height:1.5;margin:2px 0 10px;overflow-wrap:anywhere}
#seasonFinalPanel .sf-live-joker button[data-action=choose]{width:100%;margin:0;padding:10px 4px;min-height:46px;color:#f9eddf;font-size:15px;font-weight:800;letter-spacing:.4px;background:linear-gradient(145deg,#956033,#624124);border:1px solid var(--joker-edge);border-radius:6px;box-shadow:inset 0 1px 0 #ffffff20}
#seasonFinalPanel .sf-live-joker.sf-debuff button[data-action=choose]{background:linear-gradient(145deg,#884b3e,#532f2a)}
#seasonFinalPanel .sf-joker-activated{display:block;text-align:center;color:#b1e6bf;font-size:16px;font-weight:850;padding:10px;background:#233e2e;border:1px solid #619a70;border-radius:6px}
#seasonFinalPanel .sf-joker-section button[data-action=used]{max-width:420px;display:block;margin:10px auto 0}
@container (max-width:780px){
 #seasonFinalPanel .sf-live-joker-grid{grid-template-columns:1fr}
 #seasonFinalPanel .sf-live-joker-grid.sf-picked{grid-template-columns:1fr}
 #seasonFinalPanel .sf-joker-face{display:grid;grid-template-columns:58px minmax(0,1fr);align-items:center;text-align:left;gap:12px;padding:2px 0 10px}
 #seasonFinalPanel .sf-joker-symbol{width:58px;height:58px}
 #seasonFinalPanel .sf-joker-symbol svg{width:36px;height:36px}
 #seasonFinalPanel .sf-joker-hint{min-height:0}
 #seasonFinalPanel .sf-live-joker .sf-joker-name{min-height:0}
}
/* Throw order and the matching score-entry order, scoped to Grand Score. */
#seasonFinalPanel .sf-header-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
#seasonFinalPanel .sf-header-top>div{min-width:0}
#seasonFinalPanel .sf-header-top h2{overflow-wrap:anywhere}
#seasonFinalPanel .sf-header.sf-live-header{padding:14px 18px;margin-bottom:12px}
#seasonFinalPanel .sf-header.sf-live-header h2{margin:0}
#seasonFinalPanel .sf-footer-reset{margin:24px 0 0;padding-top:16px;border-top:1px solid #735643}
#seasonFinalPanel .sf-pool-dialog{width:min(920px,calc(100vw - 20px))}
#seasonFinalPanel .sf-pool-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin:12px 0}
#seasonFinalPanel .sf-pool-tile{min-width:0;padding:12px;border:1px solid #8e6549;border-radius:8px;background:linear-gradient(145deg,#35312b,#222627)}
#seasonFinalPanel .sf-pool-tile.sf-debuff{border-color:#a4584c}
#seasonFinalPanel .sf-pool-tile.sf-pool-inactive{border-color:#58585a;background:#202427}
#seasonFinalPanel .sf-pool-tile header{display:flex;align-items:center;gap:10px;color:#edc18b}
#seasonFinalPanel .sf-pool-tile header svg{width:33px;height:33px;stroke:currentColor;fill:none;stroke-width:1.75;flex-shrink:0}
#seasonFinalPanel .sf-pool-tile.sf-debuff header{color:#e19b8b}
#seasonFinalPanel .sf-pool-tile header strong,#seasonFinalPanel .sf-pool-tile header small{display:block;overflow-wrap:anywhere}
#seasonFinalPanel .sf-pool-tile header small{font-size:11px;color:#cbb9a8}
#seasonFinalPanel .sf-pool-tile>small{display:block;color:#cbb9a8;font-size:12px;margin:9px 0 4px}
#seasonFinalPanel .sf-pool-tile details{padding:6px;margin:8px 0;border:none}
#seasonFinalPanel .sf-pool-tile details p{font-size:13px;line-height:1.45;color:#d9c7b5}
#seasonFinalPanel .sf-pool-tile button[data-action=toggle-joker]{width:100%;padding:10px 6px;margin:6px 0 0;min-height:44px;background:#282c30;color:#e3c9b3;border:1px solid #9a7b65;border-radius:6px;font-size:14px}
#seasonFinalPanel .sf-pool-tile button[aria-pressed=true]{background:linear-gradient(145deg,#365a43,#233a2b);color:#c4efd0;border-color:#76b98c}
#seasonFinalPanel .sf-pool-tile button:focus-visible{outline:2px solid #edc18b;outline-offset:3px}
#seasonFinalPanel .sf-pool-close{position:sticky;bottom:0;background:#171c20;padding:8px 0 0;margin-top:8px}
#seasonFinalPanel .sf-pool-close button{width:100%;margin:0}
#seasonFinalPanel .sf-joker-correct{display:block;margin:10px auto 0;max-width:420px}
#seasonFinalPanel .sf-joker-correct[hidden]{display:none}

#seasonFinalPanel .sf-footer-reset button.sf-reset-bottom{width:100%;max-width:100%;min-height:44px;margin:0;padding:9px 14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(145deg,#583630,#342324);color:#f3cabf;border:1px solid #a66458;border-radius:6px;box-shadow:inset 0 1px 0 #ffffff17;font-size:13px;font-weight:800;line-height:1.3}
#seasonFinalPanel .sf-reset-bottom svg{width:17px;height:17px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-footer-reset button.sf-reset-bottom:focus-visible{outline:2px solid #f0ad9d;outline-offset:3px}
#seasonFinalPanel .sf-throw-order{margin:18px 0 20px;padding:clamp(12px,2vw,18px);border:1px solid #966640;border-radius:9px;background:radial-gradient(ellipse at top left,#83512738,transparent 58%),linear-gradient(145deg,#2c2d2c,#202426);box-shadow:inset 0 1px 0 #e7b87922,0 4px 12px #0005}
#seasonFinalPanel .sf-throw-order .sf-order-title{color:#edbd87;font-size:clamp(21px,3vw,30px);font-weight:900;letter-spacing:1px;line-height:1.15;margin:0 0 13px}
#seasonFinalPanel .sf-order-grid{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#seasonFinalPanel .sf-order-grid li{display:flex;align-items:center;gap:12px;min-width:0;min-height:78px;margin:0;padding:10px;border:1px solid #75604e;border-radius:7px;background:linear-gradient(145deg,#373431,#24282a);box-shadow:inset 0 1px 0 #ffffff14}
#seasonFinalPanel .sf-order-grid .sf-order-first{border-color:#d19a5e;background:radial-gradient(ellipse at left,#aa743933,transparent 80%),linear-gradient(145deg,#4b3928,#2c2a28)}
#seasonFinalPanel .sf-order-number{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:44px;height:44px;border:1px solid #8e6e52;border-radius:6px;background:linear-gradient(145deg,#51504a,#252727);color:#efcfaa;font-size:27px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}
#seasonFinalPanel .sf-order-first .sf-order-number{background:linear-gradient(145deg,#e1b478,#9f6838);border-color:#edc592;color:#231811}
#seasonFinalPanel .sf-order-name{display:block;color:#f0e2d2;font-size:clamp(17px,2.3vw,23px);line-height:1.2;font-weight:850;letter-spacing:0;overflow-wrap:anywhere;min-width:0}
#seasonFinalPanel .sf-entry-heading{display:flex;align-items:center;gap:9px;min-width:0}
#seasonFinalPanel .sf-entry-position{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;min-width:31px;height:31px;padding:0 3px;border:1px solid #8d6747;border-radius:5px;background:#282523;color:#edc18b;font-size:17px;font-weight:850}
#seasonFinalPanel .sf-entry-heading .sf-entry-team{min-width:0;overflow-wrap:anywhere}
@container (max-width:740px){#seasonFinalPanel .sf-order-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (max-width:460px){#seasonFinalPanel .sf-order-grid{grid-template-columns:1fr}#seasonFinalPanel .sf-order-grid li{min-height:64px}#seasonFinalPanel .sf-order-number{width:36px;height:36px;font-size:23px}}
/* Sequential round intermission and compact symbol-only tournament itinerary. */
#seasonFinalPanel .sf-chips.sf-round-strip{display:flex;flex-wrap:nowrap;gap:clamp(4px,1vw,10px);margin:14px 0 18px}
#seasonFinalPanel .sf-round-strip .sf-chip{display:flex;align-items:center;justify-content:center;gap:clamp(2px,.7vw,10px);flex:1;min-width:0;min-height:clamp(42px,6.6vw,78px);padding:5px 3px;border:1px solid #6b5543;border-radius:7px;background:linear-gradient(145deg,#353332,#202528);box-shadow:inset 0 1px 0 #ffffff17;color:#c5ab95}
#seasonFinalPanel .sf-round-strip .sf-chip svg{display:block;width:clamp(20px,3vw,34px);height:clamp(20px,3vw,34px);flex-shrink:0;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-round-strip .sf-chip .sf-strip-sign{font-weight:900;font-size:clamp(19px,3.2vw,34px);line-height:1;flex-shrink:0}
#seasonFinalPanel .sf-round-strip .sf-chip.sf-completed{opacity:.57}
#seasonFinalPanel .sf-round-strip .sf-chip.current{border:2px solid #e0ad72;background:radial-gradient(ellipse at top,#9f633844,transparent 70%),linear-gradient(145deg,#4c382a,#252727);color:#f3c58f;box-shadow:0 0 0 2px #db99593b,inset 0 1px 0 #ffffff17;opacity:1}
#seasonFinalPanel .sf-transition-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(1140px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;border:2px solid #a4734c;border-radius:14px;padding:clamp(12px,2.4vw,25px);background:radial-gradient(ellipse at top,#64351d65,transparent 58%),repeating-linear-gradient(0deg,#ffffff03 0 1px,transparent 1px 5px),#151819;color:#e0e4e9;box-shadow:0 14px 60px #000d;container-type:inline-size}
#seasonFinalPanel .sf-transition-dialog::backdrop{background:#08090be6}
#seasonFinalPanel .sf-transition-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:0 0 20px}
#seasonFinalPanel .sf-transition-steps span{color:#c4aa92;text-align:center;padding:8px 3px;border-bottom:3px solid #5f4b39;font-size:clamp(10px,1.5vw,13px);font-weight:750;line-height:1.25}
#seasonFinalPanel .sf-transition-steps span[aria-current=step]{color:#f0d2ac;border-color:#e0ad72}
#seasonFinalPanel .sf-transition-heading{text-align:center;margin:0 0 12px;padding:8px}
#seasonFinalPanel .sf-transition-heading h3{margin:8px 0;color:#edc18b;font-size:clamp(25px,4.6vw,42px);line-height:1.08;letter-spacing:1px;font-weight:900}
#seasonFinalPanel .sf-transition-heading p{margin:8px 0;color:#ded0bf;font-size:clamp(15px,2vw,20px)}
#seasonFinalPanel .sf-transition-dialog .sf-scoreboard{margin:12px 0}
#seasonFinalPanel .sf-transition-dialog .sf-joker-section{margin:6px 0 16px}
#seasonFinalPanel .sf-next-mode{display:flex;flex-direction:column;align-items:center;text-align:center;gap:13px;padding:clamp(18px,4vw,46px) clamp(10px,3vw,26px);border:1px solid #a4774d;border-radius:12px;background:radial-gradient(ellipse at 50% 15%,#9a552d42,transparent 65%),linear-gradient(145deg,#32302e,#1c2022);box-shadow:inset 0 1px 0 #e7b87922}
#seasonFinalPanel .sf-next-symbol{display:flex;align-items:center;justify-content:center;width:clamp(104px,17vw,160px);height:clamp(104px,17vw,160px);background:linear-gradient(145deg,#5b4330,#232626);border:2px solid #c69360;border-radius:16px;color:#edc18b;box-shadow:0 4px 14px #0007,inset 0 0 0 4px #272523}
#seasonFinalPanel .sf-next-symbol svg{width:64%;height:64%;stroke:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
#seasonFinalPanel .sf-next-mode .sf-next-mode-name{font-family:inherit;color:#f2dec5;font-size:clamp(30px,5.2vw,52px);font-weight:900;line-height:1.08;letter-spacing:1px;overflow-wrap:anywhere}
#seasonFinalPanel .sf-next-mode .sf-next-effect{display:flex;align-items:center;gap:8px;font-size:clamp(18px,2.6vw,24px);font-weight:800}
#seasonFinalPanel .sf-next-effect b{font-size:clamp(27px,4vw,37px);line-height:1;font-family:inherit}
#seasonFinalPanel .sf-next-mode p{color:#ddcbbc;font-size:clamp(15px,2vw,18px);line-height:1.4;margin:0;max-width:680px}
#seasonFinalPanel .sf-transition-controls{display:flex;flex-direction:column;gap:8px;margin:18px 0 0}
#seasonFinalPanel .sf-transition-controls button{margin:0;min-height:48px}
#seasonFinalPanel .sf-transition-controls button.sf-transition-primary{background:linear-gradient(145deg,#a76939,#633d27);border-color:#cf996b;border-radius:7px;min-height:55px;font-weight:850;font-size:17px;color:#fff4e3}
#seasonFinalPanel .sf-transition-controls .sf-transition-reset{align-self:center;width:auto;background:transparent;color:#e3a79a;border:0;box-shadow:none;padding:8px;min-height:42px;font-size:13px}
#seasonFinalPanel .sf-active-joker-section{margin:14px 0 18px;padding:clamp(9px,1.8vw,15px);container-type:inline-size}
#seasonFinalPanel .sf-active-joker-section .sf-joker-heading{padding:0 1px 8px;margin:0 0 8px;border-color:#75583f;text-align:left;display:flex;align-items:baseline;gap:7px 12px;flex-wrap:wrap}
#seasonFinalPanel .sf-active-joker-section .sf-joker-heading .sf-joker-kicker{margin:0}
#seasonFinalPanel .sf-active-joker-section .sf-joker-heading .sf-joker-team{font-size:clamp(18px,2.5vw,24px);margin:0}
#seasonFinalPanel .sf-active-joker-section .sf-joker-heading p{font-size:13px;margin:0;color:#d4beaa}
#seasonFinalPanel .sf-active-joker-section .sf-live-joker-grid.sf-picked{display:block}
#seasonFinalPanel .sf-active-joker-section .sf-live-joker{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) auto;align-items:center;gap:12px;padding:9px 12px}
#seasonFinalPanel .sf-active-joker-section .sf-joker-face{display:grid;grid-template-columns:44px minmax(0,1fr);align-items:center;text-align:left;gap:9px;padding:0}
#seasonFinalPanel .sf-active-joker-section .sf-joker-symbol{width:44px;height:44px;border-radius:6px}
#seasonFinalPanel .sf-active-joker-section .sf-joker-symbol svg{width:30px;height:30px}
#seasonFinalPanel .sf-active-joker-section .sf-joker-labels{gap:2px}
#seasonFinalPanel .sf-active-joker-section .sf-joker-name{font-size:clamp(17px,2vw,21px);min-height:0}
#seasonFinalPanel .sf-active-joker-section .sf-joker-kind{font-size:10px}
#seasonFinalPanel .sf-active-joker-section .sf-joker-hint{min-height:0;font-size:12px}
#seasonFinalPanel .sf-active-joker-section details.sf-joker-rule{margin:0;border:0}
#seasonFinalPanel .sf-active-joker-section .sf-joker-activated{font-size:12px;padding:7px;white-space:nowrap}
#seasonFinalPanel .sf-active-joker-section button[data-action=used]{margin:8px 0 0;max-width:none;min-height:40px}
@container (max-width:660px){#seasonFinalPanel .sf-active-joker-section .sf-live-joker{grid-template-columns:1fr;gap:5px}#seasonFinalPanel .sf-active-joker-section details.sf-joker-rule{border-top:1px solid var(--joker-edge)}#seasonFinalPanel .sf-active-joker-section .sf-joker-activated{justify-self:start}}
@media(max-width:420px){#seasonFinalPanel .sf-round-strip .sf-chip{gap:2px;padding:4px 1px}#seasonFinalPanel .sf-round-strip .sf-chip svg{width:18px;height:18px}#seasonFinalPanel .sf-round-strip .sf-chip .sf-strip-sign{font-size:19px}}
/* Compact throw order between the active Joker and the standings. */
#seasonFinalPanel .sf-throw-order.sf-compact-order{container-type:inline-size;margin:8px 0 12px;padding:8px 10px 10px;border-color:#805b42;border-radius:7px;box-shadow:inset 0 1px 0 #e7b87922;background:linear-gradient(145deg,#2c2d2c,#202426)}
#seasonFinalPanel .sf-compact-order .sf-order-title{font-size:clamp(13px,1.8vw,17px);letter-spacing:.7px;margin:0 0 7px;line-height:1.2}
#seasonFinalPanel .sf-compact-order .sf-order-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
#seasonFinalPanel .sf-compact-order .sf-order-grid li{min-height:36px;padding:5px 6px;gap:6px;border-radius:5px}
#seasonFinalPanel .sf-compact-order .sf-order-number{width:24px;height:24px;font-size:15px;border-radius:4px}
#seasonFinalPanel .sf-compact-order .sf-order-name{font-size:clamp(12px,1.5vw,16px);line-height:1.18}
#seasonFinalPanel .sf-compact-order + .sf-scoreboard{margin-top:12px}
@container (max-width:760px){#seasonFinalPanel .sf-compact-order .sf-order-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container (max-width:300px){#seasonFinalPanel .sf-compact-order .sf-order-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* One-time bull-off setup, matching the pointer-based matchday reorder workflow. */
#seasonFinalPanel .sf-throw-setup{max-width:680px;margin:0 auto}
#seasonFinalPanel .sf-throw-setup .sf-transition-heading{padding:0 6px 6px}
#seasonFinalPanel .sf-throw-setup .sf-transition-heading svg{display:block;width:46px;height:46px;color:#edc18b;stroke:currentColor;fill:none;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round;margin:0 auto 8px}
#seasonFinalPanel .sf-throw-setup-list{display:flex;flex-direction:column;gap:8px;list-style:none;padding:0;margin:16px 0}
#seasonFinalPanel .sf-throw-setup-row{display:flex;align-items:center;gap:10px;min-width:0;min-height:60px;padding:8px 10px;margin:0;border:1px solid #8e6549;border-radius:7px;background:linear-gradient(145deg,#383330,#222628);box-shadow:inset 0 1px 0 #ffffff17;transition:transform .12s}
#seasonFinalPanel .sf-throw-setup-row.dragging{position:relative;z-index:2;border-color:#efbc82;background:linear-gradient(145deg,#704b2f,#332c29);box-shadow:0 6px 18px #000b;transition:none}
#seasonFinalPanel .sf-throw-setup-row:first-child .sf-order-number{background:linear-gradient(145deg,#e1b478,#9f6838);border-color:#edc592;color:#231811}
#seasonFinalPanel .sf-throw-setup-row .sf-order-number{width:37px;height:37px;font-size:23px}
#seasonFinalPanel .sf-throw-setup-row .sf-order-name{flex:1;font-size:clamp(16px,2.4vw,23px)}
#seasonFinalPanel .sf-throw-setup-tools{display:flex;align-items:center;gap:5px;flex-shrink:0}
#seasonFinalPanel .sf-throw-setup-tools button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:36px;height:40px;min-width:36px;padding:0;margin:0;border:1px solid #795b44;border-radius:5px;background:#23272a;color:#e5c4a4;box-shadow:none;font-size:19px;font-weight:800;line-height:1}
#seasonFinalPanel .sf-throw-setup-tools .sf-order-drag-handle{cursor:grab;touch-action:none;width:44px;min-width:44px;color:#f0c797;background:linear-gradient(145deg,#514034,#282a2b);user-select:none;-webkit-user-select:none}
#seasonFinalPanel .sf-throw-setup-tools .sf-order-drag-handle:active{cursor:grabbing}
#seasonFinalPanel .sf-throw-setup-tools button svg{width:25px;height:25px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
#seasonFinalPanel .sf-throw-setup-tools button:focus-visible{outline:2px solid #edc18b;outline-offset:2px}
@media(max-width:420px){#seasonFinalPanel .sf-throw-setup-row{padding:7px 6px;gap:7px}#seasonFinalPanel .sf-throw-setup-row .sf-order-number{width:28px;height:32px;font-size:18px}#seasonFinalPanel .sf-throw-setup-tools{gap:3px}#seasonFinalPanel .sf-throw-setup-tools button{width:30px;min-width:30px}#seasonFinalPanel .sf-throw-setup-tools .sf-order-drag-handle{width:38px;min-width:38px}}
@media(prefers-reduced-motion:reduce){#seasonFinalPanel .sf-throw-setup-row{transition:none}}
#seasonFinalPanel .sf-transition-dialog.sf-plan-dialog{width:min(720px,calc(100vw - 20px))}
#seasonFinalPanel .sf-plan-launch{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:14px;margin:12px 0 20px;border:1px solid #a4774d;border-radius:8px;background:linear-gradient(145deg,#45372c,#202528);color:#f1d0a6}
#seasonFinalPanel .sf-plan-launch svg{width:37px;height:37px;stroke:currentColor;fill:none;stroke-width:1.75;flex-shrink:0}
#seasonFinalPanel .sf-plan-launch strong,#seasonFinalPanel .sf-plan-launch small{display:block}
#seasonFinalPanel .sf-plan-launch strong{font-size:clamp(16px,2.6vw,22px)}
#seasonFinalPanel .sf-plan-launch small{font-size:13px;font-weight:400;color:#d9bd9e;margin-top:3px}
#seasonFinalPanel .sf-plan-launch .sf-plan-arrow{margin-left:auto;font-size:26px}
#seasonFinalPanel .sf-plan-add{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:12px 0}
#seasonFinalPanel .sf-plan-add button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;margin:0;padding:9px 5px;font-size:14px}
#seasonFinalPanel .sf-plan-add svg,#seasonFinalPanel .sf-plan-mode svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:1.8;flex-shrink:0}
#seasonFinalPanel .sf-plan-row{flex-wrap:wrap}
#seasonFinalPanel .sf-plan-mode{display:flex;align-items:center;gap:6px;flex:1;min-width:100px;color:#edc9a6;font-weight:800}
#seasonFinalPanel .sf-plan-mode small{font-size:12px;color:#ccb39a;display:block;font-weight:500}
#seasonFinalPanel .sf-plan-darts{display:flex;align-items:center;gap:8px;flex:1 0 100%;font-size:13px;padding:0 5px;color:#d9bd9e}
#seasonFinalPanel .sf-plan-darts select{width:auto;color:#f5dbc0;background:#171c20;border:1px solid #9a7656;border-radius:5px;padding:7px 10px}
#seasonFinalPanel .sf-plan-label{font-size:13px;font-weight:700;color:#d9bd9e;margin:18px 0 6px}
#seasonFinalPanel .sf-chips.sf-round-strip.sf-many-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(44px,1fr))}
#seasonFinalPanel .sf-scoreboard.sf-many-rounds .sf-round-delta{display:none}
#seasonFinalPanel .sf-scoreboard.sf-many-rounds .sf-history-mobile{display:flex;flex-wrap:wrap;gap:5px;font-size:12px}
@media(max-width:420px){#seasonFinalPanel .sf-plan-mode{font-size:14px;min-width:70px}#seasonFinalPanel .sf-plan-mode svg{display:none}#seasonFinalPanel .sf-plan-row .sf-throw-setup-tools button{width:28px;min-width:28px}}
#seasonFinalPanel input:disabled,#seasonFinalPanel button:disabled{opacity:.55;cursor:not-allowed}
`;
const modeNames={hs:'Highscore',x01:'301 MO',gotcha:'Gotcha DO',bermuda:'Bermuda'};
export function mountSeasonFinal(root,isAdmin,rosterProvider={}){
  if(!isAdmin())return;
  if(root.dataset.mounted)return;
  root.dataset.mounted='true';
  const key='forge-grand-score-2026-v1';
  let state=newEvent(),status='',storageWarning='',loading=false,loadRequest=0,poolOpen=false;
  try{const saved=localStorage.getItem(key);if(saved){const data=JSON.parse(saved);if(data.version!==1||!Array.isArray(data.teams)||data.teams.length!==6||!Array.isArray(data.results)||!Array.isArray(data.enabled))throw Error('Ungültiger Spielstand');state=data}}
  catch(err){storageWarning='Lokaler Spielstand konnte nicht geladen werden: '+err.message+'. Bitte vor dem Neustart prüfen.'}
  // Enable the new card once for existing setup drafts, but never change a live pool or a deliberate later deselection.
  if((state.jokerPoolVersion||1)<2){
    if(!state.started&&!state.enabled.includes(29))state.enabled.push(29);
    state.jokerPoolVersion=2;
  }
  // Keep the existing local event; older manually prepared drafts remain editable.
  if(!validRoundPlan(state.roundPlan))state.roundPlan=copyPlan(state.started?legacyRoundPlan:defaultRoundPlan);
  if(state.started||!validRoundPlan(state.planEditor?.draft))state.planEditor=null;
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
  // Existing completed tournaments are never migrated into a naming flow.
  if(!state.started&&state.setupMode==='drawn'&&(!state.naming||!Array.isArray(state.naming.drafts)||!Array.isArray(state.naming.confirmed)||state.naming.drafts.length!==6||state.naming.confirmed.length!==6))state.naming=makeNaming(state.teams,true);
  if(!state.started&&state.setupMode==='drawn'&&state.naming?.step===0&&!state.naming.confirmed.some(Boolean)&&!state.naming.drafts.some(n=>String(n).trim()))state.naming.open=false;
  // Only unfinished drawn tournaments receive the new briefing.
  if(!state.started&&state.setupMode==='drawn'&&namesComplete(state)&&!state.naming.open&&!state.briefing)state.briefing=newBriefing();
  if(!state.started&&state.setupMode==='drawn'&&typeof state.overviewOpen!=='boolean')state.overviewOpen=!state.naming?.open&&!state.briefing?.open;
  // Preserve old events. An already drawn, unselected Joker resumes at the choice
  // window; an active/finished game stays live. New intermissions survive reload.
  if(!state.started)state.transition=null;
  else if(state.transition!=='result'&&(!state.pending||state.pending.joker))state.transition=null;
  else if(!['result','mode','joker','throw-order'].includes(state.transition))state.transition=state.pending?.index>0&&!state.pending.joker?'joker':null;
  if(state.transition==='throw-order'&&state.results.length)state.transition=null;
  if(state.transition==='result'&&!state.results.length)state.transition=null;
  let publicQueued=null,publicSent=null,publicBusy=false,syncTimer=null,publicStatus='',publicError=false;
  const setPublicStatus=(message,error=false)=>{publicStatus=message;publicError=error;const node=root.querySelector('#sfPublicSync');if(node){node.textContent=message;node.dataset.error=String(error);node.hidden=!message;}};
  const flushPublic=()=>{
    if(!rosterProvider.publish||!isAdmin()||publicBusy||!publicQueued||publicQueued===publicSent)return;
    if(syncTimer){clearTimeout(syncTimer);syncTimer=null;}
    const raw=publicQueued;publicBusy=true;setPublicStatus('Spieleransicht wird synchronisiert …');
    Promise.resolve().then(()=>{if(!isAdmin())throw Error('Admin-Sitzung beendet.');return rosterProvider.publish(raw);}).then(()=>{
      publicSent=raw;if(publicQueued===raw)publicQueued=null;
      setPublicStatus(JSON.parse(raw).phase==='reset'?'Spieleransicht zurückgesetzt.':'Spieleransicht synchronisiert ✓');
    }).catch(e=>{setPublicStatus('Spieleransicht nicht synchronisiert · '+(e.message||'Verbindung prüfen. Der lokale Spielstand bleibt erhalten.'),true);if(typeof window!=='undefined'&&isAdmin()&&!syncTimer)syncTimer=setTimeout(()=>{syncTimer=null;flushPublic()},15000);}).finally(()=>{publicBusy=false;if(publicQueued&&publicQueued!==raw)flushPublic();});
  };
  const save=()=>{
    let raw=null;
    if(rosterProvider.publish)try{const record=publicGrandScoreRecord(state);if(record)raw=JSON.stringify(record);}catch(e){setPublicStatus('Spieleransicht konnte nicht vorbereitet werden: '+e.message,true);}
    try{localStorage.setItem(key,JSON.stringify(state));storageWarning=''}catch(e){storageWarning='Speichern nicht möglich. Das Turnier bleibt nur bis zum Schließen der Seite im Arbeitsspeicher.'}
    if(raw&&raw!==publicSent){const changed=raw!==publicQueued;publicQueued=raw;if(changed||!syncTimer)flushPublic();}
  };
  if(rosterProvider.publish){root._grandScoreRetry=()=>{if(!isAdmin())return;save();flushPublic();};if(typeof window!=='undefined')window.addEventListener('online',root._grandScoreRetry);}

  const teamName=i=>esc(state.teams[i].name);
  const isGuest=n=>state.guestNames.some(g=>canonical(g)===canonical(n));
  const memberLabel=n=>esc(n)+(isGuest(n)?' <span class="sf-guest">Gast</span>':'');
  const selectedGuestCount=()=>state.signup.guests.filter(g=>g.included&&canonical(g.name)).length;
  const countSignup=()=>state.signup.players.filter(p=>p.selected).length+selectedGuestCount();
  const guestSelected=name=>state.signup.guests.some(g=>g.included&&canonical(g.name)===canonical(name));
  const personSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 16 0v2"/></svg>';
  function namingDialog(){
    const n=state.naming;if(!n?.open||n.step<0||n.step>=6)return '';
    const i=n.step,t=state.teams[i],issue=namingIssue(n);
    return `<dialog id="sfNameDialog" class="sf-name-dialog" aria-labelledby="sfNameQuestion" aria-describedby="sfNamingProgress">
      <div class="sf-name-top"><span>NAMENSGEBUNG</span><span id="sfNamingProgress">${i+1} / 6</span></div>
      <div class="sf-name-progress" aria-hidden="true">${state.teams.map((_,j)=>`<span class="${j===i?'current':n.confirmed[j]?'done':''}"></span>`).join('')}</div>
      <svg class="sf-name-plate" viewBox="0 0 220 125" aria-hidden="true"><defs><linearGradient id="sfForgePlate" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#84614B"/><stop offset="45%" stop-color="#343739"/><stop offset="100%" stop-color="#17191B"/></linearGradient></defs><path d="M25 14H195L209 28V98L195 112H25L11 98V28Z" fill="url(#sfForgePlate)" stroke="#BA8B68" stroke-width="2"/><path d="M30 23H190L200 33V93L190 103H30L20 93V33Z" fill="#222527" stroke="#171819" stroke-width="2"/>${[[26,29],[194,29],[26,97],[194,97]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#7D7164" stroke="#B2A294"/>`).join('')}<text x="110" y="46" font-size="16" letter-spacing="5" text-anchor="middle" fill="#C5A68B">TEAM</text><text x="110" y="89" font-size="47" font-weight="bold" text-anchor="middle" fill="#E5B68F">${String(i+1).padStart(2,'0')}</text></svg>
      <div class="sf-name-members">${t.members.filter(Boolean).map(m=>`<div class="sf-name-member">${personSvg}${memberLabel(m)}</div>`).join('')}</div>
      <h3 id="sfNameQuestion" class="sf-name-question">Wie heißt euer Team?</h3>
      <input id="sfTeamName" aria-label="Teamname" aria-describedby="sfNameHint" autocomplete="off" type="text" maxlength="60" data-name-draft value="${esc(n.drafts[i])}" placeholder="Teamnamen eingeben …">
      <p class="sf-name-hint" id="sfNameHint" role="status">${n.drafts[i].trim()?esc(issue):''}</p>
      <button type="button" data-action="confirm-name" ${issue?'disabled':''}>${i===5?'Namensgebung abschließen':'Teamname bestätigen'} →</button>
      ${i>0?'<button type="button" class="sf-ghost" data-action="previous-name">← Zurück zum vorherigen Team</button>':''}
      <button type="button" class="sf-ghost" data-action="pause-name">Auslosung ansehen</button>
    </dialog>`;
  }
  const briefIcon=(paths)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  const icons={
    target:briefIcon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
    hammer:briefIcon('<path d="m4 20 9-9m-4-4 5-5 7 7-5 5zM13 11l-2-2"/>'),
    swords:briefIcon('<path d="m3 3 6 2 11 11-4 4L5 9zM3 21l5-5m-4-1 5 5M21 3l-6 2-4 4m5 7 5 5m-5-7 4 4"/>'),
    triangle:briefIcon('<path d="M12 3 22 20H2Z M12 9v5m0 3h.01"/>'),
    flame:briefIcon('<path d="M12 22c-4.5 0-8-3.1-8-7.5 0-4 2.8-7 6-10-.2 4 1.5 5.3 2 5.8C15 7 15.8 4 15 2c3.5 3.8 5 8 5 12.5 0 4.4-3.5 7.5-8 7.5zM12 22c-1.6 0-3-1.3-3-3.2 0-1.7 1.3-3.3 3-5.3 1.7 2 3 3.6 3 5.3 0 1.9-1.4 3.2-3 3.2z"/>'),
    shield:briefIcon('<path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6z"/>'),
    ban:briefIcon('<circle cx="12" cy="12" r="10"/><path d="m5 5 14 14"/>'),
    skull:briefIcon('<path d="M12 2a9 9 0 0 0-6 16v4h12v-4a9 9 0 0 0-6-16zM9 22v-4m6 4v-4m-3 4v-3"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="11" r="2"/><path d="m12 13-1 2h2z"/>'),
    bolt:briefIcon('<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>'),
    teams:briefIcon('<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3M16 4a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v3"/>'),
    stop:briefIcon('<path d="m8 2-6 6v8l6 6h8l6-6V8l-6-6Z"/><rect x="8" y="8" width="8" height="8" rx="1"/>'),
    score:briefIcon('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h6m-3-3v6m4 5h4M7 16h2"/>'),
    trophy:briefIcon('<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v6M7 21h10"/>'),
    clock:briefIcon('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
    dice:briefIcon('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 7.5h.01m9 0h.01m-4.5 4.5h.01m-4.5 4.5h.01m9 0h.01" stroke-width="3"/>')
  };
  function tournamentHero(){
    return `<header class="sf-hero">
      <div class="sf-eyebrow">SCHMIEDEDARTER · SAISONFINALE 2026</div>
      <svg viewBox="0 0 300 180" aria-hidden="true"><defs><radialGradient id="sfHeroGlow"><stop offset="0%" stop-color="#C87832" stop-opacity=".4"/><stop offset="100%" stop-color="#C87832" stop-opacity="0"/></radialGradient><linearGradient id="sfHeroGold" x1="0%" x2="100%" y1="0%" y2="100%"><stop offset="0%" stop-color="#F0CE90"/><stop offset="45%" stop-color="#A47740"/><stop offset="65%" stop-color="#D3AC6A"/><stop offset="100%" stop-color="#6D472B"/></linearGradient></defs><ellipse cx="150" cy="90" rx="146" ry="89" fill="url(#sfHeroGlow)"/>${Array.from({length:48},(_,i)=>`<circle cx="${10+(i*79)%280}" cy="${8+(i*43)%162}" r="${i%4===0?1.8:0.7}" fill="#E59B51" opacity="${.1+(i%5)*.17}"/>`).join('')}<path d="M75 26H225L210 112L150 160L90 112Z" fill="#222527" stroke="#75543B" stroke-width="3"/><path d="M95 42H205L193 103L150 142L107 103Z" fill="#181A1B" stroke="#A47740"/><path d="M116 46H184V77Q184 107 150 113Q116 107 116 77Z" fill="url(#sfHeroGold)" stroke="#EDC88B" stroke-width="1.5"/><path d="M116 55H99V66Q99 86 119 89M184 55H201V66Q201 86 181 89" fill="none" stroke="#C49A5C" stroke-width="8"/><path d="M145 111H155V132H172V139H128V132H145Z" fill="url(#sfHeroGold)"/><path d="M150 59L157 72L172 74L161 84L163 99L150 92L137 99L139 84L128 74L143 72Z" fill="#65462F"/></svg>
      <h2>THE GRAND SCORE</h2><p>Six teams. One champion.</p>
      <div class="sf-hero-stats"><div><b>6</b><small>TEAMS</small></div><div><b>${eventRounds(state).length}</b><small>RUNDEN</small></div><div><b>1</b><small>SIEGER</small></div></div>
    </header>`;
  }
  function briefingRule(symbol,title,body){
    return `<article class="sf-brief-rule"><div class="sf-brief-icon">${icons[symbol]}</div><div><h5>${esc(title)}</h5><p>${body}</p></div></article>`;
  }
  const jokerPreviews={
    1:['shield','Nur die Hälfte der eigenen Restpunkte wird abgezogen.'],
    2:['score','75 Turnierpunkte extra.'],
    3:['flame','Bis zu 100 eigene Restpunkte bleiben straffrei.'],
    4:['bolt','25 % zusätzliche eigene erspielte Punkte.'],
    5:['swords','Die letzte eigene Aufnahme wird jedem Gegner abgezogen und zählt normal für euch.'],
    6:['shield','Mindestens 100 Punkte für das eigene Team.'],
    7:['target','Eine zusätzliche Aufnahme nach Spielende.'],
    8:['target','Straight Out statt Master Out.'],
    9:['clock','Einmal direkt nach der Aufnahme alle drei Darts erneut werfen. Nur der neue Score zählt; nicht nach Spielende.'],
    10:['dice','Sieben Bonuspunkte pro Treffer im 7er-Segment.'],
    11:['ban','Die komplette 20 ist für alle Gegner gesperrt.'],
    12:['ban','Die komplette 19 ist für alle Gegner gesperrt.'],
    13:['ban','Die komplette 18 ist für alle Gegner gesperrt.'],
    14:['ban','Alle Triple-Felder sind für die Gegner gesperrt.'],
    15:['target','Alle Gegner müssen mit Double (inkl. Bullseye) auschecken.'],
    16:['target','Single Bull und Bullseye sind für die Gegner gesperrt.'],
    17:['ban','Für die Gegner zählen die Segmente 1 bis 5 nicht.'],
    18:['hammer','Die Gegner erhalten nur 85 % ihres Endstands.'],
    19:['swords','Der erste Dart jeder gegnerischen Aufnahme zählt als Miss.'],
    20:['target','Vorab drei Bull-Würfe: Single Bull +25, Bullseye +50.'],
    21:['skull','Erster Dart jeder gegnerischen Aufnahme mit der ungewohnten Hand.'],
    22:['score','Allen Gegnern werden 50 Turnierpunkte abgezogen.'],
    23:['ban','Alle Double-Felder sind für die Gegner gesperrt.'],
    24:['ban','Ungerade Segmente sind für die Gegner gesperrt. Bull bleibt erlaubt.'],
    25:['ban','Gerade Segmente sind für die Gegner gesperrt. Bull bleibt erlaubt.'],
    26:['clock','Die Gegner beginnen nur ihre erste Aufnahme mit zwei Miss.'],
    27:['target','Nur Triple-Treffer zählen in der ersten gegnerischen Aufnahme.'],
    28:['clock','Einen einzelnen Dart unmittelbar wiederholen.'],
    29:['target','Alle Gegner dürfen nur mit dem Bullseye (50) auschecken. Das Joker-Team checkt normal.']
  };
  // Short card faces keep the exact, authoritative rule behind a native disclosure.
  const jokerHints={
    1:'Restpunkte halbieren',2:'Zusätzliche Turnierpunkte',3:'Restpunkte schützen',4:'Mehr eigene Punkte',5:'Gegnern Punkte abziehen',6:'Mindestpunktzahl sichern',7:'Zusätzliche Aufnahme',8:'Straight Out statt Master Out',9:'Aufnahme wiederholen',10:'7 Punkte je eigenem 7er-Treffer',
    11:'20 sperren',12:'19 sperren',13:'18 sperren',14:'Triple sperren',15:'Doppel-Checkout erzwingen',16:'Bull sperren',17:'Segmente 1–5 sperren',18:'Gegnerische Punkte reduzieren',19:'Ersten Dart streichen',20:'Bonuswürfe aufs Bull',21:'Ungewohnte Wurfhand',22:'Gegnern Punkte abziehen',23:'Double sperren',24:'Ungerade Segmente sperren',25:'Gerade Segmente sperren',26:'Gegner starten mit Miss',27:'Erste Aufnahme: nur Triple',28:'Einen Dart wiederholen',29:'Checkout nur mit Bullseye'
  };
  function liveJokerCard(c,roundIndex,activated=false){
    const symbol=jokerPreviews[c.id]?.[0]||(c.type==='power'?'shield':'skull');
    const expanded=root.querySelector('details[data-joker-rule="'+c.id+'"][data-joker-round="'+roundIndex+'"]')?.open;
    return `<article class="sf-live-joker sf-${c.type}${activated?' sf-activated':''}" data-live-joker="${c.id}">
      <div class="sf-joker-face"><div class="sf-joker-symbol">${icons[symbol]}</div><div class="sf-joker-labels"><span class="sf-joker-kind">${c.type==='power'?'POWER-UP':'DEBUFF'}</span><strong class="sf-joker-name">${esc(c.name)}</strong><span class="sf-joker-hint">${esc(jokerHints[c.id]||'')}</span></div></div>
      <details class="sf-joker-rule" data-joker-rule="${c.id}" data-joker-round="${roundIndex}" ${expanded?'open':''}><summary><span class="sf-hide-on-open">Erklärung anzeigen</span><span class="sf-show-on-open">Erklärung ausblenden</span></summary><p>${esc(c.rule)}</p></details>
      ${activated?'<span class="sf-joker-activated">✓ Joker aktiviert</span>':`<button type="button" data-action="choose" data-id="${c.id}">Joker wählen</button>`}
    </article>`;
  }
  const canCorrectJoker=()=>state.started&&!state.transition&&state.pending?.index>0&&!!state.pending.joker&&!state.pending.used&&state.pending.raw.every(v=>String(v).trim()==='')&&String(state.pending.extra??'').trim()==='';
  function liveJokerView(pending,index,selected){
    return `<section class="sf-joker-section${selected?' sf-active-joker-section':''}" aria-labelledby="sfJokerTeam">
      <header class="sf-joker-heading"><span class="sf-joker-kicker">Underdog Joker</span><h3 id="sfJokerTeam" class="sf-joker-team" tabindex="-1">${teamName(pending.owner)}</h3><p>${selected?'Euer Joker für diese Runde':'Wählt euren Joker für die nächste Runde!'}</p></header>
      <div class="sf-live-joker-grid${selected?' sf-picked':''}">${selected?liveJokerCard(selected,index,true):pending.offers.map(id=>liveJokerCard(byId(id),index)).join('')}</div>
      ${selected?`<button type="button" class="sf-secondary sf-joker-correct" data-action="correct-joker" ${canCorrectJoker()?'':'hidden'}>Joker deaktivieren / ändern</button>`:''}
      ${[9,28].includes(selected?.id)?`<button type="button" data-action="used" ${pending.used?'disabled':''}>${pending.used?'✓ '+esc(selected.name)+' verbraucht':esc(selected.name)+' als verbraucht markieren'}</button>`:''}
    </section>`;
  }
  const roundSymbol=(r,i)=>r.mode==='hs'&&i===eventRounds(state).length-1?'flame':({hs:'hammer',x01:'target',gotcha:'swords',bermuda:'triangle'}[r.mode]||'target');
  const roundTitle=r=>esc(r.name)+(r.mode==='gotcha'?' DO':'');
  function scoreBoardView(index,standings,done,leaders){
    return `<section class="sf-scoreboard${index>7?' sf-many-rounds':''}" aria-labelledby="sfScoreboardTitle">
        <header class="sf-section-heading"><div><h3 id="sfScoreboardTitle">Gesamtwertung</h3>${done?`<p>${leaders.length===1?'🏆 '+teamName(leaders[0].i)+' gewinnt!':'Gleichstand an der Spitze · Decider erforderlich'}</p>`:''}</div><span class="sf-stage-count">${index} / ${eventRounds(state).length} Disziplinen</span></header>
        <div class="sf-table"><table aria-label="Gesamtwertung der sechs Teams"><thead><tr><th scope="col">Pl.</th><th scope="col">Team</th>${state.results.map((r,i)=>`<th scope="col" class="sf-round-delta">R${i+1}</th>`).join('')}<th scope="col">Gesamt</th></tr></thead><tbody>${standings.map(t=>`<tr class="${index&&t.total===standings[0].total?'sf-leader':''}"><td><span class="sf-rank-plate">${standings.findIndex(x=>x.total===t.total)+1}</span></td><td><span class="sf-score-team">${teamName(t.i)}</span><small class="sf-score-members">${state.teams[t.i].members.filter(Boolean).map(memberLabel).join(' · ')}</small>${index?`<div class="sf-history-mobile" aria-label="Rundenergebnisse">${state.results.map((r,i)=>`<span class="${r.delta[t.i]<0?'sf-negative':'sf-positive'}"><b>R${i+1}</b> ${signed(r.delta[t.i])}</span>`).join('')}</div>`:''}</td>${state.results.map(r=>`<td class="sf-round-delta ${r.delta[t.i]<0?'sf-negative':'sf-positive'}">${signed(r.delta[t.i])}</td>`).join('')}<td class="sf-total">${t.total}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function roundStrip(index,active){
    return `<div class="sf-chips sf-round-strip${eventRounds(state).length>=7?' sf-many-steps':''}" role="list" aria-label="Spielreihenfolge">${eventRounds(state).map((r,i)=>{
      const current=active&&i===index,completed=i<index,label='Runde '+(i+1)+': '+roundTitle(r)+(r.sign>0?' · Punkte addieren':' · Restpunkte abziehen')+(completed?' · abgeschlossen':current?' · aktuell':'');
      return `<span role="listitem" class="sf-chip${current?' current':''}${completed?' sf-completed':''}" ${current?'aria-current="step"':''} aria-label="${label}" title="${label}">${icons[roundSymbol(r,i)]}<span aria-hidden="true" class="sf-strip-sign ${r.sign>0?'sf-positive':'sf-negative'}">${r.sign>0?'+':'−'}</span></span>`;
    }).join('')}</div>`;
  }
  function throwSetupView(){
    const dragIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="4"/></svg>';
    return `<dialog id="sfTransitionDialog" class="sf-transition-dialog" data-transition-stage="throw-order" aria-labelledby="sfTransitionTitle"><section class="sf-throw-setup">
      <header class="sf-transition-heading">${icons.target}<h3 id="sfTransitionTitle" tabindex="-1">AUSBULLEN</h3><p>Zieht die Teams einmalig in die Anwurfreihenfolge. Die folgenden Runden rotieren automatisch.</p></header>
      <p class="sf-error" role="alert" ${status||storageWarning?'':'hidden'}>${esc([status,storageWarning].filter(Boolean).join('\n'))}</p>
      <ol class="sf-throw-setup-list" role="list" aria-label="Erste Anwurfreihenfolge">${state.order.map((id,pos)=>`<li class="sf-throw-setup-row" data-setup-team="${id}">
        <span class="sf-order-number">${pos+1}</span><span class="sf-order-name">${teamName(id)}</span><div class="sf-throw-setup-tools">
        <button type="button" data-action="throw-up" data-id="${pos}" aria-label="${teamName(id)} nach oben" ${pos===0?'disabled':''}>↑</button>
        <button type="button" data-action="throw-down" data-id="${pos}" aria-label="${teamName(id)} nach unten" ${pos===state.order.length-1?'disabled':''}>↓</button>
        <button type="button" class="sf-order-drag-handle" data-sf-order-drag="${pos}" aria-label="${teamName(id)} ziehen">${dragIcon}</button></div>
      </li>`).join('')}</ol>
      <div class="sf-transition-controls"><button type="button" class="sf-transition-primary" data-action="confirm-throw-order">Anwurfreihenfolge bestätigen →</button><button type="button" class="sf-danger sf-transition-reset" data-action="reset">Turnier zurücksetzen</button></div>
    </section></dialog>`;
  }
  function moveInitialOrder(from,to){
    if(!isAdmin()||!state.started||state.transition!=='throw-order'||state.results.length||!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=state.order.length||to>=state.order.length)return false;
    state.order.splice(to,0,state.order.splice(from,1)[0]);return true;
  }
  function transitionView(index,standings,done,leaders,pending,round){
    if(state.transition==='throw-order')return throwSetupView();
    const stage=state.transition,stages=['result','mode','joker'],current=stages.indexOf(stage);
    const titleId=stage==='joker'?'sfJokerTeam':'sfTransitionTitle';
    const progress=done?'':`<div class="sf-transition-steps" aria-label="Rundenwechsel">${['Gesamtwertung','Spielmodus','Jokerwahl'].map((name,i)=>`<span ${i===current?'aria-current="step"':''}>${name}</span>`).join('')}</div>`;
    const content=stage==='result'?`<header class="sf-transition-heading"><h3 id="sfTransitionTitle" tabindex="-1">${done?'Turnier abgeschlossen':'Runde '+index+' abgeschlossen'}</h3><p>${roundTitle(eventRounds(state)[index-1])}</p></header>${scoreBoardView(index,standings,done,leaders)}`:
      stage==='mode'?`<header class="sf-transition-heading"><h3 id="sfTransitionTitle" tabindex="-1">Nächster Spielmodus</h3><p>Runde ${index+1} von ${eventRounds(state).length}</p></header><div class="sf-next-mode"><div class="sf-next-symbol">${icons[roundSymbol(round,index)]}</div><strong class="sf-next-mode-name">${roundTitle(round)}</strong><div class="sf-next-effect ${round.sign>0?'sf-positive':'sf-negative'}"><b>${round.sign>0?'+':'−'}</b><span>${round.sign>0?'Endpunkte addieren':'Restpunkte abziehen'}</span></div><p>${esc(round.detail)}</p><p>${esc(round.end)}</p></div>`:
      liveJokerView(pending,index,null);
    return `<dialog id="sfTransitionDialog" class="sf-transition-dialog" aria-labelledby="${titleId}" data-transition-stage="${stage}">${progress}<p class="sf-error" role="alert" ${status||storageWarning?'':'hidden'}>${esc([status,storageWarning].filter(Boolean).join('\n'))}</p>${content}<div class="sf-transition-controls">${stage!=='joker'?`<button type="button" class="sf-transition-primary" data-action="next-transition">${stage==='result'?(done?'Zur Gesamtwertung':'Weiter zum nächsten Spielmodus →'):'Weiter zur Jokerwahl →'}</button>`:''}${stage!=='result'?'<button type="button" class="sf-secondary" data-action="previous-transition">← Zurück</button>':'<button type="button" class="sf-secondary" data-action="undo">Letzte Wertung zurücknehmen</button>'}<button type="button" class="sf-danger sf-transition-reset" data-action="reset">Turnier zurücksetzen</button></div></dialog>`;
  }
  const eligiblePoolModes=()=>new Set(eventRounds(state).slice(state.started?(state.pending?.index??state.results.length)+1:1).map(r=>r.mode));
  const canEditPool=()=>!loading&&!state.planEditor&&!state.naming?.open&&!state.overviewOpen&&(!state.started||!!state.pending&&!state.transition);
  const poolCount=()=>deck.filter(c=>!c.unavailable&&state.enabled.includes(c.id)).length;
  function poolButton(){
    return canEditPool()?`<button type="button" class="sf-secondary" data-action="open-pool">Jokerpool bearbeiten · ${poolCount()} aktiv</button>`:'';
  }
  function poolDialog(){
    if(!poolOpen||!canEditPool())return '';
    const cards=deck;
    return `<dialog id="sfPoolDialog" class="sf-transition-dialog sf-pool-dialog" aria-labelledby="sfPoolTitle">
      <header class="sf-transition-heading"><h3 id="sfPoolTitle" tabindex="-1">JOKERPOOL</h3><p>${poolCount()} von ${cards.length} Karten aktiv</p></header>
      <p class="sf-note">${state.started?'Änderungen gelten für die nächste neue Auslosung. Bereits gezogene oder gewählte Joker und Ergebnisse bleiben unverändert.':'Aktiviere oder deaktiviere Karten für die Joker-Auslosung.'}</p>
      ${cards.some(c=>c.unavailable)?'<p class="sf-note">Noch nicht freigegebene Karten sind ebenfalls sichtbar, werden aber nicht ausgelost.</p>':''}
      <p class="sf-error" role="alert" ${status||storageWarning?'':'hidden'}>${esc([status,storageWarning].filter(Boolean).join('\n'))}</p>
      <div class="sf-pool-grid">${cards.map(c=>{
        const active=!c.unavailable&&state.enabled.includes(c.id),symbol=jokerPreviews[c.id]?.[0]||(c.type==='power'?'shield':'skull'),name=c.id===8?c.name+' · Straight Out':c.name;
        const expanded=root.querySelector('details[data-pool-rule="'+c.id+'"]')?.open;
        return `<article class="sf-pool-tile sf-${c.type}${active?'':' sf-pool-inactive'}" data-pool-card="${c.id}"><header>${icons[symbol]}<div><small>${c.type==='power'?'POWER-UP':'DEBUFF'}</small><strong>${esc(name)}</strong></div></header><small>${esc(c.modes.map(m=>modeNames[m]).join(' · '))}</small><details data-pool-rule="${c.id}" ${expanded?'open':''}><summary>Erklärung</summary><p>${esc(c.rule)}</p></details>${c.unavailable?`<button type="button" class="sf-secondary" disabled aria-label="${esc(name)} – noch nicht freigegeben">Noch nicht freigegeben</button>`:`<button type="button" data-action="toggle-joker" data-id="${c.id}" aria-pressed="${active}" aria-label="${esc(name)} ${active?'deaktivieren':'aktivieren'}">${active?'✓ Aktiv · Deaktivieren':'Inaktiv · Aktivieren'}</button>`}</article>`;
      }).join('')}</div>
      <div class="sf-pool-close"><button type="button" class="sf-transition-primary" data-action="close-pool">Fertig</button></div>
    </dialog>`;
  }
  function briefingJokerDeck(){
    const active=deck.filter(c=>!c.unavailable&&state.enabled.includes(c.id));
    const tile=c=>{
      const [symbol,description]=jokerPreviews[c.id]||[c.type==='power'?'shield':'skull',c.rule];
      return `<article class="sf-brief-card${c.type==='debuff'?' debuff':''}" data-brief-joker="${c.id}">${icons[symbol]}<strong>${esc(c.name.toUpperCase())}</strong><p>${esc(description)}</p><small>${c.modes.length===ALL.length?'Alle Spielmodi':esc(c.modes.map(m=>modeNames[m]).join(' · '))}</small></article>`;
    };
    return `<h4 class="sf-brief-section-title">JOKERKARTEN · ${active.length} IM LOS-POOL</h4>
      <p class="sf-brief-deck-intro">Je nach Spielmodus stehen unterschiedliche Karten zur Auswahl.</p>
      ${['power','debuff'].map(type=>{
        const cards=active.filter(c=>c.type===type);
        return cards.length?`<h5 class="sf-brief-section-title">${type==='power'?'POWER-UPS':'DEBUFFS'} · ${cards.length}</h5><div class="sf-brief-cards">${cards.map(tile).join('')}</div>`:'';
      }).join('')}`;
  }
  function briefingView(){
    const page=state.briefing.page,progress=`<div class="sf-brief-progress" aria-label="Turnierbriefing ${page+1} von 2"><span class="on"></span><span class="${page===1?'on':''}"></span></div>`;
    if(page===0){
      const descriptions=r=>({hs:'<b>'+r.max/60+' Darts</b> pro Team.',x01:'<b>Master Out.</b> Erstes Checkout beendet die Runde für alle.',gotcha:'Gegner zurücksetzen · <b>Double Out.</b>',bermuda:'Rundenziel treffen – sonst <b>Punktestand halbieren.</b>'}[r.mode]);
      const pointLabels=r=>r.sign<0?'Restpunkte abziehen':r.mode==='hs'?'Score addieren':'Endscore addieren';
      return `<section class="sf-briefing">${progress}<header class="sf-brief-title">${icons.target}<h3>SO WIRD GESPIELT!</h3><p>${eventRounds(state).length} Disziplinen · Ein gemeinsames Punktekonto pro Team</p></header>
        <div class="sf-brief-rounds">${eventRounds(state).map((r,i)=>`<article class="sf-brief-round"><div class="sf-brief-icon">${icons[roundSymbol(r,i)]}</div><div><small>RUNDE ${i+1}</small><strong>${esc(r.name)}${r.mode==='gotcha'?' DO':''}</strong><p>${descriptions(r)}</p><span class="sf-brief-points ${r.sign>0?'sf-positive':'sf-negative'}">${esc(pointLabels(r))}</span></div><span aria-hidden="true" class="sf-brief-sign ${r.sign>0?'sf-positive':'sf-negative'}">${r.sign>0?'+':'−'}</span></article>`).join('')}</div>
        <h4 class="sf-brief-section-title">DIE TURNIERREGELN</h4>
        <div class="sf-brief-rule-grid">
          ${briefingRule('teams','Alle gegen alle','<b>Alle sechs Teams</b> spielen jede Disziplin. Im Team wechseln sich die Spieler ab. Die Startreihenfolge rotiert von Runde zu Runde.')}
          ${briefingRule('stop','Ein Checkout – alle stoppen','Beim ersten gültigen Checkout in <b>301 MO oder Gotcha</b> endet die Runde sofort. Die aktuellen Endstände aller Teams werden übernommen.')}
          ${briefingRule('score','Ein Punktekonto','Über alle gespielten Disziplinen werden die Punkte <b>addiert oder abgezogen.</b> Das Konto darf auch negativ werden.')}
          ${briefingRule('trophy','Wer holt den Titel?','Das Team mit den <b>meisten Punkten nach dem Finale</b> gewinnt. Bei Gleichstand entscheidet ein Decider.')}
        </div>
        <button type="button" class="sf-brief-primary" data-action="next-briefing">Weiter: UNDERDOG PRIVILEGE →</button><button type="button" class="sf-secondary" data-action="pause-briefing">Zur Teamübersicht</button>
      </section>`;
    }
    return `<section class="sf-briefing">${progress}<header class="sf-brief-title">${icons.flame}<h3>UNDERDOG PRIVILEGE</h3><div class="sf-brief-joker-intro"><strong>Der Letzte schlägt zurück!</strong><p>Vor jeder weiteren Disziplin erhält das letzte Team der Gesamtwertung drei zum nächsten Spielmodus passende Joker zur Auswahl.</p></div></header>
      <div class="sf-brief-highlight"><div><b>3</b><span>Joker zur Auswahl</span></div><div><b>1</b><span>darf aktiviert werden</span></div></div>
      <div class="sf-brief-feature-grid">
        <div class="sf-brief-feature">${icons.bolt}<div><strong>POWER-UPS</strong><p>Vorteile für das eigene Team, zum Beispiel zusätzliche Turnierpunkte.</p></div></div>
        <div class="sf-brief-feature debuff">${icons.skull}<div><strong>DEBUFFS</strong><p>Nachteile für <b>alle fünf</b> gegnerischen Teams, zum Beispiel gesperrte Trefferfelder.</p></div></div>
      </div>
      <h4 class="sf-brief-section-title">DIE JOKERREGELN</h4>
      <div class="sf-brief-rule-grid">
        ${briefingRule('clock','Vor dem Spiel','In Runde 1 gibt es noch keinen Joker. Ab Runde 2 wird er <b>vor Spielbeginn</b> ausgewählt.')}
        ${briefingRule('dice','Wer darf ziehen?','Bei punktgleichem letzten Platz entscheidet <b>das Los.</b>')}
        ${briefingRule('shield','Nur eine Disziplin','Der Joker gilt nur für die bevorstehende Disziplin. <b>Ansparen ist nicht erlaubt.</b>')}
        ${briefingRule('target','Autodarts & Wertung','Gesperrte Treffer werden in Autodarts als <b>Miss</b> korrigiert. Reine Punkteboni und Abzüge werden in der Turnierwertung verrechnet.')}
      </div>
      ${briefingJokerDeck()}
      ${poolButton()}
      <button type="button" class="sf-brief-primary" data-action="start">TURNIER STARTEN</button>
      <button type="button" class="sf-secondary" data-action="previous-briefing">← Zurück zu den Spielregeln</button><button type="button" class="sf-secondary" data-action="pause-briefing">Zur Teamübersicht</button>
    </section>`;
  }
  function drawnView(){
    const complete=namesComplete(state);
    const shuffleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c4 0 7 12 11 12h4m-3-3 3 3-3 3M3 18h3c4 0 7-12 11-12h4m-3-3 3 3-3 3"/></svg>';
    const trophySvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v6M7 21h10"/></svg>';
    const open=state.overviewOpen&&!state.naming?.open&&!state.briefing?.open;
    const heading=complete?'BEREIT FÜR DIE SCHMIEDE!':'TEAMS AUSGELOST';
    const count=state.teams.flatMap(t=>t.members).filter(Boolean).length;
    return `<div class="sf-draw-heading">${complete?trophySvg:shuffleSvg}<h3>${heading}</h3><small>${count} Spieler · 6 Teams</small></div>
      <button type="button" class="sf-brief-primary" data-action="open-overview">Teamübersicht öffnen</button>
      <button type="button" class="sf-secondary" data-action="selection-mode">Zurück zur Teilnehmerauswahl</button>
      ${open?`<dialog id="sfOverviewDialog" class="sf-overview-dialog" aria-labelledby="sfOverviewTitle">
        <header class="sf-draw-heading">${complete?trophySvg:shuffleSvg}<h3 id="sfOverviewTitle" tabindex="-1" autofocus>${heading}</h3><small>${count} Spieler · 6 Teams</small></header>
        <div class="sf-team-grid sf-overview-grid">${state.teams.map((t,i)=>`<article class="sf-team-tile"><h4>${state.naming?.confirmed[i]?'<small>TEAM '+(i+1)+'</small>'+esc(t.name):'TEAM '+(i+1)}</h4><hr>${t.members.filter(Boolean).map(m=>`<div class="sf-team-member">${personSvg}<span>${memberLabel(m)}</span></div>`).join('')}</article>`).join('')}</div>
        <p class="sf-draw-status">${complete?'✓ Alle sechs Teams wurden benannt.':'✓ Mannschaften stehen fest'}</p>
        ${complete?'<button type="button" class="sf-overview-primary" data-action="open-briefing">Zum Turnierbriefing →</button><button type="button" class="sf-secondary" data-action="open-naming">Teamnamen bearbeiten</button>':'<button type="button" class="sf-overview-primary" data-action="open-naming">Namensgebung '+(state.naming?.confirmed.some(Boolean)?'fortsetzen':'starten')+' →</button>'}
        <button type="button" class="sf-secondary" data-action="selection-mode">Zurück zur Teilnehmerauswahl</button>
        <button type="button" class="sf-ghost" data-action="close-overview">Übersicht schließen</button>
      </dialog>`:''}
      ${namingDialog()}`;
  }
  const canEditPlan=()=>!state.started&&!state.briefing?.open&&['selection','manual'].includes(state.setupMode);
  const planModes={hs:'Highscore',x01:'301 MO',gotcha:'Gotcha 301 DO',bermuda:'Bermuda'};
  const planSymbols={hs:'hammer',x01:'target',gotcha:'swords',bermuda:'triangle'};
  const editDraft=()=>canEditPlan()?state.planEditor?.draft:null;
  function movePlanRound(from,to){
    const draft=editDraft();
    if(!draft||!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=draft.length||to>=draft.length)return false;
    draft.splice(to,0,draft.splice(from,1)[0]);return true;
  }
  function planLaunch(){
    return `<button type="button" class="sf-plan-launch" data-action="open-plan" ${loading?'disabled':''}>${icons.score}<span><strong>Spielplan festlegen</strong><small>${eventRounds(state).length} Runden · Modi hinzufügen, entfernen &amp; sortieren</small></span><span class="sf-plan-arrow" aria-hidden="true">›</span></button>`;
  }
  function planDialog(){
    const draft=editDraft();if(!draft)return '';
    const dragIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="4"/></svg>';
    return `<dialog id="sfPlanDialog" class="sf-transition-dialog sf-plan-dialog" aria-labelledby="sfPlanTitle">
      <header class="sf-transition-heading">${icons.score}<h3 id="sfPlanTitle" tabindex="-1">TURNIER-SPIELPLAN</h3><p>${draft.length} Runden · Reihenfolge per Drag &amp; Drop ändern</p></header>
      <ol class="sf-throw-setup-list" role="list" aria-label="Geplanter Rundenablauf">${draft.map((r,i)=>`<li class="sf-throw-setup-row sf-plan-row" data-plan-round="${i}"><span class="sf-order-number">${i+1}</span><div class="sf-plan-mode">${icons[planSymbols[r.mode]]}<span>${planModes[r.mode]}<small class="${r.mode==='x01'?'sf-negative':'sf-positive'}">${r.mode==='x01'?'− Restpunkte':'+ Endpunkte'}</small></span></div><div class="sf-throw-setup-tools">
      <button type="button" data-action="plan-up" data-id="${i}" aria-label="Runde ${i+1} nach oben" ${i===0?'disabled':''}>↑</button><button type="button" data-action="plan-down" data-id="${i}" aria-label="Runde ${i+1} nach unten" ${i===draft.length-1?'disabled':''}>↓</button><button type="button" class="sf-order-drag-handle" data-plan-drag="${i}" aria-label="Runde ${i+1} ziehen">${dragIcon}</button><button type="button" data-action="plan-remove" data-id="${i}" aria-label="Runde ${i+1} entfernen" ${draft.length===1?'disabled':''}>×</button></div>
      ${r.mode==='hs'?`<label class="sf-plan-darts">Darts pro Team <select data-plan-darts="${i}">${Array.from({length:20},(_,j)=>(j+1)*3).map(n=>`<option value="${n}" ${n===r.darts?'selected':''}>${n} Darts</option>`).join('')}</select></label>`:''}</li>`).join('')}</ol>
      <h4 class="sf-plan-label">Spielmodus hinzufügen</h4><div class="sf-plan-add">${Object.entries(planModes).map(([m,name])=>`<button type="button" class="sf-secondary" data-action="plan-add" data-id="${m}">${icons[planSymbols[m]]} + ${name}</button>`).join('')}</div>
      <div class="sf-transition-controls"><button type="button" class="sf-transition-primary" data-action="save-plan">Spielplan bestätigen</button><button type="button" class="sf-secondary" data-action="plan-default">Standard-Spielplan laden</button><button type="button" class="sf-ghost" data-action="close-plan">Abbrechen</button></div>
    </dialog>`;
  }
  function participantView(){
    const a=state.signup,loaded=a.loaded;
    const playerCount=a.players.filter(p=>p.selected).length,guestCount=selectedGuestCount();
    return `<h3>1 · Teilnehmer auswählen</h3>${planLaunch()}
      <div class="sf-counter"><span id="sfSignupTotal">${countSignup()} Teilnehmer</span><small id="sfSignupBreakdown">${playerCount} Spieler · ${guestCount} Gäste</small></div>
      ${loading?'<p class="sf-note" role="status">Lade Spielerliste …</p>':''}
      ${loaded?`<div class="sf-player-grid">${a.players.map((t,i)=>`<button type="button" class="sf-person" data-action="toggle-player" data-id="${i}" aria-pressed="${t.selected}" ${loading?'disabled':''}>${personSvg}<span>${esc(t.name)}</span><span class="sf-checkmark">${t.selected?'✓':''}</span></button>`).join('')}</div>
        ${!a.players.length?'<p class="sf-note">In der Spielerverwaltung sind keine aktiven Spieler vorhanden.</p>':''}
        <h3>Gäste</h3>
        <datalist id="sfKnownGuests">${a.knownGuests.map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
        <div class="sf-player-grid">${a.knownGuests.map((name,i)=>`<button type="button" class="sf-person" data-action="toggle-known-guest" data-id="${i}" aria-pressed="${guestSelected(name)}" ${loading?'disabled':''}>${personSvg}<span>${esc(name)}</span><small class="sf-guest">Gast</small><span class="sf-checkmark">${guestSelected(name)?'✓':''}</span></button>`).join('')}</div>
        <div class="sf-grid">${a.guests.map((g,i)=>String(g.id).startsWith('known:')?'':`<article class="sf-card"><div class="sf-guest-head">${personSvg}Neuer Gast</div><label>Gastname<input data-guest-name="${i}" list="sfKnownGuests" maxlength="80" placeholder="Gast auswählen oder eintragen" value="${esc(g.name)}" ${loading?'disabled':''}></label><button type="button" data-action="confirm-guest" data-id="${i}" ${loading?'disabled':''}>Gast übernehmen</button><button class="sf-secondary" type="button" data-action="remove-guest" data-id="${i}" ${loading?'disabled':''}>Gast entfernen</button></article>`).join('')}</div>
        <button class="sf-secondary" type="button" data-action="add-guest" ${loading?'disabled':''}>＋ Gast hinzufügen</button>
        <button type="button" data-action="draw-teams" ${loading||!validParticipantCount(countSignup())?'disabled':''}>Teilnehmer bestätigen &amp; Teams auslosen</button>
        <p class="sf-note" id="sfTeamSplitNote">${esc(teamSplitNote(countSignup()))}</p>`:'<p class="sf-note">Die Auswahl erfolgt direkt aus der Spielerverwaltung. Es ist keine Anmeldung notwendig.</p>'}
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
    const rulesOpen=root.querySelector('[data-sf-details=rules]')?.open;
    const pending=state.pending, active=state.started&&pending, index=state.results.length, round=active?eventRounds(state)[pending.index]:null, selected=active?byId(pending.joker):null;
    const throwOrder=active?roundThrowOrder(state,index):[];
    const names=state.teams.flatMap(t=>t.members).filter(s=>s.trim()).length;
    const standings=rankings(state);
    const done=state.started&&index===eventRounds(state).length;
    const leaders=standings.filter(t=>t.total===standings[0].total);
    const transitioning=state.started&&!!state.transition;
    const compactOrder=active?`<section class="sf-throw-order sf-compact-order" aria-labelledby="sfThrowOrder"><h3 id="sfThrowOrder" class="sf-order-title">Anwurfreihenfolge</h3><ol class="sf-order-grid" role="list">${throwOrder.map((i,position)=>`<li data-throw-team="${i}"${position===0?' class="sf-order-first"':''}><span class="sf-order-number">${position+1}</span><span class="sf-order-name">${teamName(i)}</span></li>`).join('')}</ol></section>`:'';
    const liveRound=active?`<section class="sf-round-panel" aria-labelledby="sfLiveRound"><header class="sf-section-heading"><div><span class="sf-round-label">Runde ${index+1} von ${eventRounds(state).length}</span><h3 id="sfLiveRound">${esc(round.name)}${round.mode==='gotcha'?' DO':''}</h3></div><span class="sf-stage-count ${round.sign===-1?'sf-negative':'sf-positive'}">${round.sign===-1?'− Restpunkte':'+ Endpunkte'}</span></header><p class="sf-round-info">${esc(round.detail)} · ${esc(round.end)}. ${round.sign===-1?'Restpunkte werden abgezogen.':'Endpunkte werden addiert.'}</p>
      
      ${!index||selected?`<h3 class="sf-live-subheading">Endstände aus Autodarts</h3><div class="sf-score-entry-grid">${throwOrder.map((i,position)=>`<article class="sf-score-entry"><label><span class="sf-entry-heading"><span class="sf-entry-position" aria-hidden="true">${position+1}</span><span class="sf-entry-team">${teamName(i)}</span></span><span class="sf-entry-kind">${round.sign===-1?'Restpunkte':'Endpunkte'}</span><input type="number" min="0" max="${round.max}" step="1" inputmode="numeric" data-raw="${i}" value="${esc(pending.raw[i])}" placeholder="0"></label></article>`).join('')}</div>${selected?.extra?`<div class="sf-score-entry sf-score-extra"><label><span class="sf-entry-team">${esc(selected.extra)}</span><span class="sf-entry-kind">Jokerwert</span><input type="number" min="0" max="${jokerExtraMax(round,selected)}" step="${selected.step||1}" data-extra value="${esc(pending.extra)}" placeholder="0" inputmode="numeric"></label></div>`:''}<div id="sfPreview" class="sf-score-preview" role="status"></div><button data-action="submit">Runde werten &amp; abschließen</button>`:''}</section>`:'';
    const planScroll=root.querySelector('#sfPlanDialog')?.scrollTop||0,poolScroll=root.querySelector('#sfPoolDialog')?.scrollTop||0;
    root.innerHTML=`<style>${styles}</style>${!state.started&&state.briefing?.open?'':!state.started&&state.setupMode==='selection'?tournamentHero():`<div class="sf-header${state.started?' sf-live-header':''}"><div class="sf-header-top"><div>${state.started?'':'<div class="sf-eyebrow">Season Final · Teamturnier 2026</div>'}<h2>THE GRAND SCORE</h2></div></div>${state.started?'':`<p>6 feste Teams · ${eventRounds(state).length} Disziplinen · kumulative Punkte</p><p class="sf-note">Autodarts spielt die Partien. Hier werden ausschließlich Turnierdaten und Endstände manuell erfasst. Lokaler Admin-Spielstand. Bestätigte Turnierstände werden für die Spieleransicht synchronisiert; keine Änderung der Ligadaten.</p>`}</div>`}
      ${rosterProvider.publish?`<p id="sfPublicSync" class="sf-public-sync" role="status" data-error="${publicError}" ${publicStatus?'':'hidden'}>${esc(publicStatus)}</p>`:''}
      <p class="sf-error" role="alert" ${status||storageWarning?'':'hidden'}>${esc([status,storageWarning].filter(Boolean).join('\n'))}</p>
       ${state.started?roundStrip(index,active):''}
       ${!state.started?(state.briefing?.open?briefingView():state.setupMode==='selection'?participantView():state.setupMode==='drawn'?drawnView():`<h3>Feste Teams <small id="sfPlayerCount"> · ${names}/${PARTICIPANT_RANGE} Spieler</small></h3>${planLaunch()}<div class="sf-grid">${state.teams.map((t,i)=>`<article class="sf-card"><label>Teamname<input type="text" maxlength="60" data-team="${i}" value="${esc(t.name)}"></label>${t.members.map((m,j)=>`<label>Spieler ${j+1}${j===2?' (optional)':''}<input type="text" maxlength="60" data-member="${i}:${j}" value="${esc(m)}" placeholder="Profilname"></label>`).join('')}</article>`).join('')}</div><button data-action="open-briefing">Zum Turnierbriefing</button><button class="sf-secondary" data-action="selection-mode">Zurück zur Teilnehmerauswahl</button>`):

      (transitioning?transitionView(index,standings,done,leaders,pending,round):`${active&&selected?liveJokerView(pending,index,selected):''}${compactOrder}${scoreBoardView(index,standings,done,leaders)}${liveRound}`)}

      ${state.started||state.briefing?.open?'':`${poolButton()}
      <details data-sf-details="rules" ${rulesOpen?'open':''}><summary>Spielregeln &amp; Spielplan</summary><p class="sf-note">Erster Checkout beendet 301/Gotcha für alle sechs Teams. Endstände direkt übernehmen. Negative Gesamtpunkte sind erlaubt. Ein Joker je Runde ab Runde 2; bei Gleichstand auf dem letzten Platz entscheidet das Los. Zweier- und Dreierteams rotieren intern fortlaufend.</p>${eventRounds(state).map((r,i)=>`<p>${i+1}. <strong>${esc(r.name)}</strong> · ${esc(r.detail)} · ${r.sign>0?'addieren':'abziehen'}</p>`).join('')}</details>`}
        ${planDialog()}${poolDialog()}
       ${!transitioning&&(state.started||!state.briefing?.open)?`<div class="sf-actions">${state.results.length?`<button class="sf-secondary" data-action="undo">Letzte Wertung zurücknehmen</button>`:''}${state.started?`<button class="sf-secondary" data-action="export">Spielstand exportieren</button>${poolButton()}`:''}</div><footer class="sf-footer-reset"><button type="button" class="sf-danger sf-reset-bottom" data-action="reset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 4v8h8"/></svg>Turnier zurücksetzen</button></footer>`:''}`;
    preview();
    const pool=root.querySelector('#sfPoolDialog');
    if(pool){
      pool.addEventListener('cancel',e=>{e.preventDefault();if(!isAdmin())return;poolOpen=false;status='';render()});
      if(typeof pool.showModal==='function'&&!pool.open){try{pool.showModal()}catch{pool.setAttribute('open','')}}
      else if(!pool.open)pool.setAttribute('open','');
      if(!poolScroll)root.querySelector('#sfPoolTitle')?.focus?.({preventScroll:true});
      pool.scrollTop=poolScroll;
    }
    const plan=root.querySelector('#sfPlanDialog');
    if(plan){
      plan.addEventListener('cancel',e=>{e.preventDefault();if(!isAdmin())return;state.planEditor=null;save();render()});
      if(typeof plan.showModal==='function'&&!plan.open){try{plan.showModal()}catch{plan.setAttribute('open','')}}
      else if(!plan.open)plan.setAttribute('open','');
      if(!planScroll)root.querySelector('#sfPlanTitle')?.focus?.({preventScroll:true});
      plan.scrollTop=planScroll;
    }
    const transitionDialog=root.querySelector('#sfTransitionDialog');
    if(transitionDialog){
      transitionDialog.addEventListener('cancel',e=>e.preventDefault());
      if(typeof transitionDialog.showModal==='function'&&!transitionDialog.open){try{transitionDialog.showModal()}catch{transitionDialog.setAttribute('open','')}}
      else if(!transitionDialog.open)transitionDialog.setAttribute('open','');
      root.querySelector(state.transition==='joker'?'#sfJokerTeam':'#sfTransitionTitle')?.focus?.({preventScroll:true});
      transitionDialog.scrollTop=0;
    }
    const overview=root.querySelector('#sfOverviewDialog');
    if(overview){
      overview.addEventListener('cancel',e=>{e.preventDefault();if(!isAdmin())return;state.overviewOpen=false;save();render()});
      if(typeof overview.showModal==='function'&&!overview.open){try{overview.showModal()}catch{overview.setAttribute('open','')}}
      else if(!overview.open)overview.setAttribute('open','');
      root.querySelector('#sfOverviewTitle')?.focus?.({preventScroll:true});
      overview.scrollTop=0;
    }
    const dialog=root.querySelector('#sfNameDialog');
    if(dialog){
      dialog.addEventListener('cancel',e=>{e.preventDefault();if(!isAdmin()||!state.naming)return;state.naming.open=false;state.overviewOpen=true;save();render()});
      if(typeof dialog.showModal==='function'&&!dialog.open){try{dialog.showModal()}catch{dialog.setAttribute('open','')}}
      else if(!dialog.open)dialog.setAttribute('open','');
      root.querySelector('#sfTeamName')?.focus?.({preventScroll:true});
    }
  }
  function updateNameValidation(){
    const n=state.naming,button=root.querySelector('[data-action="confirm-name"]'),hint=root.querySelector('#sfNameHint');
    if(!n?.open)return;
    const issue=namingIssue(n);
    if(button)button.disabled=!!issue;
    if(hint)hint.textContent=n.drafts[n.step].trim()?issue:'';
  }
  function preview(){
    const out=root.querySelector('#sfPreview');if(!out)return;
    try{const r=finalize(state);out.textContent='Wertungsvorschau: '+roundThrowOrder(state,r.index).map(i=>state.teams[i].name+' '+signed(r.delta[i])).join(' · ')}catch{out.textContent='Alle Endstände (auch 0) und ggf. Jokerwert eintragen.'}
  }
  root.addEventListener('input',e=>{
    if(!isAdmin())return;const el=e.target;
    if(el.matches('[data-name-draft]')&&!state.started&&state.setupMode==='drawn'&&state.naming?.open){
      const i=state.naming.step;state.naming.drafts[i]=el.value;
      if(el.value.trim()!==state.teams[i].name)state.naming.confirmed[i]=false;
      save();updateNameValidation();return;
    }
    else if(el.matches('[data-guest-name]')&&!state.started&&!loading){
      const guest=state.signup.guests[Number(el.dataset.guestName)];if(!guest)return;guest.name=el.value;
      const total=root.querySelector('#sfSignupTotal'),breakdown=root.querySelector('#sfSignupBreakdown'),draw=root.querySelector('[data-action="draw-teams"]');
      if(total)total.textContent=countSignup()+' Teilnehmer';
      if(breakdown)breakdown.textContent=state.signup.players.filter(p=>p.selected).length+' Spieler · '+selectedGuestCount()+' Gäste';
      if(draw)draw.disabled=!validParticipantCount(countSignup());
      const split=root.querySelector('#sfTeamSplitNote');if(split)split.textContent=teamSplitNote(countSignup());
    }
    else if(el.matches('[data-team]'))state.teams[Number(el.dataset.team)].name=el.value;
    else if(el.matches('[data-member]')){const [i,j]=el.dataset.member.split(':').map(Number);state.teams[i].members[j]=el.value;}
    else if(el.matches('[data-raw]')&&state.pending&&!state.transition)state.pending.raw[Number(el.dataset.raw)]=el.value;
    else if(el.matches('[data-extra]')&&state.pending&&!state.transition)state.pending.extra=el.value;
    else return;
    save();preview();const correct=root.querySelector('[data-action="correct-joker"]');if(correct)correct.hidden=!canCorrectJoker();const count=root.querySelector('#sfPlayerCount');if(count)count.textContent=' · '+state.teams.flatMap(t=>t.members).filter(s=>s.trim()).length+'/'+PARTICIPANT_RANGE+' Spieler';
  });
  // The actual matchday uses pointer capture for drag & drop on mouse and touch.
  // Use the same pointer-capture handling for the two tournament-only editors.
  root.addEventListener('pointerdown',e=>{
    if(!isAdmin()||e.button!==0)return;
    const setup=state.started&&state.transition==='throw-order',planning=!!editDraft();
    if(!setup&&!planning)return;
    const handle=e.target.closest?.(setup?'[data-sf-order-drag]':'[data-plan-drag]');if(!handle)return;
    const row=handle.closest('.sf-throw-setup-row'),list=row?.parentElement,from=Number(setup?handle.dataset.sfOrderDrag:handle.dataset.planDrag);
    if(!list||!Number.isInteger(from))return;
    const rows=[...list.children],rects=rows.map(el=>el.getBoundingClientRect()),origin=rects[from];
    if(!origin)return;
    e.preventDefault();handle.setPointerCapture?.(e.pointerId);
    let target=from;const startY=e.clientY;row.classList.add('dragging');
    const track=ev=>{
      const dy=ev.clientY-startY,center=origin.top+origin.height/2+dy;target=from;
      for(let k=0;k<rows.length;k++){
        if(k>from&&center>=rects[k].top+rects[k].height/2)target=k;
        if(k<from&&center<=rects[k].top+rects[k].height/2){target=k;break}
      }
      row.style.transform='translateY('+dy+'px)';
      rows.forEach((el,k)=>{if(k===from)return;const shift=target>from&&k>from&&k<=target?rects[k-1].top-rects[k].top:target<from&&k>=target&&k<from?rects[k+1].top-rects[k].top:0;el.style.transform='translateY('+shift+'px)'});
    };
    const cleanup=()=>{handle.onpointermove=null;handle.onpointerup=null;handle.onpointercancel=null;handle.onlostpointercapture=null;row.classList.remove('dragging');rows.forEach(el=>{el.style.transform=''})};
    handle.onpointermove=track;
    handle.onpointerup=ev=>{track(ev);cleanup();if((setup?moveInitialOrder:movePlanRound)(from,target)){save();render()}};
    handle.onpointercancel=cleanup;handle.onlostpointercapture=cleanup;
  });
  root.addEventListener('keydown',e=>{
    if(isAdmin()&&e.key==='Enter'&&e.target.matches('[data-name-draft]')){e.preventDefault();const button=root.querySelector('[data-action="confirm-name"]');if(button&&!button.disabled)button.click()}
  });
  root.addEventListener('change',e=>{
    if(!isAdmin()||state.started||loading)return;
    const target=e.target;
    if(target.matches('[data-plan-darts]')){
      const draft=editDraft(),entry=draft?.[Number(target.dataset.planDarts)],darts=Number(target.value);
      if(entry?.mode==='hs'&&Number.isInteger(darts)&&darts>=3&&darts<=60&&darts%3===0){entry.darts=darts;save();render()}
      return;
    }

  });
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-action]');if(!button||!isAdmin()||loading)return;
    try{
      check();status='';
      if(editDraft()&&!['open-plan','close-plan','save-plan','plan-default','plan-add','plan-remove','plan-up','plan-down'].includes(button.dataset.action))return;
      if(poolOpen&&!['toggle-joker','close-pool'].includes(button.dataset.action))return;
      switch(button.dataset.action){
        case 'open-pool':
          if(!canEditPool())return;
          poolOpen=true;break;
        case 'close-pool':
          if(!poolOpen)return;
          poolOpen=false;break;
        case 'toggle-joker':{
          if(!poolOpen||!canEditPool())return;
          const id=Number(button.dataset.id),c=byId(id);
          if(!c||c.unavailable)return;
          const next=state.enabled.includes(id)?state.enabled.filter(x=>x!==id):[...state.enabled,id];
          if(state.started&&[...eligiblePoolModes()].some(m=>deck.filter(c=>!c.unavailable&&next.includes(c.id)&&c.modes.includes(m)).length<3))throw Error('Für jede kommende Disziplin müssen mindestens drei passende Joker aktiv bleiben.');
          state.enabled=next;save();render();root.querySelector('button[data-action="toggle-joker"][data-id="'+id+'"]')?.focus?.({preventScroll:true});return;
        }
        case 'correct-joker':
          if(!canCorrectJoker())return;
          if(!confirm('Jokerwahl korrigieren? Nur wenn die Runde noch nicht begonnen hat. Die drei ursprünglich gezogenen Karten bleiben erhalten.'))return;
          state.pending.joker=null;state.transition='joker';break;
        case 'open-plan':
          if(!canEditPlan()||state.planEditor)return;
          state.planEditor={draft:copyPlan(state.roundPlan)};break;
        case 'close-plan':
          if(!editDraft())return;
          state.planEditor=null;break;
        case 'save-plan':
          if(!validRoundPlan(editDraft()))return;
          state.roundPlan=copyPlan(editDraft());state.planEditor=null;break;
        case 'plan-default':
          if(!editDraft())return;
          state.planEditor.draft=copyPlan(defaultRoundPlan);break;
        case 'plan-add':{
          const draft=editDraft(),mode=button.dataset.id;
          if(!draft||!Object.hasOwn(planModes,mode))return;
          draft.push(mode==='hs'?{mode,darts:12}:{mode});break;
        }
        case 'plan-remove':{
          const draft=editDraft(),i=Number(button.dataset.id);
          if(!draft||draft.length<=1||!Number.isInteger(i)||i<0||i>=draft.length)return;
          draft.splice(i,1);break;
        }
        case 'plan-up':
        case 'plan-down':{
          const from=Number(button.dataset.id),to=from+(button.dataset.action==='plan-up'?-1:1);
          if(!movePlanRound(from,to))return;
          save();render();root.querySelector('[data-plan-drag="'+to+'"]')?.focus?.({preventScroll:true});return;
        }
        case 'load-roster':void loadRoster();return;
        case 'toggle-player':{
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          const player=state.signup.players[Number(button.dataset.id)];if(!player)return;player.selected=!player.selected;break;
        }
        case 'toggle-known-guest':{
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          const name=state.signup.knownGuests[Number(button.dataset.id)],key=canonical(name);if(!key)return;
          if(guestSelected(name))state.signup.guests=state.signup.guests.filter(g=>canonical(g.name)!==key);
          else state.signup.guests.push({id:'known:'+key,name,included:true});
          break;
        }
        case 'confirm-guest':{
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          const guest=state.signup.guests[Number(button.dataset.id)],name=String(guest?.name||'').trim(),key=canonical(name);
          if(!guest||!key)throw Error('Bitte einen Gastnamen eingeben.');
          if(state.signup.players.some(p=>canonical(p.name)===key))throw Error('Ein Ligaspieler steht als Gast in der Liste. Bitte über die Teilnehmerauswahl hinzufügen.');
          if(state.signup.guests.some(g=>g!==guest&&g.included&&canonical(g.name)===key))throw Error('Dieser Gast ist bereits ausgewählt.');
          const existing=state.signup.knownGuests.find(n=>canonical(n)===key);
          if(!existing)state.signup.knownGuests=[...state.signup.knownGuests,name].sort((a,b)=>a.localeCompare(b,'de'));
          guest.name=existing||name;guest.id='known:'+key;guest.included=true;
          break;
        }
        case 'remove-guest':
          if(state.started||state.setupMode!=='selection')return;
          state.signup.guests.splice(Number(button.dataset.id),1);break;
        case 'manual':state.setupMode='manual';state.guestNames=[];state.briefing=null;break;
        case 'selection-mode':
          if(state.started)return;
          if(state.teams.some(t=>t.members.some(Boolean))&&!confirm('Zur Teilnehmerauswahl zurückkehren? Die aktuelle Teameinteilung wird verworfen; Teilnehmerauswahl und Gastnamen bleiben erhalten.'))return;
          state.teams=newEvent().teams;state.guestNames=[];state.naming=null;state.briefing=null;state.overviewOpen=false;state.setupMode='selection';if(!state.signup.loaded&&rosterProvider.load){save();void loadRoster();return}break;
        case 'add-guest':
          if(state.started||state.setupMode!=='selection'||!state.signup.loaded)return;
          state.signup.guests.push({id:'manual:'+Date.now()+':'+state.signup.guests.length,name:'',included:true});break;
        case 'draw-teams':{
          if(state.started||state.setupMode!=='selection')return;
          const participants=selectedParticipants(state.signup);
          if(!confirm(participants.length+' Teilnehmer bestätigen und sechs feste Teams zufällig auslosen?'))return;
          state.teams=drawTeams(participants);state.guestNames=participants.filter(p=>p.guest).map(p=>p.name);state.setupMode='drawn';state.briefing=null;state.naming=makeNaming(state.teams);state.naming.open=false;state.overviewOpen=true;
          // Keep the entire draw visible until the administrator starts naming.
          break;
        }
        case 'open-overview':
          if(state.started||state.setupMode!=='drawn'||state.naming?.open||state.briefing?.open)return;
          state.overviewOpen=true;break;
        case 'close-overview':
          if(state.started||state.setupMode!=='drawn')return;
          state.overviewOpen=false;break;
        case 'open-naming':
          if(state.started||state.setupMode!=='drawn')return;
          if(!state.naming)state.naming=makeNaming(state.teams,true);
          if(state.naming.step>=6)state.naming.step=0;
          if(state.briefing)state.briefing.open=false;state.overviewOpen=false;state.naming.open=true;break;
        case 'pause-name':
          if(state.started||!state.naming)return;
          state.naming.open=false;state.overviewOpen=true;break;
        case 'previous-name':
          if(state.started||!state.naming?.open||state.naming.step<1)return;
          state.naming.step--;break;
        case 'confirm-name':
          if(state.started||state.setupMode!=='drawn')return;
          confirmTeamName(state);if(namesComplete(state)&&!state.naming.open)state.briefing=newBriefing();break;
        case 'open-briefing':
          if(state.started||state.setupMode==='selection')return;
          if(state.setupMode==='drawn'&&(!namesComplete(state)||state.naming.open))throw Error('Bitte zunächst alle sechs Teamnamen bestätigen.');
          validateTeams(state.teams);state.briefing??=newBriefing();state.overviewOpen=false;state.briefing.open=true;break;
        case 'next-briefing':
          if(state.started||!state.briefing?.open)return;
          state.briefing.page=1;break;
        case 'previous-briefing':
          if(state.started||!state.briefing?.open)return;
          state.briefing.page=0;break;
        case 'pause-briefing':
          if(state.started||!state.briefing)return;
          state.briefing.open=false;if(state.setupMode==='drawn')state.overviewOpen=true;break;
        case 'start':
          if(state.started||state.setupMode==='selection')return;
          if(state.setupMode==='drawn'&&(!namesComplete(state)||state.naming.open))throw Error('Bitte zunächst alle sechs Teamnamen bestätigen.');
          if(!state.briefing?.open||state.briefing.page!==1)throw Error('Bitte zunächst das Turnierbriefing durchgehen.');
          validateTeams(state.teams);
          for(const m of new Set(eventRounds(state).slice(1).map(r=>r.mode)))if(deck.filter(c=>state.enabled.includes(c.id)&&!c.unavailable&&c.modes.includes(m)).length<3)throw Error('Mindestens drei verfügbare Joker pro Spielmodus aktivieren.');
          if(state.planEditor||!validRoundPlan(state.roundPlan))throw Error('Bitte zuerst den Spielplan bestätigen.');
          if(!confirm('Turnier mit diesen sechs festen Teams und '+eventRounds(state).length+' Runden starten?'))return;
          state.teams=state.teams.map(t=>({name:t.name.trim(),members:t.members.map(s=>s.trim())}));state.started=true;state.overviewOpen=false;state.briefing.open=false;state.order=state.teams.map((_,i)=>i);state.pending=makePending(state);state.transition='throw-order';break;
        case 'throw-up':
        case 'throw-down':{
          const from=Number(button.dataset.id),to=from+(button.dataset.action==='throw-up'?-1:1);
          if(!moveInitialOrder(from,to))return;
          save();render();root.querySelector('[data-sf-order-drag="'+to+'"]')?.focus?.({preventScroll:true});return;
        }
        case 'confirm-throw-order':
          if(!state.started||state.transition!=='throw-order'||state.results.length||state.pending?.index!==0)return;
          if(state.order.length!==state.teams.length||new Set(state.order).size!==state.teams.length||state.order.some(i=>!Number.isInteger(i)||i<0||i>=state.teams.length))throw Error('Bitte eine gültige Anwurfreihenfolge festlegen.');
          state.transition=null;break;
        case 'next-transition':
          if(!state.started)return;
          if(state.transition==='result')state.transition=state.pending?'mode':null;
          else if(state.transition==='mode')state.transition=state.pending&&!state.pending.joker?'joker':null;
          else return;
          break;
        case 'previous-transition':
          if(state.transition==='joker')state.transition='mode';
          else if(state.transition==='mode')state.transition='result';
          else return;
          break;
        case 'choose':{
          const id=Number(button.dataset.id);if(state.transition!=='joker'||!state.pending||state.pending.joker||!state.pending.offers.includes(id))return;
          if(!confirm(byId(id).name+' verbindlich aktivieren?'))return;state.pending.joker=id;state.transition=null;break;
        }
        case 'used':if(!state.transition&&[9,28].includes(state.pending?.joker))state.pending.used=true;break;
        case 'submit':{
          if(!state.started||!state.pending||state.transition)return;
          const r=finalize(state);if(!confirm('Endstände und Jokerwirkung verbindlich werten?'))return;
          state.results.push(r);state.pending=makePending(state);state.transition='result';break;
        }
        case 'undo':{
          if(!state.results.length||!confirm('Letzte Wertung und gegebenenfalls bereits gezogenen Joker der folgenden Runde verwerfen?'))return;
          const previous=state.results.pop();state.pending={index:previous.index,owner:previous.owner,offers:previous.offers,joker:previous.joker,raw:previous.raw.map(String),extra:String(previous.extra),used:previous.used};state.transition=null;break;
        }
        case 'reset':{if(!confirm('Turnier wirklich zurücksetzen? Alle lokalen Teams, Teamnamen, Joker und Ergebnisse werden gelöscht. Die Spieleransicht wird zurückgesetzt. Die Ligadaten bleiben unverändert.'))return;const reset=rosterProvider.publish?resetGrandScoreRecord(state):null;state=newEvent();if(reset)state.shareReset=reset;save();if(rosterProvider.load){void loadRoster();return}break;}
        case 'export':{
          const data=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
          const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download='THE-FORGE-Grand-Score-2026.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
        }
      }
      save();render();
      if(!state.started&&state.briefing?.open&&['confirm-name','open-briefing','next-briefing','previous-briefing'].includes(button.dataset.action))root.querySelector('.sf-briefing')?.scrollIntoView?.({block:'start'});
      if((button.dataset.action==='choose'||button.dataset.action==='confirm-throw-order'||button.dataset.action==='next-transition'&&!state.transition)&&state.started)root.scrollIntoView?.({block:'start'});
      if(['toggle-player','toggle-known-guest'].includes(button.dataset.action))root.querySelector('[data-action="'+button.dataset.action+'"][data-id="'+Number(button.dataset.id)+'"]')?.focus?.({preventScroll:true});
    }catch(err){status=err.message;render();}
  });
  render();
  if(rosterProvider.publish&&(state.started||state.shareReset))save();
  if(!state.started&&state.setupMode==='selection'&&rosterProvider.load)void loadRoster();
}







