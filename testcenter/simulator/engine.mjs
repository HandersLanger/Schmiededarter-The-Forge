// Canonical local simulator event model, not an Autodarts API contract.
export const KEY='forge-testcenter-autodarts-dev2-v1';
export const VERSION='2.0.0.0-dev.2';
export const MODES=[
 ['170-do',170,'open','double','170 Double Out'],['170-mo',170,'open','master','170 Master Out'],
 ['301-do',301,'open','double','301 Double Out'],['301-mo',301,'open','master','301 Master Out'],
 ['301-di-do',301,'double','double','301 Double In / Double Out'],['301-mi-mo',301,'master','master','301 Master In / Master Out'],
 ['501-do',501,'open','double','501 Double Out'],['501-mo',501,'open','master','501 Master Out'],
 ['501-di-do',501,'double','double','501 Double In / Double Out'],['501-mi-mo',501,'master','master','501 Master In / Master Out']
].map(([id,start,inRule,outRule,label])=>Object.freeze({id,start,inRule,outRule,label}));
const MAX_EVENTS=2500, MAX_LEGS=100;
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v);
function requireThat(ok,msg){if(!ok)throw Error(msg);}
function title(v){requireThat(typeof v==='string'&&v.trim().length>0&&v.trim().length<=60&&!/[\x00-\x1f\x7f]/.test(v),'Ungültiger Name.');return v.trim();}
const keyName=v=>v.normalize('NFKC').toLowerCase();
export function parseDart(code){
 requireThat(typeof code==='string','Ungültiges Dartsegment.');
 if(code==='MISS')return {code,points:0,mult:0};
 if(code==='SB')return {code,points:25,mult:1};
 if(code==='DB')return {code,points:50,mult:2};
 const m=/^([SDT])([1-9]|1\d|20)$/.exec(code);
 requireThat(!!m,'Ungültiges Dartsegment.');
 const mult={S:1,D:2,T:3}[m[1]];return {code,points:mult*Number(m[2]),mult};
}
const qualifies=(rule,d)=>rule==='open'||rule==='double'&&d.mult===2||rule==='master'&&(d.mult===2||d.mult===3);
export function createSession({id,board,modeId,players}){
 requireThat(idOK(id),'Ungültige Sitzungs-ID.');
 requireThat(MODES.some(m=>m.id===modeId),'Spielmodus unbekannt.');
 requireThat(Array.isArray(players)&&players.length>=2&&players.length<=5,'2 bis 5 Spieler auswählen.');
 const list=players.map(p=>{requireThat(idOK(p.id),'Ungültige Spieler-ID.');return {id:p.id,name:title(p.name)};});
 requireThat(new Set(list.map(p=>p.id)).size===list.length&&new Set(list.map(p=>keyName(p.name))).size===list.length,'Spieler müssen eindeutig sein.');
 requireThat(board&&idOK(board.id),'Ungültiges Board.');
 return {schema:1,environment:'local-test',id,board:{id:board.id,name:title(board.name)},modeId,players:list,events:[]};
}
// Strict normalized event fields; duplicate ID with identical canonical fields is harmless.
export function normalizeEvent(raw){
 requireThat(raw&&idOK(raw.id)&&idOK(raw.sessionId)&&Number.isSafeInteger(raw.leg)&&raw.leg>=1&&raw.leg<=MAX_LEGS&&Number.isSafeInteger(raw.at)&&raw.at>=0&&raw.at<=8640000000000000,'Ungültiges Ereignis.');
 const e={id:raw.id,sessionId:raw.sessionId,leg:raw.leg,at:raw.at,kind:raw.kind};
 switch(raw.kind){
 case 'dart':requireThat(idOK(raw.playerId)&&['virtual','manual'].includes(raw.source),'Ungültiger Wurf.');return {...e,playerId:raw.playerId,segment:parseDart(raw.segment).code,source:raw.source};
 case 'correct':requireThat(idOK(raw.targetId),'Korrekturziel fehlt.');return {...e,targetId:raw.targetId,segment:parseDart(raw.segment).code};
 case 'connection':requireThat(typeof raw.connected==='boolean','Verbindungsstatus ungültig.');return {...e,connected:raw.connected};
 case 'next':return e;
 case 'manual-result':requireThat(idOK(raw.playerId),'Sieger fehlt.');return {...e,playerId:raw.playerId};
 case 'finish':requireThat(raw.decider===null||idOK(raw.decider),'Ungültiger Decider.');return {...e,decider:raw.decider};
 default:throw Error('Unbekannter Ereignistyp.');
 }
}
function emptyLeg(config,number){
 const mode=MODES.find(m=>m.id===config.modeId),startIndex=(number-1)%config.players.length;
 return {number,startIndex,activeIndex:startIndex,winner:null,source:null,finish:null,rows:config.players.map(p=>({...p,remaining:mode.start,opened:mode.inRule==='open',darts:0,points:0})),visits:[],visit:null,darts:[]};
}
function activeId(leg){return leg.rows[leg.activeIndex].id;}
function applyDart(leg,e,mode){
 requireThat(!leg.winner,'Leg ist beendet. Erst nächstes Leg starten oder den letzten Wurf korrigieren.');
 requireThat(activeId(leg)===e.playerId,'Wurf gehört nicht zum aktuellen Spieler.');
 const p=leg.rows[leg.activeIndex],d=parseDart(e.segment);
 const v=leg.visit??{playerId:p.id,start:p.remaining,opened:p.opened,darts:[],points:0};
 leg.visit=v;
 const opens=p.opened||qualifies(mode.inRule,d),scored=opens?d.points:0;
 if(opens)p.opened=true;
 const left=p.remaining-scored;
 // Bust: restore pre-visit score and in-status; actual darts are still counted.
 const bust=left<0||left===1||left===0&&!qualifies(mode.outRule,d);
 p.darts++;v.darts.push({id:e.id,segment:d.code,source:e.source});leg.darts.push({...e});
 if(bust){p.remaining=v.start;p.opened=v.opened;v.points=0;}
 else{p.remaining=left;v.points+=scored;}
 const won=!bust&&left===0;
 if(bust||won||v.darts.length===3){
  const closed={...v,bust,won};p.points+=v.points;leg.visits.push(closed);leg.visit=null;
  if(won){leg.winner=p.id;leg.source='virtual';leg.finish={points:v.start,darts:p.darts,segment:d.code};}
  else leg.activeIndex=(leg.activeIndex+1)%leg.rows.length;
 }
}
function recalc(config,leg,throws){
 const fresh=emptyLeg(config,leg.number),mode=MODES.find(m=>m.id===config.modeId);
 for(const d of throws)applyDart(fresh,d,mode);return fresh;
}
export function leaderboard(config,legs,includingCurrent=null){
 const completed=[...legs,...(includingCurrent?.winner?[includingCurrent]:[])],count=completed.length;
 return config.players.map(p=>({...p,games:count,wins:completed.filter(g=>g.winner===p.id).length})).sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name,'de'));
}
function resultFor(config,closed,leg,decider){
 const table=leaderboard(config,closed,leg),max=table[0].wins,tied=table.filter(p=>p.wins===max);
 requireThat(max>0&&leg.winner,'Mindestens ein abgeschlossenes Spiel; laufendes Leg zuerst beenden.');
 requireThat(tied.length===1?decider===null||decider===tied[0].id:tied.some(p=>p.id===decider),'Tagessieg: tatsächlichen Decider-Sieger aus den Führenden auswählen.');
 const champion=tied.length===1?tied[0].id:decider;
 return {champion,decider:tied.length>1,rows:table.map(p=>({...p,dayWins:Number(p.id===champion),points:p.wins+3*Number(p.id===champion)}))};
}
export function project(session){
 const config=createSession(session),mode=MODES.find(m=>m.id===config.modeId);
 requireThat(session.schema===1&&session.environment==='local-test'&&Array.isArray(session.events)&&session.events.length<=MAX_EVENTS,'Ungültige Testsitzung.');
 const closed=[],seen=new Set();let leg=emptyLeg(config,1),connected=true,result=null;
 for(const raw of session.events){
  const e=normalizeEvent(raw);requireThat(!seen.has(e.id),'Doppeltes Ereignis im gespeicherten Verlauf.');seen.add(e.id);
  requireThat(e.sessionId===config.id&&e.leg===leg.number,'Fremde oder verspätete Spiel-ID.');
  requireThat(!result,'Spieltag bereits abgeschlossen.');
  switch(e.kind){
  case 'connection':connected=e.connected;break;
  case 'dart':
   requireThat(e.source===(connected?'virtual':'manual'),connected?'Virtuelle Quelle aktiv.':'Verbindung unterbrochen: manuell erfassen.');
   applyDart(leg,e,mode);break;
  case 'correct':{
   requireThat(leg.source!=='manual-result','Manuelles Ergebnis kann nicht als Wurf korrigiert werden.');
   // Only the latest throw is editable. Earlier throws may have changed turn ownership.
   const last=leg.darts.at(-1);requireThat(last&&last.id===e.targetId,'Nur den letzten Dart im aktuellen Leg korrigieren.');
   leg=recalc(config,leg,leg.darts.map(d=>d.id===e.targetId?{...d,segment:e.segment}:d));break;
  }
  case 'manual-result':
   requireThat(!connected&&!leg.winner&&leg.rows.some(p=>p.id===e.playerId),'Manuelles Ergebnis nur bei Verbindungsabbruch und offenem Leg möglich.');
   leg={...leg,winner:e.playerId,source:'manual-result',finish:null,visit:null};break;
  case 'next':
   requireThat(!!leg.winner&&leg.number<MAX_LEGS,'Aktuelles Leg zuerst beenden.');
   closed.push(leg);leg=emptyLeg(config,leg.number+1);break;
  case 'finish':result=resultFor(config,closed,leg,e.decider);break;
  }
 }
 const table=leaderboard(config,closed,leg);
 return {config,mode,leg,closed,connected,result,table,eventCount:session.events.length,activePlayer:leg.rows[leg.activeIndex],lastVisit:leg.visits.at(-1)||null,eligibleDecider:table.filter(r=>r.wins===table[0].wins&&r.wins>0)};
}
export function ingest(session,raw){
 const e=normalizeEvent(raw),prior=session.events.find(x=>x.id===e.id);
 if(prior){requireThat(JSON.stringify(normalizeEvent(prior))===JSON.stringify(e),'Konflikt: Ereignis-ID wurde mit anderen Daten erneut gesendet.');return {session,duplicate:true};}
 requireThat(session.events.length<MAX_EVENTS,'Testverlauf voll. Neue Sitzung anlegen.');
 const next={...session,events:[...session.events,e]};project(next);return {session:next,duplicate:false};
}
export function eventFor(state,kind,args={},id,at=Date.now()){
 return normalizeEvent({id,sessionId:state.config.id,leg:state.leg.number,kind,at,...args});
}
export function legResultRecords(state){
 const legs=[...state.closed,...(state.result&&state.leg.winner?[state.leg]:[])];
 // Only completed simulated legs qualify. A manual-result leg produces no
 // performance stats. Raw data intentionally never contain verified/official=true.
 return legs.filter(l=>l.source!=='manual-result').map(l=>({leg:l.number,winner:l.winner,mode:state.mode.label,players:l.rows.map(p=>({id:p.id,name:p.name,darts:p.darts,points:p.points})),visits:l.visits.map(v=>({...v,darts:v.darts.map(d=>({...d}))})),finish:l.finish,verified:false,official:false,source:'simulator'}));
}
