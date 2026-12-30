// Season rollover: deterministic planning; all persistent writes happen in guarded admin transactions.
export const DEFAULT_SEASON='2026',NEXT_SEASON='2027',FIRST_MATCH='2027-01-05',CONTROL_ID='control';
export const historyId=y=>y==='2025'?'archive-2025':y==='2026'?'import-2026-12-08':'calendar-'+y;
export const activeFrom=data=>['2026','2027'].includes(data?.activeSeason)?data.activeSeason:DEFAULT_SEASON;
export const canonical=name=>{const key=String(name??'').normalize('NFKC').trim().toLowerCase();return ({toni:'sheriff',brocki:'brocksen',tobi:'twobeers'}[key]||key)};
export function rosterOptions(rows,profiles){
 const list=new Map();
 for(const r of rows||[]){const key=canonical(r.name);if(key)list.set(key,{key,name:r.name,playerId:null,selected:true,former:true,archived:false});}
 for(const p of profiles||[]){const key=canonical(p.nickname);if(!key)continue;
  const old=list.get(key);if(old?.playerId&&old.playerId!==p.id)throw Error('Doppelte Spielerprofile: '+p.nickname);
  list.set(key,{key,name:p.nickname,playerId:p.id,selected:!!old?.former&&!p.archived,former:!!old?.former,archived:!!p.archived});}
 return [...list.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
}
export function archiveIssue(data,payload){
 if(!data?.seasonRecap?.closed)return 'Saison 2026 wurde noch nicht offiziell abgeschlossen.';
 if(data.liveMatch?.status==='live')return 'Ein Ligaspieltag 2026 ist noch aktiv.';
 if(!payload?.decemberClosure?.winner)return 'Der Dezemberbonus ist noch nicht bestätigt.';
 if(data.seasonRecap.nextMatchDate!==FIRST_MATCH)return 'Bitte den 05.01.2027 im Season Recap speichern.';
 const list=Array.isArray(data.rows)?data.rows:[],final=Array.isArray(data.seasonRecap.rows)?data.seasonRecap.rows:[];
 const signature=rows=>JSON.stringify(rows.map(r=>[canonical(r.name),Number(r.games),Number(r.wins),Number(r.dayWins),Number(r.monthWins),Number(r.originalPoints),Number(r.originalRank)]).sort((a,b)=>a[0].localeCompare(b[0])));
 if(!list.length||signature(list)!==signature(final))return 'Abschlusstabelle und aktuelle Tabelle stimmen nicht überein.';
 if(!Array.isArray(payload.history)||!payload.history.some(e=>e.date==='2026-12-22'&&['played','completed'].includes(e.status)))return 'Letzter regulärer Spieltag 22.12. fehlt.';
 if(payload.history.some(e=>e.date!=='2026-12-29'&&e.status==='scheduled'))return 'Offene reguläre Spieltage 2026 vorhanden.';
 return '';
}
export function schedule2027(){
 const days=[];for(let t=Date.parse(FIRST_MATCH+'T00:00:00Z');t<Date.parse('2028-01-01T00:00:00Z');t+=7*86400000){const d=new Date(t),month=d.getUTCMonth()+1;if(month===7||month===8)continue;days.push({date:d.toISOString().slice(0,10),status:'scheduled',groups:[]});}
 return days;
}
// A document without a roster, results or history can be an existing settings-only placeholder.
export function targetIssue(existing,existingHistory,existingDuties){
 if(existingHistory||existingDuties)return 'Saison 2027 enthält bereits Historien- oder Bierdienst-Einträge. Kein Überschreiben.';
 if(existing==null||existing===false)return '';
 if(typeof existing!=='object'||Array.isArray(existing))return 'Vorhandenes Saisondokument nicht als leer bestätigt.';
 if(existing.seasonSeedVersion||existing.seasonStatus||existing.liveMatch?.status==='live'||existing.seasonRecap?.closed)return 'Saison 2027 ist bereits vorbereitet, abgeschlossen oder aktiv.';
 for(const key of ['rows','roster','finalRows','leagueCorrections','history','results','matches','matchdays']){
  if(existing[key]!=null&&(!Array.isArray(existing[key])||existing[key].length))return 'Vorhandene Saisondaten in '+key+'. Kein Überschreiben.';
 }
 if(existing.firstMatchDate&&existing.firstMatchDate!==FIRST_MATCH)return 'Vorhandener erster Spieltag 2027 weicht vom 05.01.2027 ab.';
 return '';
}
export function plan2027({old,payload,profiles,selected,existing,existingHistory,existingDuties,now=new Date().toISOString()}){
 const issue=archiveIssue(old,payload);if(issue)throw Error(issue);
 const target=targetIssue(existing,existingHistory,existingDuties);if(target)throw Error(target);
 const options=rosterOptions(old.rows,profiles),keys=[...new Set(selected)];
 const roster=keys.map(k=>options.find(n=>n.key===k));
 if(!roster.length||roster.some(r=>!r||r.archived))throw Error('Bitte gültige aktive Spieler auswählen.');
 const rows=roster.map(r=>({name:r.name,games:0,wins:0,dayWins:0,monthWins:0,originalPoints:0,originalRank:1}));
 return {root:{season:'2027',seasonSeedVersion:1,seasonStatus:'prepared',preparedAt:now,firstMatchDate:FIRST_MATCH,gameMode:existing?.gameMode||'Voting Week läuft',gameModePeriod:existing?.gameModePeriod||'Januar / Februar',next:'05.01.2027',rows,roster:roster.map(r=>({name:r.name,playerId:r.playerId})),autodartsReady:false,beerPlanningReady:false},history:{schema:'forge-season-2027-v1',season:'2027',history:schedule2027(),confirmedGuestNames:[],calendarProvisional:true}};
}
export function activationIssue(control,old,payload,next,hist){
 const issue=archiveIssue(old,payload);if(issue)return issue;if(activeFrom(control)==='2027')return 'Saison 2027 ist bereits aktiv.';
 if(next?.seasonSeedVersion!==1||next.seasonStatus!=='prepared'||!Array.isArray(next.rows)||!next.rows.length||next.rows.some(r=>[r.games,r.wins,r.dayWins,r.monthWins].some(n=>n!==0)))return 'Die neue Saison ist nicht als leerer, bestätigter Kader vorbereitet.';
 if(!Array.isArray(hist?.history)||hist.history[0]?.date!==FIRST_MATCH||hist.history.some(e=>e.status!=='scheduled'||!String(e.date).startsWith('2027-')))return 'Spielkalender 2027 nicht vorbereitet.';
 if(next.liveMatch?.status==='live')return 'Ein anderer Spieltag ist bereits aktiv.';
 return '';
}
