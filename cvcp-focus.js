/* The ranking, the frozen plan and actual fills have different as-of times. */
(() => {
  'use strict';
  const root = document.querySelector('#vcp');
  const v = window.VCP;
  if (!root || !v?.state || !v?.tiers?.list) return;
  const s = v.state, t = v.tiers, day = s.last_settled, f = s.funnel || {};
  const rows = t.list, byCode = new Map(rows.map(x=>[x.code,x]));
  const node = (tag,cls,txt) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (txt != null) el.textContent = String(txt);
    return el;
  };
  const value = n => n == null ? '—' : n;
  const pct = n => n == null ? '—' : (n>0?'+':'')+Number(n).toFixed(2)+'%';
  const md = d => String(d || '—').slice(-5).replace('-','/');
  const cards = [...root.querySelectorAll(':scope > section')];
  const section = title => cards.find(c=>c.querySelector('h2, summary')?.textContent.startsWith(title));
  const panel = (title,meta) => {
    const card=node('section','card cf-panel'), head=node('div','head');
    head.append(node('h2','',title),node('span','muted small',meta));
    card.append(head);
    return card;
  };
  const header=root.querySelector('.vh'), plan=section('下一交易日计划'), holding=section('持仓');
  const account=root.querySelector('.hero'), board=section('观察池排名');
  if (!header || !plan || !board || !account) return;
  const near=rows.filter(x=>x.tier===1);
  const orders=s.plan?.orders||[], added=s.watch_added?.date===day?s.watch_added.items:undefined;
  header.querySelector('.vpills')?.remove();
  const headerNote=header.querySelector('p');
  if(headerNote)headerNote.textContent='模拟账户 · '+day+' · '+(s.market_ok===false?'弱市减半，最多持有 2 只':'常规风险上限');
  const brief=panel('结算与计划','冻结于 '+(s.plan?.frozen_at || '待核'));
  brief.classList.add('cf-brief');
  const reason=orders.length ? '已冻结 '+orders.length+' 笔计划，次日按开盘条件核验' :
    (s.blocked?.length ? s.blocked.join('、') :
     f.突破信号===0 ? '没有符合价量条件的突破，下一交易日不下单' :
     f.突破信号>0 ? '有突破，风控或仓位未通过，详见盘后记录' : '缺少筛选记录，暂无法确认原因');
  brief.append(node('strong','cf-reason',reason));
  const funnel=node('div','cf-flow');
  for (const [title,key] of [['结算时观察','周线通过'],['形态成形','形态成形'],['突破信号','突破信号'],['冻结买单','冻结买单']]) {
    const item=node('div','');
    item.append(node('b','',value(f[key])),node('small','',title));funnel.append(item);
  }
  brief.append(funnel,node('p','cf-note','上期买单 '+value(f.上一计划买单)+' 笔，今日买入 '+value(f.实际成交)+' 笔 · 持仓 '+s.positions.length+' 只'));
  if (s.executionNotes?.length) brief.append(node('p','cf-note',s.executionNotes.join(' · ')));
  const status=node('p','cf-note');
  const bp=v.bt_progress||{}, vt=v.backtest_v3, missing=v.pendingQuotes || [];
  const latest=(v.runs||[]).at(-1);
  const schedule=v.ops || {};
  status.textContent = (latest?.status==='ok'?'结算完成':'结算记录待核')+' · 榜单 '+md(t.asof)+' · 回测'+
      (vt?'至 '+md(vt.共同截止日):bp.stop?.includes('限流')?'补数暂缓':'待重算')+
      (schedule.checkedDays!=null?' · 自然验收 '+schedule.checkedDays+'/20':'');
  if(v.rankIssue) brief.append(node('p','cf-warn','排名子账待核，保留上次净值和原计划。'+v.rankIssue));
  const discovery=v.discovery||{};
  if(discovery.screenedStocks!=null) brief.append(node('p','cf-note','初筛股票 '+discovery.screenedStocks+'/'+discovery.universe+'（不含基准） · 缺行 '+discovery.missingQuotes.length+' · 零量 '+discovery.zeroVolume.length+' · 无效 '+discovery.invalidRows.length));
  if((v.quoteChecks||[]).some(x=>x.grade==='single-reread')) brief.append(node('p','cf-warn','本轮部分行情仅同源复读，未获独立交叉核验。'));
  if(missing.length || t.asof!==day || (latest && ['verify','failed','partial'].includes(latest.status))) {
    status.classList.add('cf-warn');
    status.textContent+=' · '+(missing.length?'待核 '+missing.length+' 只':'部分环节待核，详见运行记录');
  }
  if (v.discovery?.deferred?.length || v.discovery?.unverified?.length) {
    status.classList.add('cf-warn');
    status.textContent+=' · 初筛待复核 '+((v.discovery.deferred||[]).length+(v.discovery.unverified||[]).length)+' 只';
  }
  brief.append(status);
  const focus=panel('新发现与临近突破','观察名单 · 非订单');
  const entryLine=node('p','cf-note','正在核对历史榜单');
  const picks=node('div','cf-grid');
  focus.append(entryLine,picks);
  const detail=(code)=>{
    const item=[...board.querySelectorAll('li.rk')].find(li=>li.dataset.code===code);
    if(!item)return;
    if(item.hidden)board.querySelector('button[data-f="all"]')?.click();
    if(item.getAttribute('aria-expanded')!=='true')item.click();
    item.focus({preventScroll:true});item.scrollIntoView({block:'center'});
  };
  function focusRow(x,label) {
    const button=node('button','cf-stock');button.type='button';
    const head=node('span','cf-line'), name=node('b','',x.name);
    head.append(name,node('small','',x.code.slice(2)),node('em','',label));
    const gap=x.dist==null?'':(x.dist>0?'距枢轴 '+x.dist+'%':x.dist===0?'接近枢轴':'在枢轴上方 '+(-x.dist)+'%');
    const price=node('span','cf-price','收 '+value(x.close)+'  ·  量比 '+value(x.volr)+(x.pivot!=null?'  ·  枢轴 '+x.pivot+'  ·  止损 '+value(x.stop):''));
    const why=[];
    if(x.pivot!=null) {
      if(x.close<=x.pivot)why.push(gap);
      else if(x.close>x.pivot*1.03)why.push('超出枢轴上方 3%');
      if(x.volr==null)why.push('量比待核');
      else if(x.volr<1.5)why.push('量比不足 1.5 倍');
      if(!why.length)why.push('价量接近条件，执行看冻结计划');
    } else why.push((x.status||'日线待核').replace(/\(<(\d+)\)/g,'，需满 $1 天'));
    const shape=x.depth?.length?'收缩 '+x.depth.join('→')+'% · ':'';
    button.append(head,price,node('span','cf-why',shape+why.join(' · ')));
    button.addEventListener('click',()=>detail(x.code));return button;
  }
  const stats=panel('原入榜统计','入榜收盘起算');
  const off=panel('离榜跟踪','按最近在榜日倒序');
  const tracking=node('details','card ct-panel');
  const toggle=node('summary','head');
  toggle.append(node('b','','原正式榜跟踪复盘'),node('small','muted','按档查看 · 次日开盘起算'));
  const output=node('div','ct-body'), legacy=node('details','ct-old');
  legacy.append(node('summary','','原入榜收盘统计与离榜日期'),stats,off);
  tracking.append(toggle,output,legacy);
  const style=node('link','');
  style.rel='stylesheet';style.href='cvcp-tracking.css?v=20261228.1';document.head.append(style);
  let archiveData,daily,loading=false,loaded=false;
  async function showReport(){
    if(!tracking.open||loading||loaded)return;
    if(!archiveData){
      output.textContent=archiveData===undefined?'正在核对榜单日期…':'历史榜单待核，暂不计算。';
      return;
    }
    loading=true;
    output.textContent='正在读取逐日记录…';
    try{
      const [{loadReport},{mountCvcpTracking}]=await Promise.all([
        import('./cvcp-tracking.js?v=20261228.1'),import('./cvcp-tracking-ui.js?v=20261228.1')]);
      const report=await loadReport(v,archiveData);
      mountCvcpTracking(output,report);
      toggle.lastElementChild.textContent=md(report.asof)+' · 次日开盘起算';
      loaded=true;
    }catch{
      output.textContent='历史数据未核齐，展开重试。';
    }finally{loading=false;}
  }
  tracking.addEventListener('toggle',showReport);
  if(new URLSearchParams(window.location.search).get('review')==='tracking'&&window.location.hash==='#vcp'){
    tracking.open=true;
    window.requestAnimationFrame?.(()=>tracking.scrollIntoView({block:'start'}));
  }
  function render(history) {
    const rec=history?.changes?.[day], entries=rec?.entries;
    const active=daily?daily.added.map(code=>({code,kind:daily.returns.includes(code)?'return':'added'})):Array.isArray(entries)?entries:[];
    const stocks=daily?new Map(daily.rows.map(x=>[x.code,x])):byCode;
    const closeTo=daily?daily.rows.filter(x=>x.tier===1):near;
    const used=new Set();
    const labels={added:'日榜新增',first:'首次入榜',unknown:'首见待核',return:'重回榜'};
    const list=[];
    for(const key of ['added','first','unknown','return'])for(const e of active.filter(e=>e.kind===key)){
      const x=stocks.get(e.code);if(!x || used.has(e.code))continue;
      used.add(e.code);
      const title=labels[e.kind]+(e.previous?' · '+md(e.previous)+' 在榜':'')+(x.tier===1?' · 临近':'');
      list.push(focusRow(x,title));
    }
    for(const x of closeTo)if(!used.has(x.code))list.push(focusRow(x,'临近突破'));
    const cnt=key=>active.filter(e=>e.kind===key).length;
    entryLine.textContent=(entries?'新入榜 '+entries.length+' 只，其中重回 '+cnt('return')+'、首次 '+cnt('first')+'、首见待核 '+cnt('unknown'):'相邻榜单待核，无法统计新入榜')+' · 临近 '+near.length+' 只';
    if(daily)entryLine.textContent=(daily.comparable?'日榜新增 '+daily.added.length+' 只（含回榜 '+daily.returns.length+' 只）':'上日榜单待核')+' · 临近 '+closeTo.length+' 只';
    else if(Array.isArray(added))entryLine.textContent+='。日增补 '+added.length+' 只，结算后观察池 '+rows.length+' 只。';
    picks.replaceChildren(...(list.length?list:[node('p','cf-note','暂无可核实的新入榜或临近突破标的')]));
    if(!history) {
      stats.replaceChildren(stats.firstElementChild,node('p','cf-note','历史榜单待核，统计暂缺。'));
      off.replaceChildren(off.firstElementChild,node('p','cf-note','历史榜单待核，不据此判断离榜。'));return;
    }
    const block=node('div','cf-stats');
    const nonfills=history.funnel.filter(r=>Number.isInteger(r.上一计划买单)&&Number.isInteger(r.实际成交));
    const planned=nonfills.reduce((n,r)=>n+r.上一计划买单,0), filled=nonfills.reduce((n,r)=>n+r.实际成交,0);
    block.append(node('p','cf-note',history.from+' 起有 '+history.seenDays+' 份完整榜单，'+history.events+' 次入榜。缺 '+history.missing.length+' 日，历史不全时首见待核。'));
    const table=node('table','cf-table'),tr=node('tr','');
    ['后续','有效','均值','超额','缺价','未到'].forEach(t=>tr.append(node('th','',t)));table.append(tr);
    for(const item of history.follow){
      const row=node('tr','');
      [item.days+'日',item.n,pct(item.mean),pct(item.excess),item.missing,item.pending].forEach(txt=>row.append(node('td','',txt)));
      table.append(row);
    }
    block.append(table,node('p','cf-note',history.note),
      node('p','cf-note','有执行记录的 '+nonfills.length+' 日内，计划买入 '+planned+' 笔，模拟成交 '+filled+' 笔，未成交 '+(planned-filled)+' 笔。'));
    stats.replaceChildren(stats.firstElementChild,block);
    const group=node('div','cf-off');
    group.append(node('p','cf-note','今日离榜 '+value(rec?.exits)+' 只，累计可确认离榜且未回榜 '+history.offList.length+' 只。'));
    for(const x of history.offList){
      const r=node('div','cf-off-row');
      r.append(node('b','',history.names[x.code] || x.code),node('small','',x.code.slice(2)),node('span','',md(x.last)+' 在榜 · '+md(x.left)+' 离榜'));group.append(r);
    }
    off.replaceChildren(off.firstElementChild,group);
  }
  // Keep the original detail charts and account records. Only move their DOM nodes.
  const review=panel('模拟账户与复盘','主账 · 独立统计');
  const dates=v.nav||[], data=dates.at(-1)||{};
  review.append(node('p','cf-note','净资产 '+Number(data.nav??s.cash).toLocaleString('zh-CN')+' 元 · 收益 '+pct(data.ret==null?null:100*data.ret)+' · 当前回撤 '+pct(data.dd==null?null:100*data.dd)));
  
  const research=panel('历史回测','与前向账本分列');
  const findings=vt?.['新(波段高低点)'];
  research.append(node('p','cf-note','补数 '+(bp.run_at||'待核')+' · '+(bp.stop||'进度待核')+
    ' · 有文件 '+value(bp.have)+'/'+value(bp.total)+(bp.fresh_count!=null?' · 已核至目标日 '+bp.fresh_count:'')));
  if(findings){
    research.append(node('strong','cf-reason','时序回测 V3 · 共同截至 '+vt.共同截止日),
      node('p','cf-note','覆盖 '+vt.数据股票数+' / '+vt.当前股票池+' 只，'+vt.基准日+' 齐备 '+vt.末日数据齐备+' 只。'),
      node('p','cf-note','单笔可成交 '+findings.可成交笔数+' 次。加入资金和风控后，组合计划 '+findings.组合计划+' 笔，模拟成交 '+findings.组合实际成交+' 笔，未成交 '+(findings.组合计划-findings.组合实际成交)+' 笔，最大回撤 '+pct(100*findings.组合最大回撤)+'。'),
      node('p','cf-note',vt.说明));
    // An older frozen export has no per-account win count. Bind its independently checked
    // denominator to the exact immutable evidence digest, never reuse it on another interval.
    const wins=findings.组合盈利笔数??(vt.明细指纹==='66e06e41204e5600c4b0f4bcba45b0a45d9983b62a7b50cbcd7884a7a70d5e4d'?11:null);
    if(wins!=null && findings.组合已平仓>0)research.append(node('p','cf-note','组合扣费盈利 '+wins+'/'+findings.组合已平仓+' 笔（'+pct(100*wins/findings.组合已平仓)+'）。单笔信号另计 '+findings.已平仓+' 笔，未扣费用胜率 '+pct(100*findings.胜率)+'。'));
    research.append(node('p','cf-note','参考价为开盘或止损参考，滑点计入模拟成本。含成本价可能超出日内区间，队列成交未经证实。'));
    const table=node('table','cf-table');
    const head=node('tr','');
    for(const text of ['形态','组合笔数','期末净值','最大回撤'])head.append(node('th','',text));
    table.append(head);
    for(const k of ['新(波段高低点)','旧(三等份)']){
      const item=vt[k];if(!item)continue;
      const row=node('tr','');
      for(const text of [k.startsWith('新')?'波段法':'三等份',item.组合实际成交,Number(item.组合期末净值).toLocaleString('zh-CN'),pct(100*item.组合最大回撤)])row.append(node('td','',text));
      table.append(row);
    }
    research.append(table,node('p','cf-note',findings.区间.join(' 至 ')+' · 同期基准 '+pct(100*findings.基准区间涨跌)+'。仅作历史研究。'));
  }
  else research.append(node('p','cf-note','时序回测 V3 尚未完成。旧版使用当日收盘信息推算开盘仓位，已停止展示旧版收益。'));
  const archive=node('div','cf-archive');
  for(const x of [account,section('每日重点关注'),section('排名第1名'),section('最新盘后报告'),section('全部成交'),section('周度趋势筛选'),section('运行记录'),section('规则摘要')]){
    if(!x)continue;
    if(x.classList.contains('fold')){archive.append(x);continue;}
    const box=node('details','card cf-box');
    const title=x===account?'净值、基准与现金明细':x.querySelector('h2')?.textContent; if(title?.includes('排名第1名')){
      const buys=(v.rank1acct?.trades||[]).filter(t=>t.side==='买入');
      const late=buys.filter(t=>t.late || t.reason?.includes('补单')).length;
      x.prepend(node('p','cf-note','单独模拟账户，资金与突破主账相互独立。开盘补单 '+late+'/'+buys.length+' 笔，补单不作为盘前执行证据。'));
    }
    box.append(node('summary','',title),x);archive.append(box);
  }
  root.replaceChildren(header,brief,...(holding?[holding]:[]),...(orders.length?[plan]:[]),tracking,board,focus,review,research,archive);
  root.classList.add('cf-live');root.dataset.release='20261228.3';
  render(null);
  root.addEventListener('cvcp-daily',e=>{
    daily=e.detail;
    render(archiveData);
  });
  root.addEventListener('cvcp-history',e=>{
    archiveData=e.detail||null;
    render(archiveData);
    void showReport();
  });
})();
