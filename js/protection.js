import {defaults,calculate,formatRM as rm,formatPct as pct,describe} from './protection-engine.js';
import {bindReport} from './report.js';
import {report} from './protection-report.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const $=id=>document.getElementById('pc-'+id);
const form=$('form'),root=$('results'),section=document.getElementById('protection');
const field=(id,label,tip,unit='RM')=>'<div class="pc-field"><label for="pc-input-'+id+'">'+label+'</label>'+help(tip)+'<input id="pc-input-'+id+'" name="'+id+'" type="number" inputmode="'+(unit==='RM'?'decimal':'numeric')+'" min="0" step="'+(unit==='RM'?'0.01':'1')+'" value="'+defaults[id]+'" required aria-label="'+label+' ('+unit+')"></div>';
const help=tip=>'<button type="button" class="pc-i" data-help="'+tip+'" aria-label="'+tip+'">i</button>';
const card=(title,html)=>'<section class="rp-box"><h2>'+title+'</h2><div class="rp-content">'+html+'</div></section>';
const grid=(a,b)=>'<div class="pc-grid"><div>'+a+'</div><div>'+b+'</div></div>';
const cards=id=>'<div class="pc-cards" id="pc-'+id+'"></div>';
$('inputs').innerHTML=
card((EN?'01. Financial Profile':'01. Profil Kewangan'),grid(
 field('expenses',(EN?'Basic family spending / month':'Perbelanjaan asas keluarga / bulan'),(EN?'Monthly spending that must continue. Do not include debt payments that will be settled as a lump sum below.':'Perbelanjaan bulanan yang perlu diteruskan. Jangan masukkan bayaran hutang yang akan diselesaikan secara sekali gus di bawah.'))+
 field('continuing',(EN?'Ongoing family income / month':'Pendapatan keluarga yang kekal / bulan'),(EN?'Estimated family income still received after the breadwinner\'s death. Used for hibah only.':'Anggaran pendapatan keluarga yang masih diterima selepas kematian pencari nafkah. Digunakan untuk hibah sahaja.'))+
 field('debt',(EN?'Unprotected debt balance':'Baki hutang belum dilindungi'),(EN?'Debt balance still to be settled, after any related debt protection. Avoid counting it twice.':'Baki hutang yang masih perlu dilangsaikan, selepas perlindungan hutang yang berkaitan. Elakkan kiraan dua kali.')),
 (EN?'<p class="pc-note">Do not count the same debt twice. Enter basic spending other than the debts to be settled using hibah.</p>':'<p class="pc-note">Jangan kira hutang yang sama dua kali. Masukkan perbelanjaan asas selain hutang yang akan diselesaikan menggunakan hibah.</p>')))+
