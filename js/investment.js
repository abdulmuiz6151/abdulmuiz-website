import {growth,dca,curves,rate,money} from './investment-engine.js';
import {bindReport} from './report.js';
import {report} from './investment-report.js';

const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const el=id=>document.getElementById('iv-'+id);
const titles=['Compound Growth Simulator','Dollar Cost Averaging (DCA)','Investment Comparison Simulator'];
const ids=['compound','dca','comparison'];
const isInvestmentPage=()=>/^\/(kalkulator\/pertumbuhan-pelaburan|en\/calculators\/investment-growth)\/?$/.test(location.pathname)||location.hash==='#pelaburan';
const colors=['#084381','#b35b00','#08704a','#873d9a','#a92038','#475467'];
const fmt=(n,d=2)=>n==null?'N/A':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const rm=n=>'RM'+fmt(n), pct=n=>n==null?'N/A':fmt(n)+'%';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const card=(title,body)=>'<section class="rp-box"><h2>'+title+'</h2><div class="rp-content">'+body+'</div></section>';
const table=rows=>'<div class="iv-scroll" tabindex="0"><table>'+rows.map((row,i)=>'<tr>'+row.map(v=>i?'<td>'+esc(v)+'</td>':'<th scope="col">'+esc(v)+'</th>').join('')+'</tr>').join('')+'</table></div>';
let fieldId=0;
const hints={
  r:(EN?'Effective yearly return before charges. If the rate is already net, leave the annual charge empty.':'Pulangan efektif setahun sebelum caj. Jika kadar sudah bersih, biarkan caj tahunan kosong.'),
  entry:(EN?'Percentage deducted once from the initial capital.':'Peratus yang ditolak sekali daripada modal permulaan.'),
  top:(EN?'Percentage deducted from each additional investment.':'Peratus yang ditolak daripada setiap pelaburan tambahan.'),
  annual:(EN?'Charge on asset value after growth, before additional investments. Enter less than 100%.':'Caj atas nilai aset selepas pertumbuhan, sebelum pelaburan tambahan. Masukkan kurang daripada 100%.'),
  n:(EN?'Total years the money is invested, including the period after regular investments end.':'Jumlah tahun wang dilaburkan, termasuk tempoh selepas pelaburan berkala tamat.'),
  k:(EN?'The yearly investment is split equally by this frequency.':'Pelaburan setahun dibahagi sama rata mengikut kekerapan ini.'),
  N:(EN?'Number of purchases in a year, starting in January.':'Bilangan belian dalam setahun, bermula pada Januari.'),
  path:(EN?'Illustrative unit prices from January to December, not historical data.':'Harga unit ilustrasi dari Januari hingga Disember, bukan data sejarah.'),
  count:(EN?'Compare two to five options using the same capital and schedule.':'Bandingkan dua hingga lima pilihan menggunakan modal dan jadual yang sama.')
};
function field(key,label,value,options,info=''){
  const id='iv-field-'+(++fieldId),kind=key.replace(/\d+$/,'');
  const numeric=!Array.isArray(options)&&options!=='name';
  const control=Array.isArray(options)?'<select id="'+id+'" name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+t+'</option>').join('')+'</select>':
    '<input id="'+id+'" name="'+key+'" '+(numeric?'inputmode="decimal"':'maxlength="24"')+' value="'+value+'">';
  const hint=info||hints[kind];
  const help=hint?(EN?'&nbsp;<button type="button" class="iv-tip" aria-label="About ':'&nbsp;<button type="button" class="iv-tip" aria-label="Maklumat ')+label+'" aria-expanded="false" aria-describedby="'+id+'-tip">i</button><span role="tooltip" popover="manual" id="'+id+'-tip">'+hint+'</span>':'';
  const arrows=numeric?(EN?'<span class="iv-arrows"><button type="button" data-dir="1" aria-label="Increase ':'<span class="iv-arrows"><button type="button" data-dir="1" aria-label="Naikkan ')+label+(EN?'">▲</button><button type="button" data-dir="-1" aria-label="Decrease ':'">▲</button><button type="button" data-dir="-1" aria-label="Turunkan ')+label+'">▼</button></span>':'';
  return '<div class="iv-field"><div><label for="'+id+'">'+label+'</label>'+help+'</div><div class="iv-control">'+control+arrows+'</div>'+
    (options==='cash'?'<input aria-label="'+label+(EN?' (slider)" type="range" min="0" max="5000000" step="1" value="':' (peluncur)" type="range" min="0" max="5000000" step="1" value="')+value+'" data-key="'+key+'">':'')+'</div>';
}
function step(input,dir){
  const key=input.name.replace(/\d+$/,''),moneyField=['P','C','B'].includes(key);
  const delta=moneyField?1000:key==='S'?.01:['annual','entry','top'].includes(key)?.1:1;
  const min=key==='r'?-99.99:key==='S'?.0001:key==='n'?1:0;
  const max=key==='n'?50:key==='h'?Math.min(40,Number(input.form.elements.n.value)||40):
    key==='annual'?99.99:['entry','top'].includes(key)?100:Infinity;
  const raw=input.value.trim();
  let v;
  try{v=moneyField?money(raw||'0'):Number(raw)}catch{return}
  if(!Number.isFinite(v))return;
  input.value=String(+Math.min(max,Math.max(min,v+delta*dir)).toFixed(8));
  input.dispatchEvent(new Event('input',{bubbles:true}));
}
let closeHelp=()=>{};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHelp()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.iv-tip,[role=tooltip]'))closeHelp()});
window.addEventListener('resize',()=>closeHelp());
window.addEventListener('scroll',()=>closeHelp(),true);
const cash=(key,label,value)=>field(key,label,value,'cash',(EN?'Type amounts above RM5 million manually. The slider is limited to RM5 million.':'Taip amaun melebihi RM5 juta secara manual. Peluncur terhad kepada RM5 juta.'));
const transaction=(EN?'<div class="iv-pair">Amount per transaction <output></output></div>':'<div class="iv-pair">Amaun setiap transaksi <output></output></div>');
const common=cash('P',(EN?'Initial capital (RM)':'Modal permulaan (RM)'),60000)+cash('C',(EN?'Investment per year (RM)':'Pelaburan setahun (RM)'),12000)+
 field('k',(EN?'Frequency':'Kekerapan'),4,[[1,(EN?'Yearly':'Tahunan')],[2,(EN?'Half-yearly':'Setengah tahun')],[4,(EN?'Quarterly':'Suku tahunan')],[12,(EN?'Monthly':'Bulanan')]])+transaction+
 field('h',(EN?'Regular investment period':'Tempoh pelaburan berkala'),20,null,(EN?'0–40 years, at most the full simulation. After that the balance keeps growing with no additions.':'0–40 tahun, maksimum sepanjang simulasi. Selepas itu baki terus berkembang tanpa tambahan.'))+
 field('n',(EN?'Simulation period (1–50 years)':'Tempoh simulasi (1–50 tahun)'),20);
