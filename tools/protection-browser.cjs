const {chromium}=require('playwright'),assert=require('assert/strict'),fs=require('fs');
(async()=>{
const b=await chromium.launch();
try{
const p=await b.newPage({hasTouch:true,reducedMotion:'reduce'}),q=s=>p.locator(s),base='http://127.0.0.1:4173/',dir='review/',errors=[];fs.mkdirSync(dir,{recursive:true});
p.setDefaultTimeout(12000);
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.fulfill({contentType:r.request().resourceType()==='document'?'text/html':'text/javascript',body:''}));
async function check(name){
await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:dir+name+'.png',fullPage:true});
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name)}
for(const [width,height] of [[1440,900],[768,1024],[390,844]]){
await p.setViewportSize({width,height});await p.goto(base);await check('home'+width);
await q('.calc-protection a').click();await q('#pc-results .pc-ring').first().waitFor();await check('cal'+width);
await p.goto(base+'kalkulator/');await check('hub'+width);
await q('a[href="#perlindungan"]').first().click();await q('#protection').waitFor();
await p.goBack();await q('#protection').waitFor({state:'hidden'});await p.goForward();await q('#protection').waitFor();
console.log(width,'ok')}
await q('#pc-generate').click();await q('#pc-save').waitFor().catch(async e=>{console.log(await q('#pc-feedback').innerText());throw e});
fs.writeFileSync(dir+'protection.pdf',Buffer.from(await q('#pc-save').evaluate(async a=>Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())))));
console.log('PDF ok')
const field=k=>q('#pc-input-'+k),generate=async()=>{await q('#pc-generate').click();await q('#pc-save').waitFor()};
assert.equal(await q('#pc-pages img').count(),3);
assert(await q('#pc-print').isDisabled());
await q('#pc-save').click();
const frame=await (await q('#am-host iframe').elementHandle()).contentFrame();
assert(!frame.url().includes('5000'));
const event={event:'Tally.FormSubmitted',payload:{formId:'Eq1KYX'}};
const send=(formId,origin='https://tally.so',source=true)=>p.evaluate(({formId,origin,source})=>window.dispatchEvent(new MessageEvent('message',{origin,source:source?document.querySelector('#am-host iframe').contentWindow:window,data:{event:'Tally.FormSubmitted',payload:{formId}}})),{formId,origin,source});
await send('wrong');await send('Eq1KYX','https://example.org');await send('Eq1KYX','https://tally.so',false);assert(await q('#pc-print').isDisabled());
const download=p.waitForEvent('download');
await frame.evaluate(data=>parent.postMessage(data,'*'),event);
assert.equal(await (await download).failure(),null);
assert(await q('#pc-print').isEnabled()&&await q('#pc-share').isEnabled());
await q('#am-lead .am-exit').click();await generate();assert(await q('#pc-print').isDisabled());
await field('expenses').fill('');assert(await q('#pc-ready').isHidden()&&await q('#pc-generate').isDisabled());
await field('expenses').fill('0');await field('debt').fill('0');assert.equal(await q('.pc-ring strong').allTextContents().then(a=>a.join()),'N/A,N/A,N/A');
await generate();await q('#pc-pages img').last().screenshot({path:dir+'zero-last.png'});
await field('expenses').fill('123456789.99');assert(await q('#pc-ready').isHidden());assert(await p.evaluate(()=>innerWidth>=document.documentElement.scrollWidth));
await q('#pc-form [type=reset]').click();await p.waitForFunction(()=>document.querySelector('.pc-ring strong')?.textContent==='33.3%');
await field('deathCover').fill('400000');assert((await q('.pc-gap').first().innerText()).includes('Lebihan'));
await field('years').fill('1.2');assert(await q('#pc-generate').isDisabled());
await field('years').fill('10');
const icon=q('.pc-i').first();await icon.scrollIntoViewIfNeeded();await icon.hover();await q('#pc-tip').waitFor();await p.keyboard.press('Escape');await icon.focus();await q('#pc-tip').waitFor();await icon.tap();await q('#pc-tip').waitFor();
await generate();await p.goBack();assert(await q('#pc-print').isDisabled());await p.goForward();await q('#protection').waitFor();assert(await q('#pc-ready').isHidden());
for(const path of ['','ilmu-kewangan/']){
await p.goto(base+path);const link=q('#nav a[href="/kalkulator/#perlindungan"]');await q('#nav details:has(a[href="/kalkulator/#perlindungan"]) summary').click();await link.click();await q('#protection').waitFor();assert.equal(await q('.am-meet:visible').count(),1)}
assert.deepEqual(errors,[]);console.log('PASS inputs, report lifecycle, mock Tally, mobile navigation')
}finally{await b.close()}
})()
