import {snapshots,drawSnapshot} from './report-snapshots.js';
import {framePage,finishClosing,frameAssets,renderPages,reportDates} from './report-frame.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const navy='#05254a',gold='#ffc540',ink='#173752',pale='#edf5ff';
const labels=[[/^Paparan/,(EN?'VIEW':'PAPARAN')],[/^Ringkasan/,(EN?'SUMMARY':'RINGKASAN')],[/^Unjuran|^Pertumbuhan|^Harga/,(EN?'CHARTS':'GRAF')],[/^Jadual/,(EN?'TABLES':'JADUAL')],[/^Langkah/,(EN?'ACTION':'TINDAKAN')]];
export async function report(m,name,notice){
  const captures=snapshots(false);
  const {iso,display}=reportDates();
  const assets=await frameAssets();
  const pages=await renderPages(async total=>{
  const pages=[];
  let page,y;
  function start(title){
    if(page)pages.push(total?page.finish():page.discard());
    page=framePage({logo:assets.logo,code:'CAL-02',label:(labels.find(([r])=>r.test(title))||[0,(EN?'ANALYSIS':'ANALISIS')])[1],date:display,number:pages.length+1,total});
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
  start(m.every?(EN?'Monthly unit price':'Harga unit bulanan'):(EN?'Yearly growth (RM)':'Pertumbuhan tahunan (RM)'));
  page.c.drawImage(m.canvas,30,y,535,214);y+=231;
  line(m.legend,true);
  if(m.bars){
    const max=Math.max(1,...m.bars.flatMap(b=>b.slice(1)));
    line((EN?'Final value (blue)':'Nilai akhir (biru)')+(m.every?'':(EN?' and capital paid (gold)':' dan modal dibayar (emas)')));
    for(const [key,value,paid] of m.bars){
      page.text(key,35,y+11,10,ink,true,150);
      page.box(195,y,365*value/max,8,navy);
      if(paid!=null)page.box(195,y+9,365*paid/max,7,gold);
      y+=26;
    }
  }else if(m.ratio!=null){
    page.box(35,y,525,15,gold);page.box(35,y,525*m.ratio,15,navy);y+=26;
    line((EN?'Capital ':'Modal ')+(m.ratio*100).toFixed(1)+(EN?'% (blue) and gain ':'% (biru) dan keuntungan ')+((1-m.ratio)*100).toFixed(1)+(EN?'% (gold)':'% (emas)'));
  }
  for(const s of m.notes)line(s);
  start((EN?'Tables and assumptions':'Jadual dan andaian'));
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
  const tasks=[[(EN?'Check your assumptions':'Semak andaian anda'),(EN?'Compare these results with a lower return rate to see the effect on your target.':'Bandingkan hasil ini dengan kadar pulangan lebih rendah untuk melihat kesannya terhadap sasaran anda.')],
    [(EN?'Check the period and risk':'Semak tempoh dan risiko'),(EN?'Consider the period, your ability to invest and the risk before deciding.':'Nilai tempoh, kemampuan pelaburan dan risiko sebelum membuat keputusan.')],
    [(EN?'Update every year':'Kemas kini setiap tahun'),(EN?'Use the latest market value and investment amount when reviewing this plan.':'Gunakan nilai pasaran dan amaun pelaburan terkini apabila menyemak semula pelan ini.')]];
  pages.push(total?finishClosing(page,{...assets,tasks,notice,pitch:[(EN?'Bring this report to review your investment options,':'Bawa laporan ini untuk menyemak pilihan pelaburan,'),(EN?'return assumptions and financial goals.':'andaian pulangan dan matlamat kewangan anda.')]}):page.discard());
  return pages;
  });
  return {pages,filename:'abdulmuiz.my-'+m.id+'-'+iso+'.pdf'};
}
