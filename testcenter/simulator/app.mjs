import {KEY,MODES,createSession,project,ingest,eventFor,legResultRecords} from './engine.mjs?v=dev2';
import {STORAGE_KEY,readConfig} from '../autodarts/control.mjs?v=dev1';
const $=id=>document.getElementById(id);
const n=(tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;};
let session=null,state=null,mult='S',storageBlocked=false;
const uuid=()=>crypto.randomUUID();
const status=(text,error=false)=>{$('status').textContent=text;$('status').className='message '+(error?'error':'muted');};
const option=(id,label)=>{const o=n('option',label);o.value=id;return o;};
const fallback=[{id:'sample-a',name:'Testspieler A'},{id:'sample-b',name:'Testspieler B'},{id:'sample-c',name:'Testspieler C'},{id:'sample-d',name:'Testspieler D'},{id:'sample-e',name:'Testspieler E'}];
let boards=[{id:'virtual-default',name:'Virtuelles Testboard'}],players=fallback;
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const c=readConfig(JSON.parse(raw));const active=c.boards.filter(b=>b.enabled);if(active.length)boards=active.map(({id,name})=>({id,name}));if(c.players.length>=2)players=c.players.map(({id,name})=>({id,name}));}}
catch{status('Boardkonfiguration nicht lesbar – fiktive Standardwerte genutzt.',true);}
for(const b of boards)$('board').append(option(b.id,b.name));
for(const mode of MODES)$('mode').append(option(mode.id,mode.label));$('mode').value='301-do';
for(const [i,p] of players.entries()){const label=n('label'),check=n('input');check.type='checkbox';check.name='player';check.value=p.id;check.checked=i<2;label.append(check,n('span',p.name));$('roster').append(label);}
for(const code of ['MISS','SB','DB',...['S','D','T'].flatMap(m=>Array.from({length:20},(_,i)=>m+(i+1)))])$('newSegment').append(option(code,code));
for(let i=1;i<=20;i++){const b=n('button',String(i));b.type='button';b.onclick=()=>dart(mult+i);$('segments').append(b);}
function commit(next){const checked=project(next);if(storageBlocked)throw Error('Lokaler Testverlauf beschädigt. Bitte neue Testsitzung starten.');
 try{localStorage.setItem(KEY,JSON.stringify(next));}catch{throw Error('Lokale Speicherung fehlgeschlagen. Ereignis nicht übernommen.');}
 session=next;state=checked;render();
}
function dispatch(kind,args={}){
 if(!state)return false;
 try{const e=eventFor(state,kind,args,uuid()),r=ingest(session,e);commit(r.session);status(kind==='finish'?'Testspieltag abgeschlossen. Keine echten Ligadaten verändert.':'Ereignis lokal übernommen.');return true;}
 catch(e){status(e.message,true);return false;}
}
function dart(segment){
 if(!state||state.result||state.leg.winner)return false;
 return dispatch('dart',{playerId:state.activePlayer.id,segment,source:state.connected?'virtual':'manual'});
}
function eventText(e){
 const p=state.config.players.find(p=>p.id===e.playerId)?.name||'';switch(e.kind){
 case 'dart':return p+' · '+e.segment+(e.source==='manual'?' (manuell)':'');
 case 'correct':return 'Letzten Dart korrigiert → '+e.segment;
 case 'connection':return e.connected?'Virtuelle Verbindung wiederhergestellt':'Verbindungsabbruch simuliert';
 case 'next':return 'Nächstes Leg gestartet';
 case 'manual-result':return 'Manueller Sieg für '+p+' · keine Wurfstatistik';
 case 'finish':return 'Testspieltag abgeschlossen';
 default:return e.kind;
 }}
