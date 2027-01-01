import {calculate,money,factor,handoff} from './retirement-engine.js';

import {bindReport} from './report.js';
import {retirementReport,nextSteps} from './retirement-report.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const el=id=>document.getElementById('rp-'+id);
const data=JSON.parse(el('data').textContent);
const form=el('form');
const track=event=>window.AMTracking?.calc(event,'persaraan');
const rm=(v,d=0)=>v===null?'—':(v<0?'−':'')+'RM'+Math.abs(v).toLocaleString('en-MY',{minimumFractionDigits:d,maximumFractionDigits:d});
const cents=v=>rm(v,2);
const pct=v=>v===null?(EN?'Not applicable':'Tidak terpakai'):v<100&&v>=99.95?'<100%':Number(v.toFixed(1))+'%';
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
  btn.setAttribute('aria-label',(EN?'About ':'Penerangan ')+title);
  btn.setAttribute('aria-expanded','false');
  btn.dataset.tip=description;
  return btn.outerHTML;
}
const pair=(title,value,note)=>'<div class="rp-pair"><span>'+title+help(title,note)+'</span><b>'+value+'</b></div>';
const panel=(title,body,cls='')=>'<section class="rp-box '+cls+'"><h2>'+title+'</h2><div class="rp-content">'+body+'</div></section>';
const paragraph=s=>'<p>'+s+'</p>';
const fields=[
 ['ages','A',(EN?'Current Age':'Umur Sekarang'),40],['ages','R',(EN?'Retirement Age':'Umur Bersara'),60],['ages','L',(EN?'Age Your Retirement Fund Should Last To':'Sasaran Umur Dana Persaraan Bertahan'),80],
 ['exp','E',(EN?'Target Monthly Spending in Today\'s Money':'Sasaran Perbelanjaan Bulanan pada Nilai Wang Hari Ini'),2500],
 ['capital','P',(EN?'Initial Investment':'Jumlah Pelaburan Permulaan'),60000],['capital','C',(EN?'Regular investment you plan per year':'Pelaburan berkala yang anda rancang setahun'),12000],
 ['other','O',(EN?'Other funds balance today (optional)':'Baki dana lain hari ini (pilihan)'),0],
 ['debt','home',(EN?'Estimated Home Loan Balance at Retirement':'Anggaran Baki Pinjaman Perumahan Ketika Bersara'),300000],
 ['debt','car',(EN?'Estimated Vehicle Loan Balance at Retirement':'Anggaran Baki Pinjaman Kenderaan Ketika Bersara'),0],
 ['debt','otherDebt',(EN?'Estimated Other Debts at Retirement':'Anggaran Hutang Lain Ketika Bersara'),0],
 ['rates','r',(EN?'Estimated Annual Investment Return Before Retirement':'Anggaran Pulangan Pelaburan Tahunan Sebelum Bersara'),6],
 ['rates','i',(EN?'Estimated Annual Inflation':'Anggaran Inflasi Tahunan'),3],['rates','q',(EN?'Estimated Fund Return After Retirement':'Anggaran Pulangan Dana Selepas Bersara'),0]
];
const modeLabel=el('mode').parentElement;
modeLabel.outerHTML=(EN?'<div class="rp-pair rp-mode"><span><label for="rp-mode">Mode</label>':'<div class="rp-pair rp-mode"><span><label for="rp-mode">Mod</label>')+
  help((EN?'planning mode':'mod perancangan'),(EN?'New Plan starts with the capital you want to invest today. For Annual Review, update your age, the remaining regular investment period and the latest market value. This value already includes past investments. Enter future regular investments only.':'Perancangan Baharu bermula dengan modal yang ingin dilaburkan hari ini. Untuk Semakan Tahunan, kemas kini umur, baki tempoh pelaburan berkala dan nilai pasaran terkini. Nilai ini sudah termasuk pelaburan lama. Masukkan pelaburan berkala akan datang sahaja.'))+
  '</span>'+el('mode').outerHTML+'</div>';
