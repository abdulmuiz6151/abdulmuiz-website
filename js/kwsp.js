import {DEFAULT,BASIC,eligible,simulate} from './kwsp-engine.js';
import {bindReport} from './report.js';
import {report} from './kwsp-report.js';
const $=id=>document.getElementById('kw-'+id);
const form=$('form'), root=$('results');
const fmt=n=>Math.round(n).toLocaleString('en-MY');
const rm=n=>'RM'+fmt(n);
const signed=n=>(Math.round(n)>0?'+':Math.round(n)<0?'−':'')+rm(Math.abs(n));
const optional=['entry','top','annualFee','switchFee','switchYear'];
const pct=n=>n==null?'—':n.toFixed(1)+'%';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const help=t=>'<button type="button" class="kw-help" data-help="'+esc(t)+'" aria-label="'+esc(t)+'">i</button>';
const field=(key,label,tip,step='1',min='0',max='')=>'<div class="kw-field"><span><label for="kw-in-'+key+'">'+esc(label)+'</label>&nbsp;'+help(tip)+'</span><input id="kw-in-'+key+'" name="'+key+'" type="number" inputmode="decimal" value="'+DEFAULT[key]+'" step="'+step+'" min="'+min+'" '+(max?'max="'+max+'"':'')+(optional.includes(key)?' placeholder="0"':' required')+'></div>';
const options=(key,label,tip,choices)=>'<div class="kw-field"><span><label for="kw-in-'+key+'">'+label+'</label>&nbsp;'+help(tip)+'</span><select id="kw-in-'+key+'" name="'+key+'">'+choices.map(([v,t])=>'<option value="'+v+'" '+(v===DEFAULT[key]?'selected':'')+'>'+t+'</option>').join('')+'</select></div>';
const card=(name,body)=>'<section class="rp-box"><h2>'+name+'</h2><div class="rp-content">'+body+'</div></section>';
const symbols={
 coins:'M3 7a8 3 0 1 0 16 0a8 3 0 1 0-16 0M3 7v10c0 4 16 4 16 0V7M3 12c0 4 16 4 16 0',
 growth:'M3 3v18h18M6 15l5-6 4 3 6-8M15 4h6v6',
 bank:'M2 8l10-6 10 6H2M5 11v7m5-7v7m5-7v7m5-7v7M2 21h20',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 2v5m8-5v5M8 15l3 3 5-5'
};
function icon(label){
 const key=/tahun|pusingan/i.test(label)?'calendar':/layak|nilai|perbezaan/i.test(label)?'growth':/akaun|KWSP/i.test(label)?'bank':'coins';
 return '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="'+symbols[key]+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg>';
}
const stat=(label,value,tip)=>'<div class="kw-stat">'+help(tip)+icon(label)+esc(label)+'<strong>'+esc(value)+'</strong></div>';
const grid=(a,b)=>'<div class="kw-grid"><div>'+a+'</div><div class="kw-output">'+b+'</div></div>';
$('inputs').innerHTML=
 card('01. Profil Ahli &amp; Semakan Kelayakan',grid(
  field('age','Umur (tahun)','Umur semasa ahli; simulasi SPA untuk umur 18–54.','1','18','54')+
  field('retire','Sasaran umur persaraan','Tempoh unjuran ialah umur persaraan ditolak umur semasa.','1','19','75')+
  field('balance','Baki Akaun Persaraan (dahulu Akaun 1), RM','Masukkan baki Akaun Persaraan sahaja, bukan jumlah semua akaun KWSP.','0.01'),
  '<div id="kw-elig" class="kw-cards"></div>'))+
 card('02. Caruman KWSP &amp; Pertumbuhan Gaji',grid(
  field('salary','Gaji bulanan (RM)','Gaji bulanan kasar yang tertakluk kepada caruman KWSP.','0.01')+
  field('raise','Kenaikan gaji tahunan (%)','Kenaikan gaji andaian pada awal setiap tahun.','0.1','0','100')+
  '<label class="kw-slider"><span>0%</span><input id="kw-raise-slider" type="range" min="0" max="100" step="0.1" value="5" aria-label="Kenaikan gaji tahunan"><span>100%</span></label>'+
  field('employee','Caruman pekerja (%)','Kadar caruman pekerja sebenar; simulasi menggunakan peratus, bukan jadual pembundaran KWSP.','0.1','0','100')+
  field('employer','Caruman majikan (%)','Kadar majikan sebenar; kekal dalam simulasi kecuali anda ubah.','0.1','0','100'),
  '<div id="kw-contribution" class="kw-cards"></div>'))+
 card('03. Strategi Pelaburan &amp; Baki Kelayakan',grid(
  field('initial','Pelaburan awal (RM)','Pusingan pertama; tidak boleh melebihi anggaran kelayakan awal.','0.01')+
  field('annual','Sasaran tambahan pelaburan tahunan (RM)','Dibahagi mengikut kekerapan; tahun pertama pusingan awal menggantikan satu tambahan.','0.01')+
  options('frequency','Kekerapan','Pindahan simulasi pada awal suku, setengah tahun atau tahun.',[[4,'Suku tahunan'],[2,'Setengah tahun'],[1,'Tahunan']])+
  field('period','Tempoh pelaburan berkala (tahun)','Termasuk tahun pertama; pindahan SPA berhenti apabila mencapai 55.','1','1','57')+
  '<p>Horizon pelaburan: <b id="kw-horizon">20 tahun</b> (umur persaraan)</p>'+
  field('dividend','Anggaran dividen KWSP (% setahun)','Kadar efektif tahunan, dianggarkan dengan kompaun bulanan.','0.1','-99.99','100')+
  field('returnRate','Anggaran pulangan pelaburan (% setahun)','Kadar kasar andaian, boleh negatif.','0.1','-99.99','100')+
  '<details><summary>Yuran (pilihan, jika ada)</summary>'+
  field('entry','Caj awal (%)','Ditolak daripada pindahan awal.','0.1','0','100')+
  field('top','Caj tambahan (%)','Ditolak daripada setiap pindahan berikutnya.','0.1','0','100')+
  field('annualFee','Caj tahunan (%)','Ditolak daripada nilai dana secara bulanan.','0.1','0','100')+
  field('switchFee','Caj pertukaran (%)','Ditolak sekali pada hujung tahun pertukaran yang dipilih.','0.1','0','100')+
  field('switchYear','Tahun pertukaran (0 = tiada)','Pilih tahun pertukaran; 0 bermakna tiada pertukaran.','1','0','57')+'</details>',
  '<div id="kw-plan" class="kw-cards"></div>'));