card((EN?'02. Takaful Hibah':'02. Hibah Takaful'),grid(field('years',(EN?'Family support period':'Tempoh sokongan keluarga'),(EN?'Number of years of financial support you want to provide.':'Bilangan tahun sokongan kewangan yang ingin disediakan.'),(EN?'years':'tahun'))+field('deathCover',(EN?'Existing death cover':'Perlindungan kematian sedia ada'),(EN?'Total death benefit available to the family, excluding debt-specific cover already deducted.':'Jumlah manfaat kematian yang tersedia untuk keluarga, tidak termasuk perlindungan khusus hutang yang telah ditolak.')),cards('hibah')))+
card((EN?'03. Critical Illness':'03. Critical Illness'),grid(field('recovery',(EN?'Recovery period':'Tempoh pemulihan'),(EN?'Number of months of basic spending you want to cover.':'Bilangan bulan perbelanjaan asas yang ingin ditampung.'),(EN?'months':'bulan'))+field('illnessCover',(EN?'Existing critical illness cover':'Perlindungan penyakit kritikal sedia ada'),(EN?'Total existing critical illness benefit available; excludes death-only benefits.':'Jumlah manfaat penyakit kritikal sedia ada yang tersedia; tidak termasuk manfaat kematian sahaja.')),cards('illness')))+
card((EN?'04. Emergency Fund':'04. Dana Kecemasan'),grid(field('months',(EN?'Savings period':'Tempoh simpanan'),(EN?'Number of months of basic spending you want set aside as an emergency fund.':'Bilangan bulan perbelanjaan asas yang ingin disediakan sebagai dana kecemasan.'),(EN?'months':'bulan'))+field('cash',(EN?'Available cash savings':'Simpanan tunai tersedia'),(EN?'Liquid savings set aside for emergencies; excludes takaful benefits or funds already allocated for other purposes.':'Simpanan cair yang khusus untuk kecemasan; tidak termasuk manfaat takaful atau dana yang telah diperuntukkan untuk tujuan lain.')),cards('emergency')));
let current;
const resetReport=bindReport($,async(name)=>{
 if(!current)throw new Error((EN?'Please recalculate.':'Sila kira semula.'));
 return report(current,name,$('notice').textContent);
},()=> 'perlindungan');
const sections=[['hibah',(EN?'Takaful Hibah':'Hibah Takaful')],['illness','Critical Illness'],['emergency',(EN?'Emergency Fund':'Dana Kecemasan')]];
const stat=(label,value,tip)=>'<div class="pc-stat">'+help(tip)+'<span>'+label+'</span><strong>'+rm(value)+'</strong></div>';
function results(){
 resetReport();current=null;$('generate').disabled=true;root.replaceChildren();
 for(const [id] of sections)$(id).replaceChildren();
 try{
  const values={};for(const k of Object.keys(defaults))values[k]=form.elements[k].value;
  const m=calculate(values);current=m;
  for(const [id,label] of sections){const r=m[id];$(id).innerHTML=stat((EN?'Target':'Sasaran'),r.target,(EN?'Estimated need ':'Anggaran keperluan ')+label+(EN?' based on your inputs.':' berdasarkan input.'))+stat((EN?'Existing':'Sedia ada'),r.existing,(EN?'Total ':'Jumlah ')+(id==='emergency'?(EN?'available cash savings.':'simpanan tunai tersedia.'):(EN?'available protection benefits.':'manfaat perlindungan tersedia.')))+stat((EN?'Gap':'Jurang'),r.gap,(EN?'Target minus existing amount, minimum RM0.':'Sasaran ditolak jumlah sedia ada, minimum RM0.'));}
  const rings=sections.map(([id,label])=>{
    const r=m[id],word=id==='emergency'?(EN?'Available':'Tersedia'):(EN?'Covered':'Dilindungi');
    return '<article class="pc-analysis"><h3>'+label+help((EN?'The percentage is the existing amount divided by the target, capped at 100% in the chart. No percentage if the target is zero.':'Peratus ialah jumlah sedia ada dibahagi sasaran, dihadkan kepada 100% dalam carta. Tiada peratus jika sasaran sifar.'))+'</h3><div class="pc-ring" style="--covered:'+(r.coverage??0)+'%;'+(r.coverage===null?'background:#dbe5f0':'')+'" role="img" aria-label="'+pct(r.coverage)+' '+word+'"><div><strong>'+pct(r.coverage)+'</strong><small>'+(r.coverage===null?(EN?'No target':'Tiada sasaran'):word)+'</small></div></div><p><span class="pc-dot"></span>'+word+' '+rm(r.existing)+(EN?'</p><p><span class="pc-dot gap"></span>Gap ':'</p><p><span class="pc-dot gap"></span>Jurang ')+rm(r.gap)+'</p><strong class="pc-gap">'+(r.surplus>0?(EN?'Surplus ':'Lebihan ')+rm(r.surplus):(EN?'Gap ':'Jurang ')+rm(r.gap))+'</strong></article>';
  }).join('');
  root.innerHTML=card((EN?'05. Analysis &amp; Summary':'05. Analisis &amp; Rumusan'),'<div class="pc-analysis-grid">'+rings+'</div><ul class="pc-story">'+describe(m).map(v=>'<li>'+v+'</li>').join('')+(EN?'</ul><p>The three targets are assessed separately. The emergency fund is cash savings; do not add the three gaps together as one takaful benefit.</p>':'</ul><p>Ketiga-tiga sasaran dinilai berasingan. Dana kecemasan ialah simpanan tunai; jangan jumlahkan ketiga-tiga jurang sebagai satu manfaat takaful.</p>'));
  $('error').textContent='';$('generate').disabled=false;
 }catch(e){$('error').textContent=e.message;}
}
form.addEventListener('submit',e=>{e.preventDefault();window.AMTracking?.start('perlindungan');results();if(current&&!$('generate').disabled)window.AMTracking?.complete('perlindungan');(current?root:$('error')).focus()});
form.addEventListener('input',()=>{window.AMTracking?.start('perlindungan');results()});
form.addEventListener('reset',()=>{resetReport();setTimeout(results,0)});
const tip=document.createElement('div');tip.id='pc-tip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);let anchor;
function hide(){anchor?.removeAttribute('aria-describedby');anchor=null;tip.hidden=true}
function show(a){if(a!==anchor)hide();anchor=a;tip.textContent=a.dataset.help;tip.hidden=false;a.setAttribute('aria-describedby',tip.id);const r=a.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=Math.max(8,Math.min(r.bottom+8,innerHeight-tip.offsetHeight-8))+'px'}
section.addEventListener('pointerover',e=>{const a=e.target.closest('[data-help]');if(a)show(a)});
section.addEventListener('pointerout',e=>{if(anchor===e.target.closest('[data-help]')&&document.activeElement!==anchor)hide()});
section.addEventListener('focusin',e=>{const a=e.target.closest('[data-help]');if(a)show(a)});
section.addEventListener('focusout',e=>{if(e.target===anchor)hide()});
section.addEventListener('click',e=>{const a=e.target.closest('[data-help]');if(a)show(a);else hide()});
window.addEventListener('scroll',hide,{capture:true,passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
window.addEventListener('hashchange',()=>{hide();resetReport()});
results();

