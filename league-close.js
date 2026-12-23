/* Season 2026: closing tournament is not a league matchday. */
import {berlinDay,recapRows,recapCloseIssue,recapSame,encodeRecapAward} from './season-recap.js?v=1.3.0.4';

export const DECEMBER='2026-12', FINAL_DAY='2026-12-22', TOURNAMENT='2026-12-29';
export const isPlayed=e=>['played','completed'].includes(e?.status);
export const isLeagueDay=e=>e?.date!==TOURNAMENT&&['played','completed','scheduled','cancelled'].includes(e?.status);
export function leagueMonthClosed(history,key,today=berlinDay()){
 const days=(history||[]).filter(e=>isLeagueDay(e)&&e.date.startsWith(key));
 if(!days.some(isPlayed)||days.some(e=>e.status==='scheduled'||e.date>today))return false;
 if(key===DECEMBER)return today>=FINAL_DAY&&days.some(e=>e.date===FINAL_DAY&&isPlayed(e));
 return key<today.slice(0,7);
}
export function normalizeLeagueHistory(history){
 return history.map(e=>e.date===TOURNAMENT&&e.status==='scheduled'?{...e,status:'seasonClosing'}:e);
}
export function planDecemberClosure(data,payload,awardFor,rankRows,today=berlinDay(),now=new Date().toISOString()){
 const original=payload?.history;
 const refuse=(status,issue)=>({status,issue});
 if(!Array.isArray(original)||!Array.isArray(data?.rows))return refuse('review','Ligatabelle oder Historie fehlt.');
 if(original.some(e=>e.date===TOURNAMENT&&isPlayed(e)))return refuse('review','Der 29.12. enthält Ligaergebnisse. Bitte manuell prüfen.');
 if(data.liveMatch?.status==='live'||!leagueMonthClosed(original,DECEMBER,today))return refuse('pending','Der letzte reguläre Spieltag ist noch nicht abgeschlossen.');
 const history=normalizeLeagueHistory(original);
 const played=history.filter(e=>isLeagueDay(e)&&isPlayed(e));
 const decemberDays=played.filter(e=>e.date.startsWith(DECEMBER));
 if(decemberDays.some(e=>!Array.isArray(e.groups)||!e.groups.length||e.groups.some(g=>!g.winner)))return refuse('review','Mindestens ein Tagessieger ist noch offen.');
 const guests=new Set(payload.confirmedGuestNames||[]);
 const december=awardFor(decemberDays,DECEMBER,guests);
 if(december.decider.length)return refuse('decider','Monatswertung Dezember: Decider offen ('+december.decider.join(' / ')+').');
 const winner=december.winners.length===1?december.winners[0]:null;
 if(!winner)return refuse('review','Kein eindeutiger Dezember-Monatssieger.');
 const rows=data.rows;
 if(rows.filter(r=>r.name===winner).length!==1||recapRows(rows).length!==rows.length)return refuse('review','Ligatabelle oder Monatssieger nicht eindeutig.');
 const winningRow=rows.find(r=>r.name===winner);
 if(Number(winningRow.originalPoints)!==Number(winningRow.wins)+3*Number(winningRow.dayWins)+5*Number(winningRow.monthWins))return refuse('review','Punktestand des Monatssiegers stimmt nicht mit seinen Titeln überein. Keine Punkte verändert.');
 let updated=rows, awarded=false;
 const marker=payload.decemberClosure;
 if(marker){
  if(marker.winner!==winner)return refuse('review','Dezember-Sieger wurde nach Abschluss verändert. Bitte prüfen.');
 }else{
  // The actual imported season snapshot predates the December title. Prefer its
  // official title counts over recalculating historical ties from incomplete logs.
  const months=[...new Set(played.map(e=>e.date.slice(0,7)))].filter(k=>k<DECEMBER);
  const baseline=new Map(rows.map(r=>[r.name,0]));
  const imported=payload.schema==='forge-season-2026-v1'&&payload.asOf==='2026-12-08'&&Array.isArray(payload.rows)
   &&payload.rows.length===rows.length&&new Set(payload.rows.map(r=>r.name)).size===rows.length
   &&payload.rows.every(r=>baseline.has(r.name)&&Number.isSafeInteger(r.monthWins)&&r.monthWins>=0)
   &&payload.rows.reduce((sum,r)=>sum+r.monthWins,0)===9&&months.length===9;
  const candidates=[];
  if(imported)candidates.push(new Map(payload.rows.map(r=>[r.name,r.monthWins])));
  let historyValid=true;
  for(const key of months){
   const award=awardFor(played.filter(e=>e.date.startsWith(key)),key,guests);
   if(award.winners.length!==1||!baseline.has(award.winners[0])){historyValid=false;break;}
   baseline.set(award.winners[0],baseline.get(award.winners[0])+1);
  }
  if(historyValid)candidates.push(baseline);
  const matches=include=>candidates.some(base=>rows.every(r=>Number(r.monthWins)===base.get(r.name)+(include&&r.name===winner?1:0)));
  if(!matches(false)&&!matches(true))return refuse('review','Historische Monatssiege stimmen nicht mit der Tabelle überein. Keine Punkte verändert.');
  if(!matches(true)){
   updated=rankRows(rows.map(r=>r.name===winner?{...r,monthWins:Number(r.monthWins)+1,originalPoints:Number(r.originalPoints)+5}:{...r}));
   awarded=true;
  }
 }
 const nextPayload={...payload,history,decemberClosure:marker||{winner,closedAt:now}};
 return {status:'closed',winner,awarded,payload:nextPayload,rows:updated,decemberAward:december,issue:''};
}
// Season publication is intentionally independent: no failure here can prevent
// the month bonus or its durable announcement from being committed.
export function planSeasonRecap(data,payload,award,today=berlinDay(),now=new Date().toISOString()){
 const marker=payload?.decemberClosure;
 if(!marker||award?.winners?.[0]!==marker.winner)return {issue:'Dezemberabschluss noch nicht bestätigt.'};
 const recap=data.seasonRecap;
 if(recap&&recap.closed!==true)return {recap,issue:''};
 if(recap?.closed&&recap.decemberAward&&recapSame(recap.rows,recapRows(data.rows)))return {recap,issue:''};
 const nextDate=recap?.nextMatchDate||null;
 const issue=recapCloseIssue({...data,seasonRecap:null},normalizeLeagueHistory(payload.history),nextDate,today,{allowUnknownNextDate:true});
 if(issue)return {issue};
 return {recap:{...recap,closed:true,closedAt:recap?.closedAt||now,nextMatchDate:nextDate,rows:recapRows(data.rows),decemberAward:encodeRecapAward(award)},issue:''};
}
