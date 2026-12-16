const {chromium}=require('playwright'), fs=require('node:fs'),assert=require('node:assert/strict');
const results={screens:[],errors:[]},root='http://127.0.0.1:4173';
fs.mkdirSync('review',{recursive:true});
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({reducedMotion:'reduce'});
 p.setDefaultTimeout(5500);
 p.on('pageerror',e=>results.errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')results.errors.push(m.text())});
 p.on('response',r=>{if(r.status()>=400)results.errors.push(r.url())});
 await p.route('**/*',route=>{
   const u=new URL(route.request().url());
   return u.origin===root||u.host.startsWith('fonts.')?route.continue():route.fulfill({status:200,body:'',contentType:'text/javascript'});
 });
 const go=async u=>{await p.goto(root+u,{timeout:30000});await p.evaluate(()=>document.fonts.ready)};
 const loc=id=>p.locator('#rp-'+id),read=id=>loc(id).innerText(),set=(id,x)=>loc(id).fill(String(x));
 const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 const shot=async name=>{
   await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,45))}scrollTo(0,0);await Promise.all([...document.images].filter(i=>i.offsetWidth).map(i=>i.decode()))});
   await p.screenshot({path:'review/'+name+'.png',fullPage:true});
 };
 for(const [name,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]]){
  const item={name,width,height};results.screens.push(item);
  try{
   await p.setViewportSize({width,height});await go('/');
   assert.equal(await p.locator('.brand img').getAttribute('src'),'/assets/v2/am.webp');
   assert(await p.locator('.skyline').isVisible());assert.equal(await overflow(),0);
   await go('/kalkulator/');assert(await p.locator('.ch-hero').isVisible());assert(!await p.locator('#retirement').isVisible());
   assert.equal(await overflow(),0);await p.click('[data-select=persaraan]');
   await p.waitForSelector('#rp-A');await p.click('#rp-form [type=submit]');
   await shot(name);
   const portrait=await p.locator('.rp-owner').boundingBox();
   const hero=await p.locator('.rp-hero').boundingBox();
   assert(portrait.y>=hero.y,'Portrait clipped at top');
   item.overflow=await overflow();assert.equal(item.overflow,0);
   assert.equal(await loc('k').inputValue(),'4');assert.equal(await loc('city').inputValue(),'');
   assert.match(await read('results'),/1,775,838.71/);assert.match(await read('lower'),/30,108.38/);
   assert.match(await read('lower'),/42,108.38/);assert.match(await read('lower'),/390,000/);
   assert.equal(await p.locator('.rp-ring').count(),4);
   assert.deepEqual(await p.locator('.rp-ring b').allTextContents(),['53.4%','23.3%','23.3%','100%']);
   assert.equal(await p.locator('.rp-scroll tbody tr').count(),21);
   assert.equal(await p.locator('#rp-form fieldset').count(),4);
   assert(await p.locator('#rp-cross button').isDisabled());
   assert.equal(await p.locator('.rp-owner').getAttribute('src'),'/assets/photos/muiz-hero-cutout.webp');
   assert.equal(await p.locator('.am-meet img').getAttribute('src'),'/assets/cal00/coffee.webp');
   assert.equal(await p.locator('[data-am=whatsapp_click]').getAttribute('href'),'https://wa.me/message/ZNBNDO2GFSTMP1');
   assert.match(await p.locator('[data-am=appointment_click]').getAttribute('href'),/^https:\/\/wa.me\/601112118547/);
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const scan=()=>p.evaluate(async()=> (await axe.run(document.querySelector('#retirement'),{runOnly:['color-contrast','label','button-name','link-name','image-alt']})).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)]));
   item.light=await scan();
   assert.equal(await loc('city').locator('option').count(),13);
   const info=p.locator('#rp-rates .rp-help').last();
   await info.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
   await p.waitForTimeout(150);
   if(width<768)await info.click();else await info.hover();
   await loc('tip').waitFor({timeout:2000});
   assert.match(await read('tip'),/baki dana/);
   assert.equal(await overflow(),0);
   await p.keyboard.press('Escape');
   assert(await loc('tip').isHidden());
   const extra=p.locator('[aria-label="Penerangan Tambahan diperlukan setahun"]');
   await extra.focus();
   assert.match(await read('tip'),/Setiap RM1/);
   await p.keyboard.press('Escape');
   await set('P','5,000,000.01');assert.equal(await loc('slide-P').inputValue(),'5000000');
   assert.match(await read('lower'),/5,000,000.01/);
   await loc('mode').selectOption({index:1});assert.match(await read('name-P'),/Pasaran/);
   await set('P','500,000,000');assert.equal(await loc('slide-P').inputValue(),'5000000');
   assert.equal(await overflow(),0);assert.match(await read('lower'),/500,000,000/);
   await set('P','1,20');assert(!await loc('results').isVisible());await set('P',60000);
   await loc('city').selectOption('Georgetown');await loc('house').selectOption('Pasangan');
   assert.match(await read('lower'),/3,300/);assert.equal(await loc('E').inputValue(),'2500');
   await loc('adopt').click();assert.equal(await loc('E').inputValue(),'3300');
   await loc('k').selectOption('12');assert.match(await read('per'),/1,000/);
   await set('R',40);assert.match(await read('lower'),/Kekurangan segera/);
   await set('R',39);assert(!await loc('results').isVisible());
   await p.click('#rp-form [type=reset]');await loc('results').waitFor();
   assert.equal(await loc('P').inputValue(),'60000');assert.match(await read('results'),/643,666.77/);
   await p.emulateMedia({colorScheme:'dark'});item.dark=await scan();assert.equal(await overflow(),0);
   if(width===390)await shot('dark');
   await p.emulateMedia({colorScheme:'light'});
   assert(!await p.locator('.rp-reports input:enabled').count());
   assert.equal(new URL(p.url()).search,'');
   const events=await p.evaluate(()=> (window.dataLayer||[]).filter(a=>a[0]==='event'&&a[1].startsWith('calculator_')).map(a=>Array.from(a)));
   for(const event of events){
     if(event[1]==='calculator_select')assert.deepEqual(event[2],{calculator:'persaraan'});
     else assert.equal(event.length,2);
   }
   for(const event of ['calculator_view','calculator_start','calculator_calculate','calculator_analysis_view'])assert(events.some(e=>e[1]===event));
   await p.click('.rp-links a[href="#pelaburan"]');await p.waitForSelector('#i_fv');
   await p.click('[data-t=kwsp]');await p.waitForSelector('#k_out');
   await p.click('[data-t=persaraan]');await p.waitForSelector('#rp-A');
   assert.equal(item.light.length+item.dark.length,0);
   item.pass=true;
  }catch(e){results.errors.push([name,e.stack.slice(0,480)])}
  fs.writeFileSync('review/results.json',JSON.stringify(results,null,2));
 }
 await b.close();console.log(results);if(results.errors.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1});
