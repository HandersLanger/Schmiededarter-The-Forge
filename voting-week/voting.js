import {app} from '../firebase-config.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {votingWorkerUrl} from './worker-config.js';
const $=id=>document.getElementById(id);
const auth=getAuth(app);
const cycle=new URLSearchParams(location.search).get('cycle')||'2027-01';
const [catalog,identities]=await Promise.all(['catalog','forge-identities'].map(async name=>{
  const r=await fetch('./functions/'+name+'.json',{cache:'no-store'});if(!r.ok)throw Error('Abstimmungskatalog fehlt.');return r.json();
})).catch(err=>{ $('status').textContent='Voting Week konnte nicht geladen werden: '+err.message; $('status').classList.add('error'); throw err; });
let state=null,epoch=0,busy=false,polling=false,draft=null,offset=0,admin=false,loaded=false,lastPoll=0,launchReady=false;
const embedded=window.parent!==window;if(embedded){document.querySelector('header').hidden=true;}
const launch=cycle==='2027-01';if(!launch&&/^20\d{2}-(01|03|05|09|11)$/.test(cycle)){const d=new Date(cycle+'-01T00:00:00Z');d.setUTCDate(1+(2-d.getUTCDay()+7)%7);$('firstMatch').value=d.toISOString().slice(0,10)}
async function checkLaunch(){if(!launch)return true;try{const r=await fetch(votingWorkerUrl+'/health',{cache:'no-store'});const x=await r.json();launchReady=r.ok&&x.version==='2027-launch-v2';}catch{launchReady=false}return launchReady;}
const phaseNames={waiting:'Voting Week startet bald',category:'Phase 1 · Spielkategorie',categoryTie:'Stichwahl · Spielkategorie',variantWaiting:'Spielvariante folgt',variant:'Phase 2 · Spielvariante',variantTie:'Stichwahl · Spielvariante',categoryAdmin:'Admin-Entscheidung offen',variantAdmin:'Admin-Entscheidung offen',final:'Abgeschlossen'};
const months=new Intl.DateTimeFormat('de-DE',{month:'long',timeZone:'UTC'});
const fmt=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
const show=(id,on)=>$(id).hidden=!on;
const make=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a;};
const notify=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error);};
function range(id){const [y,m]=id.split('-').map(Number);return Number.isInteger(y)&&m>=1&&m<=11?months.format(new Date(Date.UTC(y,m-1)))+' & '+months.format(new Date(Date.UTC(y,m)))+' '+y:id;}
$('cycleLabel').textContent=range(cycle);
function makeTile(name,description,selected,action,enabled){
  const b=make('button',null,'tile');b.type='button';b.disabled=!enabled;b.setAttribute('aria-pressed',String(selected));
  const cat=catalog.find(c=>c.name===name);
  if(cat){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(ns,'path');path.setAttribute('d',cat.icon);svg.append(path);b.append(svg);}
  b.append(make('strong',name));if(description)b.append(make('small',description));b.onclick=action;return b;
}
// Firestore maps do not guarantee property order. Use the approved catalogue as the canonical visual order and retain DOM nodes while the phase is unchanged.
function orderedVoteOptions(options,phase,category,catalogue){
 const order=phase.startsWith('category')?catalogue.map(c=>c.name):(catalogue.find(c=>c.name===category)?.variants||[]);
 const rank=new Map(order.map((name,i)=>[name,i]));
 return [...new Set(options)].sort((a,b)=>(rank.get(a)??Infinity)-(rank.get(b)??Infinity)||a.localeCompare(b,'de'));
}
let renderedOptionKey='';
function renderVoteOptions(){
 const root=$('options'),phase=state.phase,options=orderedVoteOptions(state.options,phase,state.category,catalog);
 const key=JSON.stringify([phase,options]);
 if(renderedOptionKey!==key){
  root.replaceChildren();
  for(const name of options){const c=catalog.find(x=>x.name===name),tile=makeTile(name,c?.description,state.ownVote===name,()=>action('cast',{phase,choice:name}),state.canVote&&!busy);tile.dataset.choice=name;root.append(tile)}
  renderedOptionKey=key;
 }
 for(const tile of root.children){tile.disabled=!state.canVote||busy;tile.setAttribute('aria-pressed',String(state.ownVote===tile.dataset.choice))}
}
function renderTally(root,rows,total){
  root.replaceChildren(make('h2','Stimmen · '+total));
  for(const r of rows){
    const row=make('div',null,'result'),line=make('div'),bar=make('div',null,'bar'),fill=make('span');
    line.append(make('span',r.name),make('strong',String(r.count)));
    fill.style.width=(total?100*r.count/total:0)+'%';bar.append(fill);row.append(line,bar);root.append(row);
  }
}
function tick(){
  if(!state)return;
  const end=state.deadline??(state.phase==='waiting'?state.dates.categoryStart:state.phase==='variantWaiting'?state.dates.variantStart:null);
  const mins=end?Math.max(0,Math.ceil((end-(Date.now()+offset))/60000)):0;
  const wait=state.phase==='waiting'||state.phase==='variantWaiting';
  const countdown=end?'Noch '+Math.floor(mins/1440)+' T. '+Math.floor(mins%1440/60)+' Std. '+mins%60+' Min.':'';
  const deadline=end?(wait?'Start: ':'Abstimmungsende: ')+fmt.format(end)+' Uhr':'';
  if($('remaining').textContent!==countdown)$('remaining').textContent=countdown;
  if($('voteDeadlineFull').textContent!==deadline)$('voteDeadlineFull').textContent=deadline;
  show('remaining',!!end);show('voteDeadlineFull',!!end);
}
function configUI(){
  if(!admin||draft)return;
  draft=state?.config?structuredClone(state.config):Object.fromEntries(catalog.map(x=>[x.name,[...x.variants]]));
  const target=$('config');target.replaceChildren();
  for(const c of catalog){
    const block=make('div',null,'config-category'),heading=make('label'),check=make('input');
    check.type='checkbox';check.checked=!!draft[c.name];heading.append(check,make('strong',c.name));block.append(heading);
    const variants=make('div',null,'variants');
    for(const v of c.variants){
      const label=make('label'),box=make('input');box.type='checkbox';box.checked=draft[c.name]?.includes(v)||false;box.disabled=!check.checked;
      box.onchange=()=>{const selected=draft[c.name]||[];if(!box.checked&&selected.length===1){box.checked=true;return;}draft[c.name]=box.checked?[...selected,v]:selected.filter(x=>x!==v);};
      label.append(box,make('span',v));variants.append(label);
    }
    check.onchange=()=>{
      if(!check.checked&&Object.keys(draft).length===1){check.checked=true;return;}
      if(check.checked)draft[c.name]=[...c.variants];else delete draft[c.name];
      for(const b of variants.querySelectorAll('input')){b.disabled=!check.checked;b.checked=check.checked;}
    };
    block.append(variants);target.append(block);
  }
}
function render(){
  show('loginPanel',!auth.currentUser);show('logout',!!auth.currentUser&&!embedded);
  show('votePanel',!!state&&state.phase!=='final');show('finalPanel',state?.phase==='final');show('admin',admin);
  if(admin){
    show('prepare',loaded&&!state);$('prepare').disabled=launch&&!launchReady;show('saveConfig',state?.phase==='waiting');show('rescheduleLaunch',!!state?.canRescheduleLaunch&&launchReady);show('launchInfo',launch);$('launchInfo').textContent=launchReady?'Sonderregel: 1. Wahlgang bis 02.01. · 18 Uhr; 2. Wahlgang bis 05.01. · 18 Uhr. Bei Gleichstand sofort Losentscheid.':'Auftakt-Worker wird bereitgestellt. Warte auf die bestätigte neue Version.';
    $('firstMatch').disabled=!!state;
    if(state)$('firstMatch').value=state.dates.firstMatch;
    show('config',loaded&&(!state||state.phase==='waiting'));if(loaded&&(!state||state.phase==='waiting'))configUI();
    const d=$('decision');d.replaceChildren();
    if(state?.pendingChoices?.length){d.append(make('h2','Offene Entscheidung – keine Stimmen'));for(const n of state.pendingChoices){const b=make('button',n);b.onclick=()=>{if(confirm('Offiziell festlegen: '+n+'?'))void action('decide',{choice:n});};d.append(b);}}
  }
  if(!state)return;
  if(state.phase==='final'){
    $('winner').textContent=state.category+' · '+state.variant;
    $('method').textContent='Gültig ab '+state.dates.firstMatch.split('-').reverse().join('.')+'.';
    const h=$('history');h.replaceChildren(make('h2','Abstimmungsverlauf'));
    for(const entry of state.history){if(entry.tally){const part=make('section');renderTally(part,entry.tally,entry.tally.reduce((n,x)=>n+x.count,0));part.prepend(make('h3',phaseNames[entry.phase]||entry.phase));h.append(part);}else h.append(make('p',entry.winner+' · '+({lot:'Losentscheid',admin:'Admin-Entscheidung',single:'Einzige freigegebene Option',vote:'Abstimmung'}[entry.method]||entry.method),'muted'));}
    return;
  }
  $('phase').textContent=phaseNames[state.phase]||state.phase;
  $('heading').textContent=state.phase.includes('Tie')?'IT’S A DECIDER!':state.phase==='category'?'Eure Stimme. Eure Schmiede.':state.phase==='variant'?'Jetzt wird’s konkret!':phaseNames[state.phase];
  $('info').textContent=state.canVote?(state.ownVote?'Deine Stimme: '+state.ownVote+' · Du kannst sie bis zum Ende ändern.':'Du hast noch nicht abgestimmt.'):(state.phase==='waiting'?'Die Wahl startet zum angegebenen Termin.':state.phase==='variantWaiting'?'Gewählte Kategorie: '+state.category+' · Die zweite Phase startet zum angegebenen Termin.':state.phase.endsWith('Admin')?'Keine gültige Stimme. Die Administration muss entscheiden.':'Die Abstimmung ist für dich schreibgeschützt.');
  renderVoteOptions();
  show('withdraw',state.canVote&&!!state.ownVote);$('withdraw').disabled=busy;
  if(state.options.length){renderTally($('results'),state.tally,state.castCount);$('results').prepend(make('p',state.castCount+' von '+state.eligibleCount+' Stimmen abgegeben','muted'));}else $('results').replaceChildren();
  tick();
}
async function request(action,data={}){
  if(!votingWorkerUrl)throw Error('Voting Worker ist noch nicht veröffentlicht.');
  const token=await auth.currentUser.getIdToken();
  const r=await fetch(votingWorkerUrl.replace(/\/$/,'')+'/voting',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({cycle,action,...data})});
  const result=await r.json();
  if(!r.ok||result.error){const e=new Error(result.error?.message||'Voting Worker nicht erreichbar.');e.code='functions/'+(result.error?.code||'unknown');throw e;}
  return result.data;
}
function apply(next){if(!state)draft=null;state=next;loaded=true;offset=next.serverNow-Date.now();render();}
async function refresh(){
  if(!auth.currentUser||polling||busy||document.hidden)return;
  polling=true;lastPoll=Date.now();const e=epoch;
  try{if(admin&&launch)await checkLaunch();const next=await request('state');if(e!==epoch||busy)return;apply(next);notify('Synchronisiert.');}
  catch(err){if(e!==epoch)return;if(err.code==='functions/not-found'&&admin){state=null;loaded=true;render();notify('Noch nicht freigegeben. Du kannst diese Voting Week vorbereiten.');}else notify(err.message||'Keine Verbindung.',true);}
  finally{polling=false;}
}
async function action(name,data={}){
  if(busy||!auth.currentUser)return;
  const e=epoch;busy=true;render();notify('Wird gespeichert …');
  try{const next=await request(name,data);if(e!==epoch)return;if(name==='configure'||name==='prepare')draft=null;apply(next);notify('Gespeichert.');}
  catch(err){if(e===epoch){notify(err.message||'Speichern fehlgeschlagen.',true);}}
  finally{busy=false;if(e===epoch)render();}
}
$('withdraw').onclick=()=>state&&action('cast',{phase:state.phase,choice:null});
$('rescheduleLaunch').onclick=()=>{if(launchReady&&state?.canRescheduleLaunch&&confirm('Auftakt auf die neuen Fristen umstellen? Bereits abgegebene Kategoriestimmen bleiben erhalten.'))void action('rescheduleLaunch');};
$('prepare').onclick=()=>{if(launch&&!launchReady){notify('Neuer Worker noch nicht bereit. Bitte erneut laden.',true);return;}if(draft&&confirm('Voting Week mit diesem Katalog und der aktuellen Wählerliste freigeben?'))void action('prepare',{firstMatch:$('firstMatch').value,config:draft});};
$('saveConfig').onclick=()=>draft&&action('configure',{config:draft});
$('login').onsubmit=async e=>{e.preventDefault();notify('Anmeldung läuft …');try{const name=$('name').value.trim().toLowerCase().replace(/@the-forge\.invalid$/,'');await signInWithEmailAndPassword(auth,name+'@the-forge.invalid',$('password').value);$('password').value='';}catch{notify('Anmeldung fehlgeschlagen. Benutzername und Passwort prüfen.',true);}};
$('logout').onclick=()=>signOut(auth);
onAuthStateChanged(auth,u=>{epoch++;state=null;draft=null;renderedOptionKey='';$('options').replaceChildren();loaded=false;admin=u?.uid===identities.adminUid;busy=false;render();if(u){notify('Lade Abstimmung …');void refresh();}else notify('Bitte mit deinem Spielerprofil anmelden.');});
setInterval(()=>{if(state?.deadline&&Date.now()+offset>=state.deadline&&Date.now()-lastPoll>5000)void refresh();tick();},1000);
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
