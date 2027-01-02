// Borang permintaan laporan PDF (ganti Tally, 18 Dis 2026).
// Laporan boleh dijana dan dilihat dengan nama sahaja. Borang ini muncul apabila pengguna
// menekan Muat turun, Cetak atau Kongsi. Hanya nama, nombor dan e-mel dihantar ke
// pangkalan data leads (Cloudflare D1); angka kalkulator tidak dihantar.
import {semakTelefon,semakEmel} from './lead-semak.js';
import {captureCampaign,leadPage} from './lead-attribution.js';
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';

const dialog=document.getElementById('am-lead');
const $=id=>document.getElementById(id);
const api=document.querySelector('meta[name="am-lead-api"]')?.content;
const KOD='AC247 AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AR54 AS1 AT43 AU61 AW297 AX358 AZ994 BA387 BB1 BD880 BE32 BF226 BG359 BH973 BI257 BJ229 BL590 BM1 BN673 BO591 BQ599 BR55 BS1 BT975 BW267 BY375 BZ501 CA1 CC61 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GG44 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502 GU1 GW245 GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1 JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 LA856 LB961 LC1 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MP1 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PR1 PS970 PT351 PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TA290 TC1 TD235 TG228 TH66 TJ992 TK690 TL670 TM993 TN216 TO676 TR90 TT1 TV688 TW886 TZ255 UA380 UG256 US1 UY598 UZ998 VA39 VC1 VE58 VG1 VI1 VN84 VU678 WF681 WS685 XK383 YE967 YT262 ZA27 ZM260 ZW263';
const negara=(()=>{
  let ms,en;try{ms=new Intl.DisplayNames(['ms'],{type:'region'});en=new Intl.DisplayNames(['en'],{type:'region'})}catch{}
  const senarai=KOD.split(' ').map(x=>{const r=x.slice(0,2),k=x.slice(2);const a=ms?.of(r)||r,b=en?.of(r)||r;return {r,k,nama:a,en:b.toLowerCase(),cari:(a+' '+b+' '+r+' '+k).toLowerCase()}});
  senarai.sort((x,y)=>x.nama.localeCompare(y.nama,'ms'));
  // Negara jiran di atas.
  const atas=['MY','SG','BN','ID','TH'].map(r=>senarai.find(n=>n.r===r)).filter(Boolean);
  return [...atas,...senarai.filter(n=>!atas.includes(n))];
})();
const bendera=r=>String.fromCodePoint(...[...r].map(c=>127397+c.charCodeAt(0)));
const SUMBER={rp:'PDF Kalkulator Persaraan',iv:'PDF Kalkulator Pelaburan',kw:'PDF Kalkulator KWSP',pc:'PDF Kalkulator Perlindungan'};
const SUBJEK=EN?{rp:'retirement',iv:'investment',kw:'EPF',pc:'protection'}:{rp:'persaraan',iv:'pelaburan',kw:'KWSP',pc:'perlindungan'};
const TINDAKAN={save:[(EN?'download':'memuat turun'),(EN?'Download free PDF →':'Muat turun PDF percuma →'),(EN?'Your PDF download has started. If the file does not appear, use the button below.':'Muat turun PDF anda telah dimulakan. Jika fail tidak muncul, gunakan butang di bawah.'),(EN?'Download again ↓':'Muat turun semula ↓')],
  print:[(EN?'print':'mencetak'),(EN?'Print report →':'Cetak laporan →'),(EN?'The print window has opened. If not, press the button below.':'Tetingkap cetak telah dibuka. Jika tiada, tekan butang di bawah.'),(EN?'Print again':'Cetak semula')],
  share:[(EN?'share':'berkongsi'),(EN?'Continue →':'Teruskan →'),(EN?'Press the button below to share your PDF.':'Tekan butang di bawah untuk berkongsi PDF anda.'),(EN?'Share PDF':'Kongsi PDF')]};
const form=$('am-form'),err=$('am-err'),cc=$('am-cc'),box=$('am-ccbox'),q=$('am-ccq'),list=$('am-cclist');
let kod=negara[0],pre,action,btn,dibuka=0,submitting=false;
const unlocked=new Set();

