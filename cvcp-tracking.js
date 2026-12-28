// The index contains only public Cvcp ranks, shape levels and daily candles.
// The regular dashboard publisher adds its previous revision to sourceCommits.
const periods=[1,3,5,10,20];
const dateOK=d=>/^\d{4}-\d\d-\d\d$/.test(d);
const positive=x=>Number.isFinite(x)&&x>0;
const keyOK=c=>/^(sh|sz)\d{6}$/.test(c);
const stamp=s=>/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(s)?s.replace(' ','T')+'+08:00':s;
const validBar=q=>Array.isArray(q)&&dateOK(q[0])&&q.slice(1,5).length===4&&q.slice(1,5).every(positive)
  &&q[3]>=Math.max(q[1],q[2])&&q[4]<=Math.min(q[1],q[2]);

export function readPayload(text){
  const payload=/^\s*window\.VCP\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(text);
  if(!payload)throw Error('快照格式待核');
  return JSON.parse(payload[1]);
}
export function snapshot(v,day,at){
  const list=v?.tiers?.list, plan=v?.state?.plan;
  if(v?.initial_cash!==1000000||v?.state?.last_settled!==day||!dateOK(day)||v?.tiers?.asof!==day||!Array.isArray(list)||!list.length||
     list.some((x,i)=>!keyOK(x.code)||x.date!==day||x.rank!==i+1||![1,2,3,4].includes(x.tier))||
     new Set(list.map(r=>r.code)).size!==list.length)throw Error('榜单日期或名次不一致');
  const series={},rows=[];
  for(const r of list){
    const row=[r.code,r.tier];
    if(r.date===day&&positive(r.pivot)&&positive(r.close))row.push(r.pivot,r.close);
    rows.push(row);
    if(r.date!==day||!Array.isArray(r.k)||r.k.at(-1)?.[2]!==r.close||r.k.at(-1)?.[0]!==day.slice(5))continue;
    const bars=[];
    for(const [md,o,c,h,l,volume] of r.k){
      const d=(Number(day.slice(0,4))-(md>day.slice(5)?1:0))+'-'+md;
      const q=[d,o,c,h,l];
      if(positive(volume)&&validBar(q)&&d<=day&&(!bars.length||d>bars.at(-1)[0]))bars.push(q);
    }
    if(bars.at(-1)?.[0]===day)series[r.code]=bars;
  }
  const buys=plan?.made_on===day&&Array.isArray(plan.orders)?
    plan.orders.filter(x=>x.side==='买入'&&keyOK(x.code)).map(x=>x.code):[];
  return {rows,buys,at:at||stamp(v.generated_at),series};
}

