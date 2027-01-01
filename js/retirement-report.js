import {framePage,finishClosing,frameAssets,loadPhoto,reportDates} from './report-frame.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const navy='#062244',blue='#095196',gold='#ffce50',muted='#405873',pale='#edf4fa',white='#ffffff',green='#076246',red='#a93122';
const cash=n=>n===null?(EN?'None':'Tiada'):'RM'+n.toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=n=>Number((n*100).toPrecision(6))+'%';
export function nextSteps(x,y){
 const short=y.gap>=.005;
 const lump=y.gap/Math.pow(1+x.r,y.n);
 const percent=y.target?Number((100*y.gap/y.target).toFixed(1)):0;
 const heading=short?(EN?'Estimated shortfall ':'Anggaran kekurangan ')+cash(y.gap)+' ('+(percent||'<0.1')+(EN?'% of target)':'% daripada sasaran)'):(EN?'Target met. Estimated surplus ':'Sasaran dipenuhi. Anggaran lebihan ')+cash(y.surplus);
 const items=!short?[(EN?'Keep the current plan and review your fund balance and spending every year.':'Kekalkan pelan semasa dan semak semula baki dana serta perbelanjaan setiap tahun.')]:
 !y.n?[(EN?'You have reached retirement age. Check the extra funds available now.':'Anda sudah mencapai umur persaraan. Semak dana tambahan yang tersedia sekarang.'),(EN?'Review your spending budget and debt balance before making withdrawals.':'Semak semula bajet perbelanjaan dan baki hutang sebelum membuat pengeluaran.')]:
 [(EN?'Add ':'Tambah ')+cash(y.extra)+(EN?' a year for ':' setahun selama ')+y.years+(EN?' years. The new total is ':' tahun. Jumlah baharu ialah ')+cash(y.revised)+(EN?' a year.':' setahun.'),
 Number.isSafeInteger(Math.round(lump*100))?(EN?'Or add ':'Atau tambah ')+cash(lump)+(EN?' as a lump sum today and keep the original regular investment of ':' sekali gus hari ini dan kekalkan pelaburan berkala asal ')+cash(x.C)+(EN?' a year.':' setahun.'):(EN?'The lump sum is outside the calculation range. Check the return rate.':'Amaun sekali gus melebihi julat pengiraan. Semak kadar pulangan.'),
 (EN?'Other options are to lower target spending, extend the regular investment period or delay retirement.':'Pilihan lain ialah mengurangkan belanja sasaran, melanjutkan tempoh pelaburan berkala atau menangguhkan persaraan.')];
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
   form.querySelector('h2').textContent=(EN?'Other funds and assumptions':'Dana lain dan andaian');
   fields[1].replaceChildren(fields[1].firstElementChild,...otherFields);
   fields[1].firstElementChild.textContent=(EN?'B · Other retirement funds':'B · Dana persaraan lain');
   form.querySelector('.rp-content').replaceChildren(fields[1],fields[2],fields[3]);
   results.querySelector('h2').textContent=(EN?'Fund balance and adequacy':'Baki dana dan kecukupan');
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
 const [assets,hero]=await Promise.all([frameAssets(),loadPhoto('/assets/retirement/sunset.webp')]);
 const pages=[],{iso,display:date}=reportDates();
 const gap=y.gap>=.005,years=y.years,per={1:(EN?'year':'tahun'),2:(EN?'6 months':'6 bulan'),4:(EN?'quarter':'suku tahun'),12:(EN?'month':'bulan')}[x.k];
 let c,t,b,end,current;
 const perPage=25,total=9+Math.ceil(y.rows.length/perPage);
 function page(label,title){
  current=framePage({logo:assets.logo,code:'CAL-01',label,date,number:pages.length+1,total});
  ({c,text:t,box:b,finish:end}=current);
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
 page((EN?'SUMMARY':'RINGKASAN'));
 b(0,73,595,191,navy);c.drawImage(hero,308,73,287,191);
 const wash=c.createLinearGradient(305,0,457,0);wash.addColorStop(0,navy);wash.addColorStop(1,'rgba(6,34,68,0)');b(305,73,152,191,wash);
 t((EN?'RETIREMENT PLAN':'PELAN PERSARAAN'),36,111,11,gold,true);
 t((EN?'Your retirement':'Persaraan anda'),36,154,32,white,true);
 t((EN?'at age ':'pada umur ')+x.R+(EN?'':' tahun'),36,189,27,white,true);
 t(name||(EN?'Personal report':'Laporan peribadi'),36,233,15,gold,true,298,false,true);
 t(review?(EN?'Annual review':'Semakan tahunan'):(EN?'New plan':'Perancangan baharu'),36,294,12,muted,true);
 t((EN?'Current age  ':'Umur sekarang  ')+x.A+(EN?'':' tahun'),558,294,12,muted,true,245,true);
 focus(314,(EN?'01    OVERALL TARGET':'01    SASARAN KESELURUHAN'),cash(y.target),(EN?'Living costs ':'Kos hidup ')+cash(y.living)+(EN?' + debts ':' + hutang ')+cash(x.D),'#fff1c6',navy);
 focus(424,(EN?'02    EXPECTED ACCUMULATED FUND':'02    DANA DIJANGKA TERKUMPUL'),cash(y.gross),(EN?'Investments ':'Pelaburan ')+cash(y.investment)+(EN?' + other funds ':' + dana lain ')+cash(y.other),pale,navy);
 focus(534,gap?(EN?'03    RETIREMENT GAP':'03    JURANG PERSARAAN'):(EN?'03    TARGET REACHED':'03    SASARAN TERCAPAI'),cash(gap?y.gap:y.surplus),gap?(EN?'Amount still needed at age ':'Jumlah yang masih diperlukan pada umur ')+x.R+(EN?' years, including debt settlement.':' tahun, termasuk penyelesaian hutang.'):(EN?'Estimated surplus after meeting the living-cost and debt target.':'Anggaran lebihan selepas memenuhi sasaran kos hidup dan hutang.'),gap?'#ffebe4':'#dff6eb',gap?red:green);
 head(672,(EN?'After paying debts':'Selepas bayaran hutang'));
 t((EN?'Balance ':'Baki ')+cash(y.net)+(EN?' for spending over ':' untuk perbelanjaan selama ')+y.m+(EN?' years.':' tahun.'),36,699,14,navy,true);
 t(y.unpaid?(EN?'Unpaid debts ':'Hutang belum berbayar ')+cash(y.unpaid)+'.':y.adequacy===null?(EN?'No living-cost target entered.':'Tiada sasaran kos hidup dimasukkan.'):(EN?'This balance covers ':'Baki ini meliputi ')+Number(y.adequacy.toFixed(1))+(EN?'% of the living-cost target.':'% daripada sasaran kos hidup.'),36,721,12,muted);
 t((EN?'All values are estimates based on your assumptions. Actual returns can vary.':'Semua nilai ialah anggaran berdasarkan andaian anda. Pulangan sebenar boleh berubah.'),36,761,10,muted);
 pages.push(end());
 for(const [part,label] of [(EN?'PROFILE AND INVESTMENTS':'PROFIL DAN PELABURAN'),(EN?'DEBTS AND ADEQUACY':'HUTANG DAN KECUKUPAN'),(EN?'SCENARIOS AND REFERENCES':'SENARIO DAN RUJUKAN'),(EN?'STRATEGY AND ADEQUACY':'STRATEGI DAN KECUKUPAN')].entries()){
   page(label);
   const {canvas,width,height}=await capturePlan(part);
   const scale=Math.min(565/width,694/height);
   c.drawImage(canvas,0,0,width*2,height*2,(595-width*scale)/2,84,width*scale,height*scale);
   canvas.width=1;
   pages.push(end());
 }
 page((EN?'OPTIONS':'PILIHAN'),gap?(EN?'How to reach the target':'Cara mencapai sasaran'):(EN?'Plan check':'Semakan pelan'));
 const steps=nextSteps(x,y);
 t(steps.heading,36,161,16,gap?red:green,true);
 t((EN?'At the same assumed rate':'Pada kadar andaian yang sama'),36,192,12,muted,true);
 steps.items.forEach((item,i)=>{
   b(36,210+i*50,523,43,pale);
   t(String(i+1),46,236+i*50,14,blue,true);
   t(item,67,236+i*50,11,navy,false,480);
 });
 head(392,(EN?'Main investment value by age':'Nilai pelaburan utama mengikut umur'));
 t((EN?'Blue shows capital and gold shows gains.':'Biru menunjukkan baki modal dan emas menunjukkan keuntungan.'),36,417,11,muted);
 t((EN?'The red line shows the target after deducting other funds (':'Garis merah menunjukkan sasaran selepas menolak dana lain (')+cash(steps.target)+').',36,435,11,muted);
 steps.rows.forEach((row,i)=>{
   const top=462+36*i,w=332/steps.max;
   t((EN?'Age ':'Umur ')+row.age,36,top+11,10,muted,true);
   b(96,top,332,13,pale);b(96,top,row.value*w,13,'#d6a536');b(96,top,Math.min(row.value,row.capital)*w,13,navy);
   b(96+steps.target*w,top-2,1.5,17,red);t(cash(row.value),558,top+11,10,navy,true,119,true);
 });
 pages.push(end());
 page((EN?'ANALYSIS':'ANALISIS'),(EN?'Investment growth':'Pertumbuhan pelaburan'));
 t((EN?'Main investment from age ':'Pelaburan utama dari umur ')+x.A+(EN?' to ':' hingga ')+x.R+(EN?' years. Other funds and debts are calculated separately.':' tahun. Dana lain dan hutang dikira berasingan.'),36,150,11,muted);
 const lines=[['capital',(EN?'Original capital':'Modal asal'),'#975500'],['value',(EN?'Original plan value':'Nilai pelan asal'),blue],['adjustedCapital',(EN?'Revised capital':'Modal disemak'),'#893980'],['adjustedValue',(EN?'Revised plan value':'Nilai pelan disemak'),green]];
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
 if(!y.n)t((EN?'You are retiring now. No projection period.':'Anda bersara sekarang. Tiada tempoh unjuran.'),153,272,13,navy,true);
 for(let j=0;j<=Math.min(4,y.n);j++)t(String(x.A+Math.round(y.n*j/Math.max(1,Math.min(4,y.n)))),128+417*j/Math.max(1,Math.min(4,y.n)),382,10,muted);
 t((EN?'Age':'Umur'),45,382,10,muted);
 t((EN?'Capital is the money put in. Investment value includes returns before inflation adjustment.':'Modal ialah wang yang dimasukkan. Nilai pelaburan termasuk pulangan sebelum pelarasan inflasi.'),36,442,10,muted);
 head(482,(EN?'Assumptions and living costs':'Andaian dan kos hidup'));
 rows(498,[
 [(EN?'Annual return before / after retirement':'Pulangan tahunan sebelum / selepas bersara'),pct(x.r)+' / '+pct(x.q)],[(EN?'Annual inflation':'Inflasi tahunan'),pct(x.i)],
 [(EN?'Monthly spending today':'Belanja sebulan hari ini'),cash(x.E)],[(EN?'Spending in first month of retirement':'Belanja bulan pertama persaraan'),cash(y.monthly)],
 [(EN?'Retirement period':'Tempoh persaraan'),y.m+(EN?' years (age ':' tahun (umur ')+x.R+(EN?' to ':' hingga ')+x.L+')'],
 [x.otherRate===null?(EN?'Other funds at age ':'Dana lain pada umur ')+x.R:(EN?'Other funds today / yearly return':'Dana lain hari ini / pulangan setahun'),cash(x.O)+(x.otherRate===null?'':' / '+pct(x.otherRate))],
 [(EN?'Other funds at retirement':'Dana lain ketika bersara'),cash(y.other)],[(EN?'Estimated debts at retirement':'Anggaran hutang ketika bersara'),cash(x.D)]]);
 pages.push(end());
 for(let start=0;start<y.rows.length;start+=perPage){
  page((EN?'TABLE':'JADUAL'),(EN?'Yearly investment projection':'Unjuran pelaburan tahunan'));
  t((EN?'Main investment before other funds and debts. Values include estimated returns.':'Pelaburan utama sebelum dana lain dan hutang. Nilai termasuk anggaran pulangan.'),36,151,11,muted);
  b(32,174,531,30,navy);
  const cols=[63,182,304,425,553];
  [(EN?'Age':'Umur'),(EN?'Current capital':'Modal semasa'),(EN?'Current value':'Nilai semasa'),(EN?'Revised capital':'Modal disemak'),(EN?'Revised value':'Nilai disemak')].forEach((v,j)=>t(v,cols[j],193,10,white,true,115,true));
  y.rows.slice(start,start+perPage).forEach((row,i)=>{
   const top=204+i*22;
   if(i%2===0)b(32,top,531,22,pale);
   [row.age,...[row.capital,row.value,row.adjustedCapital,row.adjustedValue].map(cash)].forEach((v,j)=>t(v,cols[j],top+15,10,j===4?green:navy,j===4,112,true));
  });
  pages.push(end());
 }
 page((EN?'STRATEGY':'STRATEGI'),(EN?'Your investment plan':'Pelan pelaburan anda'));
 t((EN?'Regular investment every ':'Pelaburan berkala setiap ')+per+' selama '+years+(EN?' years. The period before retirement is ':' tahun. Tempoh sebelum bersara ialah ')+y.n+(EN?' years.':' tahun.'),36,150,11,muted);
 focus(175,!y.n?(EN?'IMMEDIATE SHORTFALL':'KEKURANGAN SEGERA'):(EN?'TOP-UP EVERY ':'TAMBAHAN SETIAP ')+per.toUpperCase(),cash(y.n?y.extraPer:y.gap),!y.n?(EN?'No time left to make regular investments.':'Tiada tempoh berbaki untuk membuat pelaburan berkala.'):gap?(EN?'Top-up to the original plan to close the gap of ':'Tambahan kepada pelan asal untuk menutup jurang ')+cash(y.gap)+'.':(EN?'The current projection already reaches the target.':'Unjuran semasa sudah mencapai sasaran.'),navy,white);
 head(313,(EN?'Original plan':'Pelan asal'));
 rows(329,[[review?(EN?'Current market value':'Nilai pasaran semasa'):(EN?'Initial investment':'Pelaburan permulaan'),cash(x.P)],[(EN?'Regular investment per year':'Pelaburan berkala setahun'),cash(y.n?x.C:0)],[(EN?'Total regular investment over the period':'Jumlah pelaburan berkala sepanjang tempoh'),cash(years*x.C)],[(EN?'Total capital including regular investments':'Jumlah modal termasuk pelaburan berkala'),cash(x.P+years*x.C)],[(EN?'Investment value at age ':'Nilai pelaburan pada umur ')+x.R,cash(y.investment)]]);
 head(529,(EN?'Revised plan':'Pelan disemak'));
 rows(545,[[(EN?'Top-up per year':'Tambahan setahun'),y.n?cash(y.extra):(EN?'Not applicable':'Tidak terpakai')],[(EN?'New total per year':'Jumlah baharu setahun'),y.n?cash(y.revised):(EN?'Not applicable':'Tidak terpakai')],[(EN?'New total every ':'Jumlah baharu setiap ')+per,y.n?cash(y.revisedPer):(EN?'Not applicable':'Tidak terpakai')],[(EN?'Projection including other funds':'Unjuran termasuk dana lain'),cash(y.revisedGross)]]);
 t(years===y.n&&years?(EN?'Regular investments continue until age ':'Pelaburan berkala diteruskan sehingga umur ')+x.R+(EN?' years.':' tahun.'):years?(EN?'Regular investments end at age ':'Pelaburan berkala tamat pada umur ')+(x.A+years)+(EN?'. The balance stays invested until age ':'. Baki kekal dilaburkan sehingga umur ')+x.R+'.':(EN?'Check the fund balance after debts before planning withdrawals.':'Semak baki dana selepas hutang sebelum merancang pengeluaran.'),36,709,12,navy,true);
 t((EN?'The new total already includes the original plan. Transaction amounts are rounded to the nearest sen.':'Jumlah baharu sudah termasuk pelan asal. Amaun transaksi dibundarkan kepada sen terdekat.'),36,734,10,muted);
 t((EN?'The projection uses end-of-period regular investments and the annual return rate you entered.':'Unjuran menggunakan pelaburan berkala akhir tempoh dan kadar pulangan tahunan yang anda masukkan.'),36,752,10,muted);
 pages.push(end());
 page((EN?'ACTION':'TINDAKAN'),(EN?'Next steps':'Langkah seterusnya'));
 const tasks=[[(EN?'Review your monthly budget':'Semak bajet bulanan'),(EN?'Compare the estimate of ':'Bandingkan anggaran ')+cash(y.monthly)+(EN?' in the first month of retirement with your needs.':' pada bulan pertama persaraan dengan keperluan anda.')],
 [y.n?(EN?'Check your ability to invest':'Semak kemampuan melabur'):(EN?'Check your cash needs':'Semak keperluan tunai'),y.n?(EN?'Consider whether ':'Nilai sama ada ')+cash(y.revisedPer)+(EN?' every ':' setiap ')+per+(EN?' suits your cash flow.':' sesuai dengan aliran tunai anda.'):(EN?'Check your debts and the money available for daily spending.':'Semak hutang dan wang yang tersedia untuk perbelanjaan harian.')],
 [(EN?'Update every year':'Kemas kini setiap tahun'),(EN?'Use the latest market value and the remaining regular investment period when reviewing this plan.':'Gunakan nilai pasaran terkini dan baki tempoh pelaburan berkala apabila menyemak pelan ini.')]];
 pages.push(finishClosing(current,{...assets,tasks,notice:document.getElementById('rp-notice').textContent,
  pitch:[(EN?'Bring this report to review your regular investment options,':'Bawa laporan ini untuk menyemak pilihan pelaburan berkala,'),(EN?'return assumptions and your family\'s needs.':'andaian pulangan dan keperluan keluarga anda.')]}));
 return {pages,filename:(EN?'abdulmuiz.my-Retirement-':'abdulmuiz.my-Persaraan-')+iso+'.pdf'};
}
