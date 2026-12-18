// Semakan asas supaya nombor/e-mel rawak lebih sukar diisi. Logik yang sama ada dalam
// cloudflare/komen/src (pelayan). Ini bukan pengesahan 100%: hanya OTP boleh buktikan nombor milik pengisi.
const JUNK=/^(\d)\1+$/;
function bersiriTurut(d){let n=0,t=0;for(let i=1;i<d.length;i++){const x=d.charCodeAt(i)-d.charCodeAt(i-1);if(x===1)n++;if(x===-1)t++}return n>=d.length-2||t>=d.length-2}
export function semakTelefon(kodNegara,input){
  let d=String(input||'').replace(/\D/g,'');
  if(d.startsWith(kodNegara)&&d.length>kodNegara.length+6)d=d.slice(kodNegara.length);
  d=d.replace(/^0+/,'');
  if(kodNegara==='60'){
    // Telefon bimbit Malaysia: 01X-XXX XXXX (10 digit) atau 011-XXXX XXXX (11 digit).
    const ok=/^1[0-9]\d{7,8}$/.test(d)&&(d[1]!=='1'||d.length===10);
    if(!ok)return {ralat:'Sila masukkan nombor telefon bimbit Malaysia yang sah, cth. 012-345 6789 atau 011-1234 5678.'};
  }else if(d.length<6||d.length>14)return {ralat:'Sila masukkan nombor telefon yang sah.'};
  const akhir=d.slice(-7);
  if(JUNK.test(akhir)||bersiriTurut(akhir))return {ralat:'Nombor ini kelihatan tidak sah. Sila masukkan nombor WhatsApp sebenar anda.'};
  return {nombor:kodNegara+d};
}
const PALSU=new Set(['example.com','example.org','example.net','test.com','test.my','email.com','mail.test','abc.com','xxx.com','x.com','a.com','mailinator.com','yopmail.com','guerrillamail.com','10minutemail.com','tempmail.com','temp-mail.org','sharklasers.com','trashmail.com','getnada.com','dispostable.com']);
const TAIP={'gmial.com':'gmail.com','gmai.com':'gmail.com','gamil.com':'gmail.com','gmail.co':'gmail.com','gmail.con':'gmail.com','gmail.my':'gmail.com','gmal.com':'gmail.com','yaho.com':'yahoo.com','yahoo.co':'yahoo.com','hotmail.co':'hotmail.com','hotmial.com':'hotmail.com','outlook.co':'outlook.com'};
const AKAUN_PALSU=/^(test|testing|abc|abcd|asdf|qwerty|xxx+|x+|a+|aaa+|no|none|tiada|nama|email|emel|admin|user|sample|contoh|123+|1234+)$/;
export function semakEmel(e){
  e=String(e||'').trim().toLowerCase();
  const m=e.match(/^([^\s@]+)@([^\s@]+\.[a-z]{2,})$/);
  if(!m)return 'Alamat e-mel tidak sah.';
  let [,akaun,domain]=m;
  if(TAIP[domain])return 'Adakah anda maksudkan @'+TAIP[domain]+'? Sila semak e-mel anda.';
  if(PALSU.has(domain))return 'Sila gunakan e-mel sebenar anda, atau biarkan kosong.';
  const asas=akaun.split('+')[0].replace(/\./g,'');
  if(AKAUN_PALSU.test(asas))return 'Sila gunakan e-mel sebenar anda, atau biarkan kosong.';
  // Gmail: nama pengguna mesti sekurang-kurangnya 6 aksara.
  if((domain==='gmail.com'||domain==='googlemail.com')&&(asas.length<6||asas.length>30))return 'Alamat Gmail ini tidak wujud (minimum 6 aksara sebelum @gmail.com).';
  return '';
}
