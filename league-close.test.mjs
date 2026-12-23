import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recapSame,encodeRecapAward,decodeRecapAward} from './season-recap.js';
import {leagueMonthClosed,planDecemberClosure,planSeasonRecap,normalizeLeagueHistory,isLeagueDay} from './league-close.js';
const html=readFileSync('index.html','utf8');
const award=new Function('isLeagueDay',html.slice(html.indexOf('function dashboardMonthAward('),html.indexOf('function dashboardLatestAward('))+';return dashboardMonthAward')(isLeagueDay);
const rank=new Function(html.slice(html.indexOf('function forgeRankRows('),html.indexOf('async function forgeFinishDay('))+';return forgeRankRows')();
const group=(a,b)=>[{winner:a>b?'A':'B',games:a+b,players:[{name:'A',wins:a},{name:'B',wins:b}]}];
const history=[{date:'2026-11-24',status:'played',groups:group(2,1)},{date:'2026-12-15',status:'played',groups:group(1,3)},{date:'2026-12-22',status:'played',groups:group(1,4)},{date:'2026-12-29',status:'scheduled'}];
const rows=rank([{name:'A',games:12,wins:4,dayWins:1,monthWins:1,originalPoints:12},{name:'B',games:12,wins:8,dayWins:2,monthWins:0,originalPoints:14}]);
const data={rows},payload={history},now='2026-12-22T22:00:00Z';
const plan=(d=data,p=payload,t='2026-12-23')=>planDecemberClosure(d,p,award,rank,t,now);
assert.equal(leagueMonthClosed(history,'2026-12','2026-12-22'),true);
assert.equal(leagueMonthClosed(history,'2026-12','2026-12-21'),false);
assert.equal(leagueMonthClosed(history.map(e=>e.date==='2026-12-22'?{...e,status:'scheduled'}:e),'2026-12','2026-12-23'),false);
const p=plan();assert.equal(p.status,'closed');assert.equal(p.winner,'B');assert.equal(p.awarded,true);assert.equal(p.rows.find(r=>r.name==='B').originalPoints,19);assert.equal(p.rows.find(r=>r.name==='B').monthWins,1);assert.equal(p.recap,undefined);const recap=planSeasonRecap({rows:p.rows},p.payload,p.decemberAward,'2026-12-23',now).recap;assert.equal(recap.closed,true);assert.equal(recap.nextMatchDate,null);assert.equal(p.payload.history.at(-1).status,'seasonClosing');assert.equal(history.at(-1).status,'scheduled');
const again=plan({rows:p.rows,seasonRecap:recap},p.payload);assert.equal(again.awarded,false);assert.deepEqual(again.rows,p.rows);assert.deepEqual(again.payload,p.payload);assert.deepEqual(again.decemberAward,p.decemberAward);
const legacy=plan({rows:p.rows});assert.equal(legacy.status,'closed');assert.equal(legacy.awarded,false);assert.deepEqual(legacy.rows,p.rows);
assert.equal(plan({rows:rows.map(r=>({...r,monthWins:8}))}).status,'review');
assert.equal(plan({...data,liveMatch:{status:'live'}}).status,'pending');
assert.equal(plan(data,{history:history.map(e=>e.date==='2026-12-29'?{...e,status:'played',groups:group(3,1)}:e)}).status,'review');
const tied={history:[...history.slice(0,1),{date:'2026-12-22',status:'played',groups:group(2,2)},history.at(-1)]};
assert.equal(plan(data,tied).status,'decider');
const resolved={history:tied.history.map(e=>e.date==='2026-12-22'?{...e,manualMonthWinner:'B'}:e)};
assert.equal(plan(data,resolved).awarded,true);
const reopened=planSeasonRecap({rows:p.rows,seasonRecap:{...recap,closed:false}},p.payload,p.decemberAward,'2026-12-23',now);assert.equal(reopened.recap.closed,false);
assert.equal(plan(data,payload,'2026-12-21').status,'pending');
assert.equal(plan(data,{history:history.filter(e=>e.date!=='2026-12-22')}).status,'pending');
assert.equal(plan(data,{history:[...history,{date:'2026-12-08',status:'scheduled'}]}).status,'pending');
assert.equal(normalizeLeagueHistory(history).at(-1).status,'seasonClosing');
assert.ok(html.includes('if(date===FINAL_DAY)await syncDecemberClosure()'));
assert.ok(html.includes('onAuthStateChanged(auth,u=>{if(u?.uid===adminUid)void syncDecemberClosure()})'));
console.log('December: final league day, tournament exclusion, retroactive/repeated closure, legacy bonus, historical mismatch, live match, decider and manual reopening OK');