const choices=Array.from('ABCDE',(v,i)=>card((EN?'Option ':'Pilihan ')+v,
 field('name'+i,(EN?'Investment name':'Nama pelaburan'),(EN?'Investment ':'Pelaburan ')+v,'name')+field('r'+i,(EN?'Gross return per year (%)':'Pulangan kasar setahun (%)'),[5,7,8,6,4][i])+
 field('entry'+i,(EN?'Initial charge (%)':'Caj awal (%)'),'')+field('top'+i,(EN?'Top-up charge (%)':'Caj tambahan (%)'),'')+field('annual'+i,(EN?'Annual charge (%)':'Caj tahunan (%)'),''))).join('');
const inputs=[
 common+field('r',(EN?'Return per year (%)':'Pulangan setahun (%)'),6,null,(EN?'Effective annual rate before inflation. Investment value can fall.':'Kadar efektif tahunan sebelum inflasi. Nilai pelaburan boleh turun.')),
 cash('B',(EN?'Total capital (RM)':'Jumlah modal (RM)'),12000)+field('N',(EN?'Number of transactions':'Jumlah transaksi'),12,[[4,(EN?'4 · Quarterly':'4 · Suku tahunan')],[6,(EN?'6 · Every two months':'6 · Setiap dua bulan')],[12,(EN?'12 · Monthly':'12 · Bulanan')]])+transaction+
 field('S',(EN?'Starting unit price (RM)':'Harga unit awal (RM)'),'1.00',null,(EN?'Positive price up to 4 decimal places.':'Harga positif sehingga 4 tempat perpuluhan.'))+
 field('path',(EN?'Market scenario':'Senario pasaran'),'recovery',[['rising',(EN?'Rising':'Meningkat')],['falling',(EN?'Falling':'Menurun')],['recovery',(EN?'Fall & recover':'Jatuh & pulih')]]),
 common+field('count',(EN?'Number of options':'Bilangan pilihan'),3,[2,3,4,5].map(x=>[x,x]))];
