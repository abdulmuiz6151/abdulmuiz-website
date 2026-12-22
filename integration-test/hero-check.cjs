const { chromium } = require('playwright');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const sizes = [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]];

(async () => {
  fs.mkdirSync('outputs', {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const results = [];
  try {
    for (const [name,width,height] of sizes) {
      const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      page.setDefaultTimeout(5000);
      const errors = [];
      const result = {name,width,height,errors};
      results.push(result);
      page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(e.message));
      page.on('requestfailed', r => errors.push(r.url()));
      page.on('response', r => { if (r.status()>=400) errors.push(r.url()); });
      try {
        await page.goto(pathToFileURL(path.join(__dirname,'work-hero-preview.html')).href);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({path:'outputs/'+name+'.png'});
        Object.assign(result,await page.evaluate(async () => {
          const main = document.querySelector('main');
          const style = getComputedStyle(main);
          const urls = Array.from(style.backgroundImage.matchAll(/url\("([^"]+)"\)/g), m=>m[1]);
          const images = [...document.images,...urls.map(src=>Object.assign(new Image(),{src}))];
          await Promise.all(images.map(i=>i.decode()));
          const [heading,cta] = ['h1','main button'].map(selector=>{
            const el = document.querySelector(selector);
            const r = el.getBoundingClientRect();
            return {size:parseFloat(getComputedStyle(el).fontSize),top:r.top,bottom:r.bottom,
              fits:r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
                r.width>0 && r.height>0 && el.scrollWidth<=el.clientWidth};
          });
          return {hero:urls.some(u=>u.endsWith('/work-hero-test.webp')),
            images:images.map(i=>[i.naturalWidth,i.naturalHeight]),heading,cta,
            overflow:document.documentElement.scrollWidth-innerWidth,
            responsive:style.justifyContent===(innerWidth<=700?'flex-end':'center')};
        }));
        const {heading,cta,hero,responsive,overflow} = result;
        if (!hero || !responsive || overflow>0 || !heading.fits || !cta.fits ||
            heading.bottom>cta.top || heading.size<32 || cta.size<16) errors.push('Layout or hero check failed');
        await page.getByRole('button',{name:'Book a consultation'}).click();
        const dialog = page.getByRole('dialog',{name:'Consultation preview'});
        await dialog.waitFor();
        await page.screenshot({path:'outputs/'+name+'-dialog.png'});
        await dialog.getByRole('button',{name:'Close'}).click();
        await dialog.waitFor({state:'hidden'});
        result.dialog = true;
      } catch (e) { errors.push(e.message); }
      await page.close();
      if (errors.length) process.exitCode = 1;
      fs.writeFileSync('outputs/results.json',JSON.stringify(results,null,2));
      console.log(result);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