// An unrelated, incomplete historic group blocks only the season review, not the month.
const historicalIssue={history:history.map(e=>e.date==='2026-11-24'?{...e,groups:[{...group(2,1)[0],winner:null}]}:e)};
const separate=plan(data,historicalIssue);assert.equal(separate.status,'closed');assert.equal(separate.awarded,true);
assert.match(planSeasonRecap({rows:separate.rows},separate.payload,separate.decemberAward,'2026-12-23',now).issue,/Tagessieger/);
// Imported title counts are known before December. Old corrections/ties are not
// recomputed against the full season; already-booked December is still detected.
const pastMonths=['01','02','03','04','05','06','09','10','11'];
const importRows=rank([{name:'A',games:20,wins:10,dayWins:2,monthWins:9,originalPoints:61},{name:'B',games:20,wins:10,dayWins:2,monthWins:0,originalPoints:16}]);
const imported={schema:'forge-season-2026-v1',asOf:'2026-12-08',rows:importRows,history:[...pastMonths.map(m=>({date:'2026-'+m+'-01',status:'played',groups:group(2,2)})),...history.slice(1)]};
const importedPlan=plan({rows:importRows},imported);assert.equal(importedPlan.status,'closed');assert.equal(importedPlan.awarded,true);
assert.equal(plan({rows:importedPlan.rows},imported).awarded,false);
assert.equal(plan({rows:importRows.map(r=>r.name==='A'?{...r,monthWins:8}:r)},imported).status,'review');
// Exercise the actual transaction orchestration and simulate permissions rejecting recap.
const source=html.slice(html.indexOf('let decemberSync=null'),html.indexOf('onAuthStateChanged(auth,u=>{if(u?.uid===adminUid)void syncDecemberClosure()})'));
const ref='seasons/2026',href='seasons/2026/history/import-2026-12-08';
const docs=new Map([[ref,{rows:structuredClone(rows)}],[href,{payloadJson:JSON.stringify(payload)}]]);
let attempts=0,commits=0,denyRecap=true,recapWrites=0;
function assertFirestoreData(value,inArray=false){
 if(Array.isArray(value)){if(inArray)throw Error('Nested arrays are not supported');for(const child of value)assertFirestoreData(child,true);}
 else if(value&&typeof value==='object')for(const child of Object.values(value))assertFirestoreData(child,false);
 else if(value===undefined)throw Error('Undefined values are not supported');
}

const ctx={auth:{currentUser:{uid:'admin'}},adminUid:'admin',berlinDay:()=> '2026-12-23',FINAL_DAY:'2026-12-22',DECEMBER:'2026-12',db:{},doc:(_, ...parts)=>parts.join('/'),dashboardMonthAward:award,forgeRankRows:rank,planDecemberClosure:(d,p,a,r)=>planDecemberClosure(d,p,a,r,'2026-12-23',now),planSeasonRecap:(d,p,a)=>planSeasonRecap(d,p,a,'2026-12-23',now),isLeagueDay,recapSame,console:{warn(){}},runTransaction:async(_,fn)=>{attempts++;const writes=[];const result=await fn({get:async k=>({exists:()=>docs.has(k),data:()=>structuredClone(docs.get(k))}),update:(k,v)=>{assertFirestoreData(v);if(v.seasonRecap)recapWrites++;writes.push([k,v])}});if(denyRecap&&writes.some(([,v])=>v.seasonRecap))throw Error('recap denied');for(const [k,v] of writes){docs.set(k,{...docs.get(k),...v});commits++;}return result}};
const sync=new Function('ctx','with(ctx){'+source+';return syncDecemberClosure}')(ctx);
assert.equal((await sync()).status,'closed');assert.equal(commits,2);assert.equal(attempts,2);assert.equal(docs.get(ref).rows.find(r=>r.name==='B').originalPoints,19);assert.equal(JSON.parse(docs.get(href).payloadJson).decemberClosure.winner,'B');assert.equal(docs.get(ref).seasonRecap,undefined);
assert.equal((await sync()).awarded,false);assert.equal(commits,2);assert.equal(recapWrites,2);
denyRecap=false;
assert.equal((await sync()).awarded,false);assert.equal(commits,3);
const savedRecap=docs.get(ref).seasonRecap;assert.equal(savedRecap.closed,true);
assertFirestoreData(savedRecap);assert.deepEqual(decodeRecapAward(savedRecap.decemberAward),p.decemberAward);
assert.equal(docs.get(ref).rows.find(r=>r.name==='B').originalPoints,19);
assert.equal((await sync()).awarded,false);assert.equal(commits,3);

assert.ok(html.includes("dashboardAction('realMonthTile',()=>{if(award)openAwards(true,award)});showDecemberAwardFromHistory()"));
console.log('Independent month commit: import snapshot, historical issue, blocked recap and once-only bonus OK');
const popupSource=html.slice(html.indexOf('function showDecemberAward(record)'),html.indexOf('const retryMonthAward='));
const seen=new Map(),dialog={open:false},dashboard={hidden:false},intro={hidden:true};let opened=0;
const popupCtx={auth:{currentUser:{uid:'player'}},adminUid:'admin',season:'2026',activeSeason:()=> '2026',psRead:()=>({monthly:true}),document:{hidden:false,querySelector:()=>dialog.open?dialog:null},el:id=>id==='dashboardView'?dashboard:id==='forgeIntro'?intro:dialog,localStorage:{getItem:k=>seen.get(k),setItem:(k,v)=>seen.set(k,v)},openAwards:(replay,actual)=>{assert.equal(actual.winners[0],'B');assert.equal(actual.points,'+5');assert.deepEqual(actual.days,p.decemberAward.days);dialog.open=true;opened++;},realAwardSeenKey:'',realDashPayload:JSON.parse(docs.get(href).payloadJson),dashboardMonthAward:award,isLeagueDay,decodeRecapAward,DECEMBER:'2026-12'};
const show=new Function('ctx','with(ctx){'+popupSource+';return {show:showDecemberAwardFromHistory,fromRecap:showDecemberAward}}')(popupCtx);
show.show();assert.equal(opened,1);show.show();assert.equal(opened,1);
// Same key as the production dismiss handler; reopening dashboard doesn't replay.
seen.set(popupCtx.realAwardSeenKey,'1');dialog.open=false;show.show();assert.equal(opened,1);
popupCtx.auth.currentUser={uid:'another-player'};show.fromRecap(savedRecap);assert.equal(opened,2);
console.log('Real monthly popup works without a published season recap; once per player/device after dismissal');
