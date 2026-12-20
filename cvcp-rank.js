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
  let full = null;
  const names = Object.create(null);
  const history = Object.create(null);
  history[today] = snapshot(v,today);
  if (!history[today]) return;
  const card = board.closest('section');
  const rows = [...board.querySelectorAll('.rk')];
  if (!card || rows.length !== v.tiers.list.length || rows.some((li,i) => li.dataset.code !== history[today][i])) return;
  board.dataset.history = 'v2';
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
  if (subtitle) subtitle.textContent = history[today].length+' 只 · 行情 '+md(today)+(dayOK(weekly)?' · 周筛 '+md(weekly):'');
  const summary = make('div','cr-summary');
  board.before(summary);
  const nodes = rows.map((li,i) => {
    const stock = v.tiers.list[i];
    const name = li.querySelector('.nm');
    const tag = li.querySelector('.tc');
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
  }
  const tracking = make('details','cr-follow');
  const toggle = make('summary','');
  const list = make('div','cr-list');
  tracking.append(toggle,list);
  if (!root.classList.contains('cf-live')) summary.after(tracking);
  function updateTracking(ranks) {
    const current = ranks[ranks.length-1], prev = ranks[ranks.length-2];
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
      const old = full?.changes?.[today]?.entries?.find(e=>e.code===stock.code);
      const returned = prev===0 && (old?.kind==='return'||a.slice(0,-2).some(n => n>0));
      if (prev===0) added++;
      if (returned) returns++;
      const tone = prev===null?'missing':!prev?'new':diff>0?'up':diff<0?'down':'flat';
      const label = prev===null?'待核':!prev?(returned?'重回榜':old?.kind==='first'?'首次入榜':'首见待核'):diff>0?'↑'+diff:diff<0?'↓'+(-diff):'持平';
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
    if (history[prevDate]) summary.append(make('b','','新入榜 '+added+(returns?'（含回榜 '+returns+'）':'')+' · 新进前十 '+top));
    if (absent.length) summary.append(make('span','cr-warn',(loading?'补读中 ':'缺排名 ')+absent.map(md).join('、')+'（?）'));
    const foot = card.querySelector(':scope > p.muted');
    if (foot && !foot.querySelector('.cr-note')) foot.prepend(make('span','cr-note','昨指上一交易日。排名从左到右，– 表示未入池，? 表示缺数据。新入榜含重新入池。重回榜按完整历史核实，历史不足标首见待核。新进前十含新入榜。'));
  }
  draw(days.some(d=>!history[d]));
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
          data.ranks[today].join(',') !== history[today].join(',')) return;
      if(data.schema===3 && data.changes?.[today] && Array.isArray(data.follow) &&
         Array.isArray(data.offList) && Array.isArray(data.funnel)) full=data;
      for (const d of days) {
        const codes = data.ranks[d];
        if (d === today || !valid(codes)) continue;
        history[d] = codes;
        for (const c of codes) if (!names[c] && typeof data.names?.[c] === 'string') names[c] = data.names[c];
      }
    } catch {} finally {
      clearTimeout(timer);
      draw();
      root.dispatchEvent(new CustomEvent("cvcp-history",{detail:full}));
    }
  }
  await fill();
})();
