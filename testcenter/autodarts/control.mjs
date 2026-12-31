// Dev.1 local configuration only. No Firebase, API keys, or network access.
export const STORAGE_KEY='forge-testcenter-autodarts-dev1-v1';
export const VERSION='2.0.0.0-dev.1';
const MAX=100, MAX_LOG=80;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const norm=s=>typeof s==='string'?s.normalize('NFKC').trim():'';
const label=s=>norm(s).toLocaleLowerCase('de');
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s);
const field=(v,max,required=false)=>{if(typeof v!=='string')throw Error('Ungültiger Text.');const n=norm(v);if(n.length>max||required&&!n||/[\u0000-\u001f\u007f]/.test(n))throw Error('Bitte gültigen Text eingeben.');return n;};
const external=v=>{const n=field(v,128);if(n&&!/^[A-Za-z0-9_.:@-]+$/.test(n))throw Error('Externe ID: nur Buchstaben, Zahlen und . _ : @ - verwenden. Keine Zugangsdaten oder URLs.');return n;};
const same=(a,b)=>a===b;
export const empty=()=>({schema:1,environment:'local-test',boards:[],players:[],log:[]});
function unique(rows,which,value,id,display,normalize=same){if(value&&rows.some(r=>r.id!==id&&normalize(r[which],value)))throw Error(display+' ist bereits vergeben.');}
function makeBoard(v){if(!plain(v)||!validId(v.id)||typeof v.enabled!=='boolean')throw Error('Ungültiges Board.');return {id:v.id,name:field(v.name,50,true),externalId:external(v.externalId),enabled:v.enabled};}
function makePlayer(v){if(!plain(v)||!validId(v.id))throw Error('Ungültiger Spieler.');return {id:v.id,name:field(v.name,60,true),externalId:external(v.externalId),alias:field(v.alias,60)};}
function entries(rows,make){if(!Array.isArray(rows)||rows.length>MAX)throw Error('Zu viele oder ungültige Einträge.');const list=[];for(const raw of rows){const r=make(raw);unique(list,'id',r.id,'','Interne ID');unique(list,'name',r.name,'','Name',(a,b)=>label(a)===label(b));unique(list,'externalId',r.externalId,'','Externe ID');list.push(r);}return list;}
export function readConfig(raw){
 if(!plain(raw)||raw.schema!==1||raw.environment!=='local-test')throw Error('Nur lokale THE FORGE Testcenter-Sicherungen (Schema 1) werden unterstützt.');
 const boards=entries(raw.boards,makeBoard),players=entries(raw.players,makePlayer);
 if(!Array.isArray(raw.log)||raw.log.length>MAX_LOG)throw Error('Ungültiges Protokoll.');
 const log=raw.log.map(e=>{if(!plain(e)||!Number.isSafeInteger(e.at)||e.at<0||e.at>8640000000000000)throw Error('Ungültiger Protokollzeitpunkt.');return {at:e.at,text:field(e.text,160,true)};});
 return {schema:1,environment:'local-test',boards,players,log};
}
export function event(state,text,at=Date.now()){return {...state,log:[{at,text:field(text,160,true)},...state.log].slice(0,MAX_LOG)};}
export function saveEntry(state,type,raw,at=Date.now()){
 if(!['boards','players'].includes(type))throw Error('Ungültiger Bereich.');
 const entry=(type==='boards'?makeBoard:makePlayer)(raw),rows=state[type],old=rows.find(r=>r.id===entry.id);
 if(!old&&rows.length>=MAX)throw Error('Maximal '+MAX+' Einträge möglich.');
 unique(rows,'name',entry.name,entry.id,'Name',(a,b)=>label(a)===label(b));unique(rows,'externalId',entry.externalId,entry.id,'Externe ID');
 const updated=old?rows.map(r=>r.id===entry.id?entry:r):[...rows,entry];
 return event({...state,[type]:updated},(type==='boards'?'Board':'Spieler')+' '+(old?'bearbeitet: ':'angelegt: ')+entry.name,at);
}
export function removeEntry(state,type,id,at=Date.now()){
 if(!['boards','players'].includes(type))throw Error('Ungültiger Bereich.');
 const old=state[type].find(r=>r.id===id);if(!old)throw Error('Eintrag nicht mehr vorhanden.');
 return event({...state,[type]:state[type].filter(r=>r.id!==id)},(type==='boards'?'Board':'Spieler')+' entfernt: '+old.name,at);
}
export function summary(state){
 return {boards:state.boards.length,enabled:state.boards.filter(b=>b.enabled).length,boardIds:state.boards.filter(b=>b.externalId).length,players:state.players.length,mapped:state.players.filter(p=>p.externalId).length,unmapped:state.players.filter(p=>!p.externalId).length};
}
export function demo(at=Date.now()){
 let s=empty();
 s=saveEntry(s,'boards',{id:'demo-board',name:'Testboard 1',externalId:'demo-board-001',enabled:true},at);
 s=saveEntry(s,'players',{id:'demo-a',name:'Testspieler A',alias:'Demo A',externalId:'demo-player-a'},at);
 s=saveEntry(s,'players',{id:'demo-b',name:'Testspieler B',alias:'Demo B',externalId:''},at);
 return event(s,'Fiktive Beispieldaten geladen; keine echte Verbindung.',at);
}
