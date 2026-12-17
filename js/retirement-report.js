import {sheet} from './report.js';
const qr=`1111111001000010001111111
1000001011011001101000001
1011101001110011001011101
1011101011010101101011101
1011101000101010001011101
1000001010100001001000001
1111111010101010101111111
0000000000001011000000000
1111101111101101110101010
0010000101000010000100010
0000001111011101001111011
0110100011110000111100001
0001111111011101101110111
1001110111101010000101010
1010101000100001110111011
1010010110010010100110001
1001001110000100111110100
0000000011111011100011000
1111111011101000101010111
1000001000000011100011000
1011101011100101111110100
1011101011011110011011111
1011101011100000000001101
1000001010100001110111001
1111111011000100011111111`.split('\n');
const navy='#062244',blue='#095196',gold='#ffce50',muted='#405873',pale='#edf4fa',white='#ffffff',green='#076246',red='#a93122';
const cash=n=>n===null?'Tiada':'RM'+n.toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=n=>Number((n*100).toPrecision(6))+'%';
async function loadPhoto(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
export function nextSteps(x,y){
 const short=y.gap>=.005;
 const lump=y.gap/Math.pow(1+x.r,y.n);
 const percent=y.target?Number((100*y.gap/y.target).toFixed(1)):0;
 const heading=short?'Anggaran kekurangan '+cash(y.gap)+' ('+(percent||'<0.1')+'% daripada sasaran)':'Sasaran dipenuhi. Anggaran lebihan '+cash(y.surplus);
 const items=!short?['Kekalkan pelan semasa dan semak semula baki dana serta perbelanjaan setiap tahun.']:
 !y.n?['Anda sudah mencapai umur persaraan. Semak dana tambahan yang tersedia sekarang.','Semak semula bajet perbelanjaan dan baki hutang sebelum membuat pengeluaran.']:
 ['Tambah '+cash(y.extra)+' setahun selama '+y.years+' tahun. Jumlah baharu ialah '+cash(y.revised)+' setahun.',
 Number.isSafeInteger(Math.round(lump*100))?'Atau tambah '+cash(lump)+' sekali gus hari ini dan kekalkan pelaburan berkala asal '+cash(x.C)+' setahun.':'Amaun sekali gus melebihi julat pengiraan. Semak kadar pulangan.',
 'Pilihan lain ialah mengurangkan belanja sasaran, melanjutkan tempoh pelaburan berkala atau menangguhkan persaraan.'];
 const rows=y.rows.filter((r,i)=>i===y.n||i>0&&i%Math.max(1,Math.ceil(y.n/8))===0);
 const target=Math.max(0,y.target-y.other);
 const max=Math.max(1,target,...rows.map(r=>r.value));
 return {heading,items,rows,target,max,short};
}
// Render a copy of the actual calculator DOM at desktop width, including live form properties.
async function capturePlan(part){
 const source=document.querySelector('#retirement .rp-grid');
 const copy=source.cloneNode(true);
 const controls=source.querySelectorAll('input,select');
 copy.querySelectorAll('input,select').forEach((node,i)=>{
  const original=controls[i];
  if(node.tagName==='INPUT')node.setAttribute('value',original.value);
  else [...node.options].forEach((o,n)=>o.toggleAttribute('selected',n===original.selectedIndex));
 });
 const results=copy.querySelector('#rp-results');
 const form=copy.querySelector('#rp-form');
 const fields=form.querySelectorAll('fieldset');
 const summary=results.firstElementChild.querySelector('.rp-content');
 const breakdown=summary.querySelector('.rp-two');
 const otherStart=form.querySelector('#rp-basis').parentElement;
 const otherFields=[...fields[1].children].slice([...fields[1].children].indexOf(otherStart));
 if(part===0){
   fields[2].remove();fields[3].remove();
   otherFields.forEach(node=>node.remove());
   while(fields[1].nextElementSibling)fields[1].nextElementSibling.remove();
   results.replaceChildren(results.firstElementChild);
   summary.querySelector('details').open=true;
   while(breakdown.nextElementSibling)breakdown.nextElementSibling.remove();
   [...breakdown.children].slice(4).forEach(node=>node.remove());
 }else if(part===1){
   form.querySelector('h2').textContent='Dana lain dan andaian';
   fields[1].replaceChildren(fields[1].firstElementChild,...otherFields);
   fields[1].firstElementChild.textContent='B · Dana persaraan lain';
   form.querySelector('.rp-content').replaceChildren(fields[1],fields[2],fields[3]);
   results.querySelector('h2').textContent='Baki dana dan kecukupan';
   while(breakdown.previousElementSibling)breakdown.previousElementSibling.remove();
   [...breakdown.children].slice(0,4).forEach(node=>node.remove());
   results.replaceChildren(results.firstElementChild,results.querySelector('.rp-steps'));
 }else{
   const lower=document.getElementById('rp-lower').cloneNode(true);
   lower.querySelectorAll('details').forEach(d=>d.open=true);
   copy.className='rp-continuation';
   const [story,kwsp,cost,strategy,adequacy,action]=lower.children;
   if(part===2){
     lower.replaceChildren(story,cost,kwsp);
     copy.replaceChildren(results.querySelector('.rp-scenarios'),lower);
   }else{
     lower.replaceChildren(strategy,adequacy,action);
     copy.replaceChildren(lower);
   }
 }
 const width=part>=2?680:1050;
 const styles=[...document.styleSheets].flatMap(s=>{
   try{return [...s.cssRules]}catch{return []}
 }).filter(r=>r.selectorText&&/rp-|#retirement/.test(r.selectorText)).map(r=>r.cssText).join('\n');
 let css=styles;
 for(const match of styles.matchAll(/url\("([^"]+)"\)/g)){
   if(match[1].startsWith('data:'))continue;
   const url=new URL(match[1],location.href);
   if(url.origin!==location.origin)continue;
   const response=await fetch(url);
   if(!response.ok)throw Error('Asset');
   const blob=await response.blob();
   const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
   });
   css=css.replaceAll(match[0],'url("'+data+'")');
 }
 const wrap=document.createElement('div');wrap.id='retirement';
 const style=document.createElement('style');
 style.textContent='*{box-sizing:border-box} h2{margin:0} #retirement{font-family:Inter,Arial,sans-serif;padding:8px;width:'+width+'px}'+css+
  '#retirement .rp-grid{grid-template-columns:40% minmax(0,1fr)}#rp-lower{grid-template-columns:minmax(0,1fr);margin-top:10px;align-items:start} .rp-content{font-size:16px}.rp-box h2{font-size:18px}.rp-target strong{font-size:27px}.rp-box small{font-size:14px}.rp-two .rp-pair{flex-wrap:wrap}.rp-box fieldset{min-width:0}.rp-box h3{margin:8px 0}.rp-pair b{max-width:100%}';
 wrap.append(style,copy);
 const xml=new XMLSerializer().serializeToString(wrap);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="3200"><foreignObject width="'+width+'" height="3200">'+xml+'</foreignObject></svg>';
 const image=await loadPhoto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
 const canvas=document.createElement('canvas');canvas.width=width*2;canvas.height=6400;
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,width*2,6400);
 const pixels=ctx.getImageData(0,0,1,6400).data;
 let height=6400;while(height&&!pixels[height*4-1])height--;
 if(height<300||height===6400)throw Error('Snapshot');
 return {canvas,width,height:height/2};
}
export async function retirementReport(x,y,name,review){
 const [logo,hero,owner,sig]=await Promise.all(['/assets/v2/am.webp','/assets/retirement/sunset.webp','/assets/photos/muiz-hero-cutout.webp','/assets/brand/tandatangan-putih.webp'].map(loadPhoto));
 const pages=[],date=new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur'});
 const gap=y.gap>=.005,years=y.years,per={1:'tahun',2:'6 bulan',4:'suku tahun',12:'bulan'}[x.k];
 let c,t,b,end;
 const perPage=25,total=9+Math.ceil(y.rows.length/perPage);
 function page(label,title){
  ({c,text:t,box:b,finish:end}=sheet());
  b(0,0,595,70,navy);b(0,70,595,3,gold);
  c.drawImage(logo,34,13,54,43);
  t('abdulmuiz.my',99,34,17,white,true);t('YOUR FINANCIAL KNOWLEDGE HUB',99,48,8,gold,true);
  t('CAL-01    /    '+label,558,39,10,white,true,260,true);
  b(36,790,523,1,'#bdcedd');t('SULIT     /     '+date,36,812,9,muted,true);
  t('abdulmuiz.my',270,812,9,blue,true);t(String(pages.length+1).padStart(2,'0')+'   /   '+String(total).padStart(2,'0'),558,812,10,navy,true,80,true);
  if(title)t(title,36,125,27,navy,true);
 }
 function head(y,label){b(36,y-12,4,15,'#dc9a0b');t(label,48,y,13,navy,true)}
 function rows(start,items,step=32){
  items.forEach(([label,value],i)=>{
   const top=start+i*step;
   if(!(i%2))b(36,top,523,step,pale);
   t(label,46,top+step*.63,11,muted,false,238);t(value,548,top+step*.63,11,navy,true,252,true);
  });
 }
 function focus(top,label,amount,detail,bg,fg){
  b(36,top,523,100,bg);t(label,52,top+24,11,fg,true);
  t(amount,52,top+58,27,fg,true,485);t(detail,52,top+82,11,fg,false,487);
 }
 page('RINGKASAN');
 b(0,73,595,191,navy);c.drawImage(hero,308,73,287,191);
 const wash=c.createLinearGradient(305,0,457,0);wash.addColorStop(0,navy);wash.addColorStop(1,'rgba(6,34,68,0)');b(305,73,152,191,wash);
 t('PELAN PERSARAAN',36,111,11,gold,true);
 t('Persaraan anda',36,154,32,white,true);
 t('pada umur '+x.R+' tahun',36,189,27,white,true);
 t(name||'Laporan peribadi',36,233,15,gold,true,298,false,true);
 t(review?'Semakan tahunan':'Perancangan baharu',36,294,12,muted,true);
 t('Umur sekarang  '+x.A+' tahun',558,294,12,muted,true,245,true);
 focus(314,'01    SASARAN KESELURUHAN',cash(y.target),'Kos hidup '+cash(y.living)+' + hutang '+cash(x.D),'#fff1c6',navy);
 focus(424,'02    DANA DIJANGKA TERKUMPUL',cash(y.gross),'Pelaburan '+cash(y.investment)+' + dana lain '+cash(y.other),pale,navy);
 focus(534,gap?'03    JURANG PERSARAAN':'03    SASARAN TERCAPAI',cash(gap?y.gap:y.surplus),gap?'Jumlah yang masih diperlukan pada umur '+x.R+' tahun, termasuk penyelesaian hutang.':'Anggaran lebihan selepas memenuhi sasaran kos hidup dan hutang.',gap?'#ffebe4':'#dff6eb',gap?red:green);
 head(672,'Selepas bayaran hutang');
 t('Baki '+cash(y.net)+' untuk perbelanjaan selama '+y.m+' tahun.',36,699,14,navy,true);
 t(y.unpaid?'Hutang belum berbayar '+cash(y.unpaid)+'.':y.adequacy===null?'Tiada sasaran kos hidup dimasukkan.':'Baki ini meliputi '+Number(y.adequacy.toFixed(1))+'% daripada sasaran kos hidup.',36,721,12,muted);
 t('Semua nilai ialah anggaran berdasarkan andaian anda. Pulangan sebenar boleh berubah.',36,761,10,muted);
 pages.push(end());
 for(const [part,label] of ['PROFIL DAN PELABURAN','HUTANG DAN KECUKUPAN','SENARIO DAN RUJUKAN','STRATEGI DAN KECUKUPAN'].entries()){
   page(label);
   const {canvas,width,height}=await capturePlan(part);
   const scale=Math.min(565/width,694/height);
   c.drawImage(canvas,0,0,width*2,height*2,(595-width*scale)/2,84,width*scale,height*scale);
   canvas.width=1;
   pages.push(end());
 }
 page('PILIHAN',gap?'Cara mencapai sasaran':'Semakan pelan');
 const steps=nextSteps(x,y);
 t(steps.heading,36,161,16,gap?red:green,true);
 t('Pada kadar andaian yang sama',36,192,12,muted,true);
 steps.items.forEach((item,i)=>{
   b(36,210+i*50,523,43,pale);
   t(String(i+1),46,236+i*50,14,blue,true);
   t(item,67,236+i*50,11,navy,false,480);
 });
 head(392,'Nilai pelaburan utama mengikut umur');
 t('Biru menunjukkan baki modal dan emas menunjukkan keuntungan.',36,417,11,muted);
 t('Garis merah menunjukkan sasaran selepas menolak dana lain ('+cash(steps.target)+').',36,435,11,muted);
 steps.rows.forEach((row,i)=>{
   const top=462+36*i,w=332/steps.max;
   t('Umur '+row.age,36,top+11,10,muted,true);
   b(96,top,332,13,pale);b(96,top,row.value*w,13,'#d6a536');b(96,top,Math.min(row.value,row.capital)*w,13,navy);
   b(96+steps.target*w,top-2,1.5,17,red);t(cash(row.value),558,top+11,10,navy,true,119,true);
 });
 pages.push(end());
 page('ANALISIS','Pertumbuhan pelaburan');
 t('Pelaburan utama dari umur '+x.A+' hingga '+x.R+' tahun. Dana lain dan hutang dikira berasingan.',36,150,11,muted);
 const lines=[['capital','Modal asal','#975500'],['value','Nilai pelan asal',blue],['adjustedCapital','Modal disemak','#893980'],['adjustedValue','Nilai pelan disemak',green]];
 const max=Math.max(1,...y.rows.flatMap(row=>lines.map(([key])=>row[key])));
 for(let i=0;i<=4;i++){
  const h=185+i*45;b(133,h,419,.6,'#bfd1df');t('RM'+Math.round(max*(4-i)/4).toLocaleString('en-MY'),123,h+3,9,muted,false,90,true);
 }
 lines.forEach(([key,title,color],idx)=>{
  c.beginPath();c.strokeStyle=color;c.lineWidth=2;c.setLineDash(idx>=2?[6,4]:[]);
  y.rows.forEach((row,j)=>c.lineTo(134+417*j/Math.max(1,y.n),365-180*row[key]/max));
  c.stroke();
  const left=42+idx*129;c.beginPath();c.moveTo(left,409);c.lineTo(left+18,409);c.stroke();
  t(title,left+22,412,9,color,true,103);
 });
 c.setLineDash([]);
 if(!y.n)t('Anda bersara sekarang. Tiada tempoh unjuran.',153,272,13,navy,true);
 for(let j=0;j<=Math.min(4,y.n);j++)t(String(x.A+Math.round(y.n*j/Math.max(1,Math.min(4,y.n)))),128+417*j/Math.max(1,Math.min(4,y.n)),382,10,muted);
 t('Umur',45,382,10,muted);
 t('Modal ialah wang yang dimasukkan. Nilai pelaburan termasuk pulangan sebelum pelarasan inflasi.',36,442,10,muted);
 head(482,'Andaian dan kos hidup');
 rows(498,[
 ['Pulangan tahunan sebelum / selepas bersara',pct(x.r)+' / '+pct(x.q)],['Inflasi tahunan',pct(x.i)],
 ['Belanja sebulan hari ini',cash(x.E)],['Belanja bulan pertama persaraan',cash(y.monthly)],
 ['Tempoh persaraan',y.m+' tahun (umur '+x.R+' hingga '+x.L+')'],
 [x.otherRate===null?'Dana lain pada umur '+x.R:'Dana lain hari ini / pulangan setahun',cash(x.O)+(x.otherRate===null?'':' / '+pct(x.otherRate))],
 ['Dana lain ketika bersara',cash(y.other)],['Anggaran hutang ketika bersara',cash(x.D)]]);
 pages.push(end());
 for(let start=0;start<y.rows.length;start+=perPage){
  page('JADUAL','Unjuran pelaburan tahunan');
  t('Pelaburan utama sebelum dana lain dan hutang. Nilai termasuk anggaran pulangan.',36,151,11,muted);
  b(32,174,531,30,navy);
  const cols=[63,182,304,425,553];
  ['Umur','Modal semasa','Nilai semasa','Modal disemak','Nilai disemak'].forEach((v,j)=>t(v,cols[j],193,10,white,true,115,true));
  y.rows.slice(start,start+perPage).forEach((row,i)=>{
   const top=204+i*22;
   if(i%2===0)b(32,top,531,22,pale);
   [row.age,...[row.capital,row.value,row.adjustedCapital,row.adjustedValue].map(cash)].forEach((v,j)=>t(v,cols[j],top+15,10,j===4?green:navy,j===4,112,true));
  });
  pages.push(end());
 }
 page('STRATEGI','Pelan pelaburan anda');
 t('Pelaburan berkala setiap '+per+' selama '+years+' tahun. Tempoh sebelum bersara ialah '+y.n+' tahun.',36,150,11,muted);
 focus(175,!y.n?'KEKURANGAN SEGERA':'TAMBAHAN SETIAP '+per.toUpperCase(),cash(y.n?y.extraPer:y.gap),!y.n?'Tiada tempoh berbaki untuk membuat pelaburan berkala.':gap?'Tambahan kepada pelan asal untuk menutup jurang '+cash(y.gap)+'.':'Unjuran semasa sudah mencapai sasaran.',navy,white);
 head(313,'Pelan asal');
 rows(329,[[review?'Nilai pasaran semasa':'Pelaburan permulaan',cash(x.P)],['Pelaburan berkala setahun',cash(y.n?x.C:0)],['Jumlah pelaburan berkala sepanjang tempoh',cash(years*x.C)],['Jumlah modal termasuk pelaburan berkala',cash(x.P+years*x.C)],['Nilai pelaburan pada umur '+x.R,cash(y.investment)]]);
 head(529,'Pelan disemak');
 rows(545,[['Tambahan setahun',y.n?cash(y.extra):'Tidak terpakai'],['Jumlah baharu setahun',y.n?cash(y.revised):'Tidak terpakai'],['Jumlah baharu setiap '+per,y.n?cash(y.revisedPer):'Tidak terpakai'],['Unjuran termasuk dana lain',cash(y.revisedGross)]]);
 t(years===y.n&&years?'Pelaburan berkala diteruskan sehingga umur '+x.R+' tahun.':years?'Pelaburan berkala tamat pada umur '+(x.A+years)+'. Baki kekal dilaburkan sehingga umur '+x.R+'.':'Semak baki dana selepas hutang sebelum merancang pengeluaran.',36,709,12,navy,true);
 t('Jumlah baharu sudah termasuk pelan asal. Amaun transaksi dibundarkan kepada sen terdekat.',36,734,10,muted);
 t('Unjuran menggunakan pelaburan berkala akhir tempoh dan kadar pulangan tahunan yang anda masukkan.',36,752,10,muted);
 pages.push(end());
 page('TINDAKAN','Langkah seterusnya');
 const tasks=[['Semak bajet bulanan','Bandingkan anggaran '+cash(y.monthly)+' pada bulan pertama persaraan dengan keperluan anda.'],
 [y.n?'Semak kemampuan melabur':'Semak keperluan tunai',y.n?'Nilai sama ada '+cash(y.revisedPer)+' setiap '+per+' sesuai dengan aliran tunai anda.':'Semak hutang dan wang yang tersedia untuk perbelanjaan harian.'],
 ['Kemas kini setiap tahun','Gunakan nilai pasaran terkini dan baki tempoh pelaburan berkala apabila menyemak pelan ini.']];
 tasks.forEach(([a,d],i)=>{const h=177+i*66;t('0'+(i+1),36,h,18,blue,true);t(a,77,h,14,navy,true);t(d,77,h+21,11,muted,false,477)});
 b(36,363,523,192,navy);c.drawImage(owner,410,368,123,187);
 t('SESI PERKONGSIAN   /   45 MINIT',55,401,10,gold,true);
 t('Bincang bersama Muiz',55,439,24,white,true);
 t('Bawa laporan ini untuk menyemak pilihan pelaburan berkala,',55,470,12,white);
 t('andaian pulangan dan keperluan keluarga anda.',55,489,12,white);
 c.drawImage(sig,42,505,123,44);
 t('/    011-1211 8547',172,527,13,gold,true);
 b(36,555,523,125,'#fff1c6');b(48,568,99,99,white);
 qr.forEach((row,i)=>[...row].forEach((v,j)=>{if(v==='1')b(60+j*3,580+i*3,3,3,navy)}));
 t('Tempah sesi melalui WhatsApp',164,604,17,navy,true);
 t('Imbas kod QR atau tekan di sini untuk membuka perbualan.',164,629,11,navy);
 t('Laporan anda tidak dihantar secara automatik.',164,649,10,muted);
 const notice=document.getElementById('rp-notice').textContent;
 let line='',baseline=704;
 c.font='10px Arial';
 for(const word of notice.split(' ')){
   if(c.measureText(line+word).width>516){t(line,36,baseline,10,muted);baseline+=14;line=''}
   line+=word+' ';
 }
 t(line,36,baseline,10,muted);
 t('Maklumat sulit. Semak penerima sebelum berkongsi laporan.',36,777,10,navy,true);
 pages.push(end('https://wa.me/601112118547?text=%5BLaporan%20PDF%20%C2%B7%20Persaraan%5D%20Assalamualaikum%20Mu%27iz%2C%20saya%20sudah%20baca%20laporan%20PDF%20dari%20kalkulator%20abdulmuiz.my%20dan%20ingin%20berbincang.'));
 return {pages,filename:'abdulmuiz.my-Persaraan-'+date.split('/').reverse().join('-')+'.pdf'};
}
