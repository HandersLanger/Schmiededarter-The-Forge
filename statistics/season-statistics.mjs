// Shared 2027 statistics: authoritative league history, no demo or guest records.
export const statKey=n=>{const k=String(n||'').normalize('NFKC').trim().toLowerCase();return ({toni:'sheriff',brocki:'brocksen',tobi:'twobeers'}[k]||k)};
export const isStatDay=d=>typeof d?.date==='string'&&/^2027-\d{2}-\d{2}$/.test(d.date)&&Number.isFinite(Date.parse(d.date))&&new Date(d.date).toISOString().slice(0,10)===d.date&&['scheduled','played','completed','cancelled'].includes(d.status);
export const statPlayed=d=>isStatDay(d)&&['played','completed'].includes(d.status);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const table=rows=>new Map((rows||[]).map(r=>[statKey(r.name),r]));
const guest=p=>p.guest===true||p.guestCandidate===true||/^gast(?:\s|$)/i.test(p.name||'');
export function dayStats(day,rows){
 if(!statPlayed(day)||!Array.isArray(day.groups)||!day.groups.length)return null;
 const roster=table(rows),players=new Map();
 for(const group of day.groups){
  if(!int(group.games)||!group.games||!Array.isArray(group.players)||!group.players.length||group.players.some(p=>!int(p.wins)||p.wins>group.games)||group.players.reduce((n,p)=>n+p.wins,0)!==group.games)return null;
  const eligible=group.players.filter(p=>!guest(p)),winner=statKey(group.winner);
  if(!eligible.length||!eligible.some(p=>statKey(p.name)===winner&&p.wins===Math.max(...eligible.map(x=>x.wins))))return null;
  for(const p of eligible){const k=statKey(p.name);if(!roster.has(k)||players.has(k))return null;players.set(k,{name:roster.get(k).name,games:group.games,wins:p.wins,dayWins:Number(k===winner)});}
 }
 return players;
}
export function leagueLedger(history,rows){
 if(!Array.isArray(rows)||!rows.length||table(rows).size!==rows.length||!Array.isArray(history))return null;
 const all=new Map(rows.map(r=>[statKey(r.name),{games:0,wins:0,dayWins:0}])),seen=new Set();
 for(const d of history.filter(statPlayed)){
  if(seen.has(d.date))return null;seen.add(d.date);
  const day=dayStats(d,rows);if(!day)return null;
  for(const [k,p] of day){const r=all.get(k);for(const field of ['games','wins','dayWins'])r[field]+=p[field];}
 }
 for(const r of rows){const a=all.get(statKey(r.name));if(!['games','wins','dayWins','monthWins','originalPoints'].every(k=>int(r[k]))||!['games','wins','dayWins'].every(k=>r[k]===a[k])||r.originalPoints!==r.wins+3*r.dayWins+5*r.monthWins)return null;}
 return all;
}
export function monthStats(history,rows,key,today){
 const days=history.filter(d=>isStatDay(d)&&d.date.startsWith(key)).sort((a,b)=>a.date.localeCompare(b.date));
 if(!days.length||new Set(days.map(d=>d.date)).size!==days.length||days.some(d=>d.status==='scheduled'||statPlayed(d)&&d.date>today)||!days.some(statPlayed))return null;
 const totals=new Map(),dayWinners=[];
 for(const d of days.filter(statPlayed)){
  const day=dayStats(d,rows);if(!day)return null;
  const winners=[];
  for(const [k,p] of day){const t=totals.get(k)||{name:p.name,games:0,wins:0,dayWins:0};for(const f of ['games','wins','dayWins'])t[f]+=p[f];totals.set(k,t);if(p.dayWins)winners.push(p.name);}
  dayWinners.push([d.date,winners]);
 }
 const eligible=[...totals.values()].filter(p=>p.wins>0).sort((a,b)=>b.wins-a.wins||b.wins*a.games-a.wins*b.games||a.name.localeCompare(b.name,'de'));
 if(!eligible.length)return null;
 const best=eligible[0],choices=eligible.filter(p=>p.wins===best.wins&&p.wins*best.games===best.wins*p.games).map(p=>p.name);
 const manual=days.filter(statPlayed).map(d=>d.manualMonthWinner).filter(Boolean);
 if(new Set(manual.map(statKey)).size>1||manual.length&&!choices.some(n=>statKey(n)===statKey(manual[0])))return null;
 const winner=manual.length?choices.find(n=>statKey(n)===statKey(manual[0])):choices.length===1?choices[0]:null;
 return {key,lastDate:days.filter(statPlayed).at(-1).date,winner,choices,totals:[...totals.values()],days:dayWinners};
}
export function confirmedMonths(payload,rows,today){
 if(!leagueLedger(payload.history,rows))return null;
 const out=[],counts=new Map(rows.map(r=>[statKey(r.name),0]));
 for(const [key,mark] of Object.entries(payload.monthClosures||{})){
  const month=monthStats(payload.history,rows,key,today);
  if(!/^2027-\d{2}$/.test(key)||!month||!month.winner||statKey(month.winner)!==statKey(mark.winner)||mark.lastDate!==month.lastDate||!Number.isSafeInteger(mark.closedAt)||mark.closedAt<0)return null;
  counts.set(statKey(month.winner),counts.get(statKey(month.winner))+1);out.push({...month,closedAt:mark.closedAt});
 }
 if(rows.some(r=>r.monthWins!==counts.get(statKey(r.name))))return null;
 return out.sort((a,b)=>a.key.localeCompare(b.key));
}
// Admin-only transactional planner. Does not award if table/history/previous bonuses disagree.
export function planMonthClosure(season,payload,today,now,choice=null){
 if(season?.seasonStatus!=='active'||season.liveMatch?.status==='live'||!Array.isArray(payload?.history))return {status:'pending'};
 const rows=season.rows;
 if(!leagueLedger(payload.history,rows))return {status:'review',issue:'Ligatabelle und offizielle Spieltage stimmen noch nicht überein.'};
 const prior=confirmedMonths(payload,rows,today);
 if(!prior)return {status:'review',issue:'Vorhandene Monatsboni oder Abschlussmarker stimmen nicht überein.'};
 const done=new Set(prior.map(m=>m.key)),keys=[...new Set(payload.history.filter(statPlayed).map(d=>d.date.slice(0,7)))].sort();
 const month=keys.filter(k=>!done.has(k)).map(k=>monthStats(payload.history,rows,k,today)).find(Boolean);
 if(!month)return {status:'pending'};
 const distance=(Date.parse(today)-Date.parse(month.lastDate))/86400000;
 if(distance>62)return {status:'review',issue:'Älterer Monatsabschluss: bitte manuell prüfen.'};
 if(choice&&(choice.key!==month.key||month.winner||!month.choices.includes(choice.winner)))return {status:'review',issue:'Decider-Auswahl ist nicht mehr aktuell.'};
 const winner=month.winner||choice?.winner;
 if(!winner)return {status:'decider',month};
 const updated=rows.map(r=>statKey(r.name)===statKey(winner)?{...r,monthWins:r.monthWins+1,originalPoints:r.originalPoints+5}:{...r});
 updated.sort((a,b)=>b.originalPoints-a.originalPoints||(b.games?b.wins/b.games:0)-(a.games?a.wins/a.games:0)||a.name.localeCompare(b.name));
 updated.forEach((r,i)=>{const prev=updated[i-1];r.originalRank=prev&&prev.originalPoints===r.originalPoints&&(prev.games?prev.wins/prev.games:0)===(r.games?r.wins/r.games:0)?prev.originalRank:i+1;});
 const history=choice?payload.history.map(d=>d.date===month.days[0][0]?{...d,manualMonthWinner:winner}:d):payload.history;
 return {status:'closed',winner,month,rows:updated,payload:{...payload,history,monthClosures:{...(payload.monthClosures||{}),[month.key]:{winner,lastDate:month.lastDate,closedAt:now}}}};
}
export function monthAward2027(payload,rows,key,today){
 const m=monthStats(payload.history,rows,key,today);if(!m)return null;
 const mark=confirmedMonths(payload,rows,today)?.find(x=>x.key===key);
 const p=m.totals.find(t=>statKey(t.name)===statKey(m.winner));
 return {label:new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(key+'-01T00:00:00Z')),winners:mark?[mark.winner]:[],wins:p?.wins??'—',rate:p?.games?(100*p.wins/p.games).toFixed(1)+'%':'—',points:mark?'+5':'Offen',days:m.days,decider:!m.winner?m.choices:[]};
}