const headings=[
 ['Tahun','Nombor tahun unjuran.'],['Umur','Umur pada awal tahun.'],
 ['Gaji bulanan','Gaji bulanan andaian pada tahun tersebut.'],
 ['Caruman persaraan (Akaun 1) / tahun','75% caruman sebelum umur 55; selepas 55, caruman baharu ke Akaun Emas.'],
 ['Anggaran maks. pelaburan tahunan (Akaun 1)','Senario alternatif berdasarkan baki pembukaan tahun pelan sebenar, pindahkan maksimum setiap suku, tolak pindahan alternatif sebelum suku berikutnya. Tidak dijamin dan bukan baki kelayakan serta-merta.'],
 ['Pelaburan tahun ini (awal + tambahan)','Jumlah pindahan sebenar dalam simulasi pelan pilihan, dihadkan kepada kelayakan setiap pusingan.'],
 ['Modal terkumpul','Jumlah kasar semua pindahan hingga hujung tahun.'],
 ['Baki KWSP','Baki simpanan yang dimodelkan selepas pindahan, caruman dan dividen. Baki Akaun Sejahtera dan Fleksibel tidak termasuk.'],
 ['Nilai pelaburan','Nilai dana pada hujung tahun selepas pertumbuhan dan caj.'],
 ['ROI terkumpul (%)','(Nilai dana − modal terkumpul) ÷ modal terkumpul × 100%; bukan pulangan tahunan atau IRR.']
];
const values=r=>[r.year,r.age,rm(r.salary),rm(r.contributed)+(r.age>=55?'*':''),r.max===null?'Tidak terpakai':rm(r.max),rm(r.paid),rm(r.capital),rm(r.balance),rm(r.value),pct(r.roi)];
function table(rows,grouped=true){
 const data=grouped?rows.map(values):rows.map(r=>[r.year,r.age,r.q,rm(r.opening),r.eligible===null?'Tidak terpakai':rm(r.eligible),rm(r.contributed),rm(r.paid),rm(r.balance)]);
 const head=grouped?headings:[['Tahun','Tahun unjuran'],['Umur','Umur awal tahun'],['Suku','Suku tahun'],['Baki awal','Baki awal suku'],['Kelayakan awal suku','Anggaran sebelum pindahan'],['Caruman','Caruman ke akaun dimodelkan'],['Pindahan','Pindahan pelan pilihan'],['Baki akhir','Baki akhir suku']];
 return '<div class="kw-scroll '+(!grouped?'kw-smalltable':'')+'" tabindex="0" role="region" aria-label="Jadual, tatal mendatar"><table><thead>'+(grouped?'<tr><th class="kw-group" colspan="4">Profil &amp; Caruman KWSP</th><th class="kw-group mid" colspan="4">Kelayakan &amp; Pindahan Pelaburan</th><th class="kw-group gold" colspan="2">Prestasi Pelaburan</th></tr>':'')+'<tr>'+head.map(([t,d],i)=>'<th scope="col" class="'+(grouped&&i>=8?'kw-goldhead':'')+'">'+help(d)+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+data.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function chart(m){
 const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=600;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Perbandingan baki KWSP tanpa pindahan dan baki KWSP bersama dana. Angka dalam jadual.');
 const c=canvas.getContext('2d');c.scale(2,2);c.fillStyle='#fff';c.fillRect(0,0,750,300);
 const max=Math.max(1,...m.series.flatMap(s=>[s.base,s.combined]));const X=i=>110+605*i/m.years,Y=v=>253-223*v/max;
 c.font='bold 17px Arial';c.textAlign='right';for(let j=0;j<=4;j++){const v=max*j/4,y=Y(v);c.fillStyle='#173752';c.fillText(v.toLocaleString('en-MY',{notation:'compact',maximumFractionDigits:1}),101,y+4);c.fillStyle='#d5e1ee';c.fillRect(110,y,605,1)}
 c.textAlign='center';for(let j=0;j<=m.years;j++){if((j%Math.max(1,Math.ceil(m.years/8))===0&&j<=m.years-Math.ceil(m.years/14))||j===m.years){c.fillStyle='#173752';c.fillText(j,X(j),276)}}
 for(const [k,color] of [['base','#073b74'],['combined','#c68100']]){c.strokeStyle=color;c.lineWidth=4;c.setLineDash(k==='base'?[10,4]:[]);c.beginPath();m.series.forEach((r,i)=>i?c.lineTo(X(i),Y(r[k])):c.moveTo(X(i),Y(r[k])));c.stroke();
   for(const r of m.series)if(r.year%Math.ceil(m.years/12)===0||r.year===m.years){
     c.beginPath();c.fillStyle=color;c.arc(X(r.year),Y(r[k]),4,0,Math.PI*2);c.fill();
   }
 }
 return canvas;
}
const el=$;
let current=null;
const resetReport=bindReport(el,async(name)=>{
 if(!current)throw Error('Kira dahulu');
 const m=current,l=m.last,notice=$('notice').textContent;
 const facts=['Umur '+m.x.age+' → '+m.x.retire,'Baki awal '+rm(m.x.balance),'Gaji '+rm(m.x.salary),'Kenaikan '+pct(m.x.raise),'Caruman '+pct(m.x.employee)+' + '+pct(m.x.employer),'Dividen '+pct(m.x.dividend),'Pulangan kasar '+pct(m.x.returnRate),'Awal '+rm(m.x.initial),'Tambahan '+rm(m.x.annual)+'/tahun, '+m.x.frequency+' kali/tahun selama '+m.x.period+' tahun','Caj awal '+m.x.entry+'%, tambahan '+m.x.top+'%, tahunan '+m.x.annualFee+'%, pertukaran '+m.x.switchFee+'% (tahun '+m.x.switchYear+')','Pindahan '+m.cycles+' pusingan','Simpanan Asas 2027 tetap'];
 return report({id:'cal03-kwsp',title:'CAL-03 · Pelaburan KWSP',metrics:[['Nilai pelaburan',rm(l.value)],['Modal terkumpul',rm(l.capital)],['Baki KWSP model',rm(l.balance)],['KWSP tanpa pindahan',rm(l.base)],['Jumlah KWSP + dana',rm(l.combined),'ROI dana terkumpul '+pct(l.roi)]],facts,take:'Perbezaan berbanding kekal dalam KWSP: '+signed(l.combined-l.base)+'. Tidak dijamin.',canvas:chart(m),legend:'Biru: KWSP tanpa pindahan · Emas: baki KWSP + dana',notes:['Jadual 1 Januari 2027 kekal sebagai andaian. Minimum model RM1,000 setiap pindahan. Caruman dianggarkan pada akhir bulan dan pindahan pada awal tempoh. Sila sahkan kelayakan sebenar di i-Akaun.','Had tahunan ialah senario alternatif pindahan maksimum setiap suku, bermula daripada baki pembukaan tahun pelan pilihan.','Baki akaun lain tidak termasuk. Umur 55: pindahan SPA berhenti; caruman baharu masuk Akaun Emas. ROI terkumpul bukan kadar tahunan.','Caj nominal terkumpul '+rm(m.fees)+'.'],tables:[['Caruman dan kelayakan',[['Tahun','Umur','Gaji','Caruman','Maks. tahunan'],...m.rows.map(r=>values(r).slice(0,5))]],['Modal & baki',[['Tahun','Pindahan','Modal','Baki KWSP'],...m.rows.map(r=>[r.year,rm(r.paid),rm(r.capital),rm(r.balance)])]],['Prestasi',[['Tahun','Nilai dana','ROI','Tanpa pindahan','KWSP + dana'],...m.rows.map(r=>[r.year,rm(r.value),pct(r.roi),rm(r.base),rm(r.combined)])]]]},name,notice);
},()=> 'kwsp');
function inputs(){
 return Object.fromEntries(Object.keys(DEFAULT).map(k=>{
   const input=form.elements[k];
   return [k,optional.includes(k)&&!input.value&&!input.validity.badInput?0:k==='frequency'?Number(input.value):input.valueAsNumber];
 }));
}
function update(){
 hideTip();
 resetReport();current=null;root.replaceChildren();$('generate').disabled=true;
 for(const id of ['elig','contribution','plan'])$(id).replaceChildren();
 try{
  const x=inputs();
  $('horizon').textContent=Number.isInteger(x.retire-x.age)&&x.retire>x.age?(x.retire-x.age)+' tahun':'—';
  if(Number.isFinite(x.raise))$('raise-slider').value=x.raise;
  if(Number.isInteger(x.age)&&x.age>=18&&x.age<55&&x.balance>=0&&x.balance*100<=Number.MAX_SAFE_INTEGER)
  $('elig').innerHTML=stat('Simpanan Asas',rm(BASIC[x.age]),'Minimum simpanan mengikut umur, jadual 2027.')+stat('Lebihan Simpanan',rm(Math.max(0,x.balance-BASIC[x.age])),'Baki Akaun Persaraan tolak Simpanan Asas.')+stat('Anggaran Layak Dilaburkan',rm(eligible(x.balance,x.age)),'30% lebihan; tertakluk minimum dan syarat semasa.')+'<p class="kw-note">('+rm(x.balance)+' − '+rm(BASIC[x.age])+') × 30% · Minimum simulasi RM1,000 setiap pindahan.<br>Jadual 1 Januari 2027 digunakan sepanjang unjuran. Semak i-Akaun untuk kelayakan sebenar.</p>';
  const m=simulate(x),l=m.last;current=m;
  const c=x.salary*(x.employee+x.employer)/100;
  $('contribution').innerHTML=stat('Caruman keseluruhan / bulan',rm(c),'Gaji bulanan sekarang × jumlah kadar caruman pekerja dan majikan. Ini anggaran sebelum dibahagikan kepada akaun KWSP.')+stat('Akaun Persaraan / bulan',rm(c*.75),'Anggaran bahagian yang masuk ke Akaun Persaraan setiap bulan sebelum umur 55 tahun, iaitu 75% daripada jumlah caruman bulanan.')+stat('Akaun Persaraan / tahun',rm(c*9),'Caruman bulanan ke Akaun Persaraan × 12 bulan pada gaji sekarang. Kenaikan gaji tahun berikutnya dikira dalam jadual unjuran.')+'<p class="kw-note">75% daripada jumlah caruman sebelum umur 55. Anggaran peratus tanpa pembundaran Jadual Ketiga KWSP.</p>';
  $('plan').innerHTML=stat('Baki KWSP selepas pindahan',rm(x.balance-x.initial),'Baki Akaun Persaraan hari ini ditolak pindahan awal ke dana. Caruman dan dividen akan datang belum diambil kira.')+stat('Sasaran tambahan setiap pusingan',rm(x.annual/x.frequency),'Sasaran pelaburan tambahan setahun dibahagi bilangan pusingan setahun. Amaun yang boleh dipindahkan bergantung pada kelayakan setiap suku.')+stat('Pusingan sebenar (termasuk awal)',m.cycles,'Bilangan pindahan yang melebihi RM0 dalam simulasi, termasuk pindahan awal. Pusingan tanpa pindahan tidak dikira.')+stat('Modal dipindahkan dalam simulasi',rm(l.capital),'Jumlah semua pindahan awal dan tambahan daripada KWSP sebelum caj. Angka ini tidak termasuk untung atau rugi pelaburan.')+'<p class="kw-note">Pindahan awal menggantikan satu tambahan. Pindahan seterusnya dihadkan kepada kelayakan setiap suku. Caruman masuk pada akhir bulan.</p>';
  const sample=m.rows.filter(r=>r.year<=5||r.year===10||r.age===54||r.age===55||r.year===m.years);
  root.innerHTML=card('04. Jadual Caruman, Kelayakan &amp; Prestasi Pelaburan',table(sample)+'<p class="kw-note">Anggaran maksimum tahunan ialah senario berasingan yang mengandaikan pindahan maksimum setiap suku, berdasarkan baki pembukaan pelan pilihan dan jadual 2027. Tidak dijamin; bukan baki kelayakan serta-merta. Umur pada awal tahun. * Selepas umur 55, caruman baharu dikreditkan ke Akaun Emas dan SPA dihentikan. Baki akaun lain tidak termasuk. ROI terkumpul = (nilai dana − modal terkumpul) ÷ modal terkumpul × 100%.</p><details><summary>Lihat semua tahun &amp; pecahan suku tahunan</summary>'+table(m.rows)+table(m.quarters,false)+'</details>')+
  card('05. Unjuran KWSP vs KWSP + i-Invest',grid('<div id="kw-chart" tabindex="0"></div><p><b>Biru putus-putus:</b> KWSP tanpa pindahan · <b>Emas:</b> KWSP + dana pelaburan</p><details><summary>Nilai graf mengikut tahun (RM)</summary><div class="kw-scroll kw-series" tabindex="0"><table><thead><tr><th>Tahun</th><th>Tanpa pindahan</th><th>KWSP + dana</th></tr></thead><tbody>'+m.series.map(s=>'<tr><td>'+s.year+'</td><td>'+rm(s.base)+'</td><td>'+rm(s.combined)+'</td></tr>').join('')+'</tbody></table></div></details>','<div class="kw-cards">'+stat('Nilai pelaburan tahun ke-'+m.years,rm(l.value),'Anggaran nilai dana pelaburan sahaja pada akhir simulasi selepas mengambil kira pulangan dan caj. Baki KWSP dikira berasingan.')+stat('Modal dipindahkan',rm(l.capital),'Jumlah semua pindahan awal dan tambahan daripada KWSP sebelum caj. Angka ini tidak termasuk untung atau rugi pelaburan.')+stat('Jumlah KWSP + dana',rm(l.combined),'Baki KWSP selepas pindahan ditambah nilai akhir dana pelaburan. Modal yang dipindahkan sudah termasuk dalam nilai dana.')+stat('KWSP tanpa pindahan',rm(l.base),'Anggaran baki jika semua wang kekal dalam KWSP sepanjang simulasi dengan andaian caruman dan dividen yang sama.')+stat('Perbezaan unjuran',signed(l.combined-l.base),'Jumlah KWSP dan dana ditolak baki KWSP tanpa pindahan. Nilai positif bermakna jumlah gabungan lebih tinggi. Nilai negatif bermakna jumlah gabungan lebih rendah.')+'</div>'))+
  card('06. Analisis &amp; Rumusan','<div class="kw-summary"><div><p>Caruman baharu menambah baki KWSP. Kelayakan dianggarkan semula pada setiap suku, sehingga umur 55. Tempoh pelaburan berkala '+x.period+' tahun; nilai dana diunjurkan hingga umur '+x.retire+'.</p><p>Modal '+rm(l.capital)+' dan nilai dana '+rm(l.value)+' menghasilkan ROI terkumpul '+pct(l.roi)+'. '+(Math.round(l.combined-l.base)===0?'Kedua-dua unjuran sama pada ringgit terdekat':'Unjuran gabungan '+(l.combined>l.base?'lebih tinggi':'lebih rendah')+' daripada KWSP tanpa pindahan sebanyak '+rm(Math.abs(l.combined-l.base)))+'. Pulangan boleh lebih rendah, termasuk kerugian.</p></div><div class="kw-take">'+help('Angka utama ialah beza antara jumlah KWSP bersama dana dan KWSP tanpa pindahan pada umur sasaran. Caj terkumpul merangkumi caj awal, tambahan, tahunan dan pertukaran yang sudah ditolak dalam simulasi.')+'<b>Rumusan</b><strong>'+signed(l.combined-l.base)+'</strong>Perbezaan pada umur '+x.retire+' berbanding KWSP tanpa pindahan.<br>Caj terkumpul '+rm(m.fees)+'.</div></div><p class="kw-note">Jadual 2027 dikekalkan sebagai andaian; kadar caruman dan dividen ialah anggaran. Semak kelayakan sebenar melalui i-Akaun. Pindahan sebenar tidak semestinya mengikut unjuran.</p>')+
  card('Four Golden Rules of Investment','<div class="kw-rules"><div>'+help('Pelaburan berkala membeli lebih banyak unit apabila harga rendah dan lebih sedikit apabila harga tinggi.')+'<b>Dollar Cost Averaging</b><br>Pelaburan berkala, bukan jaminan keuntungan.</div><div>'+help('Agihkan pelaburan antara beberapa aset untuk mengurangkan kesan jika satu aset merosot.')+'<b>Diversification</b><br>Pelbagaikan aset dan fahami risiko.</div><div>'+help('Bandingkan prestasi dana selepas caj dengan matlamat anda secara berkala.')+'<b>Monitoring</b><br>Semak prestasi dan caj secara berkala.</div><div>'+help('Tempoh pelaburan ialah masa sebelum wang diperlukan. Nilai dana masih boleh turun walaupun dilaburkan untuk tempoh panjang.')+'<b>Long Term</b><br>Padankan tempoh dengan matlamat.</div></div>');
  $('chart').append(chart(m));$('error').textContent='';$('generate').disabled=false;
 }catch(e){$('error').textContent=e.message}
}
form.addEventListener('submit',e=>{e.preventDefault();window.AMTracking?.start('kwsp');update();if(current&&!$('generate').disabled)window.AMTracking?.complete('kwsp');(current?root:$('error')).focus()});
form.addEventListener('input',e=>{window.AMTracking?.start('kwsp');if(e.target===$('raise-slider'))form.elements.raise.value=e.target.value;update()});
// Run only after the browser restores the native input defaults.
form.addEventListener('reset',()=>{
 resetReport();
 $('generate').disabled=true;
 setTimeout(update,0);
});
const tip=document.createElement('div');tip.id='kw-tip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
let anchor;
function showTip(b){if(anchor!==b)hideTip();anchor=b;tip.textContent=b.dataset.help;tip.hidden=false;b.setAttribute('aria-describedby',tip.id);const rect=b.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(rect.left,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=Math.max(8,Math.min(rect.bottom+8,innerHeight-tip.offsetHeight-8))+'px'}
function hideTip(){anchor?.removeAttribute('aria-describedby');anchor=null;tip.hidden=true}
const section=document.getElementById('kwsp-planner');
section.addEventListener('pointerover',e=>{const b=e.target.closest('[data-help]');if(b)showTip(b)});
// Focusing a distant cell scrolls the previous hovered icon out from under
// the pointer. Its delayed pointerout must not dismiss the new focus tooltip.
section.addEventListener('pointerout',e=>{
 if(anchor && e.target.closest('[data-help]')===anchor && document.activeElement!==anchor)hideTip();
});
section.addEventListener('focusin',e=>{const b=e.target.closest('[data-help]');if(b)showTip(b)});
section.addEventListener('focusout',e=>{if(e.target===anchor)hideTip()});
section.addEventListener('click',e=>{const b=e.target.closest('[data-help]');if(b){showTip(b);e.preventDefault()}else hideTip()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});window.addEventListener('scroll',()=>{
 if(!anchor)return;
 const rect=anchor.getBoundingClientRect();
 if(rect.bottom<0||rect.top>innerHeight||!anchor.isConnected)hideTip();
 else showTip(anchor);
},{capture:true,passive:true});window.addEventListener('hashchange',()=>{hideTip();resetReport()});
update();

