import {snapshots,drawSnapshot} from './report-snapshots.js';
import {framePage,finishClosing,frameAssets,renderPages,reportDates} from './report-frame.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const navy='#05254a',gold='#ffc540',ink='#173752',pale='#edf5ff';
const labels=[[/^Paparan/,(EN?'VIEW':'PAPARAN')],[/^Ringkasan/,(EN?'SUMMARY':'RINGKASAN')],[/^Unjuran|^Pertumbuhan|^Harga/,(EN?'CHARTS':'GRAF')],[/^Jadual/,(EN?'TABLES':'JADUAL')],[/^Langkah/,(EN?'ACTION':'TINDAKAN')]];
export async function report(m,name,notice){
  const captures=snapshots(true);
  const {iso,display}=reportDates();
  const assets=await frameAssets();
  const pages=await renderPages(async total=>{
  const pages=[];
  let page,y;
  function start(title){
    if(page)pages.push(total?page.finish():page.discard());
    page=framePage({logo:assets.logo,code:'CAL-03',label:(labels.find(([r])=>r.test(title))||[0,(EN?'ANALYSIS':'ANALISIS')])[1],date:display,number:pages.length+1,total});
    const {text}=page;
    text(title,35,116,22,navy,true,525);
    text(m.title+'  /  '+(name||(EN?'Personal report':'Laporan peribadi')),35,139,11,ink,false,525);
    y=162;
  }
  function line(s,bold=false){
    page.c.font='12px Arial';
    let chunk='';
    for(const word of s.split(' ')){
      if(page.c.measureText(chunk+' '+word).width>485){write(chunk);chunk=''}
      chunk+=(chunk?' ':'')+word;
    }
    write(chunk);y+=7;
    function write(v){
      if(y>765)start((EN?'Analysis continued':'Sambungan analisis'));
      page.text(v,35,y+10,11,ink,bold,521);y+=16;
    }
  }
  for(const capture of captures){
    start((EN?'Calculator view / ':'Paparan kalkulator / ')+capture.title);
    if(total)await drawSnapshot(capture,page);
  }
  start((EN?'Investment summary':'Ringkasan pelaburan'));
  for(const [a,b,c,d] of m.metrics){
    page.box(35,y,525,57,pale);page.box(35,y,4,57,gold);
    page.text(a,48,y+21,12,navy,true,229);page.text(b,547,y+23,17,navy,true,250,true);
    page.text([c,d].filter(Boolean).join('   '),48,y+43,11,ink,false,490);y+=63;
  }
  y+=6;line(m.facts.join('   /   '));line(m.take,true);
  start((EN?'EPF and investment fund projection (RM)':'Unjuran KWSP dan dana pelaburan (RM)'));
  page.c.drawImage(m.canvas,30,y,535,214);y+=231;
  line(m.legend,true);
  for(const s of m.notes)line(s);
  start((EN?'Yearly table':'Jadual tahunan'));
  line((EN?'Figures in RM rounded to the nearest ringgit. Age at the start of the year. From age 55, * shows contributions to Akaun Emas.':'Angka dalam RM dibundarkan kepada ringgit terdekat. Umur pada awal tahun. Mulai umur 55, * menunjukkan caruman ke Akaun Emas.'));
  for(const [title,[head,...rows]] of m.tables){
    // Split wide comparisons into groups, repeating year and paid capital.
    const groups=head.length>5?[[0,1,2,3],[0,1,...head.slice(4).map((_,i)=>i+4)]]:[head.map((_,i)=>i)];
    for(const group of groups){
      const width=525/group.length;
      function row(values,header){
        page.box(35,y,525,23,header?navy:pale);
        group.forEach((j,i)=>page.text(values[j],40+i*width,y+15,10,header?'#ffffff':ink,header,width-10));
        y+=25;
      }
      function heading(){line(title,true);row(head,true)}
      if(y>662)start((EN?'Tables and assumptions':'Jadual dan andaian'));
      heading();
      for(const values of rows){
        if(y>746){start((EN?'Tables and assumptions':'Jadual dan andaian'));heading()}
        row(values,false);
      }
      y+=12;
    }
  }
  start((EN?'Next steps':'Langkah seterusnya'));
  const tasks=[[(EN?'Confirm your actual eligibility':'Sahkan kelayakan sebenar'),(EN?'Check your balance and current transfer limit in EPF i-Akaun before making any decision.':'Semak baki dan had pindahan semasa anda di i-Akaun KWSP sebelum membuat sebarang keputusan.')],
    [(EN?'Check the period and risk':'Semak tempoh dan risiko'),(EN?'Consider the period, your ability to invest and the risk. Fund value can go up and down.':'Nilai tempoh, kemampuan pelaburan dan risiko. Nilai dana boleh naik dan turun.')],
    [(EN?'Update every year':'Kemas kini setiap tahun'),(EN?'Use your latest salary, EPF balance and fund value when reviewing this plan.':'Gunakan gaji, baki KWSP dan nilai dana terkini apabila menyemak semula pelan ini.')]];
  pages.push(total?finishClosing(page,{...assets,tasks,notice,pitch:[(EN?'Bring this report to review your transfer eligibility,':'Bawa laporan ini untuk menyemak kelayakan pindahan,'),(EN?'return assumptions and retirement planning.':'andaian pulangan dan perancangan persaraan anda.')]}):page.discard());
  return pages;
  });
  return {pages,filename:'abdulmuiz.my-'+m.id+'-'+iso+'.pdf'};
}
