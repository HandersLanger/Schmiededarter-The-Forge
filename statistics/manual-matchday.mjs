import {statKey,isStatDay,statPlayed,leagueLedger,planMonthClosure} from './season-statistics.mjs';
const number=x=>Number.isSafeInteger(x)&&x>=0;
export function allocateManualGroups(names,guests,rows,history,date,random=Math.random){
 const keys=names.map(statKey),guestKeys=new Set(guests.map(statKey)),roster=new Map(rows.map(r=>[statKey(r.name),r]));
 if(names.length<2||new Set(keys).size!==names.length||keys.some(k=>!k||!roster.has(k)&&!guestKeys.has(k)||roster.has(k)&&guestKeys.has(k)))throw Error('Teilnehmer oder Gäste nicht eindeutig.');
 const count=names.length<=5?1:Math.ceil(names.length/4),sizes=Array.from({length:count},(_,i)=>Math.floor(names.length/count)+(i<names.length%count?1:0));
 const league=names.filter(n=>!guestKeys.has(statKey(n))),visitors=names.filter(n=>guestKeys.has(statKey(n)));
 if(league.length<count)throw Error('Jede Gruppe benötigt mindestens einen Ligaspieler.');
 const prior=history.filter(d=>statPlayed(d)&&d.date<date).length;
 if(!prior){for(let i=league.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[league[i],league[j]]=[league[j],league[i]];}}
 else league.sort((a,b)=>{const x=roster.get(statKey(a)),y=roster.get(statKey(b));return y.originalPoints-x.originalPoints||(y.games?y.wins/y.games:0)-(x.games?x.wins/x.games:0)||a.localeCompare(b,'de')});
 const gs=sizes.map(()=>[]);let cursor=0;
 for(const n of visitors){let placed=false;for(let i=0;i<count;i++){const j=(cursor+i)%count;if(gs[j].length<sizes[j]-1){gs[j].push(n);cursor=(j+1)%count;placed=true;break}}if(!placed)throw Error('Zu viele Gäste für die Gruppengrößen.');}
 const groups=gs.map((g,i)=>[...league.splice(0,sizes[i]-g.length),...g]);
 return {groups,start:prior%count,rotation:prior,first:!prior};
}
export function manualLivePayload(m,status='live'){
 return {status,date:m.date,phase:m.phase,active:m.active??m.start,throwConfirmed:!!m.throwConfirmed?.[m.active],sessionId:m.sessionId,groups:m.groups.map((g,i)=>({number:i+1,players:g.map((name,j)=>({name,wins:m.wins[i][j],guest:m.guests.includes(name)}))}))};
}
export function assertManualOwnership(season,m){
 if(season.seasonStatus!=='active')throw Error('Saison 2027 ist nicht aktiv.');
 if(!m.sessionId||!/^[-a-zA-Z0-9]{8,100}$/.test(m.sessionId))throw Error('Lokaler Spieltagsentwurf fehlt.');
 const live=season.liveMatch;
 if(live&&(live.date!==m.date||live.sessionId!==m.sessionId))throw Error('Ein anderer Spieltag oder ein anderes Admin-Gerät hat eine offene Sitzung.');
}
export function finishManualDay(season,payload,m,today,now,officialMode=null){
 assertManualOwnership(season,m);
 if(m.phase!==3||!Array.isArray(m.groups)||!m.groups.length||!Array.isArray(m.wins)||m.date>today)throw Error('Spieltag noch nicht abschließbar.');
 if(!leagueLedger(payload.history,season.rows))throw Error('Ligatabelle und bisheriges Archiv stimmen nicht überein.');
 const entry=payload.history.find(d=>isStatDay(d)&&d.date===m.date);
 if(!entry||entry.status!=='scheduled'||payload.monthClosures?.[m.date.slice(0,7)])throw Error('Spieltag oder Monat bereits abgeschlossen.');
 const roster=new Map(season.rows.map(r=>[statKey(r.name),r])),map=new Map(),seen=new Set(),guests=new Set(m.guests.map(statKey));
 const groups=m.groups.map((g,i)=>{
  const w=m.wins[i];if(!Array.isArray(w)||g.length<2||g.length!==w.length||!w.every(number)||!w.some(Boolean))throw Error('Gruppe '+(i+1)+' hat keine vollständigen Ergebnisse.');
  const games=w.reduce((x,y)=>x+y,0),eligible=g.map((name,j)=>({name,wins:w[j]})).filter(p=>!guests.has(statKey(p.name)));
  if(!eligible.length)throw Error('Gruppe ohne Ligaspieler.');
  const leaders=eligible.filter(p=>p.wins===Math.max(...eligible.map(p=>p.wins))),decider=m.deciders?.[i],sig=JSON.stringify([m.date,g,w,m.guests]);
  const winner=leaders.length===1?leaders[0].name:decider?.signature===sig&&leaders.some(p=>p.name===decider.name)?decider.name:null;
  if(!winner)throw Error('Decider für Gruppe '+(i+1)+' fehlt.');
  const players=g.map((name,j)=>{const k=statKey(name),guest=guests.has(k);if(!k||seen.has(k)||guest&&roster.has(k)||!guest&&!roster.has(k))throw Error('Teilnehmer nicht eindeutig: '+name);seen.add(k);const n=guest?name:roster.get(k).name;if(!guest)map.set(k,{games,wins:w[j],dayWins:Number(name===winner),points:w[j]+3*Number(name===winner)});return {name:n,wins:w[j],guest};});
  return {number:i+1,games,winner:roster.get(statKey(winner)).name,players};
 });
 const rows=season.rows.map(r=>{const d=map.get(statKey(r.name));return d?{...r,games:r.games+d.games,wins:r.wins+d.wins,dayWins:r.dayWins+d.dayWins,originalPoints:r.originalPoints+d.points}:{...r};});
 rows.sort((a,b)=>b.originalPoints-a.originalPoints||(b.games?b.wins/b.games:0)-(a.games?a.wins/a.games:0)||a.name.localeCompare(b.name));rows.forEach((r,i)=>{const p=rows[i-1];r.originalRank=p&&p.originalPoints===r.originalPoints&&(p.games?p.wins/p.games:0)===(r.games?r.wins/r.games:0)?p.originalRank:i+1;});
 const history=payload.history.map(d=>d.date===m.date?{...d,status:'played',groups,completedAt:now,...(officialMode?{mode:officialMode}:{})}:d);
 const next={...payload,history};
 if(!leagueLedger(history,rows))throw Error('Neue Ligawertung ist widersprüchlich.');
 const month=planMonthClosure({...season,rows,liveMatch:null},next,today,now);
 return {rows:month.status==='closed'?month.rows:rows,payload:month.status==='closed'?month.payload:next,month,delta:[...map].map(([k,d])=>[roster.get(k).name,{...d,monthWins:0}])};
}
