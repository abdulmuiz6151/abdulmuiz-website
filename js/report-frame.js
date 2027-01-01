// Bingkai dan halaman penutup standard untuk SEMUA laporan PDF kalkulator.
// Ubah di sini sahaja supaya setiap laporan kekal seragam (diminta Mu'iz, 18 Dis 2026).
import {sheet} from './report.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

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
const navy='#062244',blue='#095196',gold='#ffce50',muted='#405873',white='#ffffff';
const whatsapp=(EN?'https://wa.me/601112118547?text=%28abdulmuiz.my%20EN%29%20Hi%20Mu%27iz%2C%20I%20have%20read%20the%20PDF%20report%20from%20the%20abdulmuiz.my%20calculator%20and%20would%20like%20to%20discuss%20it.':'https://wa.me/601112118547?text=%28abdulmuiz.my%29%20Assalamualaikum%20Mu%27iz%2C%20saya%20sudah%20baca%20laporan%20PDF%20dari%20kalkulator%20abdulmuiz.my%20dan%20ingin%20berbincang.');
// Teks sama seperti pop-up hak cipta (js/penafian-popup.js).
const copyright=()=>'\u00a9 '+new Date().getFullYear()+(EN?' Abdul Mu’iz Abu Bakar · abdulmuiz.my. All rights reserved. This calculator and report format are a proprietary tool owned by Abdul Mu\'iz Abu Bakar, provided for the convenience of clients and prospective clients. No part of it may be copied, republished or used without written permission from Abdul Mu\'iz Abu Bakar.':' Abdul Mu\u2019iz Abu Bakar \u00b7 abdulmuiz.my. Hak cipta terpelihara. Kalkulator dan format laporan ini ialah alat proprietari milik Abdul Mu\'iz Abu Bakar, disediakan untuk memudahkan klien dan bakal klien. Mana-mana bahagiannya tidak boleh disalin, diterbitkan semula atau digunakan tanpa kebenaran bertulis daripada Abdul Mu\'iz Abu Bakar.');

export async function loadPhoto(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
export async function frameAssets(){
  const [logo,owner,sig]=await Promise.all(['/assets/v2/am.webp','/assets/photos/muiz-hero-cutout.webp','/assets/brand/tandatangan-putih.webp'].map(loadPhoto));
  return {logo,owner,sig};
}
export function reportDates(now=new Date()){
  const iso=now.toLocaleDateString('en-CA',{timeZone:'Asia/Kuala_Lumpur'});
  return {iso,display:iso.split('-').reverse().join('/')};
}
// Kepala dan kaki halaman yang sama untuk semua laporan.
export function framePage({logo,code,label,date,number,total}){
  const page=sheet(),{c,text:t,box:b}=page;
  b(0,0,595,70,navy);b(0,70,595,3,gold);
  c.drawImage(logo,34,13,54,43);
  t('abdulmuiz.my',99,34,17,white,true);t('YOUR FINANCIAL KNOWLEDGE HUB',99,48,8,gold,true);
  t(code+'    /    '+label,558,39,10,white,true,260,true);
  b(36,790,523,1,'#bdcedd');t((EN?'CONFIDENTIAL     /     ':'SULIT     /     ')+date,36,812,9,muted,true);
  t('abdulmuiz.my',270,812,9,blue,true);
  t(String(number).padStart(2,'0')+'   /   '+String(total).padStart(2,'0'),558,812,10,navy,true,80,true);
  return page;
}
function wrap(c,text,size,width){
  c.font=size+'px Arial,sans-serif';
  const rows=[];let row='';
  for(const word of text.trim().split(/\s+/)){
    if(row&&c.measureText(row+' '+word).width>width){rows.push(row);row=''}
    row+=(row?' ':'')+word;
  }
  if(row)rows.push(row);
  return rows;
}
// Langkah seterusnya, gambar + tandatangan, kod QR WhatsApp, penafian dan hak cipta.
export function finishClosing(page,{owner,sig,tasks,pitch,notice}){
  const {c,text:t,box:b}=page;
  tasks.forEach(([title,detail],i)=>{
    const h=170+i*56;
    t('0'+(i+1),36,h,18,blue,true);t(title,77,h,14,navy,true);
    wrap(c,detail,11,477).forEach((row,n)=>t(row,77,h+18+n*14,11,muted,false,477));
  });
  const top=332,qrTop=top+180;
  b(36,top,523,180,navy);c.drawImage(owner,414,top+5,115,175);
  t((EN?'SHARING SESSION   /   45 MINUTES':'SESI PERKONGSIAN   /   45 MINIT'),55,top+33,10,gold,true);
  t((EN?'Discuss with Muiz':'Bincang bersama Muiz'),55,top+69,24,white,true);
  pitch.forEach((row,i)=>t(row,55,top+97+i*18,12,white,false,350));
  c.drawImage(sig,42,top+130,123,44);
  t('/    011-1211 8547',172,top+152,13,gold,true);
  b(36,qrTop,523,113,'#fff1c6');b(48,qrTop+7,99,99,white);
  qr.forEach((row,i)=>[...row].forEach((v,j)=>{if(v==='1')b(60+j*3,qrTop+19+i*3,3,3,navy)}));
  t((EN?'Book a session on WhatsApp':'Tempah sesi melalui WhatsApp'),164,qrTop+44,17,navy,true);
  t((EN?'Scan the QR code or tap here to open the chat.':'Imbas kod QR atau tekan di sini untuk membuka perbualan.'),164,qrTop+67,11,navy);
  t((EN?'Your report is not sent automatically.':'Laporan anda tidak dihantar secara automatik.'),164,qrTop+86,10,muted);
  let y=qrTop+129;
  for(const [title,body] of [[(EN?'DISCLAIMER':'PENAFIAN'),notice.trim().replace(/^(Penafian|Disclaimer):\s*/,'')],[(EN?'COPYRIGHT':'HAK CIPTA'),copyright()]]){
    t(title,36,y,9,navy,true);y+=11;
    for(const row of wrap(c,body,9,523)){t(row,36,y,9,muted,false,523);y+=11}
    y+=5;
  }
  t((EN?'Confidential information. Check the recipient before sharing the report.':'Maklumat sulit. Semak penerima sebelum berkongsi laporan.'),36,Math.max(y+2,780),9,navy,true);
  return page.finish(whatsapp,[top,qrTop+113]);
}
// Lukis dua kali: kiraan halaman dahulu, kemudian laporan sebenar dengan "03 / 10".
export async function renderPages(draw){
  return draw(await draw(0).then(pages=>pages.length));
}
