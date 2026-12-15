const {chromium,expect}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch();
 try {
 for(const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]){
 const p=await browser.newPage({viewport:{width,height},colorScheme:'light'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.route('https://www.googletagmanager.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 await p.goto('http://localhost:4100/kalkulator/');
 await p.evaluate(async()=>{document.querySelectorAll('img').forEach(i=>i.loading='eager');await document.fonts.ready});
 await p.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
 const q=s=>p.locator(s);
 for(const scheme of ['light','dark']){
 await p.emulateMedia({colorScheme:scheme});
 await p.screenshot({fullPage:true,path:'screens/'+width+'-'+scheme+'.png'});
 if(scheme==='light' && [1440,390].includes(width)){
   const thumb=await p.screenshot({type:'jpeg',quality:48,fullPage:true});
   const encoded=thumb.toString('base64');
   for(let i=0;i<encoded.length;i+=6000)console.log('preview'+width+'='+encoded.slice(i,i+6000));
 }
 expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 await expect(q('.brand img')).toHaveAttribute('src','/assets/v2/am.webp');
 await expect(q('.ch-hero img')).toHaveAttribute('src','/assets/photos/muiz-hero-cutout.webp');
 await expect(q('.am-meet img')).toHaveAttribute('src','/assets/cal00/coffee.webp');
 await expect(q('.ch-grid article')).toHaveCount(4);
 await expect(q('.ch-soon')).toContainText('Akan datang');
 await expect(q('.ch-benefits small')).toContainText('Akan datang');
 await expect(q('.am-panel a').first()).toHaveAttribute('href',/^https:\/\/wa.me\/601112118547\?text=/);
 await expect(q('.am-panel a').last()).toHaveAttribute('href','https://wa.me/message/ZNBNDO2GFSTMP1');
 await expect(q('.am-invite address a').nth(1)).toHaveAttribute('href','mailto:abdulmuiz.astute@gmail.com');
 await expect(q('.am-invite address a').last()).toHaveAttribute('href','https://abdulmuiz.my/');
 if(await q('#menuBtn').isVisible()){
 await q('#menuBtn').click();await expect(q('#nav')).toBeVisible();await q('#menuBtn').click();
 }
 for(const id of ['persaraan','pelaburan','kwsp']){
 await q('[data-select='+id+']').click();
 await expect(q('[data-p='+id+']')).toBeVisible();
 await expect(q('.cpanel:visible')).toHaveCount(1);
 }
 await p.evaluate(()=>document.querySelectorAll('[data-am]').forEach(a=>{
   a.addEventListener('click',e=>e.preventDefault());
   a.click();
 }));
 const events=await p.evaluate(()=>window.dataLayer.filter(e=>e[0]==='event').map(e=>e[1]));
 expect(events).toEqual(expect.arrayContaining(['calculator_hub_view','calculator_select','appointment_click','whatsapp_click']));
 await p.goto('http://localhost:4100/');
 await expect(q('.portrait')).toBeVisible();
 await expect(q('.calhub')).toHaveCount(0);
 await expect(q('link[href*="cal00.css"]')).toHaveCount(0);
 expect(errors).toEqual([]);
 console.log(width,'passed');
 await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});