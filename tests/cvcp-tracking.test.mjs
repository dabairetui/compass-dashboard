import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replay,readPayload,snapshot,loadReport} from '../cvcp-tracking.js';
const dates=['2026-12-18','2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25'];
const code='sh600000';
function fixture(){
 const tiers=[1,1,2,null,1,3];
 const days=Object.fromEntries(dates.map((d,i)=>[d,{at:d+'T17:00:00+08:00',
   rows:tiers[i]?[[code,tiers[i],200,196]]:[]}]));
 const series={[code]:dates.map((d,i)=>[d,100,98+2*i,109+i,97-i])};
 return {days,series};
}
test('Independent runs, delisting and return, no initial top fabricated',()=>{
 const {days,series}=fixture();
 const a=replay(dates,days,series,{}).events;
 const group=k=>a.filter(e=>e.group===k).map(e=>e.signal);
 assert.deepEqual(group('one'),[dates[0],dates[4]]);
 assert.deepEqual(group('first'),[dates[0]]);
 assert.deepEqual(group('offlist'),[dates[3]]);
 assert.deepEqual(group('return'),[dates[4]]);
 assert.deepEqual(group('top'),[dates[4]]);
 assert.deepEqual(group('pivot'),[dates[2]]);
 assert.equal(a.find(e=>e.group==='three').status,'pending');
});
test('Next session open, compounded daily, highs and lows include the first day',()=>{
 const {days,series}=fixture();
 const e=replay(dates,days,series,{}).events[0];
 assert.equal(e.start,dates[1]);assert.equal(e.open,100);
 assert.equal(e.days,5);assert.equal(e.status,'valid');
 assert.deepEqual(e.returns.map(n=>n===null?null:Math.round(n)),[0,4,8,null,null]);
 assert.equal(Math.round(e.high),14);assert.equal(Math.round(e.low),-8);
 assert.ok(Math.abs(e.daily-100*(1.08**.2-1))<1e-9);
});
test('Missing candles do not move the base, remove an event, or zero an incomplete window',()=>{
 const {days,series}=fixture();
 series[code].splice(3,1);
 const all=replay(dates,days,series,{}).events;
 assert.equal(all[0].status,'missing');assert.deepEqual(all[0].returns,[0,null,null,null,null]);
 assert.equal(all.find(e=>e.group==='two').open,undefined);
 delete days[dates[3]];
 const partial=replay(dates,days,series,{});
 assert.deepEqual(partial.gaps,[dates[3]]);
 assert.ok(!partial.events.some(e=>['offlist','return','top'].includes(e.group)));
 assert.ok(partial.events.find(e=>e.group==='one'&&e.signal===dates[4]).seen);
});
test('Late records, invalid snapshots and JavaScript expressions are excluded',()=>{
 const {days,series}=fixture();
 days[dates[0]].at=dates[1]+'T09:30:00+08:00';
 const e=replay(dates,days,series,{}).events[0];assert.equal(e.status,'late');assert.equal(e.open,undefined);
 assert.throws(()=>readPayload('window.VCP={}; doSomething()'));
 assert.throws(()=>snapshot({tiers:{asof:dates[1]}},dates[0]));
});
test('New immutable revision, adjusted history and an archive that failed to load',async t=>{
 const [a,b,c]=dates;
 const body=d=>({initial_cash:1e6,generated_at:d+' 16:30',state:{last_settled:d},
   tiers:{asof:d,list:[{code,rank:1,date:d,tier:d===b?2:1,close:11,k:[[b.slice(5),10,11,12,9,100],
    ...(d===c?[[c.slice(5),11,11,13,10,100]]:[])]}]}});
 const h={asof:c,changes:{[c]:{}},sourceCommits:{[b]:'a'.repeat(40)},ranks:{[c]:[code]}};
 const seed=()=>({days:{[a]:{at:a+'T21:00:00+08:00',rows:[[code,1]]}},series:{}});
 let ok=true;
 t.mock.method(globalThis,'fetch',async url=>url.startsWith('data/')?{ok:true,json:seed}:
   {ok,text:async()=>'window.VCP='+JSON.stringify(body(b))+';'});
 const report=await loadReport(body(c),h);
 assert.equal(report.events.find(e=>e.group==='two').open,11);
 assert.equal(report.events[0].open,10);
 ok=false;assert.deepEqual((await loadReport(body(c),h)).gaps,[b]);
});
test('Bundled public archive retains original tier counts and session order',()=>{
 const {days,series}=JSON.parse(readFileSync(new URL('../data/cvcp-replay.json',import.meta.url)));
 const report=replay(Object.keys(days).sort(),days,series,{});
 assert.equal(report.asof,'2026-12-25');assert.equal(Object.keys(days).length,25);
 const select=k=>report.events.filter(e=>e.group===k);
 assert.equal(select('first').length,210);
 assert.equal(select('offlist').length,126);
 assert.equal(select('return').length,38);
 assert.deepEqual(['one','two','three'].map(k=>new Set(select(k).map(e=>e.code)).size),[45,47,210]);
 assert.equal(select('breakout').length,2);
});
