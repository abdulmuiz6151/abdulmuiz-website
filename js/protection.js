import {defaults,calculate,formatRM as rm,formatPct as pct,describe} from './protection-engine.js';
import {bindReport} from './report.js';
import {report} from './protection-report.js';
const $=id=>document.getElementById('pc-'+id);
const form=$('form'),root=$('results'),section=document.getElementById('protection');
const field=(id,label,tip,unit='RM')=>'<div class="pc-field"><label for="pc-input-'+id+'">'+label+'</label>'+help(tip)+'<input id="pc-input-'+id+'" name="'+id+'" type="number" inputmode="'+(unit==='RM'?'decimal':'numeric')+'" min="0" step="'+(unit==='RM'?'0.01':'1')+'" value="'+defaults[id]+'" required aria-label="'+label+' ('+unit+')"></div>';
const help=tip=>'<button type="button" class="pc-i" data-help="'+tip+'" aria-label="'+tip+'">i</button>';
const card=(title,html)=>'<section class="rp-box"><h2>'+title+'</h2><div class="rp-content">'+html+'</div></section>';
const grid=(a,b)=>'<div class="pc-grid"><div>'+a+'</div><div>'+b+'</div></div>';
const cards=id=>'<div class="pc-cards" id="pc-'+id+'"></div>';
$('inputs').innerHTML=
card('01. Profil Kewangan',grid(
 field('expenses','Perbelanjaan asas keluarga / bulan','Perbelanjaan bulanan yang perlu diteruskan. Jangan masukkan bayaran hutang yang akan diselesaikan secara sekali gus di bawah.')+
 field('continuing','Pendapatan keluarga yang kekal / bulan','Anggaran pendapatan keluarga yang masih diterima selepas kematian pencari nafkah. Digunakan untuk hibah sahaja.')+
 field('debt','Baki hutang belum dilindungi','Baki hutang yang masih perlu dilangsaikan, selepas perlindungan hutang yang berkaitan. Elakkan kiraan dua kali.'),
 '<p class="pc-note">Jangan kira hutang yang sama dua kali. Masukkan perbelanjaan asas selain hutang yang akan diselesaikan menggunakan hibah.</p>'))+
card('02. Hibah Takaful',grid(field('years','Tempoh sokongan keluarga','Bilangan tahun sokongan kewangan yang ingin disediakan.','tahun')+field('deathCover','Perlindungan kematian sedia ada','Jumlah manfaat kematian yang tersedia untuk keluarga, tidak termasuk perlindungan khusus hutang yang telah ditolak.'),cards('hibah')))+
card('03. Critical Illness',grid(field('recovery','Tempoh pemulihan','Bilangan bulan perbelanjaan asas yang ingin ditampung.','bulan')+field('illnessCover','Perlindungan penyakit kritikal sedia ada','Jumlah manfaat penyakit kritikal sedia ada yang tersedia; tidak termasuk manfaat kematian sahaja.'),cards('illness')))+
card('04. Dana Kecemasan',grid(field('months','Tempoh simpanan','Bilangan bulan perbelanjaan asas yang ingin disediakan sebagai dana kecemasan.','bulan')+field('cash','Simpanan tunai tersedia','Simpanan cair yang khusus untuk kecemasan; tidak termasuk manfaat takaful atau dana yang telah diperuntukkan untuk tujuan lain.'),cards('emergency')));
let current;
const resetReport=bindReport($,async(name)=>{
 if(!current)throw new Error('Sila kira semula.');
 return report(current,name,$('notice').textContent);
});
// Match the lead workflow: preview is free; download unlocks print/share for this PDF only.
let authorizedHref=null;
function updateGate(){const unlocked=!!authorizedHref&&$('save').getAttribute('href')===authorizedHref; $('print').disabled=$('share').disabled=!unlocked;$('unlock').hidden=unlocked;}
$('save').addEventListener('pc-lead-complete',e=>{authorizedHref=e.detail.href;updateGate()});
new MutationObserver(updateGate).observe($('save'),{attributes:true,attributeFilter:['href']});
updateGate();
const sections=[['hibah','Hibah Takaful'],['illness','Critical Illness'],['emergency','Dana Kecemasan']];
const stat=(label,value,tip)=>'<div class="pc-stat">'+help(tip)+'<span>'+label+'</span><strong>'+rm(value)+'</strong></div>';
function results(){
 resetReport();current=null;$('generate').disabled=true;root.replaceChildren();
 for(const [id] of sections)$(id).replaceChildren();
 try{
  const values={};for(const k of Object.keys(defaults))values[k]=form.elements[k].value;
  const m=calculate(values);current=m;
  for(const [id,label] of sections){const r=m[id];$(id).innerHTML=stat('Sasaran',r.target,'Anggaran keperluan '+label+' berdasarkan input.')+stat('Sedia ada',r.existing,'Jumlah '+(id==='emergency'?'simpanan tunai tersedia.':'manfaat perlindungan tersedia.'))+stat('Jurang',r.gap,'Sasaran ditolak jumlah sedia ada, minimum RM0.');}
  const rings=sections.map(([id,label])=>{
    const r=m[id],word=id==='emergency'?'Tersedia':'Dilindungi';
    return '<article class="pc-analysis"><h3>'+label+help('Peratus ialah jumlah sedia ada dibahagi sasaran, dihadkan kepada 100% dalam carta. Tiada peratus jika sasaran sifar.')+'</h3><div class="pc-ring" style="--covered:'+(r.coverage??0)+'%;'+(r.coverage===null?'background:#dbe5f0':'')+'" role="img" aria-label="'+pct(r.coverage)+' '+word+'"><div><strong>'+pct(r.coverage)+'</strong><small>'+(r.coverage===null?'Tiada sasaran':word)+'</small></div></div><p><span class="pc-dot"></span>'+word+' '+rm(r.existing)+'</p><p><span class="pc-dot gap"></span>Jurang '+rm(r.gap)+'</p><strong class="pc-gap">'+(r.surplus>0?'Lebihan '+rm(r.surplus):'Jurang '+rm(r.gap))+'</strong></article>';
  }).join('');
  root.innerHTML=card('05. Analisis &amp; Rumusan','<div class="pc-analysis-grid">'+rings+'</div><ul class="pc-story">'+describe(m).map(v=>'<li>'+v+'</li>').join('')+'</ul><p>Ketiga-tiga sasaran dinilai berasingan. Dana kecemasan ialah simpanan tunai; jangan jumlahkan ketiga-tiga jurang sebagai satu manfaat takaful.</p>');
  $('error').textContent='';$('generate').disabled=false;
 }catch(e){$('error').textContent=e.message;}
}
form.addEventListener('submit',e=>{e.preventDefault();results();(current?root:$('error')).focus()});
form.addEventListener('input',results);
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