// ---------- Pilih kod negara (boleh taip untuk cari, cth. "mal") ----------
function pilihKod(n){kod=n;cc.textContent=bendera(n.r)+' +'+n.k;cc.setAttribute('aria-label',(EN?'Country code: ':'Kod negara: ')+n.nama+' +'+n.k);$('am-tel').placeholder=n.r==='MY'?'012-345 6789':(EN?'Phone number':'Nombor telefon')}
function lukis(){
  const t=q.value.trim().toLowerCase().replace(/^\+/,'');
  const mula=n=>n.nama.toLowerCase().startsWith(t)||n.en.startsWith(t)||n.k.startsWith(t);
  const ada=t?[...negara.filter(mula),...negara.filter(n=>!mula(n)&&n.cari.includes(t))]:negara;
  list.replaceChildren(...ada.map((n,i)=>{const li=document.createElement('li');li.role='option';li.dataset.r=n.r;li.setAttribute('aria-selected',i===0);
    li.textContent=bendera(n.r)+' '+n.nama;const s=document.createElement('span');s.textContent='+'+n.k;li.append(s);return li}));
}
function buka(v){box.hidden=!v;cc.setAttribute('aria-expanded',v);if(v){q.value='';lukis();q.focus()}}
cc.addEventListener('click',()=>buka(box.hidden));
cc.addEventListener('keydown',e=>{if(e.key.length===1&&/\p{L}/u.test(e.key)){buka(true);q.value=e.key;lukis();e.preventDefault()}});
q.addEventListener('input',lukis);
q.addEventListener('keydown',e=>{
  const items=[...list.children],i=items.findIndex(li=>li.getAttribute('aria-selected')==='true');
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowDown'?1:-1)));items.forEach((li,k)=>li.setAttribute('aria-selected',k===j));items[j]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'){e.preventDefault();if(items[Math.max(i,0)]){pilihKod(negara.find(n=>n.r===items[Math.max(i,0)].dataset.r));buka(false);$('am-tel').focus()}}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();buka(false);cc.focus()}
});
list.addEventListener('click',e=>{const li=e.target.closest('li');if(li){pilihKod(negara.find(n=>n.r===li.dataset.r));buka(false);$('am-tel').focus()}});
pilihKod(negara[0]);

// ---------- Buka borang apabila Muat turun / Cetak / Kongsi ditekan ----------
function bukaBorang(p,a,b){
  if(submitting)return;
  pre=p;action=a;btn=b;
  const [kata,label]=TINDAKAN[a];
  dialog.querySelector('.am-tag').textContent=(EN?'REPORT ':'LAPORAN ')+SUBJEK[p].toUpperCase()+(EN?' · FREE':' · PERCUMA');
  $('am-act').textContent=kata;$('am-submit').textContent=label;
  err.textContent='';$('am-submit').disabled=false;buka(false);
  $('am-done').hidden=true;$('am-title').hidden=$('am-lead-request').hidden=false;
  let s={};try{s=JSON.parse(localStorage.getItem('am_lead')||'{}')}catch{}
  $('am-nama').value=document.getElementById(p+'-person')?.value.trim()||s.nama||'';
  if(s.kod){const n=negara.find(n=>n.r===s.kod);if(n)pilihKod(n)}
  if(s.telefon&&!$('am-tel').value)$('am-tel').value=s.telefon;
  if(s.emel&&!$('am-emel').value)$('am-emel').value=s.emel;
  dibuka=Date.now();
  dialog.showModal();dialog.scrollTop=0;
  window.AMTracking?.calc('lead_form_open',document.getElementById(p+'-save')?.dataset.analyticsCalculator,a);
  ($('am-nama').value?$('am-tel').value?$('am-setuju'):$('am-tel'):$('am-nama')).focus();
}
for(const p of ['rp','iv','kw','pc'])for(const a of ['save','print','share']){
  const b=document.getElementById(p+'-'+a);if(!b)continue;
  // Fasa tangkap: berjalan sebelum pengendali cetak/kongsi dalam report.js.
  b.addEventListener('click',e=>{
    const href=document.getElementById(p+'-save')?.getAttribute('href');
    if(!href||unlocked.has(href))return;
    e.preventDefault();e.stopImmediatePropagation();
    bukaBorang(p,a,b);
  },true);
}

