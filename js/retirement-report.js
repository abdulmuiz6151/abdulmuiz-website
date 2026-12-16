import {sheet} from './report.js';
const qr=`1111111001000010001111111
1000001011011001101000001
1011101001110011001011101
1011101011010101101011101
1011101000101010001011101
1000001010100001001000001
1111111010101010101111111
0000000000001011000000000
1111101111101101110101010
0010000101000010000100010
0000001111011101001111011
0110100011110000111100001
0001111111011101101110111
1001110111101010000101010
1010101000100001110111011
1010010110010010100110001
1001001110000100111110100
0000000011111011100011000
1111111011101000101010111
1000001000000011100011000
1011101011100101111110100
1011101011011110011011111
1011101011100000000001101
1000001010100001110111001
1111111011000100011111111`.split('\n');
const navy='#062244',blue='#095196',gold='#ffce50',muted='#405873',pale='#edf4fa',white='#ffffff',green='#076246',red='#a93122';
const cash=n=>n===null?'Tiada':'RM'+n.toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=n=>Number((n*100).toPrecision(6))+'%';
async function loadPhoto(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
export async function retirementReport(x,y,name,review){
 const [logo,hero,owner]=await Promise.all(['/assets/v2/am.webp','/assets/retirement/sunset.webp','/assets/photos/muiz-hero-cutout.webp'].map(loadPhoto));
 const pages=[],date=new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur'});
 const gap=y.gap>=.005,years=y.years,per={1:'tahun',2:'6 bulan',4:'suku tahun',12:'bulan'}[x.k];
 let c,t,b,end;
 function page(num,label,title){
  ({c,text:t,box:b,finish:end}=sheet());
  b(0,0,595,70,navy);b(0,70,595,3,gold);
  c.drawImage(logo,34,13,54,43);
  t("ABDUL MU'IZ",99,34,17,white,true);t('YOUR FINANCIAL KNOWLEDGE HUB',99,48,8,gold,true);
  t('CAL-01    /    '+label,558,39,10,white,true,260,true);
  b(36,790,523,1,'#bdcedd');t('SULIT     /     '+date,36,812,9,muted,true);
  t('abdulmuiz.my',270,812,9,blue,true);t('0'+num+'   /   04',558,812,10,navy,true,80,true);
  if(title)t(title,36,125,27,navy,true);
 }
 function head(y,label){b(36,y-12,4,15,'#dc9a0b');t(label,48,y,13,navy,true)}
 function rows(start,items,step=32){
  items.forEach(([label,value],i)=>{
   const top=start+i*step;
   if(!(i%2))b(36,top,523,step,pale);
   t(label,46,top+step*.63,11,muted,false,238);t(value,548,top+step*.63,11,navy,true,252,true);
  });
 }
 function focus(top,label,amount,detail,bg,fg){
  b(36,top,523,100,bg);t(label,52,top+24,11,fg,true);
  t(amount,52,top+58,27,fg,true,485);t(detail,52,top+82,11,fg,false,487);
 }
 page(1,'RINGKASAN');
 b(0,73,595,191,navy);c.drawImage(hero,308,73,287,191);
 const wash=c.createLinearGradient(305,0,457,0);wash.addColorStop(0,navy);wash.addColorStop(1,'rgba(6,34,68,0)');b(305,73,152,191,wash);
 t('PELAN PERSARAAN',36,111,11,gold,true);
 t('Persaraan anda',36,154,32,white,true);
 t('pada umur '+x.R+' tahun',36,189,27,white,true);
 t(name||'Laporan peribadi',36,233,15,gold,true,298,false,true);
 t(review?'Semakan tahunan':'Perancangan baharu',36,294,12,muted,true);
 t('Umur sekarang  '+x.A+' tahun',558,294,12,muted,true,245,true);
 focus(314,'01    SASARAN KESELURUHAN',cash(y.target),'Kos hidup '+cash(y.living)+' + hutang '+cash(x.D),'#fff1c6',navy);
 focus(424,'02    DANA DIJANGKA TERKUMPUL',cash(y.gross),'Pelaburan '+cash(y.investment)+' + dana lain '+cash(y.other),pale,navy);
 focus(534,gap?'03    JURANG PERSARAAN':'03    SASARAN TERCAPAI',cash(gap?y.gap:y.surplus),gap?'Jumlah yang masih diperlukan pada umur '+x.R+' tahun, termasuk penyelesaian hutang.':'Anggaran lebihan selepas memenuhi sasaran kos hidup dan hutang.',gap?'#ffebe4':'#dff6eb',gap?red:green);
 head(672,'Selepas bayaran hutang');
 t('Baki '+cash(y.net)+' untuk perbelanjaan selama '+y.m+' tahun.',36,699,14,navy,true);
 t(y.unpaid?'Hutang belum berbayar '+cash(y.unpaid)+'.':y.adequacy===null?'Tiada sasaran kos hidup dimasukkan.':'Baki ini meliputi '+Number(y.adequacy.toFixed(1))+'% daripada sasaran kos hidup.',36,721,12,muted);
 t('Semua nilai ialah anggaran berdasarkan andaian anda. Pulangan sebenar boleh berubah.',36,761,10,muted);
 pages.push(end());
 page(2,'ANALISIS','Pertumbuhan pelaburan');
 t('Pelaburan utama dari umur '+x.A+' hingga '+x.R+' tahun. Dana lain dan hutang dikira berasingan.',36,150,11,muted);
 const lines=[['capital','Modal asal','#975500'],['value','Nilai pelan asal',blue],['adjustedCapital','Modal disemak','#893980'],['adjustedValue','Nilai pelan disemak',green]];
 const max=Math.max(1,...y.rows.flatMap(row=>lines.map(([key])=>row[key])));
 for(let i=0;i<=4;i++){
  const h=185+i*45;b(133,h,419,.6,'#bfd1df');t('RM'+Math.round(max*(4-i)/4).toLocaleString('en-MY'),123,h+3,9,muted,false,90,true);
 }
 lines.forEach(([key,title,color],idx)=>{
  c.beginPath();c.strokeStyle=color;c.lineWidth=2;c.setLineDash(idx>=2?[6,4]:[]);
  y.rows.forEach((row,j)=>c.lineTo(134+417*j/Math.max(1,y.n),365-180*row[key]/max));
  c.stroke();
  const left=42+idx*129;c.beginPath();c.moveTo(left,409);c.lineTo(left+18,409);c.stroke();
  t(title,left+22,412,9,color,true,103);
 });
 c.setLineDash([]);
 if(!y.n)t('Anda bersara sekarang. Tiada tempoh unjuran.',153,272,13,navy,true);
 for(let j=0;j<=Math.min(4,y.n);j++)t(String(x.A+Math.round(y.n*j/Math.max(1,Math.min(4,y.n)))),128+417*j/Math.max(1,Math.min(4,y.n)),382,10,muted);
 t('Umur',45,382,10,muted);
 t('Modal ialah wang yang dimasukkan. Nilai pelaburan termasuk pulangan sebelum pelarasan inflasi.',36,442,10,muted);
 head(482,'Andaian dan kos hidup');
 rows(498,[
 ['Pulangan tahunan sebelum / selepas bersara',pct(x.r)+' / '+pct(x.q)],['Inflasi tahunan',pct(x.i)],
 ['Belanja sebulan hari ini',cash(x.E)],['Belanja bulan pertama persaraan',cash(y.monthly)],
 ['Tempoh persaraan',y.m+' tahun (umur '+x.R+' hingga '+x.L+')'],
 [x.otherRate===null?'Dana lain pada umur '+x.R:'Dana lain hari ini / pulangan setahun',cash(x.O)+(x.otherRate===null?'':' / '+pct(x.otherRate))],
 ['Dana lain ketika bersara',cash(y.other)],['Anggaran hutang ketika bersara',cash(x.D)]]);
 pages.push(end());
 page(3,'STRATEGI','Pelan caruman anda');
 t('Caruman setiap '+per+' selama '+years+' tahun. Tempoh sebelum bersara ialah '+y.n+' tahun.',36,150,11,muted);
 focus(175,!y.n?'KEKURANGAN SEGERA':'TAMBAHAN SETIAP '+per.toUpperCase(),cash(y.n?y.extraPer:y.gap),!y.n?'Tiada tempoh berbaki untuk membuat caruman berkala.':gap?'Tambahan kepada pelan asal untuk menutup jurang '+cash(y.gap)+'.':'Unjuran semasa sudah mencapai sasaran.',navy,white);
 head(313,'Pelan asal');
 rows(329,[[review?'Nilai pasaran semasa':'Modal permulaan',cash(x.P)],['Caruman setahun',cash(y.n?x.C:0)],['Jumlah caruman sepanjang tempoh',cash(years*x.C)],['Modal dan semua caruman',cash(x.P+years*x.C)],['Nilai pelaburan pada umur '+x.R,cash(y.investment)]]);
 head(529,'Pelan disemak');
 rows(545,[['Tambahan setahun',y.n?cash(y.extra):'Tidak terpakai'],['Jumlah baharu setahun',y.n?cash(y.revised):'Tidak terpakai'],['Jumlah baharu setiap '+per,y.n?cash(y.revisedPer):'Tidak terpakai'],['Unjuran termasuk dana lain',cash(y.revisedGross)]]);
 t(years===y.n&&years?'Caruman diteruskan sehingga umur '+x.R+' tahun.':years?'Caruman tamat pada umur '+(x.A+years)+'. Baki kekal dilaburkan sehingga umur '+x.R+'.':'Semak baki dana selepas hutang sebelum merancang pengeluaran.',36,709,12,navy,true);
 t('Jumlah baharu sudah termasuk pelan asal. Amaun transaksi dibundarkan kepada sen terdekat.',36,734,10,muted);
 t('Unjuran menggunakan caruman akhir tempoh dan kadar pulangan tahunan yang anda masukkan.',36,752,10,muted);
 pages.push(end());
 page(4,'TINDAKAN','Langkah seterusnya');
 const tasks=[['Semak bajet bulanan','Bandingkan anggaran '+cash(y.monthly)+' pada bulan pertama persaraan dengan keperluan anda.'],
 [y.n?'Semak kemampuan mencarum':'Semak keperluan tunai',y.n?'Nilai sama ada '+cash(y.revisedPer)+' setiap '+per+' sesuai dengan aliran tunai anda.':'Semak hutang dan wang yang tersedia untuk perbelanjaan harian.'],
 ['Kemas kini setiap tahun','Gunakan nilai pasaran terkini dan baki tempoh caruman apabila menyemak pelan ini.']];
 tasks.forEach(([a,d],i)=>{const h=177+i*66;t('0'+(i+1),36,h,18,blue,true);t(a,77,h,14,navy,true);t(d,77,h+21,11,muted,false,477)});
 b(36,363,523,192,navy);c.drawImage(owner,410,368,123,187);
 t('SESI PERKONGSIAN   /   45 MINIT',55,401,10,gold,true);
 t('Bincang bersama Muiz',55,439,24,white,true);
 t('Bawa laporan ini untuk menyemak pilihan caruman,',55,470,12,white);
 t('andaian pulangan dan keperluan keluarga anda.',55,489,12,white);
 t('Abdul Mu’iz    /    011-1211 8547',55,527,13,gold,true);
 b(36,555,523,125,'#fff1c6');b(48,568,99,99,white);
 qr.forEach((row,i)=>[...row].forEach((v,j)=>{if(v==='1')b(60+j*3,580+i*3,3,3,navy)}));
 t('Tempah sesi melalui WhatsApp',164,604,17,navy,true);
 t('Imbas kod QR atau tekan di sini untuk membuka perbualan.',164,629,11,navy);
 t('Laporan anda tidak dihantar secara automatik.',164,649,10,muted);
 t('UNTUK TUJUAN PENDIDIKAN',36,717,10,blue,true);
 t('Unjuran ini bukan nasihat kewangan atau jaminan prestasi. Nilai pelaburan boleh naik atau turun.',36,739,10,muted);
 t('Laporan mengandungi maklumat kewangan peribadi. Semak penerima sebelum berkongsi.',36,756,10,muted);
 pages.push(end('https://wa.me/601112118547'));
 return {pages,filename:'AbdulMuiz-Persaraan-'+date.split('/').reverse().join('-')+'.pdf'};
}