let current=0,model,target=null;
const clear=bindReport(el,async name=>report(model,name,el('notice').textContent),()=>ids[current]);
const forms=[],tabs=[];
function activate(i){
  closeHelp();current=i;
  tabs.forEach((tab,j)=>{
    tab.tabIndex=i===j?0:-1;
    tab.setAttribute('aria-selected',String(i===j));
    forms[j].parentElement.hidden=i!==j;
  });
  update();
  if(isInvestmentPage())window.AMTracking?.view(ids[i]);
}
titles.forEach((title,i)=>{
  const tab=document.createElement('button');
  tab.textContent=title;tab.id='iv-tab'+i;tab.role='tab';tab.setAttribute('aria-controls','iv-view'+i);
  tab.onclick=()=>{if(i!==current)window.AMTracking?.calc('calculator_select',ids[i]);activate(i)};
  tab.onkeydown=e=>{
    const j={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
    if(j!=null){e.preventDefault();if(j!==current)window.AMTracking?.calc('calculator_select',ids[j]);activate(j);tabs[j].focus()}
  };
  tabs.push(tab);el('tabs').append(tab);
  const panel=document.createElement('div');
  panel.id='iv-view'+i;panel.role='tabpanel';panel.setAttribute('aria-labelledby',tab.id);
  panel.innerHTML='<form novalidate>'+card([(EN?'Compound Growth Simulation':'Simulasi Compound Growth'),(EN?'Dollar Cost Averaging Simulation':'Simulasi Dollar Cost Averaging'),(EN?'Investment Comparison Settings':'Tetapan Perbandingan Pelaburan')][i],'<div class="iv-fields">'+inputs[i]+'</div>'+
    (i===2?(EN?'<p>Optional charges · Empty means 0%. If the return is already net, leave the annual charge empty.</p><div class="iv-grid">':'<p>Caj pilihan · Kosong bermakna 0%. Jika pulangan sudah bersih, biarkan caj tahunan kosong.</p><div class="iv-grid">')+choices+'</div>':'')+
    (EN?'<p role="alert"></p><div class="iv-buttons"><button type="submit">Calculate &amp; ':'<p role="alert"></p><div class="iv-buttons"><button type="submit">Kira &amp; ')+(i===2?(EN?'Compare':'Bandingkan'):(EN?'Analyse':'Analisis'))+'</button><button type="reset">↺ Reset</button></div>')+'</form><div class="iv-results" tabindex="-1"></div>';
  el('panels').append(panel);
  const f=panel.querySelector('form');forms.push(f);
  f.oninput=e=>{
    window.AMTracking?.start(ids[i]);
    const t=e.target;
    if(t.dataset.key)f.elements[t.dataset.key].value=t.value;
    update();
  };
  f.onreset=()=>{if(i===0)target=null;queueMicrotask(update)};
  f.onsubmit=e=>{e.preventDefault();window.AMTracking?.start(ids[i]);update();if(model){const results=f.nextElementSibling.firstElementChild;results.tabIndex=-1;results.focus();results.scrollIntoView({block:'center'});window.AMTracking?.complete(ids[i])}};
  for(const arrows of f.querySelectorAll('.iv-arrows')){
    const input=arrows.previousElementSibling;
    for(const btn of arrows.children)btn.onclick=()=>step(input,Number(btn.dataset.dir));
    input.onkeydown=e=>{
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();step(input,e.key==='ArrowUp'?1:-1);
      }
    };
  }
  for(const b of f.querySelectorAll('.iv-tip')){
    const hint=b.nextElementSibling;
    let timer;
    const hide=()=>{
      clearTimeout(timer);hint.hidePopover();b.setAttribute('aria-expanded','false');
    };
    const show=()=>{
      closeHelp();closeHelp=hide;hint.showPopover();b.setAttribute('aria-expanded','true');
      const rect=b.getBoundingClientRect();
      hint.style.left=Math.max(8,Math.min(innerWidth-hint.offsetWidth-8,rect.left-18))+'px';
      hint.style.top=(rect.bottom+hint.offsetHeight+8<innerHeight?rect.bottom+5:rect.top-hint.offsetHeight-5)+'px';
    };
    b.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
    b.onpointerleave=e=>{if(e.pointerType==='mouse')timer=setTimeout(hide,160)};
    hint.onpointerenter=()=>clearTimeout(timer);
    hint.onpointerleave=hide;
    b.onfocus=show;b.onclick=show;b.onblur=hide;
  }
});
function simulate(f){
  const val=k=>f.elements[k].value.trim();
  const m={id:ids[current],title:titles[current],facts:[],metrics:[],notes:[],tables:[],series:[],labels:[]};
  const out=f.querySelector('output');
  if(current===1){
    const B=money(val('B')),N=+val('N'),S=+val('S');
    if(!/^\d+(\.\d{1,4})?$/.test(val('S')))throw Error((EN?'Enter a positive unit price up to 4 decimal places.':'Masukkan harga unit positif sehingga 4 tempat perpuluhan.'));
    const {rows,lump,periodic,diff}=dca(B,N,S,curves[val('path')]);
    out.value=rm(B/N);
    const schedule=rows.filter((_,i)=>i%(12/N)===0).map(r=>r[0]).join(', ');
    m.facts=[(EN?'Capital ':'Modal ')+rm(B),(EN?'Starting price RM':'Harga awal RM')+fmt(S,4),N+' × '+rm(B/N),f.elements.path.selectedOptions[0].text];
    m.metrics=[lump,periodic].map((p,i)=>[i?'DCA':'Lump Sum',rm(p.value),(EN?'Units ':'Unit ')+fmt(p.units,4)+(EN?' · Average cost ':' · Kos purata ')+(p.cost==null?'N/A':'RM'+fmt(p.cost,4)),rm(p.gain)+' ('+pct(p.pct)+')',p.gain]);
    m.series=[[(EN?'Unit price (RM)':'Harga unit (RM)'),rows.map(r=>r[1])]];m.labels=rows.map(r=>r[0]);m.every=12/N;
    m.bars=[['Lump Sum',lump.value],['DCA',periodic.value]];
    m.tables=[[(EN?'Unit accumulation table':'Jadual pengumpulan unit'),[[(EN?'Month':'Bulan'),(EN?'Price RM':'Harga RM'),(EN?'Investment RM':'Pelaburan RM'),(EN?'Units bought':'Unit dibeli'),(EN?'Total units':'Jumlah unit')],...rows.map(([a,b,c,d,e])=>[a,fmt(b,6),fmt(c),fmt(d,4),fmt(e,4)])]]];
    m.notes=[(EN?'DCA average cost ':'Kos purata DCA ')+(periodic.cost==null?(EN?'not available.':'tidak tersedia.'):'RM'+fmt(periodic.cost,4)+(EN?' versus RM':' berbanding RM')+fmt(S,4)+(EN?' for Lump Sum.':' untuk Lump Sum.')),(EN?'DCA purchases in ':'Belian DCA pada ')+schedule+(EN?'. Lump Sum in January. Both are valued in December at RM':'. Lump Sum pada Januari. Kedua-duanya dinilai pada Disember pada RM')+fmt(rows[11][1],6)+(EN?' per unit.':' seunit.'),
     (EN?'Low prices buy more units for the same amount. Lump Sum gets full exposure from the start. Cash waiting earns no interest.':'Harga rendah membeli lebih banyak unit bagi amaun yang sama. Lump Sum mendapat pendedahan penuh sejak awal. Tunai menunggu tidak menerima faedah.'),
     (EN?'Illustrative prices only. Fractional units allowed. No charges, taxes or distributions. DCA does not necessarily beat Lump Sum.':'Harga ilustrasi sahaja. Unit pecahan dibenarkan. Tiada caj, cukai atau agihan. DCA tidak semestinya mengatasi Lump Sum.')];
    m.take=(EN?'The DCA − Lump Sum difference is ':'Perbezaan DCA − Lump Sum ialah ')+rm(diff)+'. '+(Math.abs(diff)<.005?(EN?'Same final value.':'Nilai akhir sama.'):(diff>0?'DCA':'Lump Sum')+(EN?' accumulates more units in this scenario.':' mengumpul lebih banyak unit dalam senario ini.'));
    return m;
  }
  const x={P:money(val('P')),C:money(val('C')),k:+val('k'),n:+val('n'),h:+val('h')};
  if(!/^\d+$/.test(val('n'))||!/^\d+$/.test(val('h')))throw Error((EN?'Enter a whole number of years.':'Masukkan bilangan tahun penuh.'));
  const {P,C,k,n,h}=x;
  out.value=rm(C/k);
  m.facts=[(EN?'Initial capital ':'Modal awal ')+rm(P),(EN?'Investment ':'Pelaburan ')+rm(C)+(EN?' a year':' setahun'),k+' × '+rm(C/k)+(EN?' for ':' selama ')+h+(EN?' years':' tahun'),(EN?'Simulation ':'Simulasi ')+n+(EN?' years':' tahun')];
  m.notes=[(EN?'Investments are made at the end of each period for ':'Pelaburan dibuat pada akhir setiap tempoh selama ')+h+(EN?' years. The balance grows for ':' tahun. Baki berkembang selama ')+(n-h)+(EN?' more years with no additions. Effective annual rate.':' tahun lagi tanpa tambahan. Kadar tahunan efektif.')];
  m.labels=Array.from({length:n+1},(_,i)=>String(i));
  const count=current===0?1:+val('count');
  const plans=Array.from({length:count},(_,i)=>{
    const fee=key=>rate(val(key+i)||0);
    const opt=current===0?{r:rate(val('r'))}:{r:rate(val('r'+i)),entry:fee('entry'),top:fee('top'),annual:fee('annual')};
    const name=current===0?(EN?'Investment value':'Nilai pelaburan'):String.fromCharCode(65+i)+' · '+(val('name'+i)||(EN?'Investment':'Pelaburan'));
    const y=growth({...x,...opt});
    m.series.push([name,y.rows.map(r=>r[2])]);
    return {...y,...opt,name};
  });
  const a=plans[0];
  m.series.push([(EN?'Capital paid':'Modal dibayar'),a.rows.map(r=>r[1])]);
  if(current===0){
    m.facts.push((EN?'Return ':'Pulangan ')+pct(a.r*100));
    m.metrics=[[(EN?'Estimated final value':'Anggaran nilai akhir'),rm(a.value)],[(EN?'Total capital':'Jumlah modal'),rm(a.paid)],[(EN?'Estimated ':'Anggaran ')+(a.gain<0?(EN?'loss':'kerugian'):(EN?'gain':'keuntungan')),rm(a.gain),pct(a.pct),'',a.gain]];
    m.ratio=a.value&&a.gain>=0?a.paid/a.value:null;
    m.notes.push((EN?'Capital paid is ':'Modal dibayar ialah ')+rm(P)+' + '+rm(C)+' × '+h+(EN?' years. No charges or inflation adjustment.':' tahun. Tiada caj atau pelarasan inflasi.'));
    m.tables.push([(EN?'Return scenarios':'Senario pulangan'),[[(EN?'Rate':'Kadar'),(EN?'Final value':'Nilai akhir')],...[-.02,0,.02].map(d=>{
      const r=a.r+d;
      try{return [pct(r*100),rm(growth({...x,r}).value)]}catch{return [pct(r*100),(EN?'Not available':'Tidak tersedia')]}
    })]]);
    m.take=(EN?'At the end of year ':'Pada akhir tahun ')+n+(EN?', the difference between final value and capital is ':', beza nilai akhir berbanding modal ialah ')+rm(a.gain)+' ('+pct(a.pct)+').';
    if(target!==null)m.take+=(EN?' Revised plan from CAL-01 · Investment target after other funds ':' Pelan disemak CAL-01 · Sasaran pelaburan selepas dana lain ')+rm(target)+(EN?'. Difference ':'. Beza ')+rm(a.value-target)+(EN?'. Reset to remove the target.':'. Reset untuk membuang sasaran.');
  }else{
    m.metrics=plans.map(p=>[p.name,rm(p.value),(EN?'Gain / loss ':'Untung / rugi ')+rm(p.gain),pct(p.pct),p.gain]);
    m.bars=plans.map(p=>[p.name,p.value,p.paid]);
    m.notes.push((EN?'Initial and top-up charges are deducted from capital and each transaction. The annual asset charge is applied at a compound rate after growth, before additions. Total charges are a nominal deduction.':'Caj awal dan caj tambahan ditolak daripada modal dan setiap transaksi. Caj aset tahunan dikenakan secara berkadar kompaun selepas pertumbuhan, sebelum tambahan. Jumlah caj ialah potongan nominal.'),(EN?'Gross rates and charges are illustrative assumptions. Higher returns may involve higher risk.':'Kadar kasar dan caj ialah andaian ilustrasi. Pulangan lebih tinggi boleh melibatkan risiko lebih tinggi.'));
    m.tables.push([(EN?'Charge assumptions (%)':'Andaian caj (%)'),[[(EN?'Option':'Pilihan'),(EN?'Gross':'Kasar'),(EN?'Initial':'Awal'),(EN?'Top-up':'Tambahan'),(EN?'Yearly':'Tahunan')],...plans.map(p=>[p.name,...[p.r,p.entry,p.top,p.annual].map(v=>fmt(v*100))])]],
      [(EN?'Net comparison (RM)':'Perbandingan bersih (RM)'),[[(EN?'Option':'Pilihan'),(EN?'Capital':'Modal'),(EN?'Charges':'Caj'),(EN?'Final value':'Nilai akhir'),(EN?'Gain / loss':'Untung / rugi'),(EN?'Return':'Pulangan')],...plans.map(p=>[p.name,...[p.paid,p.fees,p.value,p.gain].map(v=>fmt(v)),pct(p.pct)])]]);
    const v=plans.map(p=>p.value);
    m.take=(EN?'With the same capital ':'Dengan modal sama ')+rm(a.paid)+(EN?', the range of final values after charges is ':', julat perbezaan nilai akhir selepas caj ialah ')+rm(Math.max(...v)-Math.min(...v))+(EN?'. Compare risk and charges alongside returns.':'. Bandingkan risiko dan caj bersama pulangan.');
  }
  m.tables.push([(EN?'Yearly projection (RM)':'Unjuran tahunan (RM)'),[[(EN?'Year':'Tahun'),(EN?'Capital':'Modal'),...plans.map((p,i)=>current===0?(EN?'Final value':'Nilai akhir'):String.fromCharCode(65+i))],...a.rows.map(([t,paid])=>[t,fmt(paid),...plans.map(p=>fmt(p.rows[t][2]))])]]);
  return m;
}
function chart(m){
  const canvas=document.createElement('canvas');
  canvas.width=1500;canvas.height=600;canvas.role='img';
  canvas.setAttribute('aria-label',current===1?(EN?'Monthly unit prices and purchase points. Details in the table.':'Harga unit bulanan dan titik pembelian. Butiran dalam jadual.'):(EN?'Value and capital by year. Details in the table.':'Nilai dan modal mengikut tahun. Butiran dalam jadual.'));
  const c=canvas.getContext('2d');c.scale(2,2);c.fillStyle='#fff';c.fillRect(0,0,750,300);
  const values=m.series.flatMap(s=>s[1]),max=Math.max(...values)||1,min=m.every?Math.min(...values)*.95:0;
  const X=i=>127+586*i/(m.labels.length-1),Y=v=>250-225*(v-min)/(max-min);
  c.font='bold 18px Arial';c.fillStyle='#163351';c.textAlign='right';
  for(let j=0;j<=4;j++){
    const v=min+(max-min)*j/4,y=Y(v);
    c.fillText(m.every?fmt(v,4):v.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1}),116,y+6,107);
    c.fillStyle='#d0deed';c.fillRect(127,y,586,1);c.fillStyle='#163351';
  }
  c.textAlign='center';
  m.labels.forEach((v,i)=>{if(i===m.labels.length-1||i%Math.ceil(m.labels.length/12)===0&&i<m.labels.length-Math.ceil(m.labels.length/15))c.fillText(v,X(i),282)});
  m.series.forEach(([,data],i)=>{
    c.strokeStyle=m.every?'#bd6400':colors[i];c.lineWidth=4;c.beginPath();
    c.setLineDash(i?[10+i*3,5]:[]);
    data.forEach((v,j)=>c.lineTo(X(j),Y(v)));c.stroke();
    if(m.every)data.forEach((v,j)=>{if(j%m.every===0){c.beginPath();c.arc(X(j),Y(v),7,0,Math.PI*2);c.fill()}});
  });
  return canvas;
}
function render(m,root){
  m.canvas=chart(m);
  m.legend=m.every?(EN?'Blue dots show DCA purchases.':'Titik biru menunjukkan belian DCA.'):m.series.map(([name],i)=>name+' ('+(EN?['blue','orange','green','purple','red','grey']:['biru','jingga','hijau','ungu','merah','kelabu'])[i]+')').join(' / ');
  const metrics=m.metrics.map(([a,b,c='',d='',gain])=>'<div class="iv-stat '+(gain<0?'loss':'')+'">'+esc(a)+'<strong>'+b+'</strong>'+c+' '+d+'</div>').join('');
  const legend=m.series.map(([name],i)=>'<b style="color:'+colors[i]+'">━ '+esc(name)+'</b>').join(' · ');
  const bars=m.bars?.map(([name,v,p])=>'<b>'+esc(name)+'</b>'+[v,p].filter(x=>x!=null).map((x,j)=>'<div class="iv-bar"><span style="width:'+100*x/Math.max(1,...m.bars.flatMap(b=>b.slice(1)))+'%;background:'+colors[j]+'"></span>'+rm(x)+'</div>').join('')).join('');
  const visual=bars?(EN?'<div><strong>Final value':'<div><strong>Nilai akhir')+(current===2?(EN?' (blue) and capital (gold)':' (biru) dan modal (emas)'):'')+'</strong><hr>'+bars+'</div>':
    m.ratio==null?(EN?'<p>No positive gain to break down. Check the final value against capital.</p>':'<p>Tiada keuntungan positif untuk dipecahkan. Semak nilai akhir berbanding modal.</p>'):
    '<div class="iv-allocation"><div style="--portion:'+100*m.ratio+'%"><b>'+fmt(100*m.ratio,1)+(EN?'%</b></div>Capital ':'%</b></div>Modal ')+fmt(100*m.ratio,1)+(EN?'% · Gain ':'% · Untung ')+fmt(100*(1-m.ratio),1)+'%</div>';
  root.innerHTML=card((EN?(current?'Comparison Results':'Simulation & Analysis Results'):'Hasil '+(current?'Perbandingan':'Simulasi & Analisis')),'<div class="iv-grid">'+metrics+'</div>')+
    '<div class="iv-graphs">'+card(m.every?(EN?'Unit Price Changes':'Perubahan Harga Unit'):(EN?'Yearly Investment Projection':'Unjuran Pelaburan Tahunan'),'<div class="iv-plot" tabindex="0" role="region" aria-label="Graf interaktif, tatal untuk melihat keseluruhan tempoh"></div>'+(m.every?(EN?'Blue dots show DCA purchases.':'Titik biru menunjukkan belian DCA.'):legend))+card(bars?(EN?'Final Investment Value':'Nilai Akhir Pelaburan'):(EN?'Final Value Breakdown':'Pecahan Nilai Akhir'),visual)+'</div>'+
    '<div class="iv-grid">'+card((EN?'Personal Analysis & Summary':'Analisis & Rumusan Peribadi'),m.notes.map(n=>'<p>'+n+'</p>').join(''))+
    m.tables.map(([title,rows])=>card(title,rows.length>15?(EN?'<details><summary>See full table</summary>':'<details><summary>Lihat jadual penuh</summary>')+table(rows)+'</details>':table(rows))).join('')+'</div>'+
    (EN?'<div class="iv-take"><strong>Key Summary</strong> ':'<div class="iv-take"><strong>Rumusan Utama</strong> ')+m.take+'</div>';
  root.querySelector('.iv-plot').append(m.canvas);
}
function update(){
  clear();model=null;
  const f=forms[current],root=f.nextElementSibling,error=f.querySelector('[role=alert]');
  f.querySelector('output').value='—';
  for(const s of f.querySelectorAll('[data-key]'))s.value=Number(f.elements[s.dataset.key].value.replaceAll(',',''))||0;
  if(current===2)f.querySelectorAll('.iv-grid>section').forEach((e,i)=>e.hidden=i>=+f.elements.count.value);
  try{
    const m=simulate(f);
    render(m,root);model=m;
    if(current===0&&target!==null){
      const note=document.createElement('p');
      note.className='iv-take';note.textContent=(EN?'Revised plan from CAL-01. The yearly amount already includes the top-up. Reset to go back to the original values.':'Pelan disemak daripada CAL-01. Jumlah tahunan sudah termasuk tambahan. Reset untuk kembali kepada nilai asal.');
      root.firstElementChild.prepend(note);
    }error.textContent='';
  }catch(e){root.replaceChildren();error.textContent=e.message}
  el('generate').disabled=!model;
}
function route(){
  closeHelp();
  clear();
  if(!isInvestmentPage())return;
  try{
    const time=Number(sessionStorage.getItem('am.transfer.time'));
    if(!time)return;
    sessionStorage.removeItem('am.transfer.time');
    const raw=sessionStorage.getItem('am.retirement.v1');
    sessionStorage.removeItem('am.retirement.v1');
    const p=JSON.parse(raw),age=Date.now()-time;
    if(age<0||age>60000||p.version!==1||p.basis!=='totalIncludesDebt_otherDeductedOnce_useRevisedInsteadOfAnnual')return;
    const {initial:P,revisedAnnual:C,frequency:k,years:n,contributionYears:h,returnRate:r,investmentOnlyTarget:T}=p;
    if(![P,C,k,n,h,r,T,p.totalIncludingDebt,p.otherAtRetirement].every(Number.isFinite)||p.otherAtRetirement<0||p.totalIncludingDebt<0||T!==Math.max(0,p.totalIncludingDebt-p.otherAtRetirement))return;
    growth({P,C,k,n,h,r});
    for(const [key,v] of Object.entries({P:P.toFixed(2),C:C.toFixed(2),k,n,h,r:+(r*100).toFixed(8)}))forms[0].elements[key].value=v;
    target=T;activate(0);
  }catch{/* Ignore unavailable storage or malformed handoffs. */}
}
window.addEventListener('hashchange',route);
activate(0);route();