function render(){
 $('setup').hidden=!!state;$('session').hidden=!state;if(!state)return;
 const {leg,mode,connected,result,table}=state;
 $('connection').textContent=connected?'Virtuell aktiv':'Unterbrochen';$('connection').className='offline '+(connected?'good':'warn');$('legNo').textContent=leg.number;$('eventCount').textContent=state.eventCount;
 $('boardHeading').textContent=state.config.board.name.toUpperCase();$('modeLabel').textContent=mode.label;
 const root=$('scores');root.replaceChildren();
 for(const [i,p] of leg.rows.entries()){
  const cls='score'+(p.id===leg.winner?' winner':!leg.winner&&i===leg.activeIndex?' active':'');
  const card=n('article','',cls);card.append(n('strong',p.name,'name'),n('b',String(p.remaining),'remaining'),n('span',p.id===leg.winner?'SIEGER':i===leg.activeIndex&&!leg.winner?'AM BOARD':p.opened?'REST':'IN OFFEN','hint'),n('small',p.darts+' Darts','hint'));root.append(card);
 }
 const visit=$('visitInfo');visit.replaceChildren();
 if(leg.visit){const v=leg.visit;visit.append(n('strong',v.darts.map(d=>d.segment).join(' · ')+' · '+v.points+' Punkte'),n('span',' / '+v.darts.length+' von 3 Darts'));}
 else if(state.lastVisit){const v=state.lastVisit,p=leg.rows.find(p=>p.id===v.playerId);visit.append(n('strong',(p?.name||'')+' · '+(v.bust?'BUST – 0 Punkte':v.points===180?'180!':v.points+' Punkte')),n('span',' · '+v.darts.map(d=>d.segment).join(' ')));}
 else visit.textContent='Noch keine Aufnahme.';
 $('throwPanel').hidden=!!leg.winner||!!result;$('throwTitle').textContent=connected?'VIRTUELLE WURFERFASSUNG':'MANUELLE WURFERFASSUNG';
 $('correct').disabled=!leg.darts.length;$('correctAfter').disabled=!leg.darts.length||leg.source==='manual-result'||!!result;
 $('quick180').disabled=!connected||!!leg.visit||!state.activePlayer.opened||state.activePlayer.remaining<=181;
 $('winPanel').hidden=!leg.winner||!!result;$('winInfo').textContent=leg.winner?(leg.rows.find(p=>p.id===leg.winner).name+' gewinnt Leg '+leg.number+(leg.finish?' · Finish '+leg.finish.points+' · '+leg.finish.darts+' Darts':' · manuell bestätigt')):'';
 $('fallbackPanel').hidden=!!result;$('toggle').textContent=connected?'Verbindung unterbrechen':'Virtuelle Verbindung wiederherstellen';
 $('connHelp').textContent=connected?'Virtuelle Ereignisse werden lokal verarbeitet. Kein echtes Board verbunden.':'Notbetrieb aktiv: Darts manuell erfassen oder einen Sieger ohne Wurfstatistiken bestätigen.';
 $('manual').hidden=connected||!!leg.winner;$('duplicate').disabled=!session.events.length;
 const shown=result?.rows??table,tableEl=$('table');tableEl.replaceChildren();
 const t=n('table','','result-table'),head=n('thead'),hr=n('tr');
 for(const label of ['Spieler','Spiele','Siege','Tagessieg','Punkte'])hr.append(n('th',label));head.append(hr);t.append(head);
 const body=n('tbody');for(const r of shown){const tr=n('tr','',r.id===result?.champion?'champion':'');for(const v of [r.name,r.games,r.wins,result?r.dayWins:'—',result?r.points:r.wins])tr.append(n('td',String(v)));body.append(tr);}t.append(body);tableEl.append(t);
 $('tableStatus').textContent=result?'ABGESCHLOSSEN':'VORLÄUFIG';$('finishPanel').hidden=!!result||!leg.winner;
 const choices=state.eligibleDecider,prev=$('decider').value;$('deciderLabel').hidden=choices.length<=1;$('decider').replaceChildren(option('','Sieger auswählen'),...choices.map(p=>option(p.id,p.name)));if(choices.some(p=>p.id===prev))$('decider').value=prev;
 if(result){const winner=state.config.players.find(p=>p.id===result.champion);tableEl.append(n('p','Tagessieger: '+winner.name+' · +3 Ligapunkte (nur Test)','win'));}
 const log=$('events');log.replaceChildren();if(!session.events.length)log.append(n('li','Noch keine Ereignisse.','muted'));
 else for(const e of session.events.slice(-40).reverse()){const li=n('li'),date=n('time',new Date(e.at).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));li.append(date,n('span','Leg '+e.leg+' · '+eventText(e)));log.append(li);}
}
$('setupForm').onsubmit=e=>{e.preventDefault();try{const ids=[...$('roster').querySelectorAll('input:checked')].map(x=>x.value),p=players.filter(x=>ids.includes(x.id));
 if(storageBlocked){if(!confirm('Beschädigten lokalen Testverlauf durch neue Testsitzung ersetzen?'))return;storageBlocked=false;}
 commit(createSession({id:uuid(),board:boards.find(b=>b.id===$('board').value),modeId:$('mode').value,players:p}));status('Testsitzung gestartet.');}
 catch(e){status(e.message,true);}};