form.addEventListener('submit',async e=>{
  e.preventDefault();if(submitting)return;err.textContent='';
  const nama=$('am-nama').value.trim().replace(/\s+/g,' ');
  const tel=semakTelefon(kod.k,$('am-tel').value);
  const emel=$('am-emel').value.trim();
  const salahEmel=emel?semakEmel(emel):'';
  let salah='',fokus;
  if(nama.length<2||!/\p{L}{2}/u.test(nama)){salah=(EN?'Please enter your full name.':'Sila tulis nama penuh anda.');fokus='am-nama'}
  else if(tel.ralat){salah=tel.ralat;fokus='am-tel'}
  else if(salahEmel){salah=salahEmel;fokus='am-emel'}
  else if(!$('am-setuju').checked){salah=(EN?'Please tick your consent to the Privacy Notice to receive the report.':'Sila tandakan persetujuan Notis Privasi untuk menerima laporan.');fokus='am-setuju'}
  if(salah){err.textContent=salah;$(fokus).focus();return}
  submitting=true;
  const reportSave=document.getElementById(pre+'-save');
  const reportId=reportSave?.dataset.analyticsCalculator, reportHref=reportSave?.getAttribute('href');
  const reportAction=action;
  $('am-submit').disabled=true;$('am-submit').textContent=(EN?'One moment…':'Sebentar…');
  try{localStorage.setItem('am_lead',JSON.stringify({nama,kod:kod.r,telefon:$('am-tel').value.trim(),emel}))}catch{}
  if(api){
    try{
      const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6000);
      const r=await fetch(api,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json'},body:JSON.stringify({nama,telefon:tel.nombor,emel,setuju:true,sumber:SUMBER[pre]+(EN?' · EN':''),halaman:leadPage(location.pathname,captureCampaign()),laman_web:$('am-web').value,masa:Date.now()-dibuka})});
      clearTimeout(t);
      if(r.status===400){submitting=false;const d=await r.json().catch(()=>({}));err.textContent=d.ralat||(EN?'Invalid details. Please check again.':'Maklumat tidak sah. Sila semak semula.');$('am-submit').disabled=false;$('am-submit').textContent=TINDAKAN[action][1];return}
      // The Worker returns created:true only after a new D1 row exists.
      const response=await r.json().catch(()=>null);
      if(r.ok)window.amData?.simpan(response?.padam);
      if(r.ok&&response?.created===true)window.AMTracking?.calc('lead_borang',reportId,reportAction);
    }catch{/* Rangkaian gagal: jangan halang pelanggan daripada laporan. */}
  }
  submitting=false;
  // Do not accidentally unlock a different report if the calculator changed during the request.
  if(!reportHref||reportSave.getAttribute('href')!==reportHref){dialog.close();return}
  selesai();
});

function selesai(){
  const save=document.getElementById(pre+'-save'),href=save.getAttribute('href');
  unlocked.add(href);
  const [,,pesan,ulang]=TINDAKAN[action];
  const retry=$('am-retry');
  $('am-done-msg').textContent=pesan;retry.textContent=ulang;
  if(action==='save'){retry.href=href;retry.download=save.download}else retry.removeAttribute('href');
  retry.onclick=action==='save'?()=>window.AMTracking?.calc('laporan_pdf_muat_turun',save.dataset.analyticsCalculator,'save'):ev=>{ev.preventDefault();const b=btn;dialog.close();b.click()};
  $('am-title').hidden=$('am-lead-request').hidden=true;$('am-done').hidden=false;
  dialog.scrollTop=0;$('am-done').querySelector('h2').focus();
  if(action==='save')save.click();
  // Cetak terus selepas borang ditutup; kongsi perlu tekanan baharu (syarat pelayar).
  if(action==='print'){const b=btn;dialog.close();b.click()}
}
dialog.querySelector('.am-exit').onclick=()=>dialog.close();