const cash=group=>!['ages','rates'].includes(group);
const definitions={
  r:(EN?'While building the fund, this rate applies to your capital and regular investments until retirement age. A higher rate raises the projection, but actual returns can vary.':'Semasa mengumpul dana, kadar ini digunakan pada modal dan pelaburan berkala sehingga umur bersara. Kadar yang lebih tinggi menaikkan unjuran, tetapi pulangan sebenar boleh berubah.'),
  i:(EN?'The yearly rise in the cost of living. The calculator adjusts today\'s spending up to the first month of retirement, then adjusts it every month throughout retirement.':'Kenaikan kos sara hidup setahun. Kalkulator melaraskan belanja hari ini hingga bulan pertama persaraan, kemudian melaraskannya setiap bulan sepanjang persaraan.'),
  q:(EN?'Estimated annual return on the fund balance that stays invested while you make monthly withdrawals. At 0%, the fund earns nothing in this model, but living costs can still rise.':'Anggaran pulangan tahunan atas baki dana yang masih dilaburkan semasa anda membuat pengeluaran bulanan. Pada 0%, dana tidak menjana pulangan dalam model ini, tetapi kos hidup masih boleh meningkat.'),
  C:(EN?'Enter the amount you already plan to invest each year, excluding initial capital. The calculator works out separately whether you need to add to this amount.':'Masukkan jumlah yang anda sudah rancang untuk dilaburkan setiap tahun, tanpa modal permulaan. Kalkulator akan mengira secara berasingan sama ada anda perlu menambah jumlah ini.')
};
for(const [group,key,label,value] of fields){
  const isMoney=cash(group);
  const input='<input id="rp-'+key+'" inputmode="'+(group==='ages'?'numeric':'decimal')+'" value="'+value+'" '+(isMoney?'type="text"':'type="number" step="'+(group==='ages'?'1':'any')+'"')+'>';
  const slider=isMoney?'<input type="range" id="rp-slide-'+key+'" aria-label="'+label+(EN?' (slider)" min="0" max="5000000" step="1" value="':' (peluncur)" min="0" max="5000000" step="1" value="')+value+'">':'';
  const name='<label id="rp-name-'+key+'" for="rp-'+key+'">'+label+(isMoney?' (RM)':group==='rates'?' (%)':'')+'</label>';
  el(group).insertAdjacentHTML('beforeend','<div class="rp-field"><span>'+name+help(label,definitions[key])+'</span>'+input+'</div>'+slider);
}
el('rates').insertAdjacentHTML('beforeend',(EN?'<p class="rp-note">Markets do not change automatically when you retire. Both rates can be the same. Use different rates if you expect your investment mix to change after retirement.</p>':'<p class="rp-note">Pasaran tidak berubah secara automatik apabila anda bersara. Kedua-dua kadar boleh sama. Gunakan kadar berbeza jika anda menjangka campuran pelaburan berubah selepas bersara.</p>'));
el('capital').insertAdjacentHTML('beforeend',
  (EN?'<div class="rp-pair"><span><label for="rp-years">Regular investment period</label>':'<div class="rp-pair"><span><label for="rp-years">Tempoh pelaburan berkala</label>')+
  help((EN?'regular investment period':'tempoh pelaburan berkala'),(EN?'Choose how many years you want to invest starting now. The limit is 40 years or until retirement, whichever comes first. The original and revised plans use the same period.':'Pilih berapa tahun anda mahu melabur bermula sekarang. Hadnya 40 tahun atau sehingga bersara, mana yang lebih awal. Pelan asal dan pelan disemak menggunakan tempoh yang sama.'))+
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
  el('duration').textContent=years+(EN?' years':' tahun');
  slider.setAttribute('aria-valuetext',years+(EN?' years':' tahun'));
  el('schedule').textContent='';
}
const benchmark=()=>data.cities[el('city').value]?.[el('house').value]??null;
function sync(){
  syncYears();
  const now=el('basis').value==='now';
  el('return').hidden=!now;
  el('otherRate').disabled=!now;
  el('rateValue').value=el('otherRate').value+'%';
  el('otherRate').setAttribute('aria-valuetext',el('rateValue').value+(EN?' a year':' setahun'));
  el('name-O').textContent=(now?(EN?'Other funds balance today':'Baki dana lain hari ini'):(EN?'Other funds at retirement':'Dana lain ketika bersara'))+(EN?' (optional) (RM)':' (pilihan) (RM)');
  el('slide-O').setAttribute('aria-label',el('name-O').textContent);
  el('otherNote').textContent='';
  const review=el('mode').selectedIndex===1;
  el('name-P').textContent=review?(EN?'Current Market Value of Investments (RM)':'Nilai Pasaran Pelaburan Semasa (RM)'):(EN?'Initial Investment (RM)':'Jumlah Pelaburan Permulaan (RM)');
  el('slide-P').setAttribute('aria-label',el('name-P').textContent+(EN?' (slider)':' (peluncur)'));
  const ref=benchmark();
  el('adopt').disabled=ref===null;
  el('adopt').textContent=ref===null?(EN?'Choose a city for reference':'Pilih bandar untuk rujukan'):(EN?'Use Belanjawanku · ':'Guna Belanjawanku · ')+rm(ref);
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
        if(!Number.isFinite(input.valueAsNumber))throw Error((EN?'Enter a valid number.':'Masukkan nombor yang sah.'));
        if(group==='rates' && input.valueAsNumber<=-100)throw Error((EN?'Enter a rate above −100%.':'Masukkan kadar melebihi −100%.'));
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
  return [[(EN?'Without inflation':'Tanpa inflasi'),a],[(EN?'With inflation':'Dengan inflasi'),b]].map(([label,v])=>
    '<div class="rp-bar">'+label+'<i><span style="width:'+100*(v/Math.max(a,b,1))+'%"></span></i><b>'+cents(v)+'</b></div>').join('');
}
function actionPanel(x,y){
 const {heading,items,rows,target,max,short}=nextSteps(x,y);
 const bars=rows.map(r=>(EN?'<div class="rp-stage"><span>Age ':'<div class="rp-stage"><span>Umur ')+r.age+'</span><div><i style="width:'+100*Math.min(r.capital,r.value)/max+'%"></i><i style="width:'+100*Math.max(0,r.value-r.capital)/max+'%"></i><em style="left:'+100*target/max+'%"></em></div><b>'+rm(r.value)+'</b></div>').join('');
 return panel(short?(EN?'How to reach the target':'Cara mencapai sasaran'):(EN?'Plan check':'Semakan pelan'),'<strong>'+heading+(EN?'</strong><p>At the same assumed rate</p><ul>':'</strong><p>Pada kadar andaian yang sama</p><ul>')+items.map(v=>'<li>'+v+'</li>').join('')+'</ul>'+bars+(EN?'<small>Blue shows capital and gold shows gains. The red line is the main investment target after taking other funds into account (':'<small>Biru menunjukkan baki modal dan emas menunjukkan keuntungan. Garis merah ialah sasaran pelaburan utama selepas mengambil kira dana lain (')+cents(target)+').</small>','rp-steps');
}
function projection(rows){
  const lines=[['capital',(EN?'Current capital':'Modal semasa'),'#955100'],['value',(EN?'Current projection':'Unjuran semasa'),'#0754b5'],['adjustedCapital',(EN?'Revised capital':'Modal disemak'),'#8c3693'],['adjustedValue',(EN?'Revised projection':'Unjuran disemak'),'#087143']];
  const max=Math.max(1,...rows.flatMap(row=>lines.map(([key])=>row[key])));
  const graph=lines.map(([key,,color],idx)=>{
    const coords=rows.map((row,j)=>[8+584*j/Math.max(1,rows.length-1),170-160*row[key]/max].join(',')).join(' ');
    return '<polyline stroke="'+color+'" stroke-width="3" '+(idx>=2?'stroke-dasharray="8 5"':'')+' fill="none" points="'+coords+'"/>';
  }).join('');
  const notes=[
    (EN?'Initial capital and regular investments of the original plan up to that age, without returns. The line goes flat when regular investments end.':'Modal permulaan dan pelaburan berkala pelan asal setakat umur tersebut, tanpa pulangan. Garisan mendatar apabila pelaburan berkala tamat.'),
    (EN?'Value of the original plan\'s investments including estimated accumulated returns. The balance stays invested after regular investments end.':'Nilai pelaburan pelan asal termasuk anggaran pulangan terkumpul. Baki terus dilaburkan selepas pelaburan berkala tamat.'),
    (EN?'Initial capital and regular investments after adding the amount needed to close the retirement gap, without returns.':'Modal permulaan dan pelaburan berkala selepas ditambah amaun yang diperlukan untuk menutup jurang persaraan, tanpa pulangan.'),
    (EN?'Investment value including returns if you follow the top-up plan. If no top-up is needed, the two plans\' lines overlap.':'Nilai pelaburan termasuk pulangan jika anda mengikut pelan tambahan. Jika tiada tambahan diperlukan, garisan kedua-dua pelan bertindih.')
  ];
  const legend=lines.map(([,name,c],j)=>'<span style="color:'+c+'">'+(j<2?'━ ':'┅ ')+name+help(name,notes[j])+'</span>').join(' ');
  const body=rows.map(row=>'<tr><th scope="row">'+row.age+'</th>'+lines.map(([key])=>'<td>'+cents(row[key])+'</td>').join('')+'</tr>').join('');
  return (EN?'<p class="rp-note">Solid lines show the original plan. Dashed lines show the plan with the suggested top-up. The main investment value is shown before inflation adjustment, without other funds or debts. Inflation affects the target and the suggested top-up.</p><div class="rp-legend">':'<p class="rp-note">Garisan penuh menunjukkan pelan asal. Garisan putus-putus menunjukkan pelan dengan tambahan yang dicadangkan. Nilai pelaburan utama dipaparkan sebelum pelarasan inflasi, tanpa dana lain atau hutang. Inflasi mempengaruhi sasaran dan cadangan tambahan.</p><div class="rp-legend">')+legend+'</div><small>'+rm(max)+'</small><svg class="rp-line" viewBox="0 0 600 180" aria-hidden="true">'+graph+(EN?'</svg><div class="rp-axis"><span>RM0 · Age ':'</svg><div class="rp-axis"><span>RM0 · Umur ')+rows[0].age+(EN?'</span><span>Age ':'</span><span>Umur ')+rows.at(-1).age+'</span></div>'+
    (EN?'<details><summary>Yearly projection table</summary><div class="rp-scroll" tabindex="0"><table><caption>Investments only, before other funds and debts</caption><thead><tr><th>Age</th>':'<details><summary>Jadual unjuran tahunan</summary><div class="rp-scroll" tabindex="0"><table><caption>Pelaburan sahaja, sebelum dana lain dan hutang</caption><thead><tr><th>Umur</th>')+lines.map(([,name])=>'<th>'+name+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div></details>';
}
function benchmarks(x,y){
  const ria=data.ria,ref=benchmark(),house=el('house').value,city=el('city').value||(EN?'Other Location / Not Sure Yet':'Lain-lain Lokasi / Belum Pasti');
  const phase=ria.phases.map(([year,a,b])=>pair('1 Jan '+year,rm(a)+' / '+rm(b))).join('');
  const targets=Object.entries(ria.targets).map(([name,value])=>pair(EN?({Asas:'Basic',Mencukupi:'Adequate',Dipertingkatkan:'Enhanced'}[name]||name):name,rm(value)+' → '+rm(value*Math.pow(1+x.i,y.n)))).join('');
  const official=panel((EN?'EPF Retirement Target Reference':'Rujukan Sasaran Persaraan KWSP'),
    (EN?'<p>Age-60 framework from 1 January 2026. Full target → site illustration at age ':'<p>Rangka kerja umur 60 mulai 1 Januari 2026. Sasaran penuh → ilustrasi laman pada umur ')+x.R+(EN?' with inflation ':' dengan inflasi ')+rate(x.i)+(EN?'. The right-hand figures are not official future targets.</p>':'. Angka kanan bukan sasaran rasmi masa depan.</p>')+
    targets+pair((EN?'Your fund before debts':'Dana anda sebelum hutang'),cents(y.gross))+pair((EN?'Debt balance at retirement':'Baki hutang ketika bersara'),cents(x.D))+pair((EN?'Personal target including debts':'Sasaran peribadi termasuk hutang'),cents(y.target))+
    (EN?'<details><summary>EPF phased thresholds</summary><p>Basis for the investment scheme / excess withdrawal threshold. Check the table by age before applying.</p>':'<details><summary>Ambang berfasa KWSP</summary><p>Asas bagi skim pelaburan / ambang pengeluaran lebihan. Semak jadual mengikut umur sebelum membuat permohonan.</p>')+phase+'</details>'+
    '<a href="'+ria.source+(EN?'">EPF framework</a> · <a href="':'">Rangka kerja KWSP</a> · <a href="')+ria.schedule+(EN?'">Official table</a>':'">Jadual rasmi</a>'));
  const diff=ref===null?(EN?'No official figure for this location. Use your own estimate.':'Tiada angka rasmi bagi lokasi ini. Gunakan anggaran sendiri.'):x.E===ref?(EN?'Your target equals the reference.':'Sasaran anda sama dengan rujukan.'):(EN?'Your target is ':'Sasaran anda ')+cents(Math.abs(x.E-ref))+(x.E>ref?(EN?' above':' melebihi'):(EN?' below':' di bawah'))+(EN?' the monthly reference.':' rujukan bulanan.');
  const cost=panel((EN?'Estimated Cost of Living':'Anggaran Kos Sara Hidup'),paragraph(city+' · '+el('house').selectedOptions[0].textContent)+pair((EN?'Belanjawanku · senior citizens':'Belanjawanku · warga emas'),ref===null?(EN?'Not available':'Tidak tersedia'):cents(ref))+pair((EN?'Target today':'Sasaran hari ini'),cents(x.E))+paragraph(diff)+pair((EN?'At retirement':'Ketika bersara'),cents(y.monthly))+
    '<a href="'+data.source+'">Belanjawanku '+data.edition+(EN?' · KWSP</a><small>Checked on ':' · KWSP</a><small>Disemak pada ')+data.verified+(EN?'. Change the city and category in Retirement Profile. This choice does not change your amounts automatically.</small>':'. Tukar bandar dan kategori dalam Profil Persaraan. Pilihan ini tidak mengubah amaun anda secara automatik.</small>'));
  return official+cost;
}
const rate=x=>Number((x*100).toPrecision(6))+'%';
function render(x,y){
  const otherNote=x.otherRate===null?(EN?'Value at retirement ':'Nilai ketika bersara ')+cents(y.other)+(EN?' used directly with no added returns.':' digunakan terus tanpa tambahan pulangan.'):
    cents(x.O)+(EN?' at ':' pada ')+rate(x.otherRate)+(EN?' a year for ':' setahun selama ')+y.n+(EN?' years → ':' tahun → ')+cents(y.other)+(EN?' at age ':' pada umur ')+x.R+(EN?'. Estimated growth ':'. Anggaran pertumbuhan ')+cents(y.other-x.O)+(EN?' with no new regular investments.':' tanpa pelaburan berkala baharu.');
  el('otherNote').textContent=x.O?otherNote:(EN?'For example, an EPF balance separate from your main investment.':'Contohnya, baki KWSP yang berasingan daripada pelaburan utama.')+(x.otherRate===null?'':(EN?' This rate is only an assumption.':' Kadar ini hanya andaian.'));
  el('schedule').textContent=y.n?
    cents(x.C)+' × '+y.years+(EN?' years = ':' tahun = ')+cents(x.C*y.years)+(EN?' in regular investments, without initial capital or returns. ':' pelaburan berkala, tanpa modal awal atau pulangan. ')+
    (y.years<y.n?(EN?'Regular investments end at age ':'Pelaburan berkala tamat pada umur ')+(x.A+y.years)+(EN?'. The balance stays invested for ':'. Baki terus dilaburkan selama ')+(y.n-y.years)+(EN?' more years with no new regular investments.':' tahun lagi tanpa pelaburan berkala baharu.'):(EN?'Regular investments continue until retirement.':'Pelaburan berkala diteruskan sehingga bersara.')) :
    (EN?'You are retiring now. No new regular investments.':'Anda bersara sekarang. Tiada pelaburan berkala baharu.');
  const frequency=el('k').selectedOptions[0].textContent.toLowerCase();
  const alloc=y.gross?y.net/y.gross*100:null;
  const livingNote=(EN?'Fund for ':'Dana untuk ')+(12*y.m)+(EN?' monthly withdrawals from age ':' pengeluaran bulanan dari umur ')+x.R+(EN?' to ':' hingga ')+x.L+(EN?'. First withdrawal ':'. Pengeluaran pertama ')+cents(y.monthly)+(EN?' at month end. Spending changes with inflation of ':' pada akhir bulan. Belanja berubah mengikut inflasi ')+rate(x.i)+(EN?' a year. The fund balance is assumed to return ':' setahun. Baki dana diandaikan memberi pulangan ')+rate(x.q)+(EN?' a year.':' setahun.');
  const totalNote=(EN?'Fund for living expenses ':'Dana untuk perbelanjaan hidup ')+cents(y.living)+(EN?' plus debts of ':' ditambah hutang ')+cents(x.D)+(EN?' to be settled on the retirement date.':' yang perlu dijelaskan pada tarikh persaraan.');
  const net=ring(alloc,(EN?'Net fund':'Dana bersih'))+
    pair((EN?'Balance after paying debts':'Baki selepas bayar hutang'),cents(y.net),(EN?'Of ':'Daripada ')+cents(y.gross)+(EN?', ':', sebanyak ')+cents(y.paid)+(EN?' goes to debts. This chart\'s percentage compares the balance with the accumulated fund.':' digunakan untuk hutang. Peratus carta ini membandingkan baki dengan dana terkumpul.'))+
    pair((EN?'Debts paid':'Hutang dibayar'),cents(y.paid)+' · '+pct(y.gross?y.paid/y.gross*100:null),(EN?'The part of the accumulated fund used to settle debts at retirement.':'Bahagian dana terkumpul yang digunakan untuk melangsaikan hutang semasa bersara.'))+
    pair((EN?'Unpaid debts':'Hutang belum berbayar'),cents(y.unpaid),(EN?'Remaining debt if the whole accumulated fund is used and it is still not enough.':'Baki hutang jika semua dana terkumpul digunakan dan masih belum mencukupi.'));
  const enough=ring(y.adequacy,(EN?'Fund Adequacy Level':'Tahap Kecukupan Dana'))+
    pair((EN?'Fund for living':'Dana untuk kehidupan'),cents(y.net),(EN?'The balance after debts divided by the living-cost target gives the adequacy percentage. This money equals the balance in the net fund chart.':'Baki selepas hutang dibahagi dengan sasaran kos hidup menghasilkan peratus kecukupan. Wang ini sama dengan baki dalam carta dana bersih.'))+
    pair((EN?'Living-cost gap':'Jurang kos hidup'),cents(y.livingGap),(EN?'The shortfall for living expenses only, after debts are paid.':'Kekurangan untuk perbelanjaan hidup sahaja selepas hutang dibayar.'))+
    pair((EN?'Overall gap':'Jurang keseluruhan'),cents(y.gap),(EN?'The living-cost gap plus unpaid debts. If all debts are settled, both gaps are the same. Do not add them together.':'Jurang kos hidup ditambah hutang belum berbayar. Jika semua hutang selesai, kedua-dua jurang sama. Jangan campurkan kedua-duanya.'));
  const card=(style,title,note,value,body)=>'<div class="rp-target rp-'+style+'">'+title+help(title,note)+'<strong>'+cents(value)+'</strong><small>'+body+'</small></div>';
  const invested=x.P+x.C*y.years;
  const basis=(el('mode').selectedIndex?(EN?'Current value ':'Nilai semasa '):(EN?'Capital ':'Modal '))+cents(x.P)+(y.n?' + ('+cents(x.C)+' × '+y.years+(EN?' years) = ':' tahun) = ')+cents(invested):'');
  const growth=y.n?(EN?'Projection over ':'Unjuran ')+y.n+(EN?' years at ':' tahun pada ')+rate(x.r)+(EN?' a year.':' setahun.'):(EN?'You are retiring now.':'Anda bersara sekarang.');
  const sources=x.O?(EN?'<br>Investments ':'<br>Pelaburan ')+cents(y.investment)+(EN?' + other funds ':' + dana lain ')+cents(y.other):'';
  const short=y.gap>=.005, over=y.surplus>=.005;
  const summary=card('goal',(EN?'Overall retirement fund target':'Sasaran dana persaraan keseluruhan'),totalNote,y.target,(EN?'Living costs ':'Kos hidup ')+cents(y.living)+(EN?' + debts ':' + hutang ')+cents(x.D))+
    card('fund', (x.O?(EN?'Projected accumulated fund':'Unjuran dana terkumpul'):(EN?'Projected investment value':'Unjuran nilai pelaburan'))+(EN?' at age ':' pada umur ')+x.R,
      (EN?'Capital grows until retirement. Each regular investment grows from its transaction date. Other funds are added once before debts are paid.':'Modal berkembang sehingga bersara. Setiap pelaburan berkala berkembang dari tarikh transaksi. Dana lain ditambah sekali sebelum hutang dibayar.'),y.gross,basis+'<br>'+growth+sources)+
    card(short?'gap':'met',short?(EN?'Retirement fund gap':'Jurang dana persaraan'):over?(EN?'Target reached · Surplus':'Sasaran tercapai · Lebihan dana'):(EN?'Target reached · No gap':'Sasaran tercapai · Tiada jurang'),
      (EN?'This compares the accumulated fund with the target including debts. Debts are not deducted a second time.':'Jumlah ini membandingkan dana terkumpul dengan sasaran termasuk hutang. Hutang tidak ditolak kali kedua.'),short?y.gap:over?y.surplus:0,
      over?(EN?'Fund ':'Dana ')+cents(y.gross)+(EN?' − target ':' − sasaran ')+cents(y.target):(EN?'Target ':'Sasaran ')+cents(y.target)+(EN?' − fund ':' − dana ')+cents(y.gross))+
    pair((EN?'Living fund target only':'Sasaran dana kehidupan sahaja'),cents(y.living),livingNote)+
    (EN?'<details class="rp-math"><summary>How is this living-cost target calculated?</summary>':'<details class="rp-math"><summary>Bagaimana sasaran kos hidup ini dikira?</summary>')+
    paragraph((EN?'Spending today ':'Belanja hari ini ')+cents(x.E)+(EN?' a month. With inflation of ':' sebulan. Dengan inflasi ')+rate(x.i)+(EN?' a year for ':' setahun selama ')+y.n+(EN?' years, spending in the first month of retirement is estimated at ':' tahun, belanja bulan pertama persaraan dianggarkan ')+cents(y.monthly)+'.')+
    paragraph((EN?'For the ':'Bagi ')+y.m+(EN?' years that follow, the calculator ':' tahun berikutnya, kalkulator ')+(x.q===0?(EN?'adds up':'menjumlahkan'):(EN?'works out the value on the retirement date of':'mengira nilai pada tarikh bersara bagi'))+(EN?' all ':' semua ')+(12*y.m)+(EN?' month-end withdrawals, with monthly inflation adjustment and a fund balance return of ':' pengeluaran akhir bulan, dengan pelarasan inflasi bulanan dan pulangan baki dana ')+rate(x.q)+(EN?' a year. The amount needed for living costs is ':' setahun. Jumlah yang perlu tersedia untuk kos hidup ialah ')+cents(y.living)+(EN?'. Debts are calculated separately.':'. Hutang dikira berasingan.'))+'</details>'+
    '<div class="rp-two">'+pair((EN?'Projected investment value':'Unjuran nilai pelaburan'),cents(y.investment),(EN?'Capital value after growth ':'Nilai modal selepas pertumbuhan ')+cents(y.initial)+(EN?' plus the value of regular investments including returns ':' ditambah nilai pelaburan berkala termasuk pulangan ')+cents(y.topup)+'.')+
    pair((EN?'Other retirement funds':'Dana persaraan lain'),cents(y.other),otherNote)+
    pair((EN?'Projected total before debts':'Unjuran terkumpul sebelum hutang'),cents(y.gross),cents(y.investment)+(EN?' from investments + ':' daripada pelaburan + ')+cents(y.other)+(EN?' from other funds. This is the amount expected if the current plan continues.':' daripada dana lain. Ini jumlah yang dijangka ada jika pelan semasa diteruskan.'))+
    pair((EN?'Debts at retirement':'Hutang ketika bersara'),cents(x.D),(EN?'Total home loan, vehicle loan and other debt balances you estimate at retirement.':'Jumlah baki pinjaman perumahan, kenderaan dan hutang lain yang anda anggarkan ketika bersara.'))+
    '<div>'+net+'</div><div>'+enough+'</div></div><p class="rp-note">'+(y.gap?(EN?'Overall target ':'Sasaran keseluruhan ')+cents(y.target)+(EN?' − projected total ':' − unjuran terkumpul ')+cents(y.gross)+(EN?' = shortfall ':' = kekurangan ')+cents(y.gap)+'.':(EN?'Your projection reaches the overall target. Surplus ':'Unjuran anda mencapai sasaran keseluruhan. Lebihan ')+cents(y.surplus)+'.')+(EN?'</p><h3>Target comparison including debts</h3>':'</p><h3>Perbandingan sasaran termasuk hutang</h3>')+compare(y.noInflation,y.target)+
    (EN?'<h3>Estimated monthly spending</h3>':'<h3>Anggaran perbelanjaan bulanan</h3>')+compare(x.E,y.monthly)+pair((EN?'Covered by your net fund in the first month':'Mampu ditampung oleh dana bersih anda pada bulan pertama'),cents(y.affordable))+
    (EN?'<small>Without inflation uses today\'s values. The return rate after retirement stays the same. Chart bars are capped at 100%; actual figures are shown.</small>':'<small>Tanpa inflasi menggunakan nilai hari ini. Kadar pulangan selepas bersara kekal sama. Bahagian carta dihadkan pada 100%, angka sebenar dipaparkan.</small>');
  const action=!y.n?(y.gap?(EN?'No time left for new regular investments. The immediate shortfall is ':'Tiada tempoh untuk pelaburan berkala baharu. Kekurangan segera ialah ')+cents(y.gap)+(EN?'. Review your spending, other funds or retirement timing.':'. Semak perbelanjaan, dana lain atau masa persaraan.'):(EN?'The regular investment period has ended. No top-up needed.':'Tempoh pelaburan berkala telah tamat. Tiada tambahan diperlukan.')):
    !y.gap?(EN?'The current projection reaches the target. No top-up needed.':'Unjuran semasa mencapai sasaran. Tiada tambahan diperlukan.'):
    (EN?'For the first ':'Untuk ')+y.years+(EN?' years, a top-up of ':' tahun pertama, tambahan ')+cents(y.extra)+(EN?' a year (':' setahun (')+cents(y.extraPer)+(EN?' per transaction) makes the new total ':' setiap transaksi) menjadikan jumlah baharu ')+cents(y.revised)+(EN?' a year or ':' setahun atau ')+cents(y.revisedPer)+(EN?' paid ':' secara ')+frequency+'.';
  const story=paragraph((y.n?(EN?'You have ':'Anda mempunyai ')+y.n+(EN?' years before retirement.':' tahun sebelum bersara.'):(EN?'You are retiring now.':'Anda bersara sekarang.'))+(EN?' The accumulated fund is projected at ':' Dana terkumpul diunjurkan ')+cents(y.gross)+(EN?'. After paying debts of ':'. Selepas bayaran hutang ')+cents(y.paid)+(EN?', the balance for ':', baki untuk ')+y.m+(EN?' years is ':' tahun ialah ')+cents(y.net)+'.')+
    paragraph((y.unpaid?(EN?'Unpaid debts ':'Hutang belum berbayar ')+cents(y.unpaid)+'. ':'')+(y.living?(EN?'Fund adequacy is ':'Kecukupan dana ialah ')+pct(y.adequacy)+'. ':(EN?'No spending target. Adequacy percentage not applicable. ':'Tiada sasaran perbelanjaan. Peratus kecukupan tidak terpakai. '))+(y.gap?(EN?'Overall shortfall ':'Kekurangan keseluruhan ')+cents(y.gap):(EN?'Surplus ':'Lebihan ')+cents(y.surplus))+'.')+
    paragraph((EN?'Inflation of ':'Inflasi ')+rate(x.i)+(EN?' changes the target by ':' mengubah sasaran sebanyak ')+cents(y.target-y.noInflation)+(EN?'. Monthly need becomes ':'. Keperluan bulanan menjadi ')+cents(y.monthly)+(EN?'. The net fund can cover ':'. Dana bersih boleh menampung ')+cents(y.affordable)+(EN?' in the first month.':' pada bulan pertama.'));
  const every={12:(EN?'a month':'sebulan'),4:(EN?'every quarter':'setiap suku tahun'),2:(EN?'every 6 months':'setiap 6 bulan'),1:(EN?'a year':'setahun')}[x.k];
  const strategy=pair((EN?'Period and return':'Tempoh dan pulangan'),y.n+(EN?' years · ':' tahun · ')+rate(x.r),(EN?'The period from your current age to retirement age and the estimated annual return over that period.':'Tempoh dari umur sekarang hingga umur bersara dan anggaran pulangan tahunan sepanjang tempoh itu.'))+
    pair((EN?'Regular investment period':'Tempoh pelaburan berkala'),y.years+(EN?' years':' tahun'),(EN?'Regular investments in the original and revised plans stop at age ':'Pelaburan berkala pelan asal dan disemak berhenti pada umur ')+(x.A+y.years)+(EN?'. The balance stays invested until age ':'. Baki kekal dilaburkan sehingga umur ')+x.R+'.')+
    pair((EN?'Initial capital':'Modal permulaan'),cents(x.P),(EN?'Money already invested at the start of the plan. For an annual review, use the current market value.':'Wang yang sudah dilaburkan pada permulaan pelan. Untuk semakan tahunan, gunakan nilai pasaran semasa.'))+
    (y.n?pair((EN?'Your plan per year':'Pelan anda setahun'),cents(x.C),(EN?'The yearly amount you set in section B. This figure stays the same even if there is a fund gap.':'Jumlah tahunan yang anda tetapkan dalam bahagian B. Angka ini kekal walaupun terdapat jurang dana.'))+
      (x.k===1?'':pair((EN?'Your plan ':'Pelan anda ')+every,cents(y.per),cents(x.C)+(EN?' divided by ':' dibahagi ')+x.k+(EN?' transactions a year.':' transaksi setahun.')))+
      pair((EN?'Top-up needed per year':'Tambahan diperlukan setahun'),cents(y.extra),y.gap?(EN?'To close the gap of ':'Untuk menutup jurang ')+cents(y.gap)+(EN?', the calculator counts the growth of each top-up at the end of each period for the first ':', kalkulator mengambil kira pertumbuhan setiap tambahan pada akhir tempoh selama ')+y.years+(EN?' years. Every RM1 of top-up a year is projected to become RM':' tahun pertama. Setiap RM1 tambahan setahun diunjurkan menjadi RM')+factor(y.n,x.k,x.r,y.years).toFixed(4)+(EN?' at retirement.':' ketika bersara.'):(EN?'No top-up needed because the projection is already enough.':'Tiada tambahan diperlukan kerana unjuran sudah mencukupi.'))+
      (x.k===1?'':pair((EN?'Top-up ':'Tambahan ')+every,cents(y.extraPer),(EN?'Yearly top-up ':'Tambahan tahunan ')+cents(y.extra)+(EN?' divided by ':' dibahagi ')+x.k+(EN?'. This amount is added to each planned investment transaction.':'. Jumlah ini ditambah kepada pelaburan setiap transaksi yang dirancang.')))+
      pair((EN?'Revised total per year':'Jumlah disemak setahun'),cents(y.revised),(EN?'Original plan ':'Pelan asal ')+cents(x.C)+(EN?' + top-up ':' + tambahan ')+cents(y.extra)+(EN?'. This amount already includes the original plan.':'. Jumlah ini sudah merangkumi pelan asal.'))+
      (x.k===1?'':pair((EN?'Revised total ':'Jumlah disemak ')+every,cents(y.revisedPer),cents(y.revised)+(EN?' divided by ':' dibahagi ')+x.k+(EN?' transactions. Use this figure as the amount per transaction if you choose the revised plan.':' transaksi. Gunakan angka ini sebagai jumlah setiap transaksi jika anda memilih pelan disemak.')))+
      '<p class="rp-note">'+(y.gap?(EN?'To close the gap of ':'Untuk menutup jurang ')+cents(y.gap)+(EN?', the estimated yearly investment for the first ':', anggaran pelaburan setahun untuk ')+y.years+(EN?' years is <b>':' tahun pertama ialah <b>')+cents(x.C)+' + '+cents(y.extra)+' = '+cents(y.revised)+'</b>.':(EN?'Your plan already reaches the target. No top-up needed.':'Pelan anda sudah mencapai sasaran. Tiada tambahan diperlukan.'))+'</p>':
      paragraph((EN?'No regular investment period left.':'Tiada tempoh pelaburan berkala berbaki.')));
  const options=[[(EN?'Conservative':'Konservatif'),x.r-.02],[(EN?'Base':'Asas'),x.r],[(EN?'Higher':'Lebih tinggi'),x.r+.02]].map(([name,r])=>{
    try{return pair(name+' · '+rate(r),cents(calculate({...x,r}).gross))}catch{return pair(name,(EN?'Outside valid range':'Di luar julat sah'))}
  }).join('');
  el('results').innerHTML=panel((EN?'Your Retirement Analysis Results':'Hasil Analisis Persaraan Anda'),summary)+actionPanel(x,y)+panel((EN?'Yearly Investment Projection':'Unjuran Pelaburan Tahunan'),projection(y.rows))+
    panel((EN?'Return Scenarios':'Senario Pulangan'),paragraph((EN?'Gross fund for the current plan if the pre-retirement return changes by ±2 percentage points. Other assumptions stay the same. Higher returns are not guaranteed and may involve higher risk.':'Dana kasar bagi pelan semasa jika pulangan sebelum bersara berubah ±2 mata peratusan. Andaian lain kekal. Pulangan lebih tinggi tidak dijamin dan boleh melibatkan risiko lebih tinggi.'))+options,'rp-scenarios');
  el('lower').innerHTML=panel((EN?'Personal Analysis &amp; Summary':'Analisis &amp; Rumusan Peribadi'),story)+benchmarks(x,y)+panel((EN?'Investment Strategy':'Strategi Pelaburan'),strategy)+
    panel((EN?'Fund Adequacy Projection':'Unjuran Kecukupan Dana'),'<div class="rp-two">'+ring(y.adequacy,(EN?'Current plan':'Pelan semasa'))+ring(y.adjusted,y.n?(EN?'Revised plan':'Pelan disemak'):(EN?'No period':'Tiada tempoh'),'#087340')+'</div>'+pair((EN?'Revised gross fund projection':'Unjuran dana kasar disemak'),cents(y.revisedGross)))+
    panel('Your Retirement Action Plan','<b>Current Plan → Financial Gap → Target Plan</b>'+pair((EN?'Projection before debts':'Unjuran sebelum hutang'),cents(y.gross),(EN?'The total fund expected with the original plan.':'Jumlah dana yang dijangka tersedia dengan pelan asal.'))+pair((EN?'Overall shortfall':'Kekurangan keseluruhan'),cents(y.gap),(EN?'The amount still to be built up before retirement, including any debts that cannot yet be paid.':'Jumlah yang masih perlu dikumpulkan sebelum bersara, termasuk sebarang hutang yang belum mampu dibayar.'))+pair((EN?'Target including debts':'Sasaran termasuk hutang'),cents(y.target),totalNote)+paragraph(action),'rp-action');
  el('cta').textContent=cents(y.living);
  el('cta-note').textContent=(EN?'Living fund after debts · Target including debts ':'Dana kehidupan selepas hutang · Sasaran termasuk hutang ')+cents(y.target);
}
el('transfer').onclick=()=>{
  try{
    const x=read(),out=calculate(x);
    if(!out.n||out.n>50)throw Error();
    handoff(x,out,sessionStorage);
    sessionStorage.setItem('am.transfer.time',String(Date.now()));
  }catch{el('error').textContent=(EN?'The plan could not be transferred. Open the calculator using the link below.':'Pelan tidak dapat dipindahkan. Buka kalkulator melalui pautan di bawah.');return}
  track('calculator_cross_navigation');
  if(EN)location.assign('/en/calculators/investment-growth/');else location.assign('/kalkulator/pertumbuhan-pelaburan/');
};
const resetReport=bindReport(el,async name=>{
  const x=read();
  return retirementReport(x,calculate(x),name,el('mode').selectedIndex===1);
},()=> 'persaraan');
function update(submitted=false){
  resetReport();
  el('generate').disabled=true;
  dismiss();
  sync();
  form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
  try{
    const x=read(),y=calculate(x);
    if(!Number.isFinite(data.ria.targets.Dipertingkatkan*Math.pow(1+x.i,y.n)))throw Error((EN?'Check the inflation rate and period.':'Semak kadar inflasi dan tempoh.'));
    render(x,y);
    el('generate').disabled=false;
    el('error').textContent='';
    el('results').hidden=el('lower').hidden=el('cross').hidden=false;
    el('status').textContent=submitted?(EN?'Analysis updated. Overall target ':'Analisis dikemas kini. Sasaran keseluruhan ')+cents(y.target):'';
    if(submitted){
      window.AMTracking?.complete('persaraan');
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
function start(){window.AMTracking?.start('persaraan')}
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
form.onsubmit=e=>{e.preventDefault();start();update(true)};
form.onreset=()=>setTimeout(()=>{el('person').value='';selectedYears=null;update()},0);
document.querySelector('.rp-links').onclick=e=>{if(e.target.closest('a'))track('calculator_cross_navigation')};
function enter(){if(/^\/(kalkulator\/persaraan|en\/calculators\/retirement)\/?$/.test(location.pathname)||location.hash==='#persaraan'){update()}}
window.addEventListener('hashchange',enter);
enter();

