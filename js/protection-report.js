import {framePage,finishClosing,frameAssets,renderPages,reportDates} from './report-frame.js';
import {formatRM as rm,formatPct as pct,describe} from './protection-engine.js';
export async function report(m,name,notice){
 const navy='#05254a',gold='#ffc540',ink='#173752',pale='#edf5ff';
 const labels=[[/^Ringkasan/,'RINGKASAN'],[/^Andaian/,'ANALISIS'],[/^Langkah/,'TINDAKAN']];
 const {iso,display}=reportDates(),assets=await frameAssets();
 const pages=await renderPages(async total=>{
 const pages=[];let page,y;
 function start(title){
  if(page)pages.push(total?page.finish():page.discard());
  page=framePage({logo:assets.logo,code:'CAL-04',label:(labels.find(([r])=>r.test(title))||[0,'SAMBUNGAN'])[1],date:display,number:pages.length+1,total});
  page.text(title,35,114,22,navy,true,525);
  page.text(name||'Laporan peribadi',35,139,12,ink,false,525);
  y=160;
 }
 function line(text,bold=false){
  page.c.font=(bold?'bold ':'')+'12px Arial';
  let row='';for(const word of text.split(' ')){
   if(row&&page.c.measureText(row+' '+word).width>510){write(row);row=''}
   row+=(row?' ':'')+word;
  }if(row)write(row);y+=6;
  function write(v){if(y>750)start('Sambungan laporan');page.text(v,35,y+12,12,ink,bold,525);y+=18}
 }
 const x=m.inputs;
 start('Ringkasan keperluan perlindungan');
 for(const [title,r] of [['Hibah Takaful',m.hibah],['Critical Illness',m.illness],['Dana Kecemasan',m.emergency]]){
  page.box(35,y,525,130,pale);page.box(35,y,4,130,gold);
  page.text(title,47,y+23,16,navy,true,360);
  page.text('Sasaran '+rm(r.target),47,y+47,12,ink,true,360);
  page.text('Sedia ada '+rm(r.existing),47,y+68,12,ink,false,360);
  page.text('Jurang '+rm(r.gap)+(r.surplus?'  /  Lebihan '+rm(r.surplus):''),47,y+89,12,ink,true,360);
  if(r.coverage!==null){
    const c=page.c,angle=-Math.PI/2,covered=2*Math.PI*r.coverage/100;
    c.beginPath();c.arc(495,y+65,42,0,2*Math.PI);c.lineWidth=13;c.strokeStyle=gold;c.stroke();
    if(covered>0){c.beginPath();c.arc(495,y+65,42,angle,angle+covered);c.strokeStyle=navy;c.stroke()}
  }
  page.text(r.coverage===null?'Tiada sasaran':r===m.emergency?'Tersedia':'Dilindungi',458,y+126,9,navy,true,80);

  page.c.fillStyle=pale;page.c.beginPath();page.c.arc(495,y+65,34,0,2*Math.PI);page.c.fill();
  page.c.textAlign='center';page.c.font='bold 15px Arial';page.c.fillStyle=navy;page.c.fillText(pct(r.coverage),495,y+70);page.c.textAlign='left';
  y+=144;
 }
 line('Tiga sasaran berasingan. Dana kecemasan ialah simpanan tunai, bukan manfaat takaful.',true);
 start('Andaian dan analisis');
 for(const s of [
 'Perbelanjaan asas keluarga / bulan: '+rm(x.expenses),'Pendapatan keluarga yang kekal / bulan: '+rm(x.continuing),'Hutang belum dilindungi: '+rm(x.debt),
 'Tempoh sokongan keluarga: '+x.years+' tahun; perlindungan kematian: '+rm(x.deathCover),
 'Tempoh pemulihan: '+x.recovery+' bulan; perlindungan penyakit kritikal: '+rm(x.illnessCover),
 'Tempoh dana kecemasan: '+x.months+' bulan; tunai tersedia: '+rm(x.cash)])line(s);
 for(const s of describe(m))line(s,true);
 line('Elakkan kira hutang yang sama dua kali. Anggaran tidak memasukkan inflasi, kos rawatan tambahan atau kenaikan perbelanjaan.');
 start('Langkah seterusnya');
 const tasks=[['Hibah Takaful',m.hibah],['Critical Illness',m.illness],['Dana kecemasan',m.emergency]].map(([label,r])=>[label,
   r.gap?(r===m.emergency?'Semak kemampuan menyimpan baki '+rm(r.gap)+' secara berperingkat.':'Semak manfaat dalam sijil sedia ada dan bincangkan jurang anggaran '+rm(r.gap)+' mengikut kemampuan keluarga.'):'Tiada jurang berdasarkan input semasa. Semak semula apabila keperluan keluarga berubah.']);
 pages.push(total?finishClosing(page,{...assets,tasks,notice,pitch:['Bawa laporan ini untuk menyemak manfaat sedia ada, syarat','sijil takaful dan kemampuan keluarga anda.']}):page.discard());
 return pages;
 });
 return {pages,filename:'abdulmuiz.my-perlindungan-'+iso+'.pdf'};
}
