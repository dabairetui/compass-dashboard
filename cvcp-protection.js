/* Read-only Cvcp forward observation. No plan, account or rank mutations. */
(() => {
  'use strict';
  const date = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d);
  const code = k => typeof k==='string' && /^\d{6}$/.test(k);
  const count = n => Number.isSafeInteger(n) && n>=0;
  const validNumber = n => n===null || Number.isFinite(n);
  const pct = n => Number.isFinite(n) ? (n>0?'+':'')+(100*n).toFixed(2)+'%' : '—';
  const rate = n => Number.isFinite(n) ? (100*n).toFixed(2)+'%' : '—';
  const md = d => d.slice(5).replace('-','/');
  const finished = r => ['跳过','已模拟卖出','期满'].includes(r.phase);
  const warning = r => !finished(r) && (r.warning || r.phase==='待模拟卖出');
  function check(d) {
    const s=d?.summary;
    return d?.schema===1 && d.system==='C' && date(d.asof) && d.started==='2026-12-31' &&
      d.started<=d.asof && date(d.next) && d.next>d.asof && count(d.boardCount) &&
      s && [s.total,s.closed,s.baseLoss,s.newLoss,s.hit20,s.kept20].every(count) &&
      s.total>=s.closed && s.closed>=Math.max(s.baseLoss,s.newLoss) && s.hit20>=s.kept20 &&
      [s.baseAvg,s.newAvg].every(validNumber) && Array.isArray(d.rows) &&
      d.rows.every(r=>code(r?.code) && typeof r.name==='string' && typeof r.phase==='string' &&
        typeof r.detail==='string' && [r.hot,r.fast,r.warning].every(x=>typeof x==='boolean') &&
        date(r.date) && r.date>=d.started && r.date<=d.asof && count(r.rank) &&
        [r.gain,r.base,r.atr,r.turn,r.volume].every(validNumber) &&
        [r.entryDay,r.touch,r.trigger,r.sold].every(x=>x===null || date(x))) &&
      Array.isArray(d.events) && d.events.length<=80 && d.events.every(e=>date(e?.day) && code(e.code) &&
        typeof e.name==='string' && typeof e.action==='string' && typeof e.detail==='string' && validNumber(e.price));
  }
  function view(d, daily) {
    if (!check(d)) return null;
    const ok=daily && daily.today===d.asof && Array.isArray(daily.rows) && daily.rows.length===d.boardCount &&
      d.rows.every(r=>r.date!==d.asof || daily.rows[r.rank-1]?.code?.slice(-6)===r.code);
    const active=r=>!finished(r) && r.phase!=='待核';
    const weight=r=>r.phase==='待模拟卖出'?0:warning(r)?1:r.phase==='过热待确认'?2:r.date===d.asof?3:active(r)&&r.fast?4:finished(r)?6:5;
    return {ok:!!ok, rows:[...d.rows].sort((a,b)=>weight(a)-weight(b)||b.date.localeCompare(a.date)||a.rank-b.rank),
      fresh:d.rows.filter(r=>r.date===d.asof), warnings:d.rows.filter(warning),
      waits:d.rows.filter(r=>r.phase==='过热待确认'), fast:d.rows.filter(r=>active(r)&&r.fast),
      selling:d.rows.filter(r=>r.phase==='待模拟卖出')};
  }
  if (typeof module!=='undefined') module.exports={view,check,pct};
  if (typeof document==='undefined') return;
  const root=document.getElementById('vcp'), board=root?.querySelector('.rank')?.closest('section');
  if (!board || document.getElementById('cvcp-protection')) return;
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    return el;
  };
  const line=(text,cls)=>node('p',cls,text);
  const pair=(l,r,cls)=>{
    const x=node('div','cp-pair');
    x.append(node('b','',l),node(cls?'b':'span',cls,r));
    return x;
  };
  const fold=title=>{
    const el=node('details');
    el.append(node('summary','',title));
    return el;
  };
  const card=node('section','card cf-panel'), head=node('div','head');
  card.id='cvcp-protection';
  card.setAttribute('aria-labelledby','cp-title');
  const title=node('h2','','冲高预警与模拟保护');
  title.id='cp-title';
  const stamp=node('span','muted small','前瞻对照');
  head.append(title,stamp);
  card.append(head,line('正在核对每日观察榜与前瞻记录…'));
  board.before(card);
  let daily=null, data=null;
  const label=(name,list)=>{
    const first=list.slice(0,3).map(x=>x.name).join('、');
    return name+'　'+first+(list.length>3?' 等 '+list.length+' 只':'');
  };
  function stock(r) {
    const li=node('li');
    li.append(pair(r.name+' · '+r.code,r.phase,warning(r)?'cp-flag':'cp-main'));
    const vol=Number.isFinite(r.volume)?r.volume.toFixed(2)+' 倍':'—';
    li.append(line(md(r.date)+' 入榜第 '+r.rank+' 名 · 前振幅 '+rate(r.atr)+' · 换手 '+rate(r.turn)+' · 量比 '+vol));
    const flags=[r.hot?'进榜过热':'',r.fast?'快速冲高':'',r.warning?'保护预警':''].filter(Boolean);
    if(flags.length)li.append(line(flags.join(' · '),'cp-flag'));
    if(r.detail)li.append(line(r.detail));
    const dates=[[r.entryDay,'起算'],[r.touch,'首触'],[r.trigger,'触发'],[r.sold,'模拟卖出']]
      .filter(([d])=>d).map(([d,t])=>md(d)+' '+t);
    if(dates.length)li.append(line(dates.join(' · ')));
    if(r.base!==null || r.gain!==null)li.append(line('原持有 '+pct(r.base)+'　模拟保护 '+pct(r.gain),'cp-main'));
    return li;
  }
  function draw() {
    if (!data) return;
    const d=data, v=view(d,daily), s=d.summary;
    if (!v) return;
    const block=node('div','cp-brief');
    stamp.textContent=d.asof+' · 仅模拟';
    if(v.ok){
      const stats=node('div','cp-stats');
      for(const [name,items] of [['新进',v.fresh],['等确认',v.waits],['快速冲高',v.fast],['保护预警',v.warnings]]){
        const cell=node('div');
        cell.append(node('b',items.length?(name==='新进'?'cp-main':'cp-flag'):'',items.length),node('small','',name));
        stats.append(cell);
      }
      block.append(stats);
      if(v.selling.length)block.append(line(label('待次开模拟卖出',v.selling),'cp-flag'));
      const armed=v.warnings.filter(r=>r.phase!=='待模拟卖出');
      if(armed.length)block.append(line(label('保护预警',armed),'cp-flag'));
      if(v.fast.length)block.append(line(label('快速冲高',v.fast)));
      if(v.waits.length)block.append(line(label('过热待确认',v.waits),'cp-flag'));
      if(v.fresh.length)block.append(line(label('新进观察',v.fresh),'cp-main'));
      if(!v.warnings.length)block.append(line('当前没有保护预警。'));
      block.append(line('下个交易日 '+d.next+' · 从 '+d.started+' 开始只跟踪新进股，原计划不变。'));
    } else {
      const reason=!daily?'每日观察榜尚未核验':daily.today>d.asof?'前瞻记录滞后于日榜 '+daily.today:
        daily.today<d.asof?'日榜 '+daily.today+' 滞后于前瞻记录':'每日观察榜名单待核对';
      block.append(line(reason+'。下方仅展示截至 '+d.asof+' 的记录，不作当前预警。','cp-flag'));
    }
    const compare=node('div','cp-compare');
    compare.append(pair('20 日净收益对照',s.closed+' / '+s.total+' 只已满期'));
    if(s.closed){
      compare.append(line('原持有 '+pct(s.baseAvg)+'　模拟保护 '+pct(s.newAvg)+'　差 '+(Number.isFinite(s.newAvg)&&Number.isFinite(s.baseAvg)?((s.newAvg-s.baseAvg)*100).toFixed(2)+' 个百分点':'—')),
        line('亏损 '+s.baseLoss+' → '+s.newLoss+' 只 · 仍在场涨到 20% 的有 '+s.kept20+' / '+s.hit20+' 只'));
    } else compare.append(line('暂无满 20 个交易日的样本，未到期不计胜负。'));
    const rows=fold('逐股跟踪 · '+v.rows.length+' 条');
    const stocks=node('ul','cp-list');
    for(const r of v.rows) stocks.append(stock(r));
    rows.append(v.rows.length?stocks:line('暂无符合条件的新进股。'));
    const logs=fold('近期模拟记录 · '+d.events.length+' 条'), events=node('ul','cp-list');
    for (const e of d.events){
      const item=node('li');
      item.append(pair(e.name+' · '+e.code,md(e.day)+' '+e.action),
        line((e.price===null?'':'模拟参考价 '+e.price.toFixed(2)+' 元　')+e.detail));
      events.append(item);
    }
    logs.append(d.events.length?events:line('尚无模拟记录。'));
    const how=fold('预警和保护规则');
    how.append(line('过热观察　榜日涨幅大于前 20 日日均振幅的 1.5 倍，同时量比达到前 20 日均量的 1.5 倍。观察一天，若收盘不低于前收且在当日区间上半部，再于下一开盘模拟进入。'),
      line('快速冲高　前 20 日日均振幅至少 4%、日均换手至少 2%，从起算开盘开始的前 5 个交易日内曾涨 10%，仅作提醒。'),
      line('模拟保护　首次涨到 10% 时，进榜风险、转亏风险、提前退出相对优势三项中至少两项预警，才启动保护。收盘涨幅回落到 5% 或以下，下一可卖开盘模拟退出。'),
      line('按相同的 20 个交易日窗口比较净收益，空出的名额保留现金。两种预警可重叠，不会生成正式订单。'));
    card.replaceChildren(head,block,compare,rows,logs,how);
  }
  // cvcp-daily.js derives detail.today from data.asof only after matching the formal board.
  root.addEventListener('cvcp-daily',e=>{daily=e.detail;draw()});
  const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),5500);
  fetch('data/cvcp-protection.json',{credentials:'omit',cache:'no-store',redirect:'error',signal:ac.signal})
    .then(r=>{if(!r.ok)throw Error('missing');return r.json()})
    .then(d=>{if(!check(d))throw Error('invalid');data=d;draw()})
    .catch(()=>{data=null;card.replaceChildren(head,line('前瞻记录暂时无法核验，当前预警待更新。原榜与冻结计划照常显示。','cp-flag'))})
    .finally(()=>clearTimeout(timer));
})();
