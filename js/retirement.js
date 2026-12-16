import {calculate,money,factor,handoff} from './retirement-engine.js';

import {bindReport} from './report.js';
import {retirementReport,nextSteps} from './retirement-report.js';
const el=id=>document.getElementById('rp-'+id);
const data=JSON.parse(el('data').textContent);
const form=el('form');
const track=event=>window.gtag?.('event',event);
const rm=(v,d=0)=>v===null?'—':(v<0?'−':'')+'RM'+Math.abs(v).toLocaleString('en-MY',{minimumFractionDigits:d,maximumFractionDigits:d});
const cents=v=>rm(v,2);
const pct=v=>v===null?'Tidak terpakai':v<100&&v>=99.95?'<100%':Number(v.toFixed(1))+'%';
const root=document.getElementById('retirement');
const tip=document.createElement('div');
tip.id='rp-tip';
tip.setAttribute('role','tooltip');
tip.hidden=true;
document.body.append(tip);
let active,pinned=false,closeTimer;
function dismiss(){
  clearTimeout(closeTimer);
  active?.setAttribute('aria-expanded','false');
  active?.removeAttribute('aria-describedby');
  active=null;
  pinned=false;
  tip.hidden=true;
}
function reveal(button,pin=false){
  if(active!==button)dismiss();
  clearTimeout(closeTimer);
  closeTimer=null;
  active=button;
  pinned=pinned||pin;
  tip.textContent=button.dataset.tip;
  tip.hidden=false;
  button.setAttribute('aria-describedby',tip.id);
  button.setAttribute('aria-expanded','true');
  const r=button.getBoundingClientRect();
  const left=Math.max(10,Math.min(innerWidth-tip.offsetWidth-10,r.left+r.width/2-tip.offsetWidth/2));
  const top=r.bottom+6+tip.offsetHeight<innerHeight-8?r.bottom+6:r.top-tip.offsetHeight-6;
  tip.style.left=left+'px';
  tip.style.top=Math.max(8,top)+'px';
}
function later(){if(!pinned)closeTimer=setTimeout(dismiss,180)}
root.addEventListener('pointerover',e=>{
  const btn=e.target.closest('.rp-help');
  if(btn&&e.pointerType==='mouse'&&!pinned)reveal(btn);
});
root.addEventListener('pointerout',e=>{if(e.target===active)later()});
root.addEventListener('focusin',e=>{if(e.target.matches('.rp-help'))reveal(e.target)});
root.addEventListener('focusout',e=>{if(e.target===active)dismiss()});
tip.onpointerenter=()=>clearTimeout(closeTimer);
tip.onpointerleave=later;
document.addEventListener('click',e=>{
  const btn=e.target.closest('.rp-help');
  if(btn&&!(active===btn&&pinned))reveal(btn,true);
  else if(!tip.contains(e.target))dismiss();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
window.addEventListener('resize',dismiss);
window.addEventListener('scroll',()=>{
  if(!active)return;
  const r=active.getBoundingClientRect();
  if(!active.isConnected||r.bottom<0||r.top>innerHeight)dismiss();
  else if(!closeTimer||pinned||active.matches(':hover,:focus'))reveal(active);
});
function help(title,description){
  if(!description)return '';
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='rp-help';
  btn.textContent='i';
  btn.setAttribute('aria-label','Penerangan '+title);
  btn.setAttribute('aria-expanded','false');
  btn.dataset.tip=description;
  return btn.outerHTML;
}
const pair=(title,value,note)=>'<div class="rp-pair"><span>'+title+help(title,note)+'</span><b>'+value+'</b></div>';
const panel=(title,body,cls='')=>'<section class="rp-box '+cls+'"><h2>'+title+'</h2><div class="rp-content">'+body+'</div></section>';
const paragraph=s=>'<p>'+s+'</p>';
const fields=[
 ['ages','A','Umur Sekarang',40],['ages','R','Umur Bersara',60],['ages','L','Sasaran Umur Dana Persaraan Bertahan',80],
 ['exp','E','Sasaran Perbelanjaan Bulanan pada Nilai Wang Hari Ini',2500],
 ['capital','P','Jumlah Pelaburan Permulaan',60000],['capital','C','Pelaburan berkala yang anda rancang setahun',12000],
 ['other','O','Baki dana lain hari ini (pilihan)',0],
 ['debt','home','Anggaran Baki Pinjaman Perumahan Ketika Bersara',300000],
 ['debt','car','Anggaran Baki Pinjaman Kenderaan Ketika Bersara',0],
 ['debt','otherDebt','Anggaran Hutang Lain Ketika Bersara',0],
 ['rates','r','Anggaran Pulangan Pelaburan Tahunan Sebelum Bersara',6],
 ['rates','i','Anggaran Inflasi Tahunan',3],['rates','q','Anggaran Pulangan Dana Selepas Bersara',0]
];
const modeLabel=el('mode').parentElement;
modeLabel.outerHTML='<div class="rp-pair rp-mode"><span><label for="rp-mode">Mod</label>'+
  help('mod perancangan','Perancangan Baharu bermula dengan modal yang ingin dilaburkan hari ini. Untuk Semakan Tahunan, kemas kini umur, baki tempoh pelaburan berkala dan nilai pasaran terkini. Nilai ini sudah termasuk pelaburan lama. Masukkan pelaburan berkala akan datang sahaja.')+
  '</span>'+el('mode').outerHTML+'</div>';
const cash=group=>!['ages','rates'].includes(group);
const definitions={
  r:'Semasa mengumpul dana, kadar ini digunakan pada modal dan pelaburan berkala sehingga umur bersara. Kadar yang lebih tinggi menaikkan unjuran, tetapi pulangan sebenar boleh berubah.',
  i:'Kenaikan kos sara hidup setahun. Kalkulator melaraskan belanja hari ini hingga bulan pertama persaraan, kemudian melaraskannya setiap bulan sepanjang persaraan.',
  q:'Anggaran pulangan tahunan atas baki dana yang masih dilaburkan semasa anda membuat pengeluaran bulanan. Pada 0%, dana tidak menjana pulangan dalam model ini, tetapi kos hidup masih boleh meningkat.',
  C:'Masukkan jumlah yang anda sudah rancang untuk dilaburkan setiap tahun, tanpa modal permulaan. Kalkulator akan mengira secara berasingan sama ada anda perlu menambah jumlah ini.'
};
for(const [group,key,label,value] of fields){
  const isMoney=cash(group);
  const input='<input id="rp-'+key+'" inputmode="'+(group==='ages'?'numeric':'decimal')+'" value="'+value+'" '+(isMoney?'type="text"':'type="number" step="'+(group==='ages'?'1':'any')+'"')+'>';
  const slider=isMoney?'<input type="range" id="rp-slide-'+key+'" aria-label="'+label+' (peluncur)" min="0" max="5000000" step="1" value="'+value+'">':'';
  const name='<label id="rp-name-'+key+'" for="rp-'+key+'">'+label+(isMoney?' (RM)':group==='rates'?' (%)':'')+'</label>';
  el(group).insertAdjacentHTML('beforeend','<div class="rp-field"><span>'+name+help(label,definitions[key])+'</span>'+input+'</div>'+slider);
}
el('rates').insertAdjacentHTML('beforeend','<p class="rp-note">Pasaran tidak berubah secara automatik apabila anda bersara. Kedua-dua kadar boleh sama. Gunakan kadar berbeza jika anda menjangka campuran pelaburan berubah selepas bersara.</p>');
el('capital').insertAdjacentHTML('beforeend',
  '<div class="rp-pair"><span><label for="rp-years">Tempoh pelaburan berkala</label>'+
  help('tempoh pelaburan berkala','Pilih berapa tahun anda mahu melabur bermula sekarang. Hadnya 40 tahun atau sehingga bersara, mana yang lebih awal. Pelan asal dan pelan disemak menggunakan tempoh yang sama.')+
  '</span><b id="rp-duration"></b></div><input id="rp-years" type="range" min="1" max="40" step="1" value="20"><p class="rp-note" id="rp-schedule"></p>');
let selectedYears=null;
function syncYears(){
  const n=el('R').valueAsNumber-el('A').valueAsNumber;
  if(!Number.isInteger(n)||n<0)return;
  const max=Math.min(40,n), years=Math.min(selectedYears??max,max);
  const slider=el('years');
  slider.disabled=!n;
  slider.min=n?1:0;
  slider.max=max;
  slider.value=years;
  el('duration').textContent=years+' tahun';
  slider.setAttribute('aria-valuetext',years+' tahun');
  el('schedule').textContent='';
}
const benchmark=()=>data.cities[el('city').value]?.[el('house').value]??null;
function sync(){
  syncYears();
  const now=el('basis').value==='now';
  el('return').hidden=!now;
  el('otherRate').disabled=!now;
  el('rateValue').value=el('otherRate').value+'%';
  el('otherRate').setAttribute('aria-valuetext',el('rateValue').value+' setahun');
  el('name-O').textContent=(now?'Baki dana lain hari ini':'Dana lain ketika bersara')+' (pilihan) (RM)';
  el('slide-O').setAttribute('aria-label',el('name-O').textContent);
  el('otherNote').textContent='';
  const review=el('mode').selectedIndex===1;
  el('name-P').textContent=review?'Nilai Pasaran Pelaburan Semasa (RM)':'Jumlah Pelaburan Permulaan (RM)';
  el('slide-P').setAttribute('aria-label',el('name-P').textContent+' (peluncur)');
  const ref=benchmark();
  el('adopt').disabled=ref===null;
  el('adopt').textContent=ref===null?'Pilih bandar untuk rujukan':'Guna Belanjawanku · '+rm(ref);
  try{el('per').value=cents(money(el('C').value)/Number(el('k').value))}catch{el('per').value='—'}
  try{el('total').value=cents(['home','car','otherDebt'].reduce((s,key)=>s+money(el(key).value,true),0))}catch{el('total').value='—'}
}
function read(){
  const x={years:Number(el('years').value),k:Number(el('k').value)};
  for(const [group,key] of fields){
    const input=el(key);
    try{
      if(cash(group))x[key]=money(input.value,group==='debt'||group==='other');
      else{
        if(!Number.isFinite(input.valueAsNumber))throw Error('Masukkan nombor yang sah.');
        if(group==='rates' && input.valueAsNumber<=-100)throw Error('Masukkan kadar melebihi −100%.');
        x[key]=input.valueAsNumber/(group==='rates'?100:1);
      }
    }catch(e){input.setAttribute('aria-invalid','true');throw Error(el('name-'+key).textContent+' — '+e.message)}
  }
  x.otherRate=el('basis').value==='now'?Number(el('otherRate').value)/100:null;
  x.D=x.home+x.car+x.otherDebt;
  return x;
}
function ring(percent,caption,colour='#045aa8'){
  const arc=Math.min(100,Math.max(0,percent??0));
  return '<div class="rp-ringbox"><div class="rp-ring" style="--arc:'+arc+'%;--fill:'+colour+';--rest:'+(percent===null?'#c6d2df':'#ffc400')+'"><b>'+pct(percent)+'</b></div><strong>'+caption+'</strong></div>';
}
function compare(a,b){
  return [['Tanpa inflasi',a],['Dengan inflasi',b]].map(([label,v])=>
    '<div class="rp-bar">'+label+'<i><span style="width:'+100*(v/Math.max(a,b,1))+'%"></span></i><b>'+cents(v)+'</b></div>').join('');
}
function actionPanel(x,y){
 const {heading,items,rows,target,max,short}=nextSteps(x,y);
 const bars=rows.map(r=>'<div class="rp-stage"><span>Umur '+r.age+'</span><div><i style="width:'+100*Math.min(r.capital,r.value)/max+'%"></i><i style="width:'+100*Math.max(0,r.value-r.capital)/max+'%"></i><em style="left:'+100*target/max+'%"></em></div><b>'+rm(r.value)+'</b></div>').join('');
 return panel(short?'Cara mencapai sasaran':'Semakan pelan','<strong>'+heading+'</strong><p>Pada kadar andaian yang sama</p><ul>'+items.map(v=>'<li>'+v+'</li>').join('')+'</ul>'+bars+'<small>Biru menunjukkan baki modal dan emas menunjukkan keuntungan. Garis merah ialah sasaran pelaburan utama selepas mengambil kira dana lain ('+cents(target)+').</small>','rp-steps');
}
function projection(rows){
  const lines=[['capital','Modal semasa','#955100'],['value','Unjuran semasa','#0754b5'],['adjustedCapital','Modal disemak','#8c3693'],['adjustedValue','Unjuran disemak','#087143']];
  const max=Math.max(1,...rows.flatMap(row=>lines.map(([key])=>row[key])));
  const graph=lines.map(([key,,color],idx)=>{
    const coords=rows.map((row,j)=>[8+584*j/Math.max(1,rows.length-1),170-160*row[key]/max].join(',')).join(' ');
    return '<polyline stroke="'+color+'" stroke-width="3" '+(idx>=2?'stroke-dasharray="8 5"':'')+' fill="none" points="'+coords+'"/>';
  }).join('');
  const notes=[
    'Modal permulaan dan pelaburan berkala pelan asal setakat umur tersebut, tanpa pulangan. Garisan mendatar apabila pelaburan berkala tamat.',
    'Nilai pelaburan pelan asal termasuk anggaran pulangan terkumpul. Baki terus dilaburkan selepas pelaburan berkala tamat.',
    'Modal permulaan dan pelaburan berkala selepas ditambah amaun yang diperlukan untuk menutup jurang persaraan, tanpa pulangan.',
    'Nilai pelaburan termasuk pulangan jika anda mengikut pelan tambahan. Jika tiada tambahan diperlukan, garisan kedua-dua pelan bertindih.'
  ];
  const legend=lines.map(([,name,c],j)=>'<span style="color:'+c+'">'+(j<2?'━ ':'┅ ')+name+help(name,notes[j])+'</span>').join(' ');
  const body=rows.map(row=>'<tr><th scope="row">'+row.age+'</th>'+lines.map(([key])=>'<td>'+cents(row[key])+'</td>').join('')+'</tr>').join('');
  return '<p class="rp-note">Garisan penuh menunjukkan pelan asal. Garisan putus-putus menunjukkan pelan dengan tambahan yang dicadangkan. Nilai pelaburan utama dipaparkan sebelum pelarasan inflasi, tanpa dana lain atau hutang. Inflasi mempengaruhi sasaran dan cadangan tambahan.</p><div class="rp-legend">'+legend+'</div><small>'+rm(max)+'</small><svg class="rp-line" viewBox="0 0 600 180" aria-hidden="true">'+graph+'</svg><div class="rp-axis"><span>RM0 · Umur '+rows[0].age+'</span><span>Umur '+rows.at(-1).age+'</span></div>'+
    '<details><summary>Jadual unjuran tahunan</summary><div class="rp-scroll" tabindex="0"><table><caption>Pelaburan sahaja, sebelum dana lain dan hutang</caption><thead><tr><th>Umur</th>'+lines.map(([,name])=>'<th>'+name+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div></details>';
}
function benchmarks(x,y){
  const ria=data.ria,ref=benchmark(),house=el('house').value,city=el('city').value||'Lain-lain Lokasi / Belum Pasti';
  const phase=ria.phases.map(([year,a,b])=>pair('1 Jan '+year,rm(a)+' / '+rm(b))).join('');
  const targets=Object.entries(ria.targets).map(([name,value])=>pair(name,rm(value)+' → '+rm(value*Math.pow(1+x.i,y.n)))).join('');
  const official=panel('Rujukan Sasaran Persaraan KWSP',
    '<p>Rangka kerja umur 60 mulai 1 Januari 2026. Sasaran penuh → ilustrasi laman pada umur '+x.R+' dengan inflasi '+rate(x.i)+'. Angka kanan bukan sasaran rasmi masa depan.</p>'+
    targets+pair('Dana anda sebelum hutang',cents(y.gross))+pair('Baki hutang ketika bersara',cents(x.D))+pair('Sasaran peribadi termasuk hutang',cents(y.target))+
    '<details><summary>Ambang berfasa KWSP</summary><p>Asas bagi skim pelaburan / ambang pengeluaran lebihan. Semak jadual mengikut umur sebelum membuat permohonan.</p>'+phase+'</details>'+
    '<a href="'+ria.source+'">Rangka kerja KWSP</a> · <a href="'+ria.schedule+'">Jadual rasmi</a>');
  const diff=ref===null?'Tiada angka rasmi bagi lokasi ini. Gunakan anggaran sendiri.':x.E===ref?'Sasaran anda sama dengan rujukan.':'Sasaran anda '+cents(Math.abs(x.E-ref))+(x.E>ref?' melebihi':' di bawah')+' rujukan bulanan.';
  const cost=panel('Anggaran Kos Sara Hidup',paragraph(city+' · '+house)+pair('Belanjawanku · warga emas',ref===null?'Tidak tersedia':cents(ref))+pair('Sasaran hari ini',cents(x.E))+paragraph(diff)+pair('Ketika bersara',cents(y.monthly))+
    '<a href="'+data.source+'">Belanjawanku '+data.edition+' · KWSP</a><small>Disemak pada '+data.verified+'. Tukar bandar dan kategori dalam Profil Persaraan. Pilihan ini tidak mengubah amaun anda secara automatik.</small>');
  return official+cost;
}
const rate=x=>Number((x*100).toPrecision(6))+'%';
function render(x,y){
  const otherNote=x.otherRate===null?'Nilai ketika bersara '+cents(y.other)+' digunakan terus tanpa tambahan pulangan.':
    cents(x.O)+' pada '+rate(x.otherRate)+' setahun selama '+y.n+' tahun → '+cents(y.other)+' pada umur '+x.R+'. Anggaran pertumbuhan '+cents(y.other-x.O)+' tanpa pelaburan berkala baharu.';
  el('otherNote').textContent=x.O?otherNote:'Contohnya, baki KWSP yang berasingan daripada pelaburan utama.'+(x.otherRate===null?'':' Kadar ini hanya andaian.');
  el('schedule').textContent=y.n?
    cents(x.C)+' × '+y.years+' tahun = '+cents(x.C*y.years)+' pelaburan berkala, tanpa modal awal atau pulangan. '+
    (y.years<y.n?'Pelaburan berkala tamat pada umur '+(x.A+y.years)+'. Baki terus dilaburkan selama '+(y.n-y.years)+' tahun lagi tanpa pelaburan berkala baharu.':'Pelaburan berkala diteruskan sehingga bersara.') :
    'Anda bersara sekarang. Tiada pelaburan berkala baharu.';
  const frequency=el('k').selectedOptions[0].textContent.toLowerCase();
  const alloc=y.gross?y.net/y.gross*100:null;
  const livingNote='Dana untuk '+(12*y.m)+' pengeluaran bulanan dari umur '+x.R+' hingga '+x.L+'. Pengeluaran pertama '+cents(y.monthly)+' pada akhir bulan. Belanja berubah mengikut inflasi '+rate(x.i)+' setahun. Baki dana diandaikan memberi pulangan '+rate(x.q)+' setahun.';
  const totalNote='Dana untuk perbelanjaan hidup '+cents(y.living)+' ditambah hutang '+cents(x.D)+' yang perlu dijelaskan pada tarikh persaraan.';
  const net=ring(alloc,'Dana bersih')+
    pair('Baki selepas bayar hutang',cents(y.net),'Daripada '+cents(y.gross)+', sebanyak '+cents(y.paid)+' digunakan untuk hutang. Peratus carta ini membandingkan baki dengan dana terkumpul.')+
    pair('Hutang dibayar',cents(y.paid)+' · '+pct(y.gross?y.paid/y.gross*100:null),'Bahagian dana terkumpul yang digunakan untuk melangsaikan hutang semasa bersara.')+
    pair('Hutang belum berbayar',cents(y.unpaid),'Baki hutang jika semua dana terkumpul digunakan dan masih belum mencukupi.');
  const enough=ring(y.adequacy,'Tahap Kecukupan Dana')+
    pair('Dana untuk kehidupan',cents(y.net),'Baki selepas hutang dibahagi dengan sasaran kos hidup menghasilkan peratus kecukupan. Wang ini sama dengan baki dalam carta dana bersih.')+
    pair('Jurang kos hidup',cents(y.livingGap),'Kekurangan untuk perbelanjaan hidup sahaja selepas hutang dibayar.')+
    pair('Jurang keseluruhan',cents(y.gap),'Jurang kos hidup ditambah hutang belum berbayar. Jika semua hutang selesai, kedua-dua jurang sama. Jangan campurkan kedua-duanya.');
  const card=(style,title,note,value,body)=>'<div class="rp-target rp-'+style+'">'+title+help(title,note)+'<strong>'+cents(value)+'</strong><small>'+body+'</small></div>';
  const invested=x.P+x.C*y.years;
  const basis=(el('mode').selectedIndex?'Nilai semasa ':'Modal ')+cents(x.P)+(y.n?' + ('+cents(x.C)+' × '+y.years+' tahun) = '+cents(invested):'');
  const growth=y.n?'Unjuran '+y.n+' tahun pada '+rate(x.r)+' setahun.':'Anda bersara sekarang.';
  const sources=x.O?'<br>Pelaburan '+cents(y.investment)+' + dana lain '+cents(y.other):'';
  const short=y.gap>=.005, over=y.surplus>=.005;
  const summary=card('goal','Sasaran dana persaraan keseluruhan',totalNote,y.target,'Kos hidup '+cents(y.living)+' + hutang '+cents(x.D))+
    card('fund', (x.O?'Unjuran dana terkumpul':'Unjuran nilai pelaburan')+' pada umur '+x.R,
      'Modal berkembang sehingga bersara. Setiap pelaburan berkala berkembang dari tarikh transaksi. Dana lain ditambah sekali sebelum hutang dibayar.',y.gross,basis+'<br>'+growth+sources)+
    card(short?'gap':'met',short?'Jurang dana persaraan':over?'Sasaran tercapai · Lebihan dana':'Sasaran tercapai · Tiada jurang',
      'Jumlah ini membandingkan dana terkumpul dengan sasaran termasuk hutang. Hutang tidak ditolak kali kedua.',short?y.gap:over?y.surplus:0,
      over?'Dana '+cents(y.gross)+' − sasaran '+cents(y.target):'Sasaran '+cents(y.target)+' − dana '+cents(y.gross))+
    pair('Sasaran dana kehidupan sahaja',cents(y.living),livingNote)+
    '<details class="rp-math"><summary>Bagaimana sasaran kos hidup ini dikira?</summary>'+
    paragraph('Belanja hari ini '+cents(x.E)+' sebulan. Dengan inflasi '+rate(x.i)+' setahun selama '+y.n+' tahun, belanja bulan pertama persaraan dianggarkan '+cents(y.monthly)+'.')+
    paragraph('Bagi '+y.m+' tahun berikutnya, kalkulator '+(x.q===0?'menjumlahkan':'mengira nilai pada tarikh bersara bagi')+' semua '+(12*y.m)+' pengeluaran akhir bulan, dengan pelarasan inflasi bulanan dan pulangan baki dana '+rate(x.q)+' setahun. Jumlah yang perlu tersedia untuk kos hidup ialah '+cents(y.living)+'. Hutang dikira berasingan.')+'</details>'+
    '<div class="rp-two">'+pair('Unjuran nilai pelaburan',cents(y.investment),'Nilai modal selepas pertumbuhan '+cents(y.initial)+' ditambah nilai pelaburan berkala termasuk pulangan '+cents(y.topup)+'.')+
    pair('Dana persaraan lain',cents(y.other),otherNote)+
    pair('Unjuran terkumpul sebelum hutang',cents(y.gross),cents(y.investment)+' daripada pelaburan + '+cents(y.other)+' daripada dana lain. Ini jumlah yang dijangka ada jika pelan semasa diteruskan.')+
    pair('Hutang ketika bersara',cents(x.D),'Jumlah baki pinjaman perumahan, kenderaan dan hutang lain yang anda anggarkan ketika bersara.')+
    '<div>'+net+'</div><div>'+enough+'</div></div><p class="rp-note">'+(y.gap?'Sasaran keseluruhan '+cents(y.target)+' − unjuran terkumpul '+cents(y.gross)+' = kekurangan '+cents(y.gap)+'.':'Unjuran anda mencapai sasaran keseluruhan. Lebihan '+cents(y.surplus)+'.')+'</p><h3>Perbandingan sasaran termasuk hutang</h3>'+compare(y.noInflation,y.target)+
    '<h3>Anggaran perbelanjaan bulanan</h3>'+compare(x.E,y.monthly)+pair('Mampu ditampung oleh dana bersih anda pada bulan pertama',cents(y.affordable))+
    '<small>Tanpa inflasi menggunakan nilai hari ini. Kadar pulangan selepas bersara kekal sama. Bahagian carta dihadkan pada 100%, angka sebenar dipaparkan.</small>';
  const action=!y.n?(y.gap?'Tiada tempoh untuk pelaburan berkala baharu. Kekurangan segera ialah '+cents(y.gap)+'. Semak perbelanjaan, dana lain atau masa persaraan.':'Tempoh pelaburan berkala telah tamat. Tiada tambahan diperlukan.'):
    !y.gap?'Unjuran semasa mencapai sasaran. Tiada tambahan diperlukan.':
    'Untuk '+y.years+' tahun pertama, tambahan '+cents(y.extra)+' setahun ('+cents(y.extraPer)+' setiap transaksi) menjadikan jumlah baharu '+cents(y.revised)+' setahun atau '+cents(y.revisedPer)+' secara '+frequency+'.';
  const story=paragraph((y.n?'Anda mempunyai '+y.n+' tahun sebelum bersara.':'Anda bersara sekarang.')+' Dana terkumpul diunjurkan '+cents(y.gross)+'. Selepas bayaran hutang '+cents(y.paid)+', baki untuk '+y.m+' tahun ialah '+cents(y.net)+'.')+
    paragraph((y.unpaid?'Hutang belum berbayar '+cents(y.unpaid)+'. ':'')+(y.living?'Kecukupan dana ialah '+pct(y.adequacy)+'. ':'Tiada sasaran perbelanjaan. Peratus kecukupan tidak terpakai. ')+(y.gap?'Kekurangan keseluruhan '+cents(y.gap):'Lebihan '+cents(y.surplus))+'.')+
    paragraph('Inflasi '+rate(x.i)+' mengubah sasaran sebanyak '+cents(y.target-y.noInflation)+'. Keperluan bulanan menjadi '+cents(y.monthly)+'. Dana bersih boleh menampung '+cents(y.affordable)+' pada bulan pertama.');
  const every={12:'sebulan',4:'setiap suku tahun',2:'setiap 6 bulan',1:'setahun'}[x.k];
  const strategy=pair('Tempoh dan pulangan',y.n+' tahun · '+rate(x.r),'Tempoh dari umur sekarang hingga umur bersara dan anggaran pulangan tahunan sepanjang tempoh itu.')+
    pair('Tempoh pelaburan berkala',y.years+' tahun','Pelaburan berkala pelan asal dan disemak berhenti pada umur '+(x.A+y.years)+'. Baki kekal dilaburkan sehingga umur '+x.R+'.')+
    pair('Modal permulaan',cents(x.P),'Wang yang sudah dilaburkan pada permulaan pelan. Untuk semakan tahunan, gunakan nilai pasaran semasa.')+
    (y.n?pair('Pelan anda setahun',cents(x.C),'Jumlah tahunan yang anda tetapkan dalam bahagian B. Angka ini kekal walaupun terdapat jurang dana.')+
      (x.k===1?'':pair('Pelan anda '+every,cents(y.per),cents(x.C)+' dibahagi '+x.k+' transaksi setahun.'))+
      pair('Tambahan diperlukan setahun',cents(y.extra),y.gap?'Untuk menutup jurang '+cents(y.gap)+', kalkulator mengambil kira pertumbuhan setiap tambahan pada akhir tempoh selama '+y.years+' tahun pertama. Setiap RM1 tambahan setahun diunjurkan menjadi RM'+factor(y.n,x.k,x.r,y.years).toFixed(4)+' ketika bersara.':'Tiada tambahan diperlukan kerana unjuran sudah mencukupi.')+
      (x.k===1?'':pair('Tambahan '+every,cents(y.extraPer),'Tambahan tahunan '+cents(y.extra)+' dibahagi '+x.k+'. Jumlah ini ditambah kepada pelaburan setiap transaksi yang dirancang.'))+
      pair('Jumlah disemak setahun',cents(y.revised),'Pelan asal '+cents(x.C)+' + tambahan '+cents(y.extra)+'. Jumlah ini sudah merangkumi pelan asal.')+
      (x.k===1?'':pair('Jumlah disemak '+every,cents(y.revisedPer),cents(y.revised)+' dibahagi '+x.k+' transaksi. Gunakan angka ini sebagai jumlah setiap transaksi jika anda memilih pelan disemak.'))+
      '<p class="rp-note">'+(y.gap?'Untuk menutup jurang '+cents(y.gap)+', anggaran pelaburan setahun untuk '+y.years+' tahun pertama ialah <b>'+cents(x.C)+' + '+cents(y.extra)+' = '+cents(y.revised)+'</b>.':'Pelan anda sudah mencapai sasaran. Tiada tambahan diperlukan.')+'</p>':
      paragraph('Tiada tempoh pelaburan berkala berbaki.'));
  const options=[['Konservatif',x.r-.02],['Asas',x.r],['Lebih tinggi',x.r+.02]].map(([name,r])=>{
    try{return pair(name+' · '+rate(r),cents(calculate({...x,r}).gross))}catch{return pair(name,'Di luar julat sah')}
  }).join('');
  el('results').innerHTML=panel('Hasil Analisis Persaraan Anda',summary)+actionPanel(x,y)+panel('Unjuran Pelaburan Tahunan',projection(y.rows))+
    panel('Senario Pulangan',paragraph('Dana kasar bagi pelan semasa jika pulangan sebelum bersara berubah ±2 mata peratusan. Andaian lain kekal. Pulangan lebih tinggi tidak dijamin dan boleh melibatkan risiko lebih tinggi.')+options,'rp-scenarios');
  el('lower').innerHTML=panel('Analisis &amp; Rumusan Peribadi',story)+benchmarks(x,y)+panel('Strategi Pelaburan',strategy)+
    panel('Unjuran Kecukupan Dana','<div class="rp-two">'+ring(y.adequacy,'Pelan semasa')+ring(y.adjusted,y.n?'Pelan disemak':'Tiada tempoh','#087340')+'</div>'+pair('Unjuran dana kasar disemak',cents(y.revisedGross)))+
    panel('Your Retirement Action Plan','<b>Current Plan → Financial Gap → Target Plan</b>'+pair('Unjuran sebelum hutang',cents(y.gross),'Jumlah dana yang dijangka tersedia dengan pelan asal.')+pair('Kekurangan keseluruhan',cents(y.gap),'Jumlah yang masih perlu dikumpulkan sebelum bersara, termasuk sebarang hutang yang belum mampu dibayar.')+pair('Sasaran termasuk hutang',cents(y.target),totalNote)+paragraph(action),'rp-action');
  el('cta').textContent=cents(y.living);
  el('cta-note').textContent='Dana kehidupan selepas hutang · Sasaran termasuk hutang '+cents(y.target);
}
el('transfer').onclick=()=>{
  try{
    const x=read(),out=calculate(x);
    if(!out.n||out.n>50)throw Error();
    handoff(x,out,sessionStorage);
    sessionStorage.setItem('am.transfer.time',String(Date.now()));
  }catch{el('error').textContent='Pelan tidak dapat dipindahkan. Buka kalkulator melalui pautan di bawah.';return}
  location.hash='pelaburan';
};
const resetReport=bindReport(el,async name=>{
  const x=read();
  return retirementReport(x,calculate(x),name,el('mode').selectedIndex===1);
});
function update(submitted=false){
  resetReport();
  el('generate').disabled=true;
  dismiss();
  sync();
  form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
  try{
    const x=read(),y=calculate(x);
    if(!Number.isFinite(data.ria.targets.Dipertingkatkan*Math.pow(1+x.i,y.n)))throw Error('Semak kadar inflasi dan tempoh.');
    render(x,y);
    el('generate').disabled=false;
    el('error').textContent='';
    el('results').hidden=el('lower').hidden=el('cross').hidden=false;
    el('status').textContent=submitted?'Analisis dikemas kini. Sasaran keseluruhan '+cents(y.target):'';
    if(submitted){
      track('calculator_analysis_view');
      el('results').focus();
      el('results').scrollIntoView({block:'start'});
    }
  }catch(err){
    el('error').textContent=err.message;
    el('status').textContent='';
    el('results').hidden=el('lower').hidden=el('cross').hidden=true;
    if(submitted){
      const bad=form.querySelector('[aria-invalid]')||el('error');
      bad.focus();
      bad.scrollIntoView({block:'center'});
    }
  }
}
function start(){if(!started){started=true;track('calculator_start')}}
let started=false;
form.addEventListener('input',e=>{
  start();
  const key=e.target.id.slice(3);
  if(key==='years')selectedYears=Number(e.target.value);
  if(key.startsWith('slide-'))el(key.slice(6)).value=e.target.value;
  else if(el('slide-'+key)){
    try{el('slide-'+key).value=Math.min(5000000,money(e.target.value,true))}catch{}
  }
  update();
});
el('adopt').onclick=()=>{
  if(benchmark()===null)return;
  el('E').value=benchmark();
  el('E').dispatchEvent(new Event('input',{bubbles:true}));
};
form.onsubmit=e=>{e.preventDefault();start();track('calculator_calculate');update(true)};
form.onreset=()=>setTimeout(()=>{el('person').value='';started=false;selectedYears=null;update()},0);
document.querySelector('.rp-links').onclick=e=>{if(e.target.closest('a'))track('calculator_cross_navigation')};
el('generate').addEventListener('click',()=>track('report_request'));
function enter(){if(location.hash==='#persaraan'){track('calculator_view');update()}}
window.addEventListener('hashchange',enter);
enter();
