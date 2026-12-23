/* 冰点低吸短线标签页：数据来自 data/bingdian.js（window.BINGDIAN），由独立账本每日盘后生成 */
(function(){
const el=document.getElementById("bd");if(!el)return;
const B=window.BINGDIAN;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const f2=x=>Number(x).toLocaleString("zh-CN",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=(x,d=2)=>x==null||isNaN(x)?"—":(x>=0?"+":"")+(x*100).toFixed(d)+"%";
const cls=x=>x>0?"pos":x<0?"neg":"";
const md=d=>d?esc(String(d).slice(5)):"—";
const bj=s=>{const m=String(s||"").match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/);return m?m[2]+"-"+m[3]+" "+m[4]+":"+m[5]:esc(s)};
const stk=(c,n)=>'<b>'+esc(n)+'</b> <small class="muted">'+esc(c)+'</small>';
const sec=(t,b,sub)=>'<section class="card"><div class="head"><h2>'+t+'</h2>'+(sub?'<span class="muted small">'+sub+'</span>':'')+'</div>'+b+'</section>';
const fold=(t,b)=>'<section class="card fold"><details><summary>'+t+'</summary><div class="fb">'+b+'</div></details></section>';
if(!B||!B.state){el.innerHTML='<h1>小小白·冰点低吸短线</h1><div class="bar"><span class="pill warn">暂无数据</span><span>冰点短线账户还没有生成看板数据。</span></div>';return}
const S=B.state,G=B.gate||{},P=B.plan||{},R=B.rules||{},th=G.threshold==null?-0.01:G.threshold;
const nav=B.nav||[],last=nav[nav.length-1]||[],br=last[2]==null?null:last[2];
function curve(rows,label){
  if(rows.length<2)return '<p class="muted small">净值曲线至少要两个交易日才能画出，开户后第二个交易日起显示。</p>';
  const a=rows.map(r=>100*(1+r[1])),b=rows.map(r=>r[2]==null?null:100*(1+r[2])),all=a.concat(b.filter(v=>v!=null));
  const lo=Math.min(...all)-0.5,hi=Math.max(...all)+0.5,W=640,H=190,L=44,Rr=10,T=10,Bt=22,n=a.length-1;
  const x=i=>L+(W-L-Rr)*i/n,y=v=>T+(H-T-Bt)*(1-(v-lo)/(hi-lo));
  const pl=s=>s.map((v,i)=>v==null?null:x(i).toFixed(1)+","+y(v).toFixed(1)).filter(Boolean).join(" ");
  let g="";for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3;g+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="var(--line)"/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" fill="var(--muted)">'+v.toFixed(1)+'</text>'}
  g+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(100)+'" y2="'+y(100)+'" stroke="var(--muted)" stroke-width=".6"/>';
  g+='<text x="'+L+'" y="'+(H-5)+'" font-size="11" fill="var(--muted)">'+esc(rows[0][0])+'</text><text x="'+(W-Rr)+'" y="'+(H-5)+'" text-anchor="end" font-size="11" fill="var(--muted)">'+esc(rows[n][0])+'</text>';
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+label+'净值与沪深300对比" style="width:100%;height:auto">'+g+'<polyline fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3" points="'+pl(b)+'"/><polyline fill="none" stroke="var(--accent)" stroke-width="2.2" points="'+pl(a)+'"/></svg><div class="legend"><span style="color:var(--accent)">━ 账户</span><span>┅ 沪深300</span><span>起点 = 100</span></div>';
}
function gateChart(hs){
  if(!hs.length)return '';
  const W=640,H=150,L=40,Rr=8,T=8,Bt=20,n=hs.length,vals=hs.map(r=>r[1]*100);
  const hi=Math.max(1,...vals)+0.3,lo=Math.min(th*100-0.5,...vals)-0.3,y=v=>T+(H-T-Bt)*(hi-v)/(hi-lo),bw=(W-L-Rr)/n;
  let g='';[hi,0,th*100,lo].forEach((v,k)=>{if(k==0||k==3)return;g+='<line x1="'+L+'" x2="'+(W-Rr)+'" y1="'+y(v).toFixed(1)+'" y2="'+y(v).toFixed(1)+'" stroke="'+(k==2?'var(--down)':'var(--line)')+'"'+(k==2?' stroke-dasharray="5 3"':'')+'/><text x="'+(L-5)+'" y="'+(y(v)+4).toFixed(1)+'" text-anchor="end" font-size="11" fill="'+(k==2?'var(--down)':'var(--muted)')+'">'+v.toFixed(0)+'%</text>'});
  hs.forEach((r,i)=>{const v=r[1]*100,x0=L+i*bw+bw*0.15,hit=r[1]<=th,y0=y(Math.max(0,v)),y1=y(Math.min(0,v));
    g+='<rect x="'+x0.toFixed(1)+'" y="'+y0.toFixed(1)+'" width="'+(bw*0.7).toFixed(1)+'" height="'+Math.max(1,y1-y0).toFixed(1)+'" fill="'+(hit?'var(--down)':v>=0?'var(--up)':'var(--muted)')+'" opacity="'+(hit?1:.45)+'"><title>'+esc(r[0])+' 平均涨跌 '+v.toFixed(2)+'%</title></rect>'});
  g+='<text x="'+L+'" y="'+(H-4)+'" font-size="11" fill="var(--muted)">'+esc(hs[0][0])+'</text><text x="'+(W-Rr)+'" y="'+(H-4)+'" text-anchor="end" font-size="11" fill="var(--muted)">'+esc(hs[n-1][0])+'</text>';
  const hits=hs.filter(r=>r[1]<=th).length;
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="近'+n+'个交易日冰点读数" style="width:100%;height:auto">'+g+'</svg><div class="legend"><span style="color:var(--down)">█ 到冰点（≤ '+(th*100).toFixed(0)+'%）</span><span>近 '+n+' 个交易日到冰点 '+hits+' 天</span></div>';
}
const runs=(B.runs||[]).slice().reverse();
const adjusted=runs.some(r=>r.day===S.last_day&&r.post_close);
const add=R.limit_add_cents?'后再加 '+(R.limit_add_cents/100).toFixed(2)+' 元':'';
const pos=B.positions||[],tr=(B.trades||[]).slice().reverse();
const bought=pos.filter(p=>p.entry_day===S.last_day).length;
const sold=tr.filter(t=>t.exit_day===S.last_day).length;
const paused=S.paused,ex=br==null?null:S.ret-br;
let h='<header class="vh"><div><h1>小小白·冰点低吸短线</h1><p class="muted small">纯模拟交易，不连接券商 · 初始 '+f2(B.capital)+' 元 · '+md(B.opened_on)+' 开户</p></div><div class="vpills"><span class="pill">结算至 '+esc(S.last_day)+'</span><span class="pill '+(paused?'bad':'ok')+'">'+(paused?'回撤到 10%，暂停新开仓':'正常运行')+'</span></div></header>';
h+='<section class="card hero"><div class="hnav"><span>净资产</span><b>'+f2(S.equity)+'</b><em class="'+cls(S.ret)+'">'+pct(S.ret)+'</em></div><div class="kv"><div><span>同期沪深300</span><b class="'+cls(br)+'">'+pct(br)+'</b></div><div><span>超额</span><b class="'+cls(ex)+'">'+pct(ex)+'</b></div><div><span>当前回撤</span><b>'+(S.dd*100).toFixed(2)+'%</b></div><div><span>最大回撤</span><b>'+(S.mdd*100).toFixed(2)+'%</b></div><div><span>持仓</span><b>'+pos.length+' / '+(R.slots||5)+'</b></div><div><span>已平仓</span><b>'+S.closed+' 笔'+(S.closed?' · 赚 '+S.wins:'')+'</b></div></div>'+
  '<p class="small">'+md(S.last_day)+(adjusted?' 收盘后追溯模拟':' 已结算')+' · 买入 <b>'+bought+'</b> 笔 · 卖出 <b>'+sold+'</b> 笔</p>'+
  (adjusted?'<p class="small muted">挂单价每股上调 '+(R.limit_add_cents/100).toFixed(2)+' 元，保留下穿 0.2% 的条件。</p>':'')+'</section>';
if(pos.length){
  const cell=(a,b)=>'<td style="padding:7px 3px">'+a+'<br><small class="muted">'+b+'</small></td>';
  const rows=pos.map(p=>'<tr>'+cell('<b>'+esc(p.name)+'</b>',esc(p.code))+
    cell(p.shares.toLocaleString('zh-CN'),md(p.entry_day))+
    cell((p.buy??p.price).toFixed(2),p.price.toFixed(4))+cell(p.last.toFixed(2),p.stop.toFixed(2))+
    cell('<b class="'+cls(p.net_pnl??p.pnl_pct)+'">'+(p.net_pnl==null?'—':f2(p.net_pnl))+'</b>',pct(p.pnl_pct))+'</tr>').join('');
  h+=sec('已买入持仓','<div class="tw"><table><tr>'+['股票<br>代码','股数<br>买入日','成交<br>成本','收盘<br>止损','净浮盈亏<br>较成本'].map(t=>'<th style="padding:4px 3px">'+t+'</th>').join('')+'</tr>'+rows+'</table></div>'+
    '<p class="muted small">净浮盈亏已扣买入费用和滑点。下一交易日跌到成本下方 6% 止损，否则收盘卖出。停牌或一字跌停顺延。</p>',
    '可用现金 '+f2(S.cash)+' 元');
}
const hs=G.history||[],today=hs[hs.length-1];
h+=sec(B.plan?'冰点读数':'上次冰点读数',(today?'<div class="hnav" style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><b class="big '+cls(today[1])+'">'+pct(today[1])+'</b><span class="muted">'+esc(today[0])+' 股票池 '+today[2]+' 只的平均涨跌 · 冰点线 '+(th*100).toFixed(0)+'% · '+(today[1]<=th?'<b class="neg">到了</b>':'没到')+'</span></div>':'')+gateChart(hs)+'<p class="muted small">股票池每个交易日收盘后从全市场按规则重算：主板＋创业板，剔除 ST 和退市股、上市不足 120 天、近 20 日日均成交额不足 1 亿元、股价低于 3 元、当天没成交的股票。</p>','只有到冰点的第二天才挂单');
let pb;
if(!B.plan)pb='<p>等待全市场收盘数据，再计算冰点读数和下一交易日计划。</p>';
else if(!P.gate_hit)pb='<p>'+md(P.made_on)+' 未到冰点，下一交易日<b>不挂单</b>。</p>';
else{
  const it=P.items||[];
  // 冻结限价以分计，显示未除权时满足下穿条件的最高整分价。
  const gate=limit=>(Math.floor(Math.round(limit*100)*(1-R.through))/100).toFixed(2);
  const row=(x,k)=>'<tr><td style="padding-right:2px">'+(k+1)+'</td><td style="text-align:left;padding-left:4px"><b>'+esc(x.name)+'</b><br><small class="muted">'+esc(x.code)+'</small></td><td>'+Number(x.limit).toFixed(2)+'</td><td><b>'+gate(x.limit)+'</b></td><td class="'+cls(x.r5)+'">'+pct(x.r5,1)+'</td></tr>';
  const hd='<tr><th style="padding-right:2px">序</th><th style="text-align:left;padding-left:4px">股票</th><th>挂单价</th><th>门槛价</th><th>近5日</th></tr>';
  pb=(paused?'<div class="note bad">账户已暂停开仓，以下名单仅供记录。</div>':'<p>已触发冰点 · 拟挂 '+it.length+' 只，最多买入 '+R.slots+' 只，每只约 '+f2(S.equity/R.slots)+' 元。</p>')+
    '<p class="small muted">挂单价取 '+md(P.made_on)+' 收盘价的 95%，向下取到分'+add+'。次日最低价须不高于门槛价（挂单价再下浮 0.2%），除权除息时折算。</p>'+
    '<div class="tw"><table>'+hd+it.slice(0,10).map(row).join("")+'</table></div>'+
    (it.length>10?'<details><summary class="muted small">展开其余 '+(it.length-10)+' 只</summary><div class="tw"><table>'+hd+it.slice(10).map((x,k)=>row(x,k+10)).join("")+'</table></div></details>':'');
}
h+=sec('下一交易日计划',pb,!B.plan?'待生成':'冻结于 '+bj(P.frozen_at)+' · 哈希 '+esc(String(P.sha256||"").slice(0,10)));
const empty=pos.length?'已买入 '+pos.length+' 只，尚未平仓。':'截至 '+md(S.last_day)+' 尚无买入记录。';
h+=sec('已平仓明细',tr.length?'<div class="tw"><table><tr><th style="text-align:left">股票</th><th>买入</th><th>买入价</th><th>卖出</th><th>卖出价</th><th>原因</th><th>盈亏</th></tr>'+tr.map(t=>'<tr><td style="text-align:left">'+stk(t.code,t.name)+'</td><td>'+md(t.entry_day)+'</td><td>'+Number(t.buy).toFixed(2)+'</td><td>'+md(t.exit_day)+'</td><td>'+Number(t.sell).toFixed(2)+'</td><td>'+esc(t.why)+'</td><td class="'+cls(t.ret)+'">'+pct(t.ret,1)+'<br><small>'+(t.pnl>0?'+':'')+Math.round(t.pnl).toLocaleString()+' 元</small></td></tr>').join("")+'</table></div>':'<p class="muted">'+empty+'</p>',tr.length?'共 '+tr.length+' 笔 · 赚钱 '+S.wins+' 笔':'');
h+=sec('净值曲线',curve(nav,"账户"),'自 '+md(B.opened_on)+' 开户起');
const RP=B.replay;
if(RP){let b='<div class="note">按各交易日的规则回放，不含收盘后追溯调整。规则制定时已参考过这段行情，回放收益可能偏高。</div>';
  const bend=RP.curve.length?RP.curve[RP.curve.length-1][2]:null;
  b+='<div class="kv"><div><span>回放收益</span><b class="'+cls(RP.ret)+'">'+pct(RP.ret,1)+'</b></div><div><span>同期沪深300</span><b class="'+cls(bend)+'">'+pct(bend,1)+'</b></div><div><span>最大回撤</span><b>'+(RP.mdd*100).toFixed(1)+'%</b></div><div><span>交易</span><b>'+RP.trades+' 笔 · 胜率 '+(RP.win*100).toFixed(0)+'%</b></div><div><span>每笔平均</span><b class="'+cls(RP.avg_ret)+'">'+pct(RP.avg_ret)+'</b></div><div><span>止损</span><b>'+RP.stops+' 笔</b></div></div>';
  b+=curve(RP.curve,"历史回放");
  b+='<div class="tw"><table><tr>'+RP.months.map(m=>'<th>'+(+m[0].slice(5))+'月</th>').join("")+'</tr><tr>'+RP.months.map(m=>'<td class="'+cls(m[1])+'">'+pct(m[1],1)+'</td>').join("")+'</tr></table></div>';
  const tl=(RP.trade_list||[]).slice().reverse();
  if(tl.length)b+='<details><summary class="muted small">回放的全部 '+tl.length+' 笔交易</summary><div class="tw"><table><tr><th style="text-align:left">股票</th><th>买入</th><th>买入价</th><th>卖出</th><th>卖出价</th><th>原因</th><th>收益</th></tr>'+tl.map(t=>'<tr><td style="text-align:left">'+stk(t[3],t[2])+'</td><td>'+md(t[0])+'</td><td>'+Number(t[4]).toFixed(2)+'</td><td>'+md(t[1])+'</td><td>'+Number(t[5]).toFixed(2)+'</td><td>'+esc(t[6])+'</td><td class="'+cls(t[7])+'">'+pct(t[7],1)+'</td></tr>').join("")+'</table></div></details>';
  h+=sec('历史回放（非正式业绩）',b,md(RP.start)+' → '+md(RP.end)+' · '+RP.days+' 个交易日');}
h+=fold('规则摘要（方案A）','<div class="md"><ul><li>股票池：每个交易日收盘后从全市场重算，主板＋创业板，剔除 ST 和退市股、上市不足 120 天、近 20 日日均成交额不足 1 亿元、股价低于 3 元、当天没成交的股票。</li><li>冰点开关：股票池当天平均涨跌 ≤ -1% 才给下一交易日挂单，否则不挂单。</li><li>选股：股票池里近 20 日波动最低的 30%，按近 5 日涨跌从低到高取前 50 只。</li><li>挂单价按收盘价的 95% 向下取到分'+add+'。次日最低价须下穿限价至少 0.2%，按开盘价和限价中的低价模拟成交。一字板、停牌不成交。最多 5 只，每只约总资产的 1/5。</li><li>卖出：买入后的下一个交易日卖出；跌到成本 -6% 止损，否则按收盘价卖出。</li><li>风控：总资产从高点回撤 10% 暂停新开仓，等大白确认后恢复。</li><li>费用：佣金万3最低5元、过户费十万分之一、卖出印花税万5、双边滑点 0.1%。</li><li>每日按冻结计划结算。经授权的收盘后追溯模拟单独记录，不纳入历史回放。</li></ul></div>');
h+=fold('运行记录',runs.length?'<div class="tw"><table><tr><th>交易日</th><th>运行时间（北京）</th><th>说明</th></tr>'+runs.map(r=>'<tr><td>'+esc(r.day)+'</td><td>'+bj(r.ran_at||r.resumed_at)+'</td><td style="text-align:left">'+(r.post_close?'收盘后追溯模拟':r.opened?'开户':r.resumed_at?'确认后恢复新开仓':r.catch_up?'补跑':'正常结算')+'</td></tr>').join("")+'</table></div>':'<p class="muted">暂无</p>');
h+='<p class="muted small" style="text-align:center">数据生成于 '+bj(B.generated_at)+'（北京时间）</p>';
el.innerHTML=h;
})();

// All three panels share this entry point in the Mac-generated HTML.
// Keep display names independent of whether a day's rankings are available.
(() => {
  const names = {app:'C罗盘系统', vcp:'Cvcp', bd:'C冰点低吸短线'};
  for (const [id,name] of Object.entries(names)) {
    const title = document.querySelector('#'+id+' h1');
    if (title) title.textContent = name;
    const label = document.querySelector('a[data-view="'+id+'"]')?.lastChild;
    if (label?.nodeType === 3) label.textContent = id==='app'?'C罗盘':id==='bd'?'C冰点短线':name;
  }
  const refresh = () => {
    document.title = (location.hash==='#vcp'?names.vcp:location.hash==='#bd'?names.bd:names.app)+' · 小小白';
  };
  refresh();
  window.addEventListener('hashchange',refresh);
  if (!document.querySelector('#vcp .rank') || document.querySelector('script[src^="cvcp-rank.js"]')) return;
  const script=document.createElement('script');
  script.src='cvcp-rank.js' + (document.currentScript?.src.match(/\?v=[.0-9]+$/)?.[0] || '');
  document.head.append(script);
})();
