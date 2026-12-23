import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {recapYear,berlinDay,daysUntil,recapRows,recapModel,recapCloseIssue,recapVisible,renderSeasonRecap,recapSame,recapReviewFingerprint,encodeRecapAward,decodeRecapAward} from './season-recap.js';
const rows=[
 {name:'Sheriff',originalRank:1,originalPoints:125,games:150,wins:100,dayWins:5,monthWins:2},
 {name:'Hansi',originalRank:2,originalPoints:105,games:140,wins:80,dayWins:4,monthWins:1},
 {name:'Flo',originalRank:3,originalPoints:100,games:100,wins:70,dayWins:4,monthWins:2},
 {name:'Rudi',originalRank:4,originalPoints:40,games:70,wins:30,dayWins:0,monthWins:0}
];
const history=[{date:'2026-12-22',status:'played',groups:[{winner:'Sheriff',games:10,players:[{name:'Sheriff',wins:6},{name:'Hansi',wins:4}]}]},{date:'2026-12-29',status:'seasonClosing'}];
const originalRows=structuredClone(rows);
const actualAward={label:'Dezember 2026',winners:['Sheriff'],wins:6,rate:'60.0%',points:'+5',days:[['2026-12-22',['Sheriff','Hansi']]],decider:[]};
// SDK-compatible validation: an array directly inside another array is invalid;
// maps within an array may themselves contain array-valued fields.
function assertFirestoreData(value,inArray=false){
 if(Array.isArray(value)){if(inArray)throw Error('Nested arrays are not supported');for(const child of value)assertFirestoreData(child,true);}
 else if(value&&typeof value==='object')for(const child of Object.values(value))assertFirestoreData(child,false);
 else if(value===undefined)throw Error('Undefined values are not supported');
}
assert.throws(()=>assertFirestoreData({decemberAward:actualAward}),/Nested arrays/);
assertFirestoreData({decemberAward:encodeRecapAward(actualAward)});
assert.deepEqual(decodeRecapAward(encodeRecapAward(actualAward)),actualAward);
assert.deepEqual(decodeRecapAward(actualAward),actualAward);
assert.deepEqual(encodeRecapAward(encodeRecapAward(actualAward)),encodeRecapAward(actualAward));

const model=recapModel(rows,'Toni');assert.equal(model.own.name,'Sheriff');assert.equal(model.champions[0].name,'Sheriff');assert.deepEqual(model.daily.map(r=>r.rank),[1,2,2]);assert.equal(model.monthly.filter(r=>r.rank===1).length,2);
assert.equal(recapModel(rows.map((r,i)=>i===1?{...r,originalRank:1}:r),'absent').champions.length,2);
assert.deepEqual(rows,originalRows);
assert.equal(daysUntil('2027-01-05','2026-12-31'),5);assert.equal(daysUntil('2027-02-31','2026-12-31'),null);assert.equal(berlinDay(new Date('2026-12-31T23:10:00Z')),'2027-01-01');
assert.equal(recapCloseIssue({rows},history,'2027-01-05','2026-12-22'),'');
assert.match(recapCloseIssue({rows,liveMatch:{status:'live'}},history,'2027-01-05','2026-12-22'),/laufenden Spieltag/);
assert.match(recapCloseIssue({rows},[...history,{date:'2026-12-15',status:'scheduled'}],'2027-01-05','2026-12-22'),/2026-12-15/);
assert.match(recapCloseIssue({rows},[{date:'2026-12-22',status:'played',groups:[{}]}],'2027-01-05','2026-12-22'),/Tagessieger/);
assert.match(recapCloseIssue({rows},history,'','2026-12-22'),/ersten Spieltag/);
assert.match(recapCloseIssue({rows:[...rows,{...rows[0],name:'Toni'}]},history,'2027-01-05','2026-12-22'),/doppelte/);
const record={closed:true,rows:recapRows(rows),nextMatchDate:'2027-01-05',closedAt:'2026-12-22T19:00:00Z'};
assert.equal(recapVisible({recap:record,selectedYear:'2026',activeYear:'2026',currentData:{rows},today:'2026-12-22'}),true);
assert.equal(recapVisible({recap:record,selectedYear:'2027',activeYear:'2027',currentData:{rows:[]},today:'2027-01-03'}),true);
assert.equal(recapVisible({recap:record,selectedYear:'2027',activeYear:'2027',today:'2027-01-05'}),false);
assert.equal(recapVisible({recap:record,selectedYear:'2027',activeYear:'2027',currentData:{rows:[{games:1}]},today:'2027-01-03'}),false);
assert.equal(recapVisible({recap:{...record,closed:false},selectedYear:'2026',activeYear:'2026',today:'2026-12-22'}),false);
assert.equal(recapVisible({recap:record,selectedYear:'2025',activeYear:'2026',today:'2026-12-22'}),false);
class FakeNode{
 constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.hidden=false;this.disabled=false;this.checked=false;this.value='';this.textContent='';this.className='';const classes=new Set();this.classList={toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k),remove:k=>classes.delete(k)}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 get childNodes(){return this.children}
 get options(){return this.children}
 addEventListener(name,fn){this[name]=fn}
}
const fakeDoc={createElement(tag){return new FakeNode(tag,this)},addEventListener(){},hidden:false};
const root=fakeDoc.createElement('section');let nav='';
renderSeasonRecap(root,{rows,ownName:'Toni',nextMatchDate:'2027-01-05',today:'2026-12-22',labelName:(n,name)=>n.textContent='Dartname: '+name,onTable:()=>nav='table',onArchive:()=>nav='archive'});
const walk=n=>[n,...n.children.flatMap(walk)];const all=walk(root);
assert.ok(all.some(n=>n.textContent==='THE CHAMPION'));assert.ok(all.some(n=>n.textContent==='Dartname: Sheriff'));assert.ok(all.some(n=>n.textContent==='#1'));assert.ok(all.some(n=>n.textContent==='14'));
all.find(n=>n.tagName==='button'&&walk(n).some(x=>x.textContent==='Abschlusstabelle')).onclick();assert.equal(nav,'table');
console.log('Recap model: official ranks, shared podium, named profiles, history validation, Berlin dates, offseason transition and rendering OK');

