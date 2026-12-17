import {snapshots,drawSnapshot} from './report-snapshots.js';
import {sheet} from './report.js';
const navy='#05254a',gold='#ffc540',ink='#173752',pale='#edf5ff';
export async function report(m,name,notice){
  const captures=snapshots(true);
  const date=new Date().toISOString().slice(0,10);
  const logo=new Image();logo.src='/assets/v2/am.webp';await logo.decode();
  const sig=new Image();sig.src='/assets/brand/tandatangan-putih.webp';await sig.decode();
  const pages=[];
  let page,y;
  function start(title){
    if(page)pages.push(page.finish());
    page=sheet();
    const {box,text,c}=page;
    box(0,0,595,72,navy);box(0,72,595,3,gold);
    c.drawImage(logo,32,15,54,42);
    text('abdulmuiz.my',96,35,18,'#ffffff',true);
    text('YOUR FINANCIAL KNOWLEDGE HUB',96,51,8,gold,true);
    text(date,560,40,11,'#ffffff',false,135,true);
    text(title,35,116,22,navy,true,525);
    text(m.title+'  /  '+(name||'Laporan peribadi'),35,139,11,ink,false,525);
    box(35,788,525,2,gold);
    text('CAL-03   /   abdulmuiz.my',35,813,10,ink,true);
    text('Halaman '+(pages.length+1),559,813,10,ink,true,130,true);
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
      if(y>765)start('Sambungan analisis');
      page.text(v,35,y+10,11,ink,bold,521);y+=16;
    }
  }
  for(const capture of captures){
    start('Paparan kalkulator / '+capture.title);
    await drawSnapshot(capture,page);
  }
  start('Ringkasan pelaburan');
  for(const [a,b,c,d] of m.metrics){
    page.box(35,y,525,57,pale);page.box(35,y,4,57,gold);
    page.text(a,48,y+21,12,navy,true,229);page.text(b,547,y+23,17,navy,true,250,true);
    page.text([c,d].filter(Boolean).join('   '),48,y+43,11,ink,false,490);y+=63;
  }
  y+=6;line(m.facts.join('   /   '));line(m.take,true);
  start('Unjuran KWSP dan dana pelaburan (RM)');
  page.c.drawImage(m.canvas,30,y,535,214);y+=231;
  line(m.legend,true);
  for(const s of m.notes)line(s);
  start('Jadual tahunan');
  line('Angka dalam RM dibundarkan kepada ringgit terdekat. Umur pada awal tahun. Mulai umur 55, * menunjukkan caruman ke Akaun Emas.');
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
      if(y>662)start('Jadual dan andaian');
      heading();
      for(const values of rows){
        if(y>746){start('Jadual dan andaian');heading()}
        row(values,false);
      }
      y+=12;
    }
  }
  start('Langkah seterusnya');
  line(m.take,true);line('Semak tempoh, kemampuan pelaburan dan risiko sebelum membuat keputusan.');
  line(notice);
  page.box(35,557,525,123,navy);page.c.drawImage(sig,428,626,128,46);
  page.text('Jom kita walkthrough hasil analisis ini bersama.',53,593,17,gold,true,486);
  page.text('Sesi 45 minit bersama Abdul Muiz   /   Mohon sesi melalui WhatsApp',53,621,12,'#ffffff');
  page.text('011-1211 8547    |    abdulmuiz.astute@gmail.com',53,651,13,'#ffffff',true);
  pages.push(page.finish('https://wa.me/601112118547?text=%5BLaporan%20PDF%20%C2%B7%20KWSP%5D%20Assalamualaikum%20Mu%27iz%2C%20saya%20sudah%20baca%20laporan%20PDF%20dari%20kalkulator%20abdulmuiz.my%20dan%20ingin%20berbincang.'));
  return {pages,filename:'abdulmuiz.my-'+m.id+'-'+date+'.pdf'};
}
