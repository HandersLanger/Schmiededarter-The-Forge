import {statKey,isStatDay,statPlayed,dayStats,confirmedMonths} from '../functions/season-statistics.mjs';
import {berlinClock,validDate} from './reminders.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};

const WINDOW=30*60000;
export const resultsEnabled=env=>env.FORGE_AUTO_NOTIFY_ENABLED==='true'&&env.FORGE_RESULTS_NOTIFY_ENABLED==='true';
const recent=(n,t)=>Number.isSafeInteger(t)&&t<=n&&t>n-WINDOW;
const memberOK=p=>typeof p?.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(p.uid)&&p.uid!==identities.adminUid&&typeof p.name==='string'&&p.name.length>0;
const fmt=date=>date.split('-').reverse().join('.');
const monthLabel=key=>new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(key+'-01T00:00:00Z'));
export const validResultId=id=>typeof id==='string'&&(/^auto-result-2027-(0[1-9]|1[0-2])-month$/.test(id)||/^auto-result-2027-\d{2}-\d{2}-day$/.test(id)&&validDate(id.slice(12,-4)));
// Fast path: do not walk the full ledger unless an official closure timestamp is recent.
export function resultEvents(season,payload,now){
 if(season?.seasonStatus!=='active'||!Array.isArray(payload?.history)||!Array.isArray(season.rows))return [];
 const history=payload.history.filter(isStatDay),today=berlinClock(now).today;
 if(new Set(history.map(d=>d.date)).size!==history.length)return [];
 const days=history.filter(d=>statPlayed(d)&&d.date<=today&&recent(now,d.completedAt));
 const marked=Object.entries(payload.monthClosures||{}).filter(([,m])=>recent(now,m?.closedAt));
 if(!days.length&&!marked.length)return [];
 const confirmed=confirmedMonths(payload,season.rows,today);if(!confirmed)return [];
 const events=[];
 for(const m of confirmed.filter(m=>recent(now,m.closedAt))){
  const p=m.totals.find(t=>statKey(t.name)===statKey(m.winner));
  if(!p)continue;
  const label=monthLabel(m.key),rate=new Intl.NumberFormat('de-DE',{style:'percent',maximumFractionDigits:1}).format(p.wins/p.games);
  events.push({id:'auto-result-'+m.key+'-month',stage:'month',date:m.lastDate,at:m.closedAt,winners:[m.winner],
   title:'Monatsstatistik · '+label,body:m.winner+' ist Monatssieger mit '+p.wins+' Siegen ('+rate+'). Die Monatswertung ist abgeschlossen.',
   winnerTitle:'Du bist Monatssieger! 🏆',winnerBody:'Glückwunsch! '+label+': '+p.wins+' Siege ('+rate+'), +5 Ligapunkte. Deine Monatsstatistik ist verfügbar.'});
 }
 for(const day of days){
  const month=day.date.slice(0,7),later=history.some(d=>d.date.startsWith(month)&&d.date>day.date&&d.status!=='cancelled');
  // Last non-cancelled date: no daily/Tagessieg notification, also when the month decider is pending.
  if(!later)continue;
  const stats=dayStats(day,season.rows);if(!stats)continue;
  const winners=[...stats.values()].filter(p=>p.dayWins).map(p=>p.name);
  if(!winners.length)continue;
  events.push({id:'auto-result-'+day.date+'-day',stage:'day',date:day.date,at:day.completedAt,winners,
   title:'Spieltag abgeschlossen',body:'Der Spieltag am '+fmt(day.date)+' ist ausgewertet. Tagessieger: '+winners.join(', ')+'. Ergebnisse und Ligatabelle sind verfügbar.',
   winnerTitle:'Du bist Tagessieger! 🏆',winnerBody:'Glückwunsch zum Tagessieg am '+fmt(day.date)+'! +3 Ligapunkte für den Tagessieg. Deine Ergebnisse sind verfügbar.'});
 }
 return events.filter(e=>validResultId(e.id)&&e.body.length<=500);
}
function job(event,member){
 const personal=event.winners.some(n=>statKey(n)===statKey(member.name));
 return {id:event.id,date:event.date,stage:event.stage,uid:member.uid,name:member.name,category:'results',title:personal?event.winnerTitle:event.title,body:personal?event.winnerBody:event.body,createdAt:event.at};
}
export function planResultReminders(snapshot,prior={},now){
 const slots={...(prior.slots||{})},jobs=[];
 const event=snapshot?.event;
 if(!validResultId(event?.id)||!recent(now,event.at)||slots[event.id]||!Array.isArray(snapshot.members)||!Array.isArray(event.winners))return {state:{slots},jobs};
 slots[event.id]=true;
 const seen=new Set();
 for(const p of snapshot.members){if(!memberOK(p)||seen.has(p.uid))continue;seen.add(p.uid);jobs.push(job(event,p));}
 return {state:{slots},jobs};
}
export function stillRelevantResult(j,events,members,now){
 if(j.category!=='results'||!validResultId(j.id)||!recent(now,j.createdAt))return false;
 const e=events.find(e=>e.id===j.id&&e.at===j.createdAt),p=members.find(p=>memberOK(p)&&p.uid===j.uid&&statKey(p.name)===statKey(j.name));
 if(!e||!p)return false;
 const expected=job(e,p);return ['id','date','stage','uid','category','title','body','createdAt'].every(k=>expected[k]===j[k]);
}