// Test the actual isolated admin/dashboard integration with fake Firestore.
// No network or real writes: this harness exercises only the new feature.
const html=readFileSync(process.argv[2]||(existsSync('index.html')?'index.html':'recap-index.html'),'utf8');
const start=html.indexOf('// SEASON RECAP: league season 2026'),end=html.indexOf('</script>',start);assert.ok(start>0&&end>start);
const section=html.slice(start,end);
const ids=new Map(),el=id=>{if(!ids.has(id))ids.set(id,fakeDoc.createElement('div'));return ids.get(id)};
el('seasonRecapAdmin').hidden=true;
const verifiedPayload={history,decemberClosure:{winner:'Sheriff',closedAt:'2026-12-22T19:00:00Z'}};
const dataMap=new Map([['seasons/2026',{rows:structuredClone(rows)}],['seasons/2026/history/import-2026-12-08',{payloadJson:JSON.stringify(verifiedPayload)}]]);
const snapshots=key=>({exists:()=>dataMap.has(key),data:()=>structuredClone(dataMap.get(key))});
let updates=0,confirmAnswer=false,archiveAction='';
const reverseKeys=v=>Array.isArray(v)?v.map(reverseKeys):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reverseKeys(x)])):v;
const ctx={auth:{currentUser:{uid:'admin'}},adminUid:'admin',recapYear,recapRows,recapSame,recapReviewFingerprint,encodeRecapAward,decodeRecapAward,recapCloseIssue:(data,h,date)=>recapCloseIssue(data,h,date,'2026-12-22'),recapVisible:opts=>recapVisible({...opts,today:'2026-12-22'}),renderSeasonRecap,recapDoc:null,recapCurrentData:{},recapCurrentYear:'',recapWatch:null,recapAdminData:null,recapAdminHistory:null,recapAdminPayload:null,recapAdminRequest:0,recapAdminBusy:false,season:'2026',activeSeason:()=> '2026',el,document:fakeDoc,console,db:{},doc:(_, ...parts)=>parts.join('/'),
 getDocFromServer:async key=>snapshots(key),runTransaction:async(_,fn)=>{const writes=[];const result=await fn({get:async key=>snapshots(key),update:(key,data)=>{assertFirestoreData(data);writes.push([key,data])}});for(const [key,data] of writes){dataMap.set(key,{...dataMap.get(key),...structuredClone(data)});updates++}return result},
 onAuthStateChanged:()=>{},onSnapshot:()=>()=>{},setInterval:()=>{},realPlayerDashboard:()=>{},accountName:()=> 'Hansi',forgeCanonical:n=>String(n).toLowerCase(),forgeLeagueLabel:(node,name)=>node.textContent=name,
 normalizeLeagueHistory:h=>h,decemberSyncIssue:'',berlinDay:()=> '2026-12-22',syncDecemberClosure:async()=>{},showDecemberAward:()=>{},forgeAdminSection:id=>{el(id).hidden=false},dashboardMonthAward:()=>actualAward,confirm:()=>confirmAnswer,archiveYear:()=>{archiveAction='table'},showArchiveDays:()=>{archiveAction='days'}};
