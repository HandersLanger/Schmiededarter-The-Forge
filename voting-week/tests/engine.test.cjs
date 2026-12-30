'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const e=require('../functions/engine.cjs');
const init=(config=e.defaultConfig())=>e.makeCycle('2027-03-02',['h','n','s'],config);
test('existing 8 categories / 23 variants and approved Berlin schedule',()=>{
  const s=init(),d=s.dates;assert.equal(e.catalog.length,8);assert.equal(e.catalog.reduce((n,c)=>n+c.variants.length,0),23);
  assert.equal(new Date(d.categoryStart).toISOString(),'2027-02-21T23:00:00.000Z');
  assert.equal(new Date(d.categoryEnd).toISOString(),'2027-02-24T17:00:00.000Z');
  assert.equal(new Date(d.variantStart).toISOString(),'2027-02-25T23:00:00.000Z');
  assert.equal(new Date(d.variantTieEnd).toISOString(),'2027-03-01T17:00:00.000Z');
  assert.equal(new Date(e.berlinInstant('2027-08-31',18)).toISOString(),'2027-08-31T16:00:00.000Z');
  assert.throws(()=>e.schedule('2027-01-06'));
});
test('one vote per player, changes allowed, withdrawal, server deadlines',()=>{
  let s=init(),d=s.dates;
  assert.throws(()=>e.cast(s,'h','category','X01',d.categoryStart-1));
  s=e.cast(s,'h','category','X01',d.categoryStart);
  s=e.cast(s,'h','category','Gotcha',d.categoryStart+1);
  assert.equal(e.tally(s).reduce((n,x)=>n+x.count,0),1);
  s=e.cast(s,'h','category',null,d.categoryStart+2);
  assert.equal(e.tally(s).reduce((n,x)=>n+x.count,0),0);
  assert.throws(()=>e.cast(s,'guest','category','X01',d.categoryStart+3));
  assert.throws(()=>e.cast(s,'h','category','Invalid',d.categoryStart+3));
  assert.throws(()=>e.cast(s,'h','category','X01',d.categoryEnd));
  assert.throws(()=>e.configure(s,e.defaultConfig(),d.categoryStart));
});
test('two runoffs, persistent lot and one final decision',()=>{
  let s=init(),d=s.dates;
  s=e.cast(s,'h','category','X01',d.categoryStart);
  s=e.cast(s,'n','category','Gotcha',d.categoryStart);
  s=e.advance(s,d.categoryEnd);assert.equal(s.phase,'categoryTie');
  assert.throws(()=>e.cast(s,'h','categoryTie','Bermuda',d.categoryEnd));
  s=e.cast(s,'h','categoryTie','X01',d.categoryEnd);
  s=e.cast(s,'n','categoryTie','Gotcha',d.categoryEnd);
  s=e.advance(s,d.categoryTieEnd,()=>1);assert.equal(s.phase,'variantWaiting');
  const cat=s.category;assert.ok(['X01','Gotcha'].includes(cat));
  s=e.advance(s,d.variantStart);assert.equal(s.phase,'variant');
  const [a,b]=e.options(s);
  s=e.cast(s,'h','variant',a,d.variantStart);s=e.cast(s,'n','variant',b,d.variantStart);
  s=e.advance(s,d.variantEnd);assert.equal(s.phase,'variantTie');
  s=e.cast(s,'h','variantTie',a,d.variantEnd);s=e.cast(s,'n','variantTie',b,d.variantEnd);
  s=e.advance(s,d.variantTieEnd,()=>0);assert.equal(s.phase,'final');
  assert.deepEqual(e.advance(s,d.variantTieEnd+100000,()=>1),s);
  assert.equal(s.result.method,'lot');
  assert.equal(Object.hasOwn(e.view(s,'h'),'ballots'),false);
});
test('one variant skips phase 2; no votes require authorized manual selection',()=>{
  let s=init({Bermuda:['Standard'],Shanghai:['Standard']}),d=s.dates;
  s=e.cast(s,'h','category','Bermuda',d.categoryStart);s=e.advance(s,d.categoryEnd);
  assert.equal(s.phase,'final');assert.equal(s.variant,'Standard');
  s=init();s=e.advance(s,d.categoryEnd);assert.equal(s.phase,'categoryAdmin');
  assert.throws(()=>e.decide(s,'bogus',d.categoryEnd));
  s=e.decide(s,'Shanghai',d.categoryEnd);assert.equal(s.phase,'final');
  assert.equal(s.history.find(r=>r.phase==='categoryAdmin').method,'admin');
});
test('config freezes on start and validates existing catalogue',()=>{
  let s=init(),d=s.dates;
  assert.throws(()=>e.validateConfig({X01:['Nope']}));
  assert.throws(()=>e.validateConfig({}));
  s=e.configure(s,{X01:['301 Double Out']},d.categoryStart-1);
  s=e.advance(s,d.categoryStart);assert.equal(s.result.variant,'301 Double Out');
});

test('January launch has two consecutive rounds and immediate tie resolution',()=>{
 let s=e.makeCycle('2027-01-05',['h','n','s']),d=s.dates;
 assert.equal(new Date(d.categoryStart).toISOString(),'2026-12-29T23:00:00.000Z');
 assert.equal(new Date(d.categoryEnd).toISOString(),'2027-01-02T17:00:00.000Z');
 assert.equal(d.variantStart,d.categoryEnd);
 assert.equal(new Date(d.variantEnd).toISOString(),'2027-01-05T17:00:00.000Z');
 s=e.cast(s,'h','category','X01',d.categoryStart);s=e.cast(s,'n','category','Gotcha',d.categoryStart);
 s=e.advance(s,d.categoryEnd,()=>0);assert.equal(s.phase,'variant');
 assert.equal(s.history[1].method,'lot');
 const [a,b]=e.options(s);s=e.cast(s,'h','variant',a,d.variantStart);s=e.cast(s,'n','variant',b,d.variantStart);
 s=e.advance(s,d.variantEnd,()=>0);assert.equal(s.phase,'final');assert.equal(s.result.method,'lot');
 assert.deepEqual(e.advance(s,d.variantEnd+3600000,()=>1),s);
});
test('existing untouched launch can be adjusted preserving category votes, later phases protected',()=>{
 const s=e.makeCycle('2027-01-05',['h','n']),now=s.dates.categoryStart+10;
 const prior={...s,dates:{...s.dates,categoryEnd:s.dates.categoryEnd-86400000,tieMode:undefined},phase:'category',ballots:{...s.ballots,category:{h:'X01'}}};
 assert.ok(e.canRescheduleLaunch(prior,now));const next=e.rescheduleLaunch(prior,now);assert.equal(next.ballots.category.h,'X01');assert.equal(next.dates.tieMode,'lot');
 assert.throws(()=>e.rescheduleLaunch({...prior,phase:'variant',category:'X01'},now));
 assert.throws(()=>e.rescheduleLaunch({...prior,history:[{phase:'category',tally:[{name:'X01',count:1}]}]},now));
});
