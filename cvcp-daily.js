// Daily research is a separate snapshot. Never mutate window.VCP or its trading history.
(() => {
  'use strict';
  const remote = 'https://raw.githubusercontent.com/dabairetui/compass-dashboard/main/data/cvcp-daily.json';
  const api='https://api.github.com/repos/dabairetui/compass-dashboard/contents/data/cvcp-daily.json?ref=main';
  const day = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
  const code = c => typeof c === 'string' && /^(sh|sz)\d{6}$/.test(c);
  const unique = a => Array.isArray(a) && a.every(code) && a.length === new Set(a).size;
  const num = x => Number.isFinite(x) ? x : null;
  const str = x => typeof x === 'string' ? x : '';
  function prepare(data,v) {
    const today=v?.state?.last_settled;
    if ((data?.formalCount!=null && data.formalCount!==v?.tiers?.list?.length) ||
        (v?.state?.watchlist_date && data?.weekly!==v.state.watchlist_date.slice(0,10)) ||
        !day(today) || v.initial_cash!==1000000 || v.tiers?.asof!==today || v.nav?.at(-1)?.date!==today ||
        data?.schema!==1 || data.asof!==today || !day(data.weekly) || data.weekly>today ||
        !Array.isArray(data.rows) || !unique(data.pending||[]) || !Array.isArray(data.exits||[])) return null;
    const c=data.coverage;
    if(!c || ![c.universe,c.quotes,c.evaluated,c.missing].every(x=>Number.isSafeInteger(x)&&x>=0) ||
       !c.universe || !c.quotes || !c.evaluated || c.quotes>c.universe || c.evaluated>c.universe ||
       c.missing>c.universe || data.rows.length>c.universe) return null;
    const dates=[...new Set(v.nav.map(x=>x.date).filter(d=>day(d)&&d<=today))].sort();
    const prev=dates.at(-2), history=Object.create(null);
    for (const d of dates.slice(-20)) {
      const a=data.history?.[d];
      if(a!==undefined && !unique(a))return null;
      if(a)history[d]=a;
    }
    const ids=history[today];
    if(!ids || data.rows.length!==ids.length || data.rows.some((r,i)=>!r || r.code!==ids[i] ||
       r.rank!==i+1 || ![1,2,3,4].includes(r.tier) || (r.date!=null && r.date!==today) ||
       (r.tier!==4 && !(num(r.close)>0))))return null;
    const original=new Map(v.tiers.list.map(x=>[x.code,x]));
    const names=Object.create(null);
    for(const [key,value] of Object.entries(data.names||{}))if(code(key)&&str(value))names[key]=value;
    const rows=data.rows.map(r=>{
      const x=original.get(r.code), same=x?.date===today && x.close===r.close;
      const k=Array.isArray(r.k)&&r.k.length&&r.k.length<=100 &&
        r.k.every(a=>Array.isArray(a)&&a.length>=6&&typeof a[0]==='string'&&a.slice(1,6).every(Number.isFinite))
        ? r.k : same?x.k:[];
      const compatible=same && x.tier===r.tier && (r.pivot==null||r.pivot===x.pivot) && (r.stop==null||r.stop===x.stop);
      const pivot=num(r.pivot)??(compatible?x.pivot:null), stop=num(r.stop)??(compatible?x.stop:null);
      const status=str(r.status)||(compatible?x.status:'')||'形态待核';
      const name=names[r.code]=str(r.name)||x?.name||names[r.code]||r.code.slice(2);
      const volr=num(r.volr)??(same?x.volr:null);
      const review=compatible?x.review:null;
      const verdict=review?.verdict||(r.tier===4&&r.close>0?'形态待评级':'')||['','临近突破','正在收缩','暂未成形','行情待核'][r.tier];
      const plan=[pivot?'枢轴 '+pivot:'',stop?'参考防守 '+stop:'',volr!=null?'量比 '+volr+' 倍':''].filter(Boolean).join(' · ');
      return {code:r.code,name,rank:r.rank,tier:r.tier,close:num(r.close),chg:num(r.chg)??(same?x.chg:null),
        ret26:num(r.ret26),dist:num(r.dist)??(compatible?x.dist:null),volr,status,k,verdict,
        pivot:pivot>0&&stop>0?pivot:null,stop:stop>0?stop:null,ind:x?.ind,ind_rank:x?.ind_rank,ind_n:x?.ind_n,
        strong:r.strong===true||!!(compatible&&x.strong),depth:compatible?x.depth:null,base_len:compatible?x.base_len:null,
        review:review?{...review,risk:'日榜仅供观察，交易以正式冻结计划为准。'+(review.risk||'')}:
          {verdict,head:status,shape:plan,risk:'日榜仅供观察，交易以正式冻结计划为准。'}};
    });
    const current=new Set(ids), previous=history[prev] && new Set(history[prev]);
    const pending=new Set(data.pending||[]);
    if([...pending].some(k=>current.has(k)))return null;
    const added=previous?ids.filter(k=>!previous.has(k)):[];
    const returns=added.filter(k=>Object.keys(history).some(d=>d<prev&&history[d].includes(k)));
    const removed=previous?[...previous].filter(k=>!current.has(k)&&!pending.has(k)):[];
    const exits=new Map();
    for(const x of data.exits||[]){
      if(!code(x?.code)||current.has(x.code)||pending.has(x.code)||!day(x.last)||!day(x.left)||
         x.last>=x.left||x.left>today||exits.get(x.code)?.left>x.left)continue;
      names[x.code]=str(x.name)||names[x.code]||x.code.slice(2);
      exits.set(x.code,{code:x.code,last:x.last,left:x.left,close:num(x.close),reason:str(x.reason)});
    }
    for(const key of removed)if(exits.get(key)?.left!==today)exits.set(key,{code:key,last:prev,left:today});
    return {today,formalThrough:day(data.formalThrough)?data.formalThrough:null,weekly:data.weekly,coverage:c,rows,names,history,pending:[...pending],
      comparable:!!previous,added,removed,returns,exits:[...exits.values()].sort((a,b)=>b.left.localeCompare(a.left))};
  }
  async function load(v,request=fetch) {
    for(const url of ['data/cvcp-daily.json',remote,api]){
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),3500);
      try{
        const headers=url===api?{Accept:'application/vnd.github.raw+json'}:{};
        const response=await request(url,{headers,cache:'no-store',credentials:'omit',signal:controller.signal});
        if(!response.ok)continue;
        const result=prepare(await response.json(),v);
        if(result)return result;
      }catch{}finally{clearTimeout(timer)}
    }
    return null;
  }
  if(typeof window!=='undefined')window.CvcpDaily={load};
  if(typeof module!=='undefined')module.exports={prepare,load};
})();
