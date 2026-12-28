/* Read-only review of Cvcp events. Values are percentages, including all period returns. */
const tiers = {one:1, two:2, three:3};
const groups = {
  one:'一档 · 临近突破', two:'二档 · 正在收缩', three:'三档 · 未成形',
  first:'首次发现', candidate:'入榜跟踪', offlist:'离榜跟踪', return:'重回榜单',
  top:'新登第一', pivot:'首次越枢轴', breakout:'突破后 · 冻结买单'
};
const missing = {pending:'待次日开盘', late:'晚发排除', unverified:'发布时间待核', missing:'行情待核'};
const metrics = ['gain','high','low','daily'];
const periods = [1,3,5,10,20];
const short = date => date?.slice(5) || '—';
const pct = n => Number.isFinite(n) ? (n > 0 ? '+' : '') + n.toFixed(2) + '%' : '—';
const mean = xs => xs.length ? xs.reduce((a,b) => a+b, 0)/xs.length : null;
function el(tag, cls, text) {
  const item = document.createElement(tag);
  item.className = cls;
  if (text != null) item.textContent = text;
  return item;
}
function amount(value) {
  return el('b', value > 0 ? 'ct-rise' : value < 0 ? 'ct-fall' : '', pct(value));
}
function select(events, group, mode, term) {
  // Choose each stock's observation before considering its return or its current status.
  const matches = events.filter(e => e.group === group &&
    (!term || (e.name || '').toLowerCase().includes(term) || e.code.includes(term)));
  let items = matches;
  if (mode !== 'all') {
    const byCode = new Map();
    for (const event of matches) {
      const prior = byCode.get(event.code);
      if (!prior || (mode === 'first' ? event.signal < prior.signal : event.signal > prior.signal))
        byCode.set(event.code, event);
    }
    items = [...byCode.values()];
    if (mode === 'current') items = items.filter(e => {
      if (group === 'offlist') return !e.currentRank;
      if (group === 'top') return e.currentRank === 1;
      return e.currentRank > 0 && (!tiers[group] || e.currentTier === tiers[group]);
    });
  }
  return items.sort((a,b) => b.signal.localeCompare(a.signal) ||
    (a.rank || Infinity)-(b.rank || Infinity) || a.code.localeCompare(b.code));
}
function numbers(list, average) {
  const grid = el('div','ct-grid');
  const labels = average ? ['平均累计','平均最高','平均最低','平均日均'] : ['累计','最高','最低','复合日均'];
  metrics.forEach((key,i) => {
    const cell = el('span','');
    cell.append(el('small','',labels[i]), amount(mean(list.map(e => e[key]).filter(Number.isFinite))));
    grid.append(cell);
  });
  return grid;
}
function windows(list, average) {
  const grid = el('div','ct-grid ct-periods');
  periods.forEach((p,i) => {
    const sample = list.filter(e => e.status === 'valid' || e.status === 'missing')
      .map(e => e.returns?.[i]).filter(Number.isFinite);
    const cell = el('span','');
    cell.append(el('small','',p+'日'+(average ? ' · '+sample.length : '')), amount(mean(sample)));
    grid.append(cell);
  });
  return grid;
}
function summary(items, report) {
  const block = el('div','ct-stats');
  const valid = items.filter(e => e.status === 'valid');
  const up = valid.filter(e => e.gain > 0).length;
  const line = el('div','ct-line');
  line.setAttribute('role','status');
  line.append(el('b','','有效 '+valid.length+' / '+items.length),
    el('span','',valid.length ? '上涨 '+up+' 条 · '+(100*up/valid.length).toFixed(1)+'%' : '暂无完整收益'));
  block.append(line, numbers(valid,true), windows(items,true));
  const notes = [];
  for (const [status,label] of Object.entries(missing)) {
    const n = items.filter(e => e.status === status).length;
    if (n) notes.push(label+' '+n);
  }
  const seen = items.filter(e => e.seen).length;
  if (seen) notes.push('首见待核 '+seen);
  if (notes.length) block.append(el('p','ct-hint',notes.join(' · ')));
  if (report.gaps?.length) block.append(el('p','ct-hint','缺档 '+report.gaps.length+' 日，详见统计口径。'));
  return block;
}
function stock(e) {
  const box = el('details','ct-stock');
  const top = el('summary','');
  const id = el('span','ct-name');
  id.append(el('b','',e.name || e.code),el('small','',e.code.slice(-6)));
  const position = e.currentRank > 0 ? '现第'+e.currentRank+'名' : '现已离榜';
  const label = short(e.signal)+(e.seen ? ' 首见' : ' 信号');
  const time = el('span','ct-time');
  time.append(el('span','',label),el('small','',position));
  const result = el('span','ct-result');
  if (e.status === 'valid') result.append(amount(e.gain),el('small','',e.days+'日累计'));
  else result.append(el('small','ct-hint',missing[e.status] || '待核'));
  top.append(id,time,result);
  box.append(top);
  const meta = [e.code, e.signal+(e.seen ? ' 首见待核' : ' 信号')];
  if (e.rank > 0) meta.push('当时第'+e.rank+'名');
  if (e.currentRank > 0 && e.currentTier >= 1 && e.currentTier <= 3) meta.push('现'+['','一','二','三'][e.currentTier]+'档');
  box.append(el('p','ct-meta',meta.join(' · ')));
  if (e.start && e.open > 0) box.append(el('p','ct-meta',e.start+' 开盘 '+e.open.toFixed(2)+' 元起算'));
  if (e.status === 'valid') box.append(numbers([e],false),el('p','ct-meta','最高 '+e.peak+' · 最低 '+e.trough));
  else if (e.status === 'unverified') box.append(el('p','ct-hint','无法核实发布时间，未计入统计。'));
  else if (e.status === 'late') box.append(el('p','ct-hint','信号发布未早于次日开盘，排除该条。'));
  else if (e.status === 'missing') box.append(el('p','ct-hint','行情不完整，仅展示已核实的区间。'));
  box.append(windows([e],false));
  return box;
}