// Keep each new chart on its own adjusted basis. Extend beyond the chart
// window only across a shared, verified close. Never join raw nominal bars.
function extend(prior,next){
  if(!prior?.length||next[0][0]<=prior[0][0])return next;
  const left=prior.findIndex(q=>q[0]===next[0][0]);
  if(left<0||!validBar(prior[left]))return next;
  const ratio=next[0][2]/prior[left][2];
  if(![1,3,4].every(i=>Math.abs(prior[left][i]*ratio-next[0][i])<=0.011))return next;
  return prior.slice(0,left).map(([d,...q])=>[d,...q.map(n=>n*ratio)]).concat(next);
}
const pct=(value,base)=>(value/base-1)*100;
export function replay(dates,days,series,names){
  const asof=dates.at(-1),gaps=dates.filter(d=>!days[d]),events=[];
  const books=dates.map(d=>days[d]?new Map(days[d].rows.map(([code,tier,pivot,close],i)=>
    [code,{tier,pivot,close,rank:i+1}])):null);
  const last=books.at(-1);
  if(!last)throw Error('本期榜单待核');
  const symbols=new Set(books.flatMap(book=>book?[...book.keys()]:[]));
  for(const code of symbols){
    const now=last.get(code);
    const candles=new Map((series[code]||[]).filter(validBar).map(q=>[q[0],q]));
    let first=true,anchor=null,crossed=false,prior;
    for(let i=0;i<dates.length;i++){
      const day=dates[i],frame=days[day],book=books[i];
      if(!book){prior=undefined;continue;}
      const on=book.get(code),adjacent=!!books[i-1];
      function add(group,seen=false){
        const e={group,code,name:names[code]||code,signal:day,seen,rank:on?.rank,tier:on?.tier,
          currentRank:now?.rank,currentTier:now?.tier,days:0,status:'pending',returns:periods.map(()=>null)};
        events.push(e);
        if(day===asof)return;
        e.status='missing';
        const start=dates[i+1],sent=Date.parse(frame.at);
        if(!Number.isFinite(sent)||sent<Date.parse(day+'T15:00:00+08:00')){e.status='unverified';return;}
        if(sent>=Date.parse(start+'T09:30:00+08:00')){e.status='late';return;}
        const open=candles.get(start)?.[1];
        if(!positive(open))return;
        e.open=open;e.start=start;
        let high=-Infinity,low=Infinity;
        for(let j=i+1;j<dates.length;j++){
          const q=candles.get(dates[j]);
          if(!q)break;
          e.days++;
          if(q[3]>high){high=q[3];e.peak=dates[j];}
          if(q[4]<low){low=q[4];e.trough=dates[j];}
          const n=periods.indexOf(e.days);
          if(n>=0)e.returns[n]=pct(q[2],open);
          if(dates[j]===asof)Object.assign(e,{status:'valid',gain:pct(q[2],open),
            daily:100*(Math.pow(q[2]/open,1/e.days)-1),high:pct(high,open),low:pct(low,open)});
        }
      }
      if(on){
        if(first)add('first',!adjacent);
        if(!prior){
          add('candidate',!adjacent);
          if(!first&&adjacent)add('return');
        }
        if(on.tier!==prior?.tier&&on.tier<=3)add(['','one','two','three'][on.tier],!adjacent||prior?.tier===4);
        if(on.rank===1&&adjacent&&prior?.rank!==1)add('top');
        first=false;
      }else if(prior)add('offlist');
      if(frame.buys?.includes(code)&&!days[dates[i-1]]?.buys?.includes(code))add('breakout');
      const close=candles.get(day)?.[2];
      if(!anchor&&positive(on?.pivot)&&positive(on.close)&&positive(close))anchor=on.pivot*close/on.close;
      if(!crossed&&anchor&&close>anchor*1.001){add('pivot');crossed=true;}
      prior=on;
    }
  }
  return {from:dates[0],asof,gaps,events};
}

async function readDay(day,sha){
  if(!/^[0-9a-f]{40}$/.test(sha))throw Error('来源待核');
  const url='https://raw.githubusercontent.com/dabairetui/compass-dashboard/'+sha+'/data/vcp.js';
  const result=await fetch(url,{cache:'force-cache',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!result.ok)throw Error('历史原件待核');
  return snapshot(readPayload(await result.text()),day);
}
export async function loadReport(v,history){
  const today=v.tiers.asof;
  if(history?.asof!==today||!history.changes?.[today]||v.state.last_settled!==today)throw Error('日期待核');
  const response=await fetch('data/cvcp-replay.json',{cache:'no-cache'});
  if(!response.ok)throw Error('历史档案未加载');
  const {days,series}=await response.json();
  const refs=history.sourceCommits||{},from=Object.keys(days).sort()[0];
  const dates=new Set([...Object.keys(days),...Object.keys(refs),...Object.keys(history.changes),...(history.missing||[]),...(v.nav||[]).map(x=>x.date)]
    .filter(d=>dateOK(d)&&d>=from&&d<=today));
  const fresh=snapshot(v,today);
  if(fresh.rows.map(r=>r[0]).join(',')!==history.ranks[today].join(','))throw Error('名单待核');
  const need=[...dates].sort().filter(d=>d<today&&refs[d]&&refs[d]!==days[d]?.sha);
  // Only download revisions not already sealed into the compact history.
  for(let i=0;i<need.length;i+=3){
    const batch=need.slice(i,i+3);
    const found=await Promise.allSettled(batch.map(d=>readDay(d,refs[d])));
    found.forEach((result,j)=>{
      const day=batch[j];
      if(result.status==='fulfilled')days[day]=result.value;
      else delete days[day];
    });
  }
  // Use the current publication if the archived same-day snapshot was superseded.
  const same=JSON.stringify(days[today]?.rows)===JSON.stringify(fresh.rows);
  days[today]={...fresh,at:same?days[today].at:fresh.at};
  for(const day of [...dates].sort()){
    for(const [code,bars] of Object.entries(days[day]?.series||{})){
      if(bars.at(-1)[0]<(series[code]?.at(-1)?.[0]||''))continue;
      series[code]=extend(series[code],bars);
      for(const [d] of bars)if(d>=from&&d<=today)dates.add(d);
    }
  }
  const names={...history.names};
  for(const r of v.tiers.list)names[r.code]=r.name;
  return replay([...dates].sort(),days,series,names);
}
