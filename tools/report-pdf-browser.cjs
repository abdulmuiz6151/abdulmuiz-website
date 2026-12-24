// Jana PDF semua kalkulator dan sahkan standard laporan: gambar, QR, penafian, hak cipta.
// Guna: bina _site, hidangkan pada port 4173, kemudian `node tools/report-pdf-browser.cjs`.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base='http://127.0.0.1:4173',dir='review/';
const reports=[['persaraan','rp','CAL-01'],['pertumbuhan-pelaburan','iv','CAL-02'],['pelaburan-kwsp','kw','CAL-03'],['perlindungan-kewangan','pc','CAL-04']];
async function check(browser,[slug,id,code]){
  const p=await browser.newPage(),errors=[];
  p.setDefaultTimeout(40000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>/^(blob|data):/.test(r.request().url())||r.request().url().startsWith(base)?r.continue():r.fulfill({body:''}));
  await p.goto(base+'/kalkulator/'+slug+'/');
  await p.locator('#'+id+'-person').fill('Contoh Pelanggan');
  await p.locator('#'+id+'-generate').click();
  await p.locator('.amp-pn-ya').click();
  await p.waitForFunction(id=>document.getElementById(id+'-save').getAttribute('href')||/gagal/.test(document.getElementById(id+'-feedback').textContent),id);
  assert.match(await p.locator('#'+id+'-feedback').innerText(),/siap/,slug);
  const bytes=Buffer.from(await p.evaluate(async id=>Array.from(new Uint8Array(await (await fetch(document.getElementById(id+'-save').href)).arrayBuffer())),id));
  const raw=bytes.toString('latin1'),pages=await p.locator('#'+id+'-pages img').count(),two=n=>String(n).padStart(2,'0');
  // Cantum baris teks PDF supaya frasa yang patah baris masih dijumpai.
  const text=[...raw.matchAll(/ Td \((.*?)\) Tj ET/g)].map(m=>m[1]).join(' ');
  fs.writeFileSync(dir+slug+'.pdf',bytes);
  assert.ok(raw.includes('/Count '+pages+' '),slug+' halaman');
  for(const s of [code,two(pages)+'   /   '+two(pages),'SESI PERKONGSIAN','Bincang bersama Muiz','Tempah sesi melalui WhatsApp','PENAFIAN','HAK CIPTA','tujuan pendidikan sahaja','diterbitkan semula','Maklumat sulit'])assert.ok(text.includes(s),slug+': '+s);
  assert.ok(raw.includes('/URI (https://wa.me/601112118547?text='),slug+' pautan WhatsApp');
  assert.deepEqual(errors,[],slug);
  await p.close();
  console.log('PASS',slug,pages,'halaman',bytes.length);
}
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch();
  try{await Promise.all([check(browser,reports[0]),check(browser,reports[1])]);await Promise.all([check(browser,reports[2]),check(browser,reports[3])])}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
