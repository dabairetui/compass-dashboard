// Local-only browser check. Pass a path as argv[2] to use an independent build artifact.
const {chromium}=require('playwright-core');
const {readFileSync,existsSync}=require('node:fs');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const root=resolve(__dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const v=JSON.parse(read('data/vcp.js').replace(/^window\.VCP\s*=\s*/,'').trim().replace(/;$/,''));
const path=process.argv[2]||resolve(root,'data/cvcp-daily.json');
const real=existsSync(path);
if(process.argv[2]&&!real)throw Error('Daily file missing');
const sample=real?JSON.parse(readFileSync(path,'utf8')):(()=>{
  const rows=v.tiers.list.slice(1).map((x,i)=>({...x,rank:i+1}));
  const asof=v.tiers.asof, history=JSON.parse(read('data/cvcp-history.json')).ranks;
  history[asof]=rows.map(x=>x.code);
  return {schema:1,asof,history,rows,weekly:v.state.watchlist_date.slice(0,10),
    coverage:{universe:4606,quotes:4605,evaluated:3200,missing:1}};
})();
const run=async(browser,width,mode)=>{
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',
    colorScheme:width===390?'dark':'light'});
  page.setDefaultTimeout(8000);
  const errors=[],attempts=[];
  page.on('pageerror',e=>errors.push(e.message));
  const origin='http://127.0.0.1:5173';
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname.endsWith('/cvcp-daily.json')){
      const source=url.origin===origin?'local':url.host==='api.github.com'?'api':'raw';
      attempts.push(source);
      return route.fulfill({headers:{'access-control-allow-origin':'*'},json:source===mode?sample:{...sample,asof:'2000-01-01'}});
    }
    const file=resolve(root,'.'+url.pathname);
    if(url.origin!==origin||!file.startsWith(root+'/')||!existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await page.goto(origin+'/index.html#vcp');
  const daily=mode!=='stale', list=daily?sample.rows:v.tiers.list;
  const board=page.locator('#vcp .cv-board');
  await page.locator('#vcp .cv-board[data-mode="'+(daily?'daily':'formal')+'"] .cr-summary').waitFor();
  assert.equal(await page.locator('#vcp h1').innerText(),'Cvcp');
  assert.equal(await page.title(),'Cvcp · 小小白');
  assert.equal(attempts.at(-1),daily?mode:'api');
  const sub=await board.locator('.head .muted').innerText();
  assert(sub.includes(list.length+' 只'));assert(sub.includes(daily?'更新':'日筛待核'));
  const rows=board.locator('.rk');
  assert.deepEqual(await rows.evaluateAll(xs=>xs.map(x=>x.dataset.code)),list.map(x=>x.code));
  assert(await board.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
  if(list.length){
    const first=rows.first();
    assert.equal(await first.locator('.no').innerText(),'1');
    assert((await first.locator('.nm').innerText()).includes(list[0].name));
    if(list.length>=5)assert(await rows.evaluateAll(a=>a[4].getBoundingClientRect().bottom-a[0].getBoundingClientRect().top<500));
    if(daily && list.some(x=>x.tier===4&&x.close>0)){
      const last=board.locator('.rk.t4').first();
      assert.equal(await last.locator('.tc').innerText(),'待评级');
      await last.click();
      await board.locator('.kp .cr-detail').waitFor();
      await last.click();
    }
    await first.click();
    await board.locator('.kp .cr-detail').waitFor();
    await board.locator('[data-f="t12"]').click();
    assert.equal(await board.locator('.rk:visible').count(),list.filter(x=>x.tier<=2).length);
    await board.locator('[data-f="all"]').click();
    assert.equal(await board.locator('.rk:visible').count(),list.length);
  }
  if(daily){
    await board.locator('.cr-scope summary').click();
    assert((await board.locator('.cr-scope').innerText()).includes('正式周筛'));
    await board.locator('.cr-follow summary').click();
    await board.locator('.cr-list').waitFor();
  }
  const panel=page.locator('#vcp .ct-panel');
  await panel.locator(':scope > summary').click();
  await panel.locator('.ct-review').waitFor();
  assert((await page.locator('#vcp .cf-brief').innerText()).includes('冻结'));
  assert.deepEqual(await page.evaluate(()=>[window.VCP.state.plan,window.VCP.state.positions,window.VCP.tiers.list.map(r=>r.code)]),
    [v.state.plan,v.state.positions,v.tiers.list.map(r=>r.code)]);
  for(const view of ['app','bd','vcp']){
    await page.locator('[data-view="'+view+'"]').click();
    await page.locator('#'+view+' h1').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',width,mode,real?'snapshot':'fixture',sub);
  await page.close();
};
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
  try{for(const [width,mode] of [[320,'raw'],[390,'api'],[1280,'local'],[390,'stale']])await run(browser,width,mode)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
