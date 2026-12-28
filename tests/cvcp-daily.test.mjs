import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import daily from '../cvcp-daily.js';
const thu='2026-12-24',fri='2026-12-25',mon='2026-12-28';
const codes=['sh601107','sh601728','sz002086','sh601857','sh600377'];
const [a,b,c,d,e]=codes;
const v={initial_cash:1000000,tiers:{asof:mon,list:[{code:a,date:mon,tier:1,rank:4,close:7,
  name:'四川成渝',k:[['12-28',7,7,7.1,6.8,55]],pivot:6.9,stop:6.4,review:{verdict:'未放量'}}]},
  state:{last_settled:mon,plan:{orders:[]}},nav:[thu,fri,mon].map(date=>({date}))};
const fixture=()=>({schema:1,asof:mon,weekly:fri,
  coverage:{universe:4606,quotes:4605,evaluated:3235,missing:1},
  rows:[{code:a,tier:1,rank:1,close:7},{code:b,tier:2,rank:2,name:'电信',close:5},
    {code:c,tier:3,rank:3,close:2}],
  history:{[thu]:[c],[fri]:[a,d,e],[mon]:[a,b,c]},pending:[d],
  exits:[{code:e,last:fri,left:mon,reason:'趋势转弱',close:8}]});
test('Friday to Monday: only genuine exits, additions include returns, pending kept apart',()=>{
  const x=fixture(),before=JSON.stringify([x,v]),r=daily.prepare(x,v);
  assert.deepEqual(r.added,[b,c]);assert.deepEqual(r.returns,[c]);assert.deepEqual(r.removed,[e]);
  assert.deepEqual(r.exits.map(i=>i.code),[e]);assert.deepEqual(r.pending,[d]);
  assert.equal(r.rows[0].rank,1);assert.equal(r.rows[0].k[0][2],7);assert.equal(r.rows[0].verdict,'未放量');
  assert.equal(JSON.stringify([x,v]),before);
});
test('Missing previous session never rolls back to an older list',()=>{
  const x=fixture();delete x.history[fri];
  const r=daily.prepare(x,v);assert(!r.comparable);assert.deepEqual(r.added,[]);assert.deepEqual(r.removed,[]);
});
test('Do not relabel a stale, mismatched, incomplete or malformed export',()=>{
  for(const change of [x=>x.asof=fri,x=>x.rows[0].rank=4,x=>x.history[mon].reverse(),
    x=>x.rows[1].tier='2',x=>x.rows[1].code='bad',x=>x.coverage.evaluated=0,
    x=>x.rows[1].close='<img>',x=>x.history[mon][1]=a,x=>x.pending=[a],x=>x.formalCount=50]){
    const x=fixture();change(x);assert.equal(daily.prepare(x,v),null);
  }
  assert.equal(daily.prepare(fixture(),{...v,initial_cash:100000}),null);
});
test('Unexpected properties never flow to chart or numeric HTML interpolations',()=>{
  const x=fixture();
  Object.assign(x.rows[2],{chg:'<img>',ret26:'<img>',ind_rank:'<img>',review:{buy:'bad'},
    k:[['12-28',1,2,'<img>',1,12]],base_len:'<img>'});
  const row=daily.prepare(x,v).rows[2];
  assert.equal(row.chg,null);assert.equal(row.ret26,null);assert(!row.ind_rank);assert(!row.review.buy);
  assert.deepEqual(row.k,[]);assert(!row.base_len);
});
test('Use same-origin first and reject any stale remote snapshot',async()=>{
  const urls=[];
  const request=async url=>({ok:true,json:()=>{urls.push(url);return url.includes('api.github.com')?fixture():{...fixture(),asof:fri}}});
  const result=await daily.load(v,request);
  assert.equal(result.today,mon);assert.equal(urls[0],'data/cvcp-daily.json');
  assert.match(urls[1],/raw.githubusercontent.com.*main/);assert.match(urls[2],/api.github.com.*ref=main/);
  const viaApi=await daily.load(v,async(url,options)=>{
    if(!url.startsWith('https://api.github.com')||options.headers.Accept!=='application/vnd.github.raw+json')return {ok:false};
    return {ok:true,json:fixture};
  });
  assert.equal(viaApi.today,mon);
  assert.equal(await daily.load(v,async()=>({ok:false})),null);
  let count=0;
  await daily.load(v,async()=>({ok:true,json:()=>{count++;return fixture()}}));assert.equal(count,1);
});
test('Main daily list preserves original rank panel and script order',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1]);
  assert(html.indexOf('src="cvcp-focus.js')<html.indexOf('src="cvcp-daily.js'));
  assert(html.indexOf('src="cvcp-daily.js')<html.indexOf('src="cvcp-rank.js'));
  assert.equal([...html.matchAll(/<ol class="rank">/g)].length,1);
});
