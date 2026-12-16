const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 const p=await browser.newPage({reducedMotion:'reduce',hasTouch:true});
 const base='http://127.0.0.1:4173',url=base+'/kalkulator/',errors=[],audit=[],forms=[];
 const q=s=>p.locator(s),field=k=>q('#kw-in-'+k);
 p.setDefaultTimeout(12000);
 fs.mkdirSync('review',{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await p.route('**/*',route=>{
   const u=route.request().url();
   if(u.startsWith(base+'/')||u.startsWith('blob:'))return route.continue();
   if(u.startsWith('https://tally.so/')){
     forms.push(u);
     return route.fulfill({contentType:'text/html',body:'<p>Test provider</p>'});
   }
   return route.fulfill({body:''});
 });
 try{
  await p.goto(url);
  await q('[data-select=kwsp]').click();
  await q('#kw-chart canvas').waitFor();
  await p.goBack();await q('.ch-hero').waitFor();
  await p.goForward();await q('#kw-chart canvas').waitFor();
  assert.equal(await q('.am-invite').count(),1);
  assert.equal(await q('#kwsp-planner .rp-reports[open]').count(),1);
  assert.match(await q('#kw-elig').innerText(),/65,280/);
  assert.match(await q('#kw-plan').innerText(),/115,000/);
  assert.match(await q('#kw-results').innerText(),/508,484/);
  const details=q('#kw-results details').first();
  await details.locator('summary').click();
  assert.equal(await details.locator('table').first().locator('tbody tr').count(),20);
  assert.equal(await details.locator('table').last().locator('tbody tr').count(),80);
  assert.equal(await q('#kw-results table').first().locator('thead button').count(),10);
  await details.locator('summary').click();
  await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  for(const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]){
   await p.setViewportSize({width,height});
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.offsetWidth).map(x=>x.decode()))});
   for(const theme of ['light','dark']){
    await p.evaluate(t=>{document.documentElement.dataset.theme=t;scrollTo({top:0,behavior:'instant'})},theme);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:'review/kwsp-'+width+'-'+theme+'.png',fullPage:true});
    const issues=await p.evaluate(async()=> (await axe.run('#kwsp-planner',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
    audit.push({width,theme,issues});
    console.log(width,theme,issues);
   }
   await p.evaluate(()=>document.documentElement.dataset.theme='light');
   const cards=q('#kwsp-planner :is(.kw-stat,.kw-take,.kw-rules>div)');
   assert.equal(await cards.count(),20);
   assert.ok(await cards.evaluateAll(items=>items.every(card=>{
    const info=card.querySelector(':scope > button.kw-help');
    if(!info||info.dataset.help.length<20)return false;
    const a=card.getBoundingClientRect(),b=info.getBoundingClientRect();
    return Math.abs(a.right-b.right)<12&&Math.abs(a.top-b.top)<10&&b.width===b.height;
   })));
   const summaryInfo=q('.kw-take .kw-help');
   await summaryInfo.scrollIntoViewIfNeeded();
   if(width===390)await summaryInfo.tap();else await summaryInfo.hover();
   await q('#kw-tip').waitFor();
   assert.match(await q('#kw-tip').innerText(),/Caj terkumpul/);
   await p.keyboard.press('Escape');
   const help=q('#kw-form .kw-help').first();
   if(width===390)await help.tap();else await help.hover();
   await q('#kw-tip').waitFor();await p.keyboard.press('Escape');
   assert.ok(await q('#kw-tip').isHidden());
   await field('age').focus();
   const yearHelp=q('#kw-results th button').first();
   await yearHelp.scrollIntoViewIfNeeded();
   await yearHelp.focus();
   await help.dispatchEvent('pointerout',{bubbles:true});
   await q('#kw-tip').waitFor();
   assert.match(await q('#kw-tip').innerText(),/Nombor tahun/);
   await p.keyboard.press('Escape');
   if(width===390||width===1440){
    await q('#kw-person').fill('Contoh');
    await q('#kw-generate').click();
    await q('#kw-pages img').first().waitFor();
    await p.evaluate(async()=>{for(const image of document.querySelectorAll('#kw-pages img'))await image.decode()});
    await q('#kwsp-planner .rp-reports').screenshot({path:'review/kwsp-report-'+width+'.png'});
    const bytes=Buffer.from(await p.evaluate(async()=>{
      const blob=await (await fetch(document.getElementById('kw-save').href)).blob();
      const reader=new FileReader();
      return new Promise((resolve,reject)=>{
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }),'base64');
    const raw=bytes.toString('latin1'),pages=await q('#kw-pages img').count();
    const summary=raw.indexOf('Ringkasan pelaburan');
    assert.ok(summary>0 && (raw.slice(0,summary).match(/Paparan kalkulator/g)||[]).length>=2);
    assert.ok(raw.startsWith('%PDF')&&raw.includes('/Count '+pages+' ')&&pages>=4);
    for(const s of ['wa.me/601112118547','Penafian','CAL-03','508,484','1,279,481','1,602,772','1,787,965','342.2%'])assert.ok(raw.includes(s),s);
    fs.writeFileSync('review/kwsp-'+width+'.pdf',bytes);
    console.log('A4',pages,bytes.length);
    assert.equal(forms.length,0);
    if(width===1440){
     await field('salary').fill('6500');assert.ok(await q('#kw-ready').isHidden());
     assert.equal(await q('#kw-save').getAttribute('href'),null);
     await field('salary').fill('6000');
    }
   }
  }
  await p.evaluate(()=>window.print=()=>{window.printed=true;window.dispatchEvent(new Event('afterprint'))});
  await q('#kw-print').click();await p.waitForFunction(()=>window.printed);
  await q('#kw-save').click();await p.frameLocator('#am-host iframe').getByText('Test provider').waitFor();
  assert.equal(await q('#am-host iframe').getAttribute('referrerpolicy'),'no-referrer');
  assert.deepEqual(forms,['https://tally.so/embed/Eq1KYX?hideTitle=1&transparentBackground=1&alignLeft=1&dynamicHeight=1']);
  const frame=p.frames().find(f=>f.url().startsWith('https://tally.so/'));
  const send=(event,id)=>frame.evaluate(([event,formId])=>parent.postMessage({event,payload:{formId,height:460}},'*'),[event,id]);
  await send('Tally.FormLoaded','Eq1KYX');
  await send('Tally.FormSubmitted','wrong');
  await p.evaluate(()=>window.postMessage({event:'Tally.FormSubmitted',payload:{formId:'Eq1KYX'}},'*'));
  assert.ok(await q('#am-lead-request').isVisible());
  const download=p.waitForEvent('download');await send('Tally.FormSubmitted','Eq1KYX');
  assert.match((await download).suggestedFilename(),/^abdulmuiz.my-cal03-kwsp-.*pdf$/);await q('.am-exit').click();
  await p.evaluate(()=>{
    Object.defineProperty(navigator,'canShare',{value:()=>true});
    Object.defineProperty(navigator,'share',{value:async ({files})=>{window.shared=files[0].type}});
  });
  await q('#kw-generate').click();await q('#kw-share').click();
  assert.equal(await p.evaluate(()=>window.shared),'application/pdf');
  await field('balance').fill('0');assert.ok(await q('#kw-generate').isDisabled());
  assert.equal(await q('#kw-results table').count(),0);
  await field('initial').fill('0');await field('annual').fill('0');
  assert.ok(await q('#kw-generate').isEnabled());
  await q('#kw-raise-slider').press('ArrowRight');assert.equal(await field('raise').inputValue(),'5.1');
  await q('#kw-form [type=reset]').click();
  await field('frequency').selectOption('2');assert.match(await q('#kw-plan').innerText(),/110,000/);
  await field('returnRate').fill('-8');assert.match(await q('#kw-results').innerText(),/lebih rendah/);
  await q('#kw-form [type=reset]').click();
  await field('age').fill('18');await field('retire').fill('75');
  assert.equal(await q('#kw-results .kw-smalltable tbody tr').count(),228);
  await q('#kw-form [type=reset]').click();
  await p.waitForFunction(()=>document.getElementById('kw-horizon').textContent==='20 tahun');
  assert.equal(await q('#kw-results .kw-smalltable tbody tr').count(),80);
  assert.equal(await field('age').inputValue(),'40');
  await q('#kw-form [type=submit]').click();assert.match(await q('#kw-plan').innerText(),/115,000/);
  assert.deepEqual(errors,[]);assert.deepEqual(audit.filter(x=>x.issues.length),[]);
  console.log('PASS navigation, schedules, charts, tooltip, PDF, mock print/share/Tally, reset, invalid and negative inputs');
 }finally{
  fs.writeFileSync('review/kwsp-checks.json',JSON.stringify({audit,errors},null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