el('navArchive').click=()=>{};
const api=new Function('ctx','with(ctx){'+section+'\nreturn {recapPaint,srAdminLoad,srAdminPaint};}')(ctx);
el('seasonRecapAdmin').hidden=false;
await api.srAdminLoad();
assert.equal(updates,0);assert.equal(el('srPublish').disabled,true);
el('srNextDate').value='2027-01-05';el('srReview').checked=true;api.srAdminPaint();
assert.equal(el('srPublish').disabled,false);
await el('srPublish').onclick();assert.equal(updates,0);
confirmAnswer=true;
// Same results, changed map key order and irrelevant payload metadata. The
// previous raw JSON comparison incorrectly rejected this official publication.
dataMap.set('seasons/2026',{rows:reverseKeys(rows)});
const reorderedPayload={...reverseKeys(verifiedPayload),beer:'unrelated update'};
const rawAfter=JSON.stringify(reorderedPayload,null,2);
dataMap.set('seasons/2026/history/import-2026-12-08',{payloadJson:rawAfter});
await el('srPublish').onclick();
assert.equal(updates,1);const published=dataMap.get('seasons/2026');assert.equal(published.seasonRecap.closed,true);assert.deepEqual(published.rows,originalRows);assert.deepEqual(published.seasonRecap.rows,recapRows(rows));assert.deepEqual(published.seasonRecap.decemberAward,encodeRecapAward(actualAward));assert.deepEqual(decodeRecapAward(published.seasonRecap.decemberAward),actualAward);
assert.equal(dataMap.get('seasons/2026/history/import-2026-12-08').payloadJson,rawAfter);
ctx.auth.currentUser={uid:'player'};ctx.recapCurrentYear='2026';ctx.recapCurrentData=published;assert.equal(api.recapPaint(),true);assert.equal(el('seasonRecap').hidden,false);assert.equal(el('dashboardView').classList.contains('forge-recap-active'),true);
ctx.auth.currentUser={uid:'admin'};await el('srReopen').onclick();assert.equal(updates,2);assert.equal(dataMap.get('seasons/2026').seasonRecap.closed,false);assert.deepEqual(dataMap.get('seasons/2026').rows,originalRows);
ctx.auth.currentUser={uid:'player'};ctx.recapCurrentData=dataMap.get('seasons/2026');assert.equal(api.recapPaint(),false);assert.equal(el('seasonRecap').hidden,true);
console.log('Recap integration: unpublished preview, explicit admin review and confirmation, snapshot-only publication, player dashboard switch and reopen OK');

// Real changes still require a fresh review, and are not overwritten.
ctx.auth.currentUser={uid:'admin'};
dataMap.set('seasons/2026',{rows:structuredClone(rows)});
await api.srAdminLoad();
el('srNextDate').value='2027-01-05';el('srReview').checked=true;api.srAdminPaint();
const changedRows=rows.map((r,i)=>i===0?{...r,originalPoints:r.originalPoints+1}:r);
dataMap.set('seasons/2026',{rows:changedRows});
await el('srPublish').onclick();assert.equal(updates,2);assert.equal(el('srReview').checked,false);assert.equal(dataMap.get('seasons/2026').seasonRecap,undefined);
assert.match(el('srAdminStatus').textContent,/tatsächlich geändert/);
// Reconfirming refreshed data permits publication.
el('srReview').checked=true;api.srAdminPaint();await el('srPublish').onclick();assert.equal(updates,3);
assert.equal(dataMap.get('seasons/2026').seasonRecap.rows[0].originalPoints,126);
// Automatic publication in parallel with a valid review can save the date,
// without replacing the snapshot or issuing another award.
dataMap.set('seasons/2026',{rows:structuredClone(rows)});
await api.srAdminLoad();el('srNextDate').value='2027-01-05';el('srReview').checked=true;api.srAdminPaint();
const auto={...record,nextMatchDate:null,decemberAward:encodeRecapAward(actualAward)};
dataMap.set('seasons/2026',{rows:reverseKeys(rows),seasonRecap:reverseKeys(auto)});
await el('srPublish').onclick();assert.equal(updates,4);assert.equal(dataMap.get('seasons/2026').seasonRecap.nextMatchDate,'2027-01-05');assert.equal(dataMap.get('seasons/2026').seasonRecap.closedAt,auto.closedAt);
assert.equal(recapReviewFingerprint(rows,verifiedPayload),recapReviewFingerprint(reverseKeys(rows),reorderedPayload));
const changedHistory={...verifiedPayload,history:history.map((e,i)=>i===0?{...e,groups:[{...e.groups[0],winner:'Hansi'}]}:e)};
assert.notEqual(recapReviewFingerprint(rows,verifiedPayload),recapReviewFingerprint(rows,changedHistory));
console.log('Recap review: map order, irrelevant changes, actual changes, refreshed review and concurrent automatic publication OK');

console.log('Firestore storage: nested award tuples rejected; encoded award survives manual publication and round-trip intact');
