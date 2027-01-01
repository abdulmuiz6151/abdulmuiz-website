import {framePage,finishClosing,frameAssets,renderPages,reportDates} from './report-frame.js';
import {formatRM as rm,formatPct as pct,describe} from './protection-engine.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

export async function report(m,name,notice){
 const navy='#05254a',gold='#ffc540',ink='#173752',pale='#edf5ff';
 const labels=[[/^Ringkasan/,(EN?'SUMMARY':'RINGKASAN')],[/^Andaian/,(EN?'ANALYSIS':'ANALISIS')],[/^Langkah/,(EN?'ACTION':'TINDAKAN')]];
 const {iso,display}=reportDates(),assets=await frameAssets();
 const pages=await renderPages(async total=>{
 const pages=[];let page,y;
 function start(title){
  if(page)pages.push(total?page.finish():page.discard());
  page=framePage({logo:assets.logo,code:'CAL-04',label:(labels.find(([r])=>r.test(title))||[0,(EN?'CONTINUED':'SAMBUNGAN')])[1],date:display,number:pages.length+1,total});
  page.text(title,35,114,22,navy,true,525);
  page.text(name||(EN?'Personal report':'Laporan peribadi'),35,139,12,ink,false,525);
  y=160;
 }
 function line(text,bold=false){
  page.c.font=(bold?'bold ':'')+'12px Arial';
  let row='';for(const word of text.split(' ')){
   if(row&&page.c.measureText(row+' '+word).width>510){write(row);row=''}
   row+=(row?' ':'')+word;
  }if(row)write(row);y+=6;
  function write(v){if(y>750)start((EN?'Report continued':'Sambungan laporan'));page.text(v,35,y+12,12,ink,bold,525);y+=18}
 }
 const x=m.inputs;
 start((EN?'Protection needs summary':'Ringkasan keperluan perlindungan'));
 for(const [title,r] of [[(EN?'Takaful Hibah':'Hibah Takaful'),m.hibah],['Critical Illness',m.illness],[(EN?'Emergency Fund':'Dana Kecemasan'),m.emergency]]){
  page.box(35,y,525,130,pale);page.box(35,y,4,130,gold);
  page.text(title,47,y+23,16,navy,true,360);
  page.text((EN?'Target ':'Sasaran ')+rm(r.target),47,y+47,12,ink,true,360);
  page.text((EN?'Existing ':'Sedia ada ')+rm(r.existing),47,y+68,12,ink,false,360);
  page.text((EN?'Gap ':'Jurang ')+rm(r.gap)+(r.surplus?(EN?'  /  Surplus ':'  /  Lebihan ')+rm(r.surplus):''),47,y+89,12,ink,true,360);
  if(r.coverage!==null){
    const c=page.c,angle=-Math.PI/2,covered=2*Math.PI*r.coverage/100;
    c.beginPath();c.arc(495,y+65,42,0,2*Math.PI);c.lineWidth=13;c.strokeStyle=gold;c.stroke();
    if(covered>0){c.beginPath();c.arc(495,y+65,42,angle,angle+covered);c.strokeStyle=navy;c.stroke()}
  }
  page.text(r.coverage===null?(EN?'No target':'Tiada sasaran'):r===m.emergency?(EN?'Available':'Tersedia'):(EN?'Covered':'Dilindungi'),458,y+126,9,navy,true,80);

  page.c.fillStyle=pale;page.c.beginPath();page.c.arc(495,y+65,34,0,2*Math.PI);page.c.fill();
  page.c.textAlign='center';page.c.font='bold 15px Arial';page.c.fillStyle=navy;page.c.fillText(pct(r.coverage),495,y+70);page.c.textAlign='left';
  y+=144;
 }
 line((EN?'Three separate targets. The emergency fund is cash savings, not a takaful benefit.':'Tiga sasaran berasingan. Dana kecemasan ialah simpanan tunai, bukan manfaat takaful.'),true);
 start((EN?'Assumptions and analysis':'Andaian dan analisis'));
 for(const s of [
 (EN?'Basic family spending / month: ':'Perbelanjaan asas keluarga / bulan: ')+rm(x.expenses),(EN?'Ongoing family income / month: ':'Pendapatan keluarga yang kekal / bulan: ')+rm(x.continuing),(EN?'Unprotected debts: ':'Hutang belum dilindungi: ')+rm(x.debt),
 (EN?'Family support period: ':'Tempoh sokongan keluarga: ')+x.years+(EN?' years; death cover: ':' tahun; perlindungan kematian: ')+rm(x.deathCover),
 (EN?'Recovery period: ':'Tempoh pemulihan: ')+x.recovery+(EN?' months; critical illness cover: ':' bulan; perlindungan penyakit kritikal: ')+rm(x.illnessCover),
 (EN?'Emergency fund period: ':'Tempoh dana kecemasan: ')+x.months+(EN?' months; cash available: ':' bulan; tunai tersedia: ')+rm(x.cash)])line(s);
 for(const s of describe(m))line(s,true);
 line((EN?'Avoid counting the same debt twice. The estimate does not include inflation, extra treatment costs or rising spending.':'Elakkan kira hutang yang sama dua kali. Anggaran tidak memasukkan inflasi, kos rawatan tambahan atau kenaikan perbelanjaan.'));
 start((EN?'Next steps':'Langkah seterusnya'));
 const tasks=[[(EN?'Takaful Hibah':'Hibah Takaful'),m.hibah],['Critical Illness',m.illness],[(EN?'Emergency fund':'Dana kecemasan'),m.emergency]].map(([label,r])=>[label,
   r.gap?(r===m.emergency?(EN?'Check your ability to save the remaining ':'Semak kemampuan menyimpan baki ')+rm(r.gap)+(EN?' gradually.':' secara berperingkat.'):(EN?'Check the benefits in your existing certificates and discuss the estimated gap of ':'Semak manfaat dalam sijil sedia ada dan bincangkan jurang anggaran ')+rm(r.gap)+(EN?' according to your family\'s means.':' mengikut kemampuan keluarga.')):(EN?'No gap based on current inputs. Review again when your family\'s needs change.':'Tiada jurang berdasarkan input semasa. Semak semula apabila keperluan keluarga berubah.')]);
 pages.push(total?finishClosing(page,{...assets,tasks,notice,pitch:[(EN?'Bring this report to review your existing benefits, the terms':'Bawa laporan ini untuk menyemak manfaat sedia ada, syarat'),(EN?'of your takaful certificates and your family\'s means.':'sijil takaful dan kemampuan keluarga anda.')]}):page.discard());
 return pages;
 });
 return {pages,filename:(EN?'abdulmuiz.my-protection-':'abdulmuiz.my-perlindungan-')+iso+'.pdf'};
}
