/* Cvcp V2.5 · observation ranks only. The account and its published order are read-only. */
(async () => {
  'use strict';
  const root = document.getElementById('vcp');
  const board = root?.querySelector('.rank');
  const v = window.VCP;
  if (!board || board.dataset.history || !v?.tiers?.list?.length) return;
  const today = v.tiers.asof;
  const dayOK = d => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const codeOK = c => /^(sh|sz)\d{6}$/.test(c);
  const valid = a => Array.isArray(a) && a.length > 0 && a.every(codeOK) && new Set(a).size === a.length;
  // Use actual settlement dates, including a Friday-to-Monday transition or long exchange holidays.
  if (!dayOK(today) || !Array.isArray(v.nav)) return;
  const days = [...new Set([...v.nav.map(n => n.date).filter(d => dayOK(d) && d < today), today])].sort().slice(-5);
  function snapshot(data, date) {
    const t = data?.tiers;
    if (data?.initial_cash !== 1000000 || data.state?.last_settled !== date || t?.asof !== date ||
        !Array.isArray(t.list) || !t.list.every((x,i) => x.rank === i+1 && x.date === date) ||
        Object.values(t.count || {}).reduce((a,b) => a+b,0) !== t.list.length) return null;
    const codes = t.list.map(x => x.code);
    if (valid(codes)) for (const x of t.list) if (x.name) names[x.code]=x.name;
    return valid(codes) ? codes : null;
  }
  let full = null, entryData = null;
  const names = Object.create(null);
  const history = Object.create(null);
  history[today] = snapshot(v,today);
  if (!history[today]) return;
  const card = board.closest('section');
  let rows = [...board.querySelectorAll('.rk')];
  if (!card || rows.length !== v.tiers.list.length || rows.some((li,i) => li.dataset.code !== history[today][i])) return;
  board.dataset.history = 'v2';
  const dailyJob = board.renderDaily && window.CvcpDaily?.load(v);
  const originalCodes = history[today];
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'cvcp-rank.css' + (document.currentScript?.src.match(/\?v=[.0-9]+$/)?.[0] || '');
  const ready = new Promise(resolve => {
    css.onload = () => resolve(true);
    css.onerror = () => resolve(false);
  });
  document.head.append(css);
  if (!await ready) return;
  root.classList.add('cv-compact');
  card.classList.add('cv-board');
  const make = (tag,cls,txt) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (txt != null) el.textContent = txt;
    return el;
  };
  const md = d => d.slice(5).replace('-','/');
  const subtitle = card.querySelector('.head .muted');
  const weekly = (v.state.watchlist_date || '').slice(0,10);
  const heading=card.querySelector('.head h2');
  const daily=await dailyJob;
  if(daily){
    Object.assign(names,daily.names);
    Object.assign(history,daily.history);
    board.renderDaily(daily.rows);
    rows=[...board.querySelectorAll('.rk')];
    card.dataset.mode='daily';
    if(heading)heading.textContent='每日观察榜';
    const moved=daily.comparable?'新增 '+daily.added.length+' · 移出 '+daily.removed.length:'新增、移出待核';
    if(subtitle)subtitle.textContent=rows.length+' 只 · '+moved+' · 更新 '+md(today);
    const count=card.querySelector('.tsum');
    count.querySelectorAll('b').forEach((n,i)=>n.textContent=daily.rows.filter(x=>x.tier===i+1).length);
    const scope=make('details','cr-scope');
    const c=daily.coverage, pending=daily.pending.length;
    const confirmed=daily.weekly===today && weekly===today && new Date(today+'T12:00:00Z').getUTCDay()===5;
    const status=confirmed?'周五正式确认':'按本周最新收盘重筛';
    const unrated=daily.rows.filter(x=>x.tier===4).length;
    scope.append(make('summary','',status+' · '+(unrated?'待评级 '+unrated+' 只 · ':'')+(pending?'待核 '+pending+' 只 · ':'')+'覆盖明细'),
      make('p','','行情覆盖 '+c.quotes+' / '+c.universe+' 只，参与评估 '+c.evaluated+' 只，资料待核 '+c.missing+' 只。'),
      make('p','','周中按最新收盘暂算本周周线。近 20 个交易日日均成交额至少 5000 万元，40 周均线与 4 周前比较。复权和周线口径可能与正式引擎略有差异。'),
      make('p','','沿用正式形态评级，新入榜但未评级的股票仅供观察。'+(daily.formalThrough&&days[0]<=daily.formalThrough?md(daily.formalThrough)+' 及以前的排名沿用原正式榜。':'')),
      make('p','','正式周筛 '+(dayOK(weekly)?v.state.watchlist_date:'待核')+'。正式榜 '+originalCodes.length+' 只，模拟交易仅执行主账冻结计划。'));
    if(pending)scope.append(make('p','cr-warn','上日入榜、本日资料不足，不计移出：'+daily.pending.map(k=>names[k]||k.slice(2)).join('、')));
    count.before(scope);
    if(!rows.length)board.before(make('p','muted small','今日无符合日筛条件的股票。'));
    root.dispatchEvent(new CustomEvent('cvcp-daily',{detail:daily}));
  } else {
    card.dataset.mode='formal';
    if(heading)heading.textContent='正式观察池';
    if(subtitle)subtitle.textContent='日筛待核 · 正式榜 '+originalCodes.length+' 只 · 行情 '+md(today);
  }
  const summary = make('div','cr-summary');
  board.before(summary);
  const nodes = rows.map((li,i) => {
    const stock = (daily?.rows || v.tiers.list)[i];
    const name = li.querySelector('.nm');
    const tag = li.querySelector('.tc');
    if (tag && daily && stock.tier===4 && stock.close>0) tag.textContent='待评级';
    if (tag && name) name.querySelector('b')?.append(tag);
    const code = name?.querySelector('small');
    if (code) {
      code.title = code.textContent;
      code.textContent = stock.code.slice(2)+(stock.ind?' · '+stock.ind:'');
    }
    const info = li.querySelector('.st');
    if (info && stock.verdict && stock.review?.head) {
      info.title = info.textContent;
      info.replaceChildren(make('b','vd v'+stock.tier,stock.verdict));
    }
    const move = make('span','cr-move'), track = make('span','cr-track');
    li.append(move,track);
    return {li,stock,move,track};
  });
  function format(n) { return n === null ? '?' : n || '–'; }
  function graph(a) {
    const vals = a.filter(n => n > 0), best = Math.min(...vals), worst = Math.max(...vals);
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 52 18');
    svg.setAttribute('aria-hidden','true');
    let prev = null;
    a.forEach((n,i) => {
      if (!n) {prev=null; return;}
      const x = 49 - (a.length-1-i)*11.5;
      const y = best === worst ? 9 : 3 + 12*(n-best)/(worst-best);
      if (prev) {
        const edge = document.createElementNS(svg.namespaceURI,'path');
        edge.setAttribute('d','M'+prev+' L'+x+' '+y);
        svg.append(edge);
      }
      const dot = document.createElementNS(svg.namespaceURI,'circle');
      dot.setAttribute('cx',x); dot.setAttribute('cy',y); dot.setAttribute('r',i===a.length-1?2.4:1.6);
      svg.append(dot);
      prev = x+' '+y;
    });
    return svg;
  }
  function detail(node) {
    const panel = node.li.nextElementSibling;
    if (!panel?.classList.contains('kp')) return;
    panel.querySelector('.cr-detail')?.remove();
    const line = make('div','cr-detail');
    days.forEach((d,i) => {
      const cell = make('span','',md(d));
      const n = node.ranks[i];
      cell.append(make('b','',n===null?'缺数据':n?'第'+n:'未入池'));
      line.append(cell);
    });
    const x = node.stock;
    if (x.ind && x.ind_rank && !panel.querySelector('.cr-ind'))
      panel.prepend(make('p','cr-ind',x.name+' · '+x.ind+' · 行业第'+x.ind_rank+'名'));
    panel.prepend(line);
    panel.querySelector('.cr-rank-history')?.remove();
    const historyBlock=make('section','cr-rank-history');
    const archive=entryData?.rankHistory;
    if(!archive || !Array.isArray(archive.dates)) {
      historyBlock.append(make('p','cr-history-note','完整入榜排名待核；上方为最近五个交易日。'));
    } else {
      const code=x.code, a=archive.ranks||{}, m=archive.membersOnly||{}, pending=archive.pending||{};
      const dateList=archive.dates.filter(dayOK);
      const first=dateList.findIndex(d=>a[d]?.includes(code)||m[d]?.includes(code));
      if(first>=0){
        const series=dateList.slice(first).map(d=>{
          const n=a[d]?.indexOf(code);
          return {d,rank:n>=0?n+1:null,label:n>=0?'第'+(n+1)+'名':m[d]?.includes(code)?'在榜未排名':pending[d]?.includes(code)?'待核':Array.isArray(a[d])||Array.isArray(m[d])?'未入榜':'缺档'};
        });
        const ranked=series.filter(r=>r.rank!==null);
        const earliest=series[0],current=entryData.rows?.[code];
        const title=make('h3','','首次入榜至今 · 每日排名');
        const meta=make('p','cr-history-note','首榜 '+earliest.d+(current?.entry&&current.entry!==earliest.d?' · 本轮 '+current.entry:'')+' · '+series.length+'个交易日');
        const stats=make('p','cr-history-note',ranked.length?'最高第'+Math.min(...ranked.map(r=>r.rank))+'名 · 前十 '+ranked.filter(r=>r.rank<=10).length+'天':'尚无原始名次');
        const grid=make('div','cr-history-grid');
        for(const r of series){
          const cell=make('div','cr-history-day'+(r.rank!==null&&r.rank<=10?' cr-history-top':'')+(r.d===today?' cr-history-current':''));
          cell.title=r.d+' '+r.label;
          cell.append(make('small','',r.d.slice(2)),make('b','',r.label));
          grid.append(cell);
        }
        historyBlock.append(title,meta,stats,grid);
        if(series.some(r=>r.label==='在榜未排名'||r.label==='缺档'||r.label==='待核'))
          historyBlock.append(make('p','cr-history-note','早期只有观察池成员记录，未保存名次；缺档或待核不视为出榜。'));
      } else historyBlock.append(make('p','cr-history-note','未找到可确认的历史入榜记录。'));
    }
    line.after(historyBlock);
  }
  const tracking = make('details','cr-follow');
  const toggle = make('summary','');
  const list = make('div','cr-list');
  tracking.append(toggle,list);
  if (daily || !root.classList.contains('cf-live')) summary.after(tracking);
  function updateTracking(ranks) {
    const current = ranks[ranks.length-1], prev = ranks[ranks.length-2];
    if(daily){
      const show=k=>(names[k]||k.slice(2))+' '+k.slice(2);
      toggle.textContent='日榜进出与离榜跟踪 · '+(daily.comparable?'回榜 '+daily.returns.length+' · ':'')+'离榜未回 '+daily.exits.length;
      list.replaceChildren();
      for(const [title,ids] of [['新增（不含回榜）',daily.added.filter(k=>!daily.returns.includes(k))],['重回榜单',daily.returns]]){
        if(ids.length)list.append(make('strong','',title),make('p','',ids.map(show).join('、')));
      }
      if(daily.exits.length)list.append(make('strong','','离榜后持续跟踪'));
      for(const x of daily.exits){
        const el=make('div','cr-follow-row');
        el.append(make('b','',show(x.code)),make('span','',md(x.last)+' 在榜 · '+md(x.left)+' 移出'),
          make('span','cr-follow-more',(x.reason||'离榜原因待核')+' · 最新收盘 '+(x.close??'待核')));
        list.append(el);
      }
      if(!list.childElementCount)list.append(make('p','',daily.comparable?'暂无新增或待跟踪离榜股。':'相邻交易日记录待核。'));
      return;
    }
    const lostTop = prev ? [...prev.keys()].slice(0,10).filter(c => (current.get(c)||Infinity)>10) : [];
    const exits = new Map();
    for (let i=1;i<days.length;i++) {
      if (!ranks[i-1] || !ranks[i]) continue;
      for (const c of ranks[i-1].keys())
        if (!ranks[i].has(c) && !current.has(c)) exits.set(c,days[i]);
    }
    const latest = [...exits].filter(([,d])=>d===today).length;
    toggle.textContent = '榜单跟踪 · '+(prev?'今日退出前十 '+lostTop.length+' · 离池 '+latest:'昨日排名待核')+' · 近'+days.length+'日离池仍未回榜 '+exits.size;
    const row = c => {
      const el=make('div','cr-follow-row');
      el.append(make('b','',names[c]||c.slice(2)),make('span','',ranks.map(m=>m?(m.get(c)||'–'):'?').join(' › ')));
      return el;
    };
    list.replaceChildren(make('p','',md(days[0])+' 至 '+md(today)+'，从左到右为观察池排名。– 表示未入池，? 表示缺数据。'));
    if (lostTop.length) list.append(make('strong','','今日退出前十（含离池）'),...lostTop.map(row));
    if (exits.size) list.append(make('strong','','近'+days.length+'日离池后仍未回榜'),...[...exits.keys()].map(row));
    if (ranks.some(r=>!r)) list.append(make('p','cr-warn','仅统计相邻两日记录齐全的变化。'));
    if (!lostTop.length && !exits.size && ranks.every(Boolean)) list.append(make('p','','本期没有符合上述条件的股票。'));
  }
  const prevDate = days[days.length-2];
  function draw(loading=false) {
    const ranks = days.map(d => history[d] && new Map(history[d].map((code,i)=>[code,i+1])));
    let added = 0, top = 0, returns = 0;
    for (const node of nodes) {
      const {move,track,stock} = node;
      const a = node.ranks = ranks.map(map => map ? map.get(stock.code) || 0 : null);
      const prev = a[a.length-2] ?? null, diff = prev - stock.rank;
      const entrant = stock.rank<=10 && prev!==null && (!prev || prev>10);
      if (entrant) top++;
      const old = !daily && full?.changes?.[today]?.entries?.find(e=>e.code===stock.code);
      const returned = prev===0 && (daily?daily.returns.includes(stock.code):old?.kind==='return'||a.slice(0,-2).some(n => n>0));
      if (prev===0) added++;
      if (returned) returns++;
      const tone = prev===null?'missing':!prev?'new':diff>0?'up':diff<0?'down':'flat';
      const label = prev===null?'待核':!prev?(returned?'重回榜':daily?'新增':old?.kind==='first'?'首次入榜':'首见待核'):diff>0?'↑'+diff:diff<0?'↓'+(-diff):'持平';
      move.title = (prev?'上一交易日第'+prev+'名，':'')+label;
      move.className = 'cr-move cr-'+tone;
      move.replaceChildren(make('b','',label),make('small','',prev===null?'昨缺数据':prev?'昨 '+prev:'昨未入池'));
      track.replaceChildren(graph(a));
      const series = make('span','cr-series');
      a.forEach((n,i) => {
        if (i) series.append(make('i','','›'));
        series.append(make('span',i===a.length-1?'cr-now':'',format(n)));
      });
      track.append(series);
      const title = days.map((d,i) => md(d)+' '+(a[i]===null?'缺数据':a[i]?'第'+a[i]+'名':'未入池')).join('，');
      track.title = title;
      track.setAttribute('aria-label','近五个交易日排名，'+title);
      track.setAttribute('role','img');
      if (entrant) track.append(make('em','cr-ten','新进前十'));
      detail(node);
    }
    updateTracking(ranks);
    const absent = days.filter(d=>!history[d]);
    summary.replaceChildren(make('span','','近'+days.length+'日排名 · '+md(days[0])+'–'+md(today)));
    if (daily && history[prevDate]) summary.append(make('b','','新进前十 '+top));
    else if (history[prevDate]) summary.append(make('b','','新入榜 '+added+(returns?'（含回榜 '+returns+'）':'')+' · 新进前十 '+top));
    if (absent.length) summary.append(make('span','cr-warn',(loading?'补读中 ':'缺排名 ')+absent.map(md).join('、')+'（?）'));
    const foot = card.querySelector(':scope > p.muted');
    if (daily && foot)foot.textContent='按档位排序。点开查看个股详情，昨指上一交易日。– 表示未入榜，? 表示缺记录。回榜按可核的日榜历史统计。';
    else if (foot && !foot.querySelector('.cr-note')) foot.prepend(make('span','cr-note','昨指上一交易日。排名从左到右，– 表示未入池，? 表示缺数据。新入榜含重新入池。重回榜按完整历史核实，历史不足标首见待核。新进前十含新入榜。'));
  }
  draw(!daily && days.some(d=>!history[d]));
  for (const n of nodes) {
    n.li.addEventListener('click',()=>detail(n));
    n.li.addEventListener('keydown',e=>{if (e.key==='Enter'||e.key===' ') detail(n);});
  }
  card.querySelector('.flt')?.addEventListener('click',e=>{
    if (e.target.closest('button')) for (const {li} of nodes) li.setAttribute('aria-expanded','false');
  });
  // Use published settlement snapshots only. Revalidate the file on a new visit.
  async function fill() {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),9000);
    try {
      const r = await fetch('data/cvcp-history.json', {cache:'no-cache',signal:controller.signal});
      if (!r.ok) return;
      const data = await r.json();
      if (data?.asof !== today || !data?.ranks || !valid(data.ranks[today]) ||
          data.ranks[today].join(',') !== originalCodes.join(',')) return;
      if(data.schema===3 && data.changes?.[today] && Array.isArray(data.follow) &&
         Array.isArray(data.offList) && Array.isArray(data.funnel)) full=data;
      if(daily)return;
      for (const d of days) {
        const codes = data.ranks[d];
        if (d === today || !valid(codes)) continue;
        history[d] = codes;
        for (const c of codes) if (!names[c] && typeof data.names?.[c] === 'string') names[c] = data.names[c];
      }
    } catch {} finally {
      clearTimeout(timer);
      if(!daily)draw();
      root.dispatchEvent(new CustomEvent("cvcp-history",{detail:full}));
    }
  }
  async function entryGains() {
    if (!daily) return;
    try {
      const res=await fetch('data/cvcp-entry-gains.json',{cache:'no-cache'});
      if(!res.ok)return;
      const data=await res.json();
      if(data.schema!==1 || data.asof!==today || !Array.isArray(data.order) ||
         data.order.join(',')!==daily.rows.map(x=>x.code).join(','))return;
      entryData=data;
      for(const {li,stock} of nodes){
        const cell=li.querySelector('.cr-gain'),x=data.rows?.[stock.code];
        if(!cell||!x)continue;
        if(x.status==='valid' && Number.isFinite(x.gain)){
          cell.textContent='入榜后 '+(x.gain>0?'+':'')+x.gain.toFixed(2)+'%';
          cell.classList.add(x.gain>0?'cr-up':x.gain<0?'cr-down':'cr-flat');
          cell.title='本轮入榜 '+x.entry+'；'+x.start+' 开盘 '+x.open.toFixed(2)+' 起算，至 '+today+' 收盘。';
        }else {
          cell.textContent='入榜后 '+({pending:'待次日',history:'首见待核',price:'行情待核'}[x.status]||'待核');
          cell.title=x.entry?'本轮入榜 '+x.entry+'，等待可核的次日开盘或最新收盘。':'此前榜单不完整，无法确认本轮实际入榜日。';
        }
      }
      // Also refresh any row expanded before the request returned.
      for(const node of nodes) detail(node);
    } catch {}
  }
  await Promise.all([fill(),entryGains()]);
})();
