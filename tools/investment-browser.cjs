const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs');
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--single-process','--no-zygote','--disable-gpu']}:{});
 const p=await b.newPage(), errors=[];
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const base='http://127.0.0.1:4173',url=base+'/kalkulator/';
 fs.mkdirSync('review',{recursive:true});
 let tally=0;
 await p.route('**/*',r=>{
   const u=r.request().url();
   if(u.startsWith(base)||u.startsWith('blob:'))return r.continue();
   if(u.startsWith('https://tally.so/')){
     assert.match(u,/^https:\/\/tally.so\/embed\/Eq1KYX\?hideTitle=1&transparentBackground=1&alignLeft=1&dynamicHeight=1$/);
     tally++;return r.fulfill({contentType:'text/html',body:'<p>Mock</p>'});
   }
   return r.fulfill({status:200,body:''});
 });
 try{
  await p.addInitScript(()=>{
    const revoke=URL.revokeObjectURL.bind(URL);
    window.revoked=[];
    URL.revokeObjectURL=u=>{window.revoked.push(u);revoke(u)};
  });
  await p.goto(url+'#pelaburan');
  await p.waitForSelector('#iv-tab0');
  await p.setViewportSize({width:1440,height:900});
  for(const [i,key,initial,after] of [[0,'P','60000','61000'],[1,'S','1.00','1.01'],[2,'r0','5','6']]){
   await p.click('#iv-tab'+i);
   const view=p.locator('#iv-view'+i),tip=view.locator('.iv-tip').first();
   const rect=await tip.boundingBox();assert.equal(rect.width,rect.height);
   await tip.hover();await p.waitForSelector('#investment [role=tooltip]:visible');
   await p.keyboard.press('Escape');assert.equal(await p.isVisible('#investment [role=tooltip]'),false);
   const field=view.locator('[name='+key+']');
   assert.equal(await field.inputValue(),initial);
   const up=field.locator('..').locator('[data-dir="1"]');
   assert.ok(await up.isHidden());
   await field.hover();assert.ok(await up.isVisible());
   await p.mouse.move(0,0);assert.ok(await up.isHidden());
   await field.focus();assert.ok(await up.isVisible());
   await up.click();
   assert.equal(await field.inputValue(),after);
   await field.press('ArrowDown');assert.equal(Number(await field.inputValue()),Number(initial));
   if(i===2){
    await view.locator('[name=annual0]').press('ArrowUp');
    assert.equal(await view.locator('[name=annual0]').inputValue(),'0.1');
   }
   await view.locator('[type=reset]').click();
  }
  console.log('PASS round icons, hover, Escape and numeric controls');
  const modules=['compound','dca','comparison'];
  for(const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]){
   await p.setViewportSize({width,height});
   for(const theme of ['light','dark']){
    await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    for(const [i,id] of modules.entries()){
     await p.click('#iv-tab'+i);
     const result=p.locator('#iv-view'+i+' .iv-results');
     assert.ok((await result.innerText()).includes(['643,666.77','14,705.12','845,011.19'][i]));
     await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.offsetWidth).map(x=>x.decode()))});
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width+id);
     const path='review/'+id+'-'+width;
     await p.screenshot({path:path+'-'+theme+'.png',fullPage:true});
     if(theme==='light'&&(width===1440||width===390)){
      await p.click('#iv-generate');await p.waitForSelector('#iv-pages img');
      await p.locator('#investment .rp-reports').screenshot({path:path+'-report.png'});
      const bytes=Buffer.from(await p.evaluate(async()=>{
        const blob=await (await fetch(document.getElementById('iv-save').href)).blob();
        const reader=new FileReader();
        return new Promise((resolve,reject)=>{
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.onerror=()=>reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }),'base64');
      const raw=bytes.toString('latin1'),pages=await p.locator('#iv-pages img').count();
      const summary=raw.indexOf('Ringkasan pelaburan');
      assert.ok(summary>0 && (raw.slice(0,summary).match(/Paparan kalkulator/g)||[]).length>=2);
      assert.ok(raw.startsWith('%PDF')&&raw.includes('/Count '+pages+' ')&&pages>=4&&raw.includes('wa.me/601112118547')&&raw.includes('Penafian'));
      fs.writeFileSync(path+'.pdf',bytes);
      console.log(id,width,pages,bytes.length);
      if(width===1440){
       assert.equal(await p.isVisible('#iv-share'),false);
       await p.evaluate(()=>window.print=()=>{window.printed=true;dispatchEvent(new Event('afterprint'))});
       await p.click('#iv-print');await p.waitForFunction(()=>window.printed);
       if(i===0){
        await p.click('#iv-save');await p.waitForSelector('#am-host iframe');
        await p.click('.am-exit');
       }
       await p.click('#iv-save');await p.waitForSelector('#am-host iframe');
       const send=(event,formId)=>p.frames().find(f=>f.url().startsWith('https://tally.so')).evaluate(([event,formId])=>parent.postMessage({event,payload:{formId,height:470}},'*'),[event,formId]);
       await p.waitForFunction(()=>document.querySelector('#am-host iframe')?.contentWindow!=null);
       await p.frameLocator('#am-host iframe').getByText('Mock').waitFor();
       await send('Tally.FormLoaded','Eq1KYX');await send('Tally.FormSubmitted','wrong');
       assert.equal(await p.isVisible('#am-done'),false);
       const download=p.waitForEvent('download');await send('Tally.FormSubmitted','Eq1KYX');
       assert.match((await download).suggestedFilename(),new RegExp(id));await p.click('.am-exit');
       await p.fill('#iv-person','Demo');assert.equal(await p.isVisible('#iv-ready'),false);await p.fill('#iv-person','');
      }
     }
    }
    console.log('layout',width,theme);
   }
  }
  assert.equal(tally,4);
  await p.focus('#iv-tab2');await p.keyboard.press('ArrowRight');await p.waitForSelector('#iv-view0');
  await p.click('#iv-generate');await p.waitForSelector('#iv-ready');
  const old=await p.getAttribute('#iv-save','href');
  await p.click('#iv-tab1');assert.equal(await p.getAttribute('#iv-save','href'),null);
  assert.ok(old.startsWith('blob:')&&await p.evaluate(u=>window.revoked.includes(u),old));
  await p.fill('[name=S]','0');assert.equal(await p.isDisabled('#iv-generate'),true);
  await p.click('#iv-view1 [type=reset]');await p.click('#iv-tab0');
  const P='#iv-view0 [name=P]';
  await p.fill(P,'500,000,000');assert.equal(await p.isDisabled('#iv-generate'),false);
  await p.fill(P,'1,20');assert.equal(await p.isDisabled('#iv-generate'),true);
  await p.click('#iv-view0 [type=reset]');await p.fill(P,'1000');
  await p.click('#iv-tab2');await p.selectOption('[name=count]','5');await p.fill('[name=annual4]','100');
  assert.equal(await p.isDisabled('#iv-generate'),true);
  await p.selectOption('[name=count]','2');assert.equal(await p.isDisabled('#iv-generate'),false);
  await p.click('#iv-view2 [type=reset]');await p.click('#iv-tab0');assert.equal(await p.inputValue(P),'1000');
  await p.evaluate(()=>{
   Object.defineProperty(navigator,'canShare',{value:()=>true});
   Object.defineProperty(navigator,'share',{value:async ({files})=>{window.shared=files[0].type}});
  });
  await p.click('#iv-generate');await p.click('#iv-share');
  assert.equal(await p.evaluate(()=>window.shared),'application/pdf');
  await p.goto(url+'#persaraan');await p.click('#rp-transfer');await p.waitForSelector('#iv-view0 .iv-take');
  assert.match(await p.innerText('#iv-view0 .iv-take'),/CAL-01/);
  await p.goto(url+'#kwsp');await p.waitForSelector('#kw-elig');assert.match(await p.innerText('#kw-elig'),/RM/);
  await p.goto(url);await p.waitForSelector('[data-select=pelaburan]');await p.goto(base);await p.waitForSelector('header');
  assert.deepEqual(errors,[]);console.log('PASS routes, forms, print, mock Tally, PDF, tabs');
 }finally{console.log(errors);await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