export function mountCvcpTracking(container, report) {
  const wrap = el('div','ct-review');
  const controls = el('div','ct-controls');
  const group = el('select','');
  group.setAttribute('aria-label','跟踪类别');
  for (const [key,title] of Object.entries(groups)) {
    if (key === 'breakout' && !report.events.some(e => e.group === key)) continue;
    const opt = el('option','',title);
    opt.value = key;
    group.append(opt);
  }
  const query = el('input','');
  query.type = 'search';
  query.placeholder = '名称或代码';
  query.setAttribute('aria-label','查找跟踪股票');
  controls.append(group,query);
  const bar = el('div','ct-mode');
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','统计范围');
  const output = el('div','ct-output');
  let mode = 'first';
  function draw() {
    const key = group.value;
    const single = key === 'first' || key === 'pivot';
    if (single && mode === 'all') mode = 'first';
    for (const button of bar.children) {
      const choice = button.value;
      button.hidden = choice === 'all' && single;
      button.textContent = choice === 'first' ? (tiers[key] ? '首次入档' : '每股首次') :
        choice === 'all' ? (tiers[key] ? '历次入档' : '历次记录') :
        tiers[key] ? '当前在档' : key === 'offlist' ? '当前离榜' : key === 'top' ? '当前第一' : '当前在榜';
      button.setAttribute('aria-pressed',String(mode === choice));
    }
    const list = select(report.events,key,mode,query.value.trim().toLowerCase());
    if (!list.length) {
      output.replaceChildren(el('p','ct-meta','当前筛选没有匹配记录。'));
      return;
    }
    const rows = el('div','ct-list');
    const more = el('button','ct-more');
    more.type = 'button';
    let shown = 0;
    function next() {
      for (const item of list.slice(shown,shown+8)) { rows.append(stock(item)); shown++; }
      more.hidden = shown >= list.length;
      more.textContent = '加载更多 · 已显示 '+shown+' / '+list.length;
    }
    more.addEventListener('click',next);
    next();
    output.replaceChildren(summary(list,report),rows,more);
  }
  for (const key of ['first','all','current']) {
    const button = el('button','');
    button.type = 'button';
    button.value = key;
    button.addEventListener('click',() => { mode = key; draw(); });
    bar.append(button);
  }
  const guide = el('details','ct-guide');
  guide.append(el('summary','','次日开盘起算 · 统计口径'),
    el('p','',report.from+' 至 '+report.asof+'。首日或缺档后按首次可见日标记，无法确认此前是否在档。首次越枢轴按收盘高于首次有效枢轴 0.1% 识别，冻结买单只代表计划。各档独立跟踪，连续同档只记一次，离开后再入另计。当前筛选每股取最近一次。'),
    el('p','','同一份日线中，信号后首个交易日开盘为起点，当天为第 1 日。累计到最新收盘，最高、最低按盘中价格，日均按交易日复利。各项等权平均，期限旁标明有效条数。缺价不补零，离榜后如缺日线，仅计入有完整行情的期限，部分均值可能偏向仍在榜的股票。未计费用及成交限制。'));
  if (report.gaps?.length) guide.append(el('p','ct-hint','缺档日期 '+report.gaps.join('、')));
  group.addEventListener('change',draw);
  query.addEventListener('input',draw);
  wrap.append(controls,bar,guide,output);
  draw();
  container.replaceChildren(wrap);
};
