import {calculate,money} from './retirement-engine.js';

const el=id=>document.getElementById('rp-'+id);
const data=JSON.parse(el('data').textContent);
const form=el('form');
const track=event=>window.gtag?.('event',event);
const rm=(v,d=0)=>v===null?'—':(v<0?'−':'')+'RM'+Math.abs(v).toLocaleString('en-MY',{minimumFractionDigits:d,maximumFractionDigits:d});
const cents=v=>rm(v,2);
const pct=v=>v===null?'Tidak terpakai':v<100&&v>=99.95?'<100%':Number(v.toFixed(1))+'%';
const pair=(title,value)=>'<div class="rp-pair"><span>'+title+'</span><b>'+value+'</b></div>';
const panel=(title,body,cls='')=>'<section class="rp-box '+cls+'"><h2>'+title+'</h2><div class="rp-content">'+body+'</div></section>';
const paragraph=s=>'<p>'+s+'</p>';
const fields=[
 ['ages','A','Umur Sekarang',40],['ages','R','Umur Bersara',60],['ages','L','Sasaran Umur Dana Persaraan Bertahan',80],
 ['exp','E','Sasaran Perbelanjaan Bulanan pada Nilai Wang Hari Ini',2500],
 ['capital','P','Jumlah Pelaburan Permulaan',60000],['capital','C','Sasaran Pelaburan Tambahan Tahunan',12000],
 ['other','O','Anggaran Dana Persaraan Lain Ketika Bersara (pilihan)',0],
 ['debt','home','Anggaran Baki Pinjaman Perumahan Ketika Bersara',300000],
 ['debt','car','Anggaran Baki Pinjaman Kenderaan Ketika Bersara',0],
 ['debt','otherDebt','Anggaran Hutang Lain Ketika Bersara',0],
 ['rates','r','Anggaran Pulangan Pelaburan Tahunan Sebelum Bersara',6],
 ['rates','i','Anggaran Inflasi Tahunan',3],['rates','q','Anggaran Pulangan Dana Selepas Bersara',0]
];
const cash=group=>!['ages','rates'].includes(group);
for(const [group,key,label,value] of fields){
  const isMoney=cash(group);
  const input='<input id="rp-'+key+'" inputmode="'+(group==='ages'?'numeric':'decimal')+'" value="'+value+'" '+(isMoney?'type="text"':'type="number" step="'+(group==='ages'?'1':'any')+'"')+'>';
  const slider=isMoney?'<input type="range" id="rp-slide-'+key+'" aria-label="'+label+' (peluncur)" min="0" max="5000000" step="1" value="'+value+'">':'';
  el(group).insertAdjacentHTML('beforeend','<label><span id="rp-name-'+key+'">'+label+(isMoney?' (RM)':group==='rates'?' (%)':'')+'</span>'+input+'</label>'+slider);
}
const benchmark=()=>data.cities[el('city').value]?.[el('house').value]??null;
function sync(){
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
  const x={k:Number(el('k').value)};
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
function projection(rows){
  const lines=[['capital','Modal semasa','#955100'],['value','Unjuran semasa','#0754b5'],['adjustedCapital','Modal disemak','#8c3693'],['adjustedValue','Unjuran disemak','#087143']];
  const max=Math.max(1,...rows.flatMap(row=>lines.map(([key])=>row[key])));
  const graph=lines.map(([key,,color],idx)=>{
    const coords=rows.map((row,j)=>[8+584*j/Math.max(1,rows.length-1),170-160*row[key]/max].join(',')).join(' ');
    return '<polyline stroke="'+color+'" stroke-width="3" '+(idx>=2?'stroke-dasharray="8 5"':'')+' fill="none" points="'+coords+'"/>';
  }).join('');
  const legend=lines.map(([,name,c])=>'<span style="color:'+c+'">━ '+name+'</span>').join(' ');
  const body=rows.map(row=>'<tr><th scope="row">'+row.age+'</th>'+lines.map(([key])=>'<td>'+cents(row[key])+'</td>').join('')+'</tr>').join('');
  return '<div class="rp-legend">'+legend+'</div><small>'+rm(max)+'</small><svg class="rp-line" viewBox="0 0 600 180" aria-hidden="true">'+graph+'</svg><div class="rp-axis"><span>RM0 · Umur '+rows[0].age+'</span><span>Umur '+rows.at(-1).age+'</span></div>'+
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
  const frequency=el('k').selectedOptions[0].textContent.toLowerCase();
  const alloc=y.gross?y.net/y.gross*100:null;
  const net=ring(alloc,'Dana bersih')+pair('Dana Bersih Selepas Hutang',cents(y.net))+pair('Hutang dibayar',cents(y.paid)+' · '+pct(y.gross?y.paid/y.gross*100:null))+pair('Hutang belum berbayar',cents(y.unpaid));
  const enough=ring(y.adequacy,'Tahap Kecukupan Dana')+pair('Dana untuk kehidupan',cents(y.net))+pair('Jurang dana kehidupan',cents(y.livingGap))+pair('Jurang Dana Persaraan',cents(y.gap));
  const summary='<div class="rp-target">Sasaran Dana Persaraan Keseluruhan<strong>'+cents(y.target)+'</strong>Termasuk penyelesaian hutang</div>'+
    pair('Sasaran Dana Kehidupan Persaraan',cents(y.living))+
    '<div class="rp-two">'+pair('Unjuran Nilai Pelaburan',cents(y.investment))+pair('Dana Persaraan Lain',cents(x.O))+pair('Jumlah Dana Terkumpul',cents(y.gross))+pair('Penyelesaian Hutang',cents(x.D))+
    '<div>'+net+'</div><div>'+enough+'</div></div><h3>Perbandingan sasaran termasuk hutang</h3>'+compare(y.noInflation,y.target)+
    '<h3>Anggaran perbelanjaan bulanan</h3>'+compare(x.E,y.monthly)+pair('Mampu ditampung oleh dana bersih anda pada bulan pertama',cents(y.affordable))+
    '<small>Tanpa inflasi menggunakan nilai hari ini. Kadar pulangan selepas bersara kekal sama. Bahagian carta dihadkan pada 100%, angka sebenar dipaparkan.</small>';
  const action=!y.n?(y.gap?'Tiada tempoh untuk caruman baharu. Kekurangan segera ialah '+cents(y.gap)+'. Semak perbelanjaan, dana lain atau masa persaraan.':'Tempoh caruman telah tamat. Tiada tambahan diperlukan.'):
    !y.gap?'Unjuran semasa mencapai sasaran. Tiada tambahan diperlukan.':
    'Pada kadar andaian ini, tambahan '+cents(y.extra)+' setahun ('+cents(y.extraPer)+' setiap transaksi) menjadikan jumlah baharu '+cents(y.revised)+' setahun atau '+cents(y.revisedPer)+' secara '+frequency+'.';
  const story=paragraph((y.n?'Anda mempunyai '+y.n+' tahun sebelum bersara.':'Anda bersara sekarang.')+' Dana terkumpul diunjurkan '+cents(y.gross)+'. Selepas bayaran hutang '+cents(y.paid)+', baki untuk '+y.m+' tahun ialah '+cents(y.net)+'.')+
    paragraph((y.unpaid?'Hutang belum berbayar '+cents(y.unpaid)+'. ':'')+(y.living?'Kecukupan dana ialah '+pct(y.adequacy)+'. ':'Tiada sasaran perbelanjaan. Peratus kecukupan tidak terpakai. ')+(y.gap?'Kekurangan keseluruhan '+cents(y.gap):'Lebihan '+cents(y.surplus))+'.')+
    paragraph('Inflasi '+rate(x.i)+' mengubah sasaran sebanyak '+cents(y.target-y.noInflation)+'. Keperluan bulanan menjadi '+cents(y.monthly)+'. Dana bersih boleh menampung '+cents(y.affordable)+' pada bulan pertama.');
  const strategy=pair('Tempoh · pulangan',y.n+' tahun · '+rate(x.r))+pair('Modal permulaan',cents(x.P))+pair('Semasa setahun',cents(x.C))+pair('Semasa · '+frequency,cents(y.per))+
    (y.n?pair('Tambahan setahun',cents(y.extra))+pair('Tambahan · '+frequency,cents(y.extraPer))+pair('Jumlah baharu setahun',cents(y.revised))+pair('Jumlah baharu · '+frequency,cents(y.revisedPer)):paragraph('Tiada tempoh caruman berbaki.'));
  const options=[['Konservatif',x.r-.02],['Asas',x.r],['Lebih tinggi',x.r+.02]].map(([name,r])=>{
    try{return pair(name+' · '+rate(r),cents(calculate({...x,r}).gross))}catch{return pair(name,'Di luar julat sah')}
  }).join('');
  el('results').innerHTML=panel('Hasil Analisis Persaraan Anda',summary)+panel('Unjuran Pelaburan Tahunan',projection(y.rows))+
    panel('Senario Pulangan',paragraph('Dana kasar bagi pelan semasa jika pulangan sebelum bersara berubah ±2 mata peratusan. Andaian lain kekal. Pulangan lebih tinggi tidak dijamin dan boleh melibatkan risiko lebih tinggi.')+options,'rp-scenarios');
  el('lower').innerHTML=panel('Analisis &amp; Rumusan Peribadi',story)+benchmarks(x,y)+panel('Strategi Pelaburan',strategy)+
    panel('Unjuran Kecukupan Dana','<div class="rp-two">'+ring(y.adequacy,'Pelan semasa')+ring(y.adjusted,y.n?'Pelan disemak':'Tiada tempoh','#087340')+'</div>'+pair('Unjuran dana kasar disemak',cents(y.revisedGross)))+
    panel('Your Retirement Action Plan','<b>Current Plan → Financial Gap → Target Plan</b>'+pair('Dana semasa pada persaraan',cents(y.gross))+pair('Jurang',cents(y.gap))+pair('Sasaran',cents(y.target))+paragraph(action),'rp-action');
  el('cta').textContent=cents(y.living);
}
function update(submitted=false){
  sync();
  form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
  try{
    const x=read(),y=calculate(x);
    if(!Number.isFinite(data.ria.targets.Dipertingkatkan*Math.pow(1+x.i,y.n)))throw Error('Semak kadar inflasi dan tempoh.');
    render(x,y);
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
form.onreset=()=>setTimeout(()=>{started=false;update()},0);
document.querySelector('.rp-links').onclick=e=>{if(e.target.closest('a'))track('calculator_cross_navigation')};
document.querySelector('.rp-reports').ontoggle=e=>{if(e.target.open)track('report_request')};
function enter(){if(location.hash==='#persaraan'){track('calculator_view');update()}}
window.addEventListener('hashchange',enter);
enter();
