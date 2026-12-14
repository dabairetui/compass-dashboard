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
    return valid(codes) ? codes : null;
  }
  // First paint on a new device. Final post-close snapshots in this site's Git history, in rank order.
  const seed = {"2026-12-08":["sh605296","sh600377","sh601598","sh601169","sh601825","sz002966","sz000429","sh603268","sh601665","sh600674","sh600886","sz300759","sh603587","sh600012","sh600885","sh601988","sh601728","sz002242","sz002086","sz300949","sz300369","sz000530","sz300829","sz002164","sh603261","sh605577","sz002708","sz001201","sh603956","sh601886","sz301313","sh603259","sz003033","sz002687","sz002832","sh603236","sz301529","sh600428","sh603233","sh605488","sz002774","sz300613","sz002003","sz301376","sz301381","sz300154","sz300688","sh601998","sh603198","sz002293","sz300832","sh601083","sz300234","sh601328","sh603129","sh600801","sh603565","sh603369","sh600267","sz002422","sh603939","sh600177","sh603893","sh600887","sh603713","sz001872","sh600400","sz002948","sh603175","sh601398","sh600901","sh601919","sh603466","sh601009","sh601156","sz301448","sh601939","sh601288","sh601766","sh603658","sh600919","sh600018","sh600398","sz003013","sh600025","sz301015","sh603373","sh601000","sz000333","sh601838","sz002142","sh601107","sh600285","sh600566","sh603338","sz002563","sz001965","sh600189","sz000026","sh601298","sz000593","sh600060","sh603317","sz002452","sz300628","sz300866","sh601088","sz300878","sz000690","sh601918","sh600483","sh600642","sh601225","sz002520","sh600381","sz002579","sz002718","sh600236","sz000700","sz300504"],"2026-12-09":["sh600236","sh601825","sh605296","sh601169","sh601598","sz002966","sh600377","sh600674","sh601665","sz000429","sh600885","sz300759","sh600886","sh601088","sh601988","sh600012","sh601728","sh601328","sh603587","sz002242","sz002086","sz300949","sz300369","sz000530","sz300829","sz002164","sh603261","sh605577","sz002708","sz001201","sh603956","sh601886","sz301313","sh603259","sz003033","sz002687","sz002832","sh603236","sz301529","sh600428","sh603233","sh605488","sz002774","sz300613","sz002003","sz301376","sz301381","sz300154","sz300688","sh601998","sh603198","sz002293","sz300832","sh601083","sz300234","sh603129","sh600801","sh603565","sh603369","sh603268","sh600267","sz002422","sh603939","sh600177","sh603893","sh600887","sh603713","sz001872","sh600400","sz002948","sh603175","sh601398","sh600901","sh601919","sh603466","sh601009","sh601156","sz301448","sh601939","sh601288","sh601766","sh603658","sh600919","sh600018","sh600398","sz003013","sh600025","sz301015","sh603373","sh601000","sz000333","sh601838","sz002142","sh601107","sh600285","sh600566","sh603338","sz002563","sz001965","sh600189","sz000026","sh601298","sz000593","sh600060","sh603317","sz002452","sz300628","sz300866","sz300878","sz000690","sh601918","sh600483","sh600642","sh601225","sz002520","sh600381","sz003030","sz002579","sz002718","sz000700","sz300504"],"2026-12-10":["sh605296","sh601825","sh600236","sh601169","sz000429","sz000333","sh603587","sh601598","sh600377","sz300759","sh600674","sh600885","sh601988","sh600886","sh601998","sh600012","sh601328","sh601728","sz002242","sz002086","sz300949","sz300369","sz002724","sz000530","sz300829","sz002164","sh603261","sh605577","sz002708","sz001201","sh603956","sh601886","sz301313","sz300473","sh603259","sz003033","sz002687","sz002832","sh603236","sz301529","sh600428","sh603233","sz002872","sh605488","sz002774","sz300613","sz002003","sz301376","sz301381","sz300154","sz300688","sh603198","sz002293","sz300832","sh603657","sh601083","sz300234","sh603129","sh600801","sh603565","sh603369","sh603268","sh600267","sz002422","sh603939","sh600177","sh603893","sh600887","sh603713","sz001872","sh600400","sz002948","sh603175","sh601398","sh600901","sh601919","sh603466","sz002966","sh601009","sh601156","sz301448","sh601939","sh601288","sh601766","sh603658","sh600919","sh600018","sh600398","sz003013","sh600025","sz301015","sh603373","sh601000","sh601838","sz002142","sh601107","sh600285","sh600566","sh603338","sz002563","sz001965","sh600189","sh601665","sz000026","sh601298","sz000593","sh600060","sh603317","sz002452","sz300628","sz300866","sh601088","sz300878","sz000690","sh601918","sh600483","sh600642","sh601225","sz002520","sh600381","sz003030","sz002579","sz002718","sz000700","sz300504"],"2026-12-11":["sh605296","sz000333","sh603587","sh601169","sh601665","sh600012","sh601598","sh600674","sh600885","sh601398","sh600377","sh601088","sh601998","sh601988","sh601328","sz300759","sz002242","sz002086","sz000530","sz300369","sz300949","sz002708","sz300829","sz002164","sh605577","sz301529","sz001201","sz003033","sh603956","sh600467","sh601886","sz300765","sz002687","sh603261","sz300473","sh600428","sz300154","sh603259","sz003013","sz002003","sz300832","sz002832","sh601083","sh600801","sh603233","sh605488","sh603466","sh603198","sz301376","sh603236","sz001872","sh603129","sz300613","sz300688","sh603939","sh603657","sh600887","sz301313","sz002293","sh603338","sh603369","sh603893","sz301381","sh603268","sh601156","sh603658","sh600177","sh601919","sz300628","sh600285","sh600901","sz301448","sh603565","sh603713","sz000026","sz301015","sh600566","sh601766","sz002966","sz002422","sh600018","sh601000","sh600025","sh600398","sh601107","sz000700","sh601009","sz002563","sh603175","sh600919","sh600189","sz002948","sh601298","sz001965","sh601939","sz000429","sz002142","sh601225","sz000690","sh601838","sh603317","sh601288","sh600060","sz002520","sz300866","sz002452","sh600642","sh600381","sh600236","sh600483","sh601918","sz003030","sz300504","sh603990","sz002718"],"2026-12-14":["sh605296","sz000333","sh601825","sh601169","sh601598","sh600674","sh600885","sh601398","sz300759","sh601998","sh601328","sh600483","sz002242","sz002086","sz000530","sz300369","sz300949","sz002708","sz300829","sz002164","sh605577","sh603151","sz301529","sz001201","sz300363","sz003033","sz300741","sh603956","sh600467","sh601886","sz300765","sh600356","sz003032","sz002687","sh603261","sz300473","sh600428","sz300154","sh603883","sh603259","sz003013","sz002003","sz300832","sz002832","sh601083","sh600801","sh603983","sh603233","sh601900","sh605488","sh603466","sz001328","sh603198","sz301376","sh603236","sz001872","sh603129","sz300613","sz300688","sh603939","sh603587","sh603657","sh600887","sz301313","sz002293","sz300760","sh603338","sh603369","sh603893","sz301381","sh600267","sh603268","sh600892","sh601156","sh603658","sh600400","sh600479","sh600177","sh601919","sz300628","sh600285","sh603170","sh600901","sz301448","sh603565","sh603713","sz000026","sz301015","sh603355","sh600566","sh601766","sz002966","sz002422","sh600018","sh601000","sh600025","sh600398","sh601107","sz000700","sh601009","sh600377","sz002563","sh603175","sh600919","sh600189","sh601988","sz002948","sh601298","sz001965","sh601939","sh601088","sh600012","sz000429","sz002142","sh601225","sz000690","sh601838","sh603317","sh601288","sh603880","sh600060","sz002520","sh603886","sz300866","sz002452","sh601665","sh600642","sh600381","sz300307","sh600236","sh603270","sh601918","sz300234","sz002472","sh603595","sz003030","sz300504","sh603990","sz002718","sh603608","sz301072"]};
  const key = 'compass.cvcp.rank.v1';
  const history = {};
  let cached = {};
  try { cached = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  for (const d of days) {
    const codes = d === today ? snapshot(v,d) : seed[d] || cached[d];
    if (valid(codes)) history[d] = codes;
  }
  if (!history[today]) return;
  function save() {
    try {
      const other = JSON.parse(localStorage.getItem(key)) || {};
      const keep = Object.keys({...other,...history}).filter(dayOK).sort().slice(-6);
      const out = {};
      for (const d of keep) if (valid(history[d] || other[d])) out[d] = history[d] || other[d];
      localStorage.setItem(key, JSON.stringify(out));
    } catch {} // A disabled cache must not disable the board.
  }
  save();
  const card = board.closest('section');
  const rows = [...board.querySelectorAll('.rk')];
  if (!card || rows.length !== v.tiers.list.length || rows.some((li,i) => li.dataset.code !== history[today][i])) return;
  board.dataset.history = 'v1';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'cvcp-rank.css';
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
  const heading = root.querySelector('h1');
  if (heading) heading.textContent = 'Cvcp · 波动收缩突破';
  const tab = document.querySelector('a[data-view="vcp"]');
  if (tab?.lastChild?.nodeType === 3) tab.lastChild.textContent = 'Cvcp 突破';
  if (location.hash === '#vcp' && heading && document.getElementById('navtitle'))
    document.getElementById('navtitle').textContent = heading.textContent;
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
  const prevDate = days[days.length-2];
  function draw(loading=false) {
    const ranks = days.map(d => history[d] && new Map(history[d].map((code,i)=>[code,i+1])));
    let added = 0, top = 0;
    for (const node of nodes) {
      const {move,track,stock} = node;
      const a = node.ranks = ranks.map(map => map ? map.get(stock.code) || 0 : null);
      const prev = a[a.length-2] ?? null, diff = prev - stock.rank;
      const entrant = stock.rank<=10 && prev!==null && (!prev || prev>10);
      if (entrant) top++;
      if (prev===0) added++;
      const tone = prev===null?'missing':!prev?'new':diff>0?'up':diff<0?'down':'flat';
      const label = prev===null?'待核':!prev?'新入榜':diff>0?'↑'+diff:diff<0?'↓'+(-diff):'持平';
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
      if (entrant && prev) track.append(make('em','cr-ten','新进前十'));
      detail(node);
    }
    const absent = days.filter(d=>!history[d]);
    summary.replaceChildren(make('span','','近'+days.length+'日排名 · '+md(days[0])+'–'+md(today)));
    if (history[prevDate]) summary.append(make('b','','新入榜 '+added+' · 新进前十 '+top));
    if (absent.length) summary.append(make('span','cr-warn',(loading?'补读中 ':'缺排名 ')+absent.map(md).join('、')+'（?）'));
    const foot = card.querySelector(':scope > p.muted');
    if (foot && !foot.querySelector('.cr-note')) foot.prepend(make('span','cr-note','昨指上一交易日。排名从左到右，– 表示未入池，? 表示缺数据。新入榜含重新入池，新进前十含新入榜。'));
  }
  draw(days.some(d=>!history[d]));
  for (const n of nodes) {
    n.li.addEventListener('click',()=>detail(n));
    n.li.addEventListener('keydown',e=>{if (e.key==='Enter'||e.key===' ') detail(n);});
  }
  card.querySelector('.flt')?.addEventListener('click',e=>{
    if (e.target.closest('button')) for (const {li} of nodes) li.setAttribute('aria-expanded','false');
  });
  // A first visit or skipped trading day may leave gaps. Read only this public site's
  // published snapshots. Never execute historical scripts or interpolate missing ranks.
  async function get(url,headers={}) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),9000);
    try {
      const r = await fetch(url,{headers,signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if (!r.ok) throw Error('unavailable');
      return await r.text();
    } finally {clearTimeout(timer);}
  }
  async function fill() {
    const gaps = days.filter(d=>!history[d]).reverse();
    if (!gaps.length) return;
    const repo = 'dabairetui/compass-dashboard';
    const url = 'https://api.github.com/repos/'+repo+'/commits?sha=main&path=data%2Fvcp.js&per_page=60&since='+gaps[gaps.length-1]+'T06:00:00Z&until='+today+'T06:00:00Z';
    try {
      const commits = JSON.parse(await get(url));
      for (const date of gaps) {
        const source = commits.find(c => /^[0-9a-f]{40}$/.test(c.sha) &&
          c.commit?.committer?.date >= date+'T07:00:00Z' && c.commit.committer.date < date+'T16:00:00Z');
        if (!source) continue;
        try {
          const raw = await get('https://api.github.com/repos/'+repo+'/contents/data/vcp.js?ref='+source.sha,
            {Accept:'application/vnd.github.raw+json'});
          const match = raw.match(/^\s*window\.VCP\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
          const values = match && snapshot(JSON.parse(match[1]),date);
          if (values) { history[date] = values; save(); draw(true); }
        } catch {} // Only affected dates remain unknown.
      }
    } catch {} finally { draw(); }
  }
  if (location.hash==='#vcp') fill();
  else window.addEventListener('hashchange',function open() {
    if (location.hash==='#vcp') { window.removeEventListener('hashchange',open); fill(); }
  });
})();
