const {chromium} = require('playwright');
const fs = require('node:fs');
const root = 'http://127.0.0.1:4173';
const results = {errors:[], pages:[], screens:[]};
const check = (ok, label) => { if (!ok) results.errors.push(label); };
const save = () => fs.writeFileSync('review/results.json', JSON.stringify(results,null,2));
fs.mkdirSync('review',{recursive:true});
(async()=>{
  const browser=await chromium.launch();
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('console',m=>{if(m.type()==='error')results.errors.push(m.text())});
  page.on('pageerror',e=>results.errors.push(e.message));
  page.on('response',r=>check(r.status()<400,r.status()+' '+r.url()));
  // Isolate analytics and providers. Only local pages and public fonts may load.
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    return u.origin===root||['fonts.gstatic.com','fonts.googleapis.com'].includes(u.host)
      ? r.continue() : r.fulfill({status:200,body:'',contentType:'text/javascript'});
  });
  const go=async path=>{await page.goto(root+path,{timeout:25000});await page.evaluate(()=>document.fonts.ready)};
  const click=q=>page.locator(q).first().click();
  const text=q=>page.innerText(q);
  const fill=async o=>{for(const [k,v] of Object.entries(o))await page.fill('#'+k,String(v))};
  const size=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  const scan=async()=> {
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    return page.evaluate(async()=> (await axe.run(document,{runOnly:['color-contrast','label','image-alt','button-name','link-name']})).violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])]));
  };
  try{
    for(const [name,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]]){
      const entry={name,width,height};
      results.screens.push(entry);
      try{
        await page.setViewportSize({width,height});
        await go('/');
        await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,65))}scrollTo(0,0)});
        entry.images=await page.evaluate(async()=> {
          const imgs=[...document.images].filter(i=>i.offsetWidth);
          await Promise.all(imgs.map(i=>i.decode()));
          return imgs.map(i=>[i.getAttribute('src'),i.naturalWidth,i.offsetWidth]);
        });
        entry.overflow=await size();
        check(!entry.overflow,name+' overflow');
        await page.screenshot({fullPage:true,path:'review/'+name+'.png'});
        entry.accessibility=await scan();
        check(!entry.accessibility.length,name+' accessibility');
        for(const item of ['011-1211 8547','abdulmuiz.astute@gmail.com','Setia Fontains, Penang'])check((await text('body')).includes(item),item);
        check(await page.getAttribute('.pitch .gold','href')==='https://wa.me/message/ZNBNDO2GFSTMP1','session');
        if(width<1211)await click('#menuBtn');
        await click('.drop summary');
        check(await page.isVisible('.drop[open] a'),'dropdown');
        await page.keyboard.press('Escape');
        if(width<1211)await page.keyboard.press('Escape');
        await click('.finder');await page.fill('#searchBox input','kwsp');
        check(await page.locator('#searchBox a:visible').count()>0,'search');
        await page.keyboard.press('Escape');
        check(!await page.isVisible('#searchBox'),'search closes');
        await click('#quick');await fill({rExp:2000,rYrs:15});
        check((await text('#rOut')).includes('360,000'),'quick');
        await page.keyboard.press('Escape');
        await click('[data-f="Pelaburan"]');
        check(await page.locator('.art:visible').count()===3 && !await page.locator('.art:visible:not([data-cat=Pelaburan])').count(),'home filters');
        await click('.contact-panel summary');
        await click('#leadForm button');
        check((await text('#formMsg')).includes('nama')&&await page.isVisible('[name=pdpa]'),'form');
        await go('/kalkulator/');
        await fill({p_age:60,p_ret:60,p_lump:0});
        check((await text('#p_plan')).includes('melebihi')&&!/∞|NaN|Infinity/.test(await text('main')),'age');
        await fill({p_age:30,p_exp:2000,p_yrs:15,p_inf:0});
        check(await text('#p_target')==='RM360,000','target');
        await click('[data-t=pelaburan]');await fill({i_lump:1000,i_rate:10,i_yrs:2,i_add:0});
        check(await text('#i_fv')==='RM1,210','investment');
        await click('[data-t=kwsp]');await fill({k_age:30,k_bal:100000});
        check(/^RM[\d,]+$/.test(await text('#k_out')),'KWSP');
        await go('/ilmu-kewangan/');
        for(const el of await page.locator('.filters button').all()){
          await el.click();const cat=await el.getAttribute('data-f');
          check(await page.locator('.art:visible').count()===await page.locator(cat?'.art[data-cat="'+cat+'"]':'.art').count(),'archive '+cat);
        }
        await go('/galeri/');await click('.gal-item');await page.keyboard.press('ArrowRight');
        await page.locator('#lightbox img').evaluate(i=>i.decode());await page.keyboard.press('Escape');
        check(!await page.isVisible('#lightbox'),'gallery');
        await go('/tentang-saya/');
        check(await page.isVisible('main h1'),'profile');
        entry.completed=true;
      }catch(e){results.errors.push(name+' '+e.message)}
      save();
    }
    const links=new Set(), ids={};
    for(const path of fs.readdirSync('_site',{recursive:true}).filter(x=>x.endsWith('.html'))){
      const url='/'+path.replace(/index.html$/,'');
      await go(url);
      const info=await page.evaluate(()=>({
        ids:[...document.querySelectorAll('[id]')].map(e=>e.id),
        urls:[...document.querySelectorAll('a[href],img[src],script[src],link[rel=stylesheet]')].map(e=>e.href||e.src).filter(u=>u.startsWith(location.origin+'/')),
        overflow:document.documentElement.scrollWidth-innerWidth
      }));
      ids[url]=info.ids;info.urls.forEach(x=>links.add(x));
      results.pages.push([url,info.overflow]);check(!info.overflow,url+' overflow');
    }
    for(const link of links){
      const {pathname,hash}=new URL(link);
      check(fs.existsSync('_site'+decodeURIComponent(pathname)),link);
      if(hash && ids[pathname] && !['/kalkulator/','/ilmu-kewangan/'].includes(pathname))check(ids[pathname].includes(decodeURIComponent(hash.slice(1))),link);
    }
    results.links=links.size;
    results.desktopFindings=[];
    await page.setViewportSize({width:1440,height:900});
    for(const [url] of results.pages){
      await go(url);
      const findings=await scan();
      if(findings.length)results.desktopFindings.push([url,findings]);
    }
    check(!results.desktopFindings.length,'desktop page accessibility');
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({colorScheme:'dark'});await go('/');
    results.dark=await scan();check(!results.dark.length,'dark contrast');
    check(!await size(),'dark overflow');
  }finally{save();await browser.close()}
  console.log(results.errors);
  if(results.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
