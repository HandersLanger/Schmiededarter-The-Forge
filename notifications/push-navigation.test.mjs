import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {MessageChannel} from 'node:worker_threads';
const src=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const scope='https://handerslanger.github.io/Schmiededarter-The-Forge/';
function fixture(options={}){
 const listeners={},log=[];
 const make=(name,url,state)=>({url,focus:async()=>log.push(['focus',name]),navigate:async target=>log.push(['navigate',name,target]),postMessage:(data,ports)=>{if(data.type==='FORGE_PUSH_WINDOW_PROBE')ports[0].postMessage(state);else log.push(['route',name,data.route]);}});
 const clients=(options.windows||[]).map(([name,url,state])=>make(name,url,state));
 const self={registration:{scope},clients:{matchAll:async()=>clients,openWindow:async url=>{log.push(['open',url]);return options.failOpen?null:make('opened',url,null)}},addEventListener:(type,fn)=>listeners[type]=fn};
 vm.runInNewContext(src,{self,URL,MessageChannel,setTimeout,clearTimeout,console:{warn:()=>{}},importScripts:()=>{},firebase:{initializeApp(){},messaging:()=>({onBackgroundMessage(){}})}});
 async function click(notification){let promise;listeners.notificationclick({notification:{...notification,close:()=>log.push(['close'])},stopImmediatePropagation:()=>log.push(['stop']),waitUntil:p=>{promise=p}});await promise;return log;}
 return {click,log};
}
test('background FCM test focuses installed app, never ordinary browser or testcenter',async()=>{
 const x=fixture({windows:[['browser',scope,{standalone:false,app:'player'}],['iframe',scope+'voting-week/',{standalone:true,app:'player'}],['pwa',scope+'index.html',{standalone:true,app:'player'}]]});
 assert.deepEqual(await x.click({tag:'forge-test-123'}),[['stop'],['close'],['focus','pwa'],['route','pwa','test']]);
});
test('cold launch opens in PWA scope, ordinary browser tab not preferred',async()=>{
 const x=fixture({windows:[['browser',scope,{standalone:false,app:'player'}]]});
 assert.deepEqual(await x.click({tag:'forge-beer-abc'}),[['stop'],['close'],['open',scope+'?notifications=1&forgeRoute=beer'],['focus','opened']]);
});
test('admin test retains admin entry and prefers admin standalone window',async()=>{
 const x=fixture({windows:[['player',scope,{standalone:true,app:'player'}],['admin',scope+'?app=admin',{standalone:true,app:'admin'}]]});
 assert.deepEqual(await x.click({tag:'forge-test-123--admin'}),[['stop'],['close'],['focus','admin'],['route','admin','test']]);
 const y=fixture();assert.deepEqual(await y.click({tag:'forge-test-456--admin'}),[['stop'],['close'],['open',scope+'?app=admin&notifications=1&forgeRoute=test'],['focus','opened']]);
});
test('foreground legacy test still routes; unrelated notifications are untouched',async()=>{
 const x=fixture();await x.click({data:{forgeTest:true}});assert.equal(x.log[2][1],scope+'?notifications=1&forgeRoute=test');
 const y=fixture();assert.deepEqual(await y.click({tag:'other-app',data:{url:'https://example.com'}}),[]);
});
test('window open failure falls back to existing in-scope browser',async()=>{
 const x=fixture({failOpen:true,windows:[['browser',scope,{standalone:false,app:'player'}]]});
 assert.deepEqual(await x.click({tag:'forge-voting-2027-01'}),[['stop'],['close'],['open',scope+'?notifications=1&forgeRoute=voting'],['navigate','browser',scope+'?notifications=1&forgeRoute=voting'],['focus','browser']]);
});
test('future notification categories map only to fixed app paths',async()=>{
 for(const route of ['attendance','beer','voting','results','achievements']){const x=fixture();await x.click({tag:'forge-'+route+'-event'});assert.equal(x.log[2][1],scope+'?notifications=1&forgeRoute='+route)}
 const x=fixture();assert.deepEqual(await x.click({tag:'forge-https-evil.example',data:{forgeRoute:'https://evil.example'}}),[]);
});

const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const routeCode=page.slice(page.indexOf('// FORGE push routes:'),page.indexOf("if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>"));
function pageFixture({loggedIn=true,admin=false,unavailable=false}={}){
 const log=[],elements=new Map();let now=10000,timer;
 const el=id=>{if(!elements.has(id))elements.set(id,{hidden:unavailable&&['beerTile','realNextDay'].includes(id)||['beerPersonal','realNextBody'].includes(id),click:()=>log.push(['click',id]),scrollIntoView:()=>log.push(['scroll',id])});return elements.get(id)};
 const auth={currentUser:loggedIn?{uid:admin?'admin':'friend'}:null};
 const context=vm.createContext({el,auth,adminUid:'admin',season:'2027',activeSeason:()=> '2027',recapCurrentData:{beerPlanningReady:true},realDashHistory:unavailable?null:{},dashboardLatestAward:()=>({winners:['friend']}),forgeCommandHome:()=>log.push(['home']),forgeCommandPaint:()=>{},forgeNotifyOpen:()=>log.push(['inbox']),openRealVoting:()=>log.push(['voting']),openAwards:()=>log.push(['awards']),document:{querySelector:selector=>({click:()=>log.push(['selector',selector])})},requestAnimationFrame:fn=>fn(),Date:{now:()=>now},setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=null},URL,location:{href:scope},history:{state:null,replaceState(){}}});
 vm.runInContext(routeCode,context);
 return {auth,log,el,route:r=>context.forgeQueuePushRoute(r),flush:()=>context.forgeFlushPushRoute(),advance:ms=>{now+=ms;timer?.()}};
}
test('in-page click routes reach actual dashboard modules without casting or submitting',()=>{
 const expected={beer:[['click','beerExpand'],['scroll','beerTile']],attendance:[['click','realNextToggle'],['scroll','realNextDay']],voting:[['voting']],results:[['awards']],achievements:[['click','navTour'],['selector','[data-tour-open="2"]']],test:[['inbox']]};
 for(const [route,wanted] of Object.entries(expected)){const x=pageFixture();x.route(route);assert.deepEqual(x.log,[['home'],...wanted]);}
});
test('cold launch waits for auth, then routes',()=>{
 const x=pageFixture({loggedIn:false});x.route('voting');assert.deepEqual(x.log,[]);x.auth.currentUser={uid:'friend'};x.flush();assert.deepEqual(x.log,[['home'],['voting']]);
});
test('unavailable targets fall back to inbox after 8 seconds; unknown route is safe',()=>{
 const x=pageFixture({unavailable:true});x.route('attendance');assert.deepEqual(x.log,[['home']]);x.advance(8100);assert.deepEqual(x.log,[['home'],['inbox']]);
 const y=pageFixture();y.route('https://evil.example');assert.deepEqual(y.log,[['home'],['inbox']]);
});