for(const b of document.querySelectorAll('[data-mult]'))b.onclick=()=>{mult=b.dataset.mult;for(const x of document.querySelectorAll('[data-mult]'))x.setAttribute('aria-pressed',String(x===b));};
for(const b of document.querySelectorAll('[data-special]'))b.onclick=()=>dart(b.dataset.special);
$('quick180').onclick=()=>{const id=state?.activePlayer.id;for(let i=0;i<3;i++){if(state.activePlayer.id!==id||!dart('T20'))break;}};
function correction(){if(!state||state.result||!state.leg.darts.length||state.leg.source==='manual-result')return;const last=state.leg.darts.at(-1);$('oldDart').textContent='Bisher: '+last.segment;$('newSegment').value=last.segment;$('correctionError').textContent='';$('correction').showModal();}
$('correct').onclick=$('correctAfter').onclick=correction;$('cancelCorrection').onclick=()=>$('correction').close();
$('correctionForm').onsubmit=e=>{e.preventDefault();const last=state?.leg.darts.at(-1);if(last&&dispatch('correct',{targetId:last.id,segment:$('newSegment').value}))$('correction').close();else $('correctionError').textContent=$('status').textContent;};
$('toggle').onclick=()=>dispatch('connection',{connected:!state.connected});
$('manual').onclick=()=>{if(!state||state.connected||state.leg.winner)return;$('manualWinner').replaceChildren(option('','Sieger auswählen'),...state.config.players.map(p=>option(p.id,p.name)));$('manualError').textContent='';$('manualDialog').showModal();};
$('cancelManual').onclick=()=>$('manualDialog').close();$('manualForm').onsubmit=e=>{e.preventDefault();if(dispatch('manual-result',{playerId:$('manualWinner').value}))$('manualDialog').close();else $('manualError').textContent=$('status').textContent;};
$('duplicate').onclick=()=>{try{const prior=session.events.at(-1),r=ingest(session,prior);if(!r.duplicate)throw Error('Duplikat nicht erkannt.');status('Duplikat erkannt und ignoriert. Keine Änderung an Spielstand oder Statistik.');}catch(e){status(e.message,true);}};
$('next').onclick=()=>dispatch('next');$('finish').onclick=()=>{const choices=state.eligibleDecider;dispatch('finish',{decider:choices.length>1?$('decider').value||null:null});};
$('export').onclick=()=>{const text=JSON.stringify({session,result:state.result,legs:legResultRecords(state)},null,2),url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=n('a');a.href=url;a.download='THE-FORGE-X01-Simulator-dev2.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Testverlauf als JSON gesichert.');};
$('new').onclick=()=>{if(!confirm('Lokale Testsitzung verwerfen? Bei Bedarf vorher JSON sichern.'))return;try{localStorage.removeItem(KEY);session=state=null;storageBlocked=false;render();status('Testsitzung zurückgesetzt.');}catch{status('Lokaler Reset fehlgeschlagen.',true);}};
window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{session=e.newValue?JSON.parse(e.newValue):null;state=session?project(session):null;storageBlocked=false;for(const id of ['correction','manualDialog'])if($(id).open)$(id).close();render();status('Testverlauf aus anderem Tab übernommen.');}catch{storageBlocked=true;status('Ungültiger Testverlauf in anderem Tab. Speicherung blockiert.',true);}});
try{const raw=localStorage.getItem(KEY);if(raw){session=JSON.parse(raw);state=project(session);status('Vorhandene lokale Testsitzung geladen.');}}catch{session=state=null;storageBlocked=true;status('Lokale Testsitzung nicht lesbar. Neue Testsitzung kann sie ausdrücklich ersetzen.',true);}
render();
