import {semakTelefon,semakEmel} from './lead-semak.js';
import {captureCampaign,leadPage} from './lead-attribution.js';

export const TOPICS=Object.freeze({grow:'GROW',secure:'SECURE',protect:'PROTECT',retirement:'RETIREMENT',kwsp:'KWSP i-Invest',vip:'VIP',recruitment:'RECRUITMENT',other:'UMUM'});
const labels=Object.freeze({grow:'Pelaburan unit amanah / Private Mandate',secure:'i-Lindung KWSP',protect:'Takaful (AIA Public Takaful)',retirement:'Persediaan persaraan',kwsp:'Pelaburan KWSP i-Invest',vip:'Portfolio Review VIP',recruitment:'Sertai pasukan',other:'Lain-lain'});
// English site (/en/): same form, messages shown in English. Data sent stays the same.
const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
const EN_TX={
 'Sila masukkan nama anda.':'Please enter your name.',
 'Alamat e-mel terlalu panjang.':'Email address is too long.',
 'Sila tandakan persetujuan Notis Privasi.':'Please tick your consent to the Privacy Notice.',
 'Sila pilih topik pertanyaan.':'Please choose a topic.',
 'Sila semak maklumat anda.':'Please check your details.',
 'Sila masukkan nombor telefon bimbit Malaysia yang sah, cth. 012-345 6789 atau 011-1234 5678.':'Please enter a valid Malaysian mobile number, e.g. 012-345 6789 or 011-1234 5678.',
 'Sila masukkan nombor telefon yang sah.':'Please enter a valid phone number.',
 'Nombor ini kelihatan tidak sah. Sila masukkan nombor WhatsApp sebenar anda.':'This number does not look valid. Please enter your real WhatsApp number.',
 'Alamat e-mel tidak sah.':'Invalid email address.',
 'Sila gunakan e-mel sebenar anda, atau biarkan kosong.':'Please use your real email, or leave it blank.',
 'Alamat Gmail ini tidak wujud (minimum 6 aksara sebelum @gmail.com).':'This Gmail address does not exist (at least 6 characters before @gmail.com).',
 'Menghantar permintaan…':'Sending your request…',
 'Terima kasih! Permintaan anda telah direkodkan. Anda boleh teruskan ke WhatsApp untuk perbincangan.':'Thank you! Your request has been recorded. You can continue to WhatsApp to chat.',
 'Permintaan diterima, tetapi rekod baharu tidak dapat disahkan (mungkin sudah dihantar). Sila gunakan WhatsApp untuk susulan.':'Request received, but a new record could not be confirmed (it may already have been sent). Please use WhatsApp to follow up.',
 'Simpanan belum dapat disahkan. Anda masih boleh WhatsApp saya terus.':'Your request could not be confirmed yet. You can still WhatsApp me directly.'
};
const tx=s=>{if(!EN||!s)return s;if(EN_TX[s])return EN_TX[s];const m=/^Adakah anda maksudkan @(\S+)\?/.exec(s);return m?'Did you mean @'+m[1]+'? Please check your email.':s};
const labelsEn=Object.freeze({grow:'Unit trust investment / Private Mandate',secure:'i-Lindung KWSP',protect:'Takaful (AIA Public Takaful)',retirement:'Retirement planning',kwsp:'EPF i-Invest investment',vip:'VIP Portfolio Review',recruitment:'Join the team',other:'Other'});
const areas=new Set(['Pulau Pinang','Perak','Kedah','Perlis','Kuala Lumpur','Putrajaya','Selangor','Lain-lain']);
export function topicForPath(path){
  path=path.replace(/^\/en\/services\//,'/perkhidmatan/').replace(/^\/en\/join\//,'/sertai/');
  if(path.startsWith('/perkhidmatan/grow')||path.startsWith('/kalkulator/pertumbuhan-pelaburan'))return 'grow';
  if(path.startsWith('/perkhidmatan/secure'))return 'secure';
  if(path.startsWith('/perkhidmatan/protect')||path.startsWith('/kalkulator/perlindungan-kewangan'))return 'protect';
  if(path.startsWith('/kalkulator/persaraan'))return 'retirement';
  if(path.startsWith('/kalkulator/pelaburan-kwsp'))return 'kwsp';
  if(path.startsWith('/vip/'))return 'vip';
  if(path.startsWith('/sertai/'))return 'recruitment';
  return '';
}
export function buildLead(input,path,campaign,elapsed){
  if(input.botcheck)return {spam:true};
  const nama=String(input.nama||'').trim().replace(/\s+/g,' ');
  const tel=semakTelefon('60',input.telefon);
  const emel=String(input.emel||'').trim();
  if(nama.length<2||nama.length>60||!/\p{L}{2}/u.test(nama))return {error:'Sila masukkan nama anda.',field:'nama'};
  if(tel.ralat)return {error:tel.ralat,field:'telefon'};
  if(emel&&(emel.length>120||semakEmel(emel)))return {error:semakEmel(emel)||'Alamat e-mel terlalu panjang.',field:'emel'};
  if(input.pdpa!==true)return {error:'Sila tandakan persetujuan Notis Privasi.',field:'pdpa'};
  if(!Object.hasOwn(TOPICS,input.topik))return {error:'Sila pilih topik pertanyaan.',field:'topik'};
  const topic=input.topik;
  const appointment=input.tujuan==='appointment';
  const state=areas.has(input.negeri)?input.negeri:'';
  const sumber=(appointment?'Temu Janji':'Pertanyaan')+' · '+TOPICS[topic]+(state?' · '+state:'')+(EN?' · EN':'');
  return {payload:{nama,telefon:tel.nombor,emel,setuju:true,sumber,halaman:leadPage(path,campaign),laman_web:'',masa:elapsed},topic,appointment,state,message:String(input.mesej||'').trim().slice(0,500)};
}
export function whatsappLink(number,lead){
  if(!/^\d{8,15}$/.test(number))return '';
  const p=lead.payload;
  const t=EN?'(abdulmuiz.my EN) Hi Mu\'iz, I am '+p.nama+' ('+p.telefon+'). '+(lead.appointment?'I would like to book a 45-minute discussion session. ':'I have a question. ')+'Topic: '+labelsEn[lead.topic]+(lead.state?' · '+lead.state:'')+(lead.message?' · '+lead.message:''):'(abdulmuiz.my) Assalamualaikum Muiz, saya '+p.nama+' ('+p.telefon+'). '+(lead.appointment?'Saya ingin memohon sesi perbincangan 45 minit. ':'Saya ingin bertanya. ')+'Topik: '+labels[lead.topic]+(lead.state?' · '+lead.state:'')+(lead.message?' · '+lead.message:'');
  return 'https://wa.me/'+number+'?text='+encodeURIComponent(t)+'#'+encodeURIComponent((lead.appointment?'Temu Janji':'Borang')+' · '+TOPICS[lead.topic]);
}
export async function submitLead(api,payload,fetcher=fetch){
  if(!api)return {status:'unavailable'};
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),7000);
  try{
    const res=await fetcher(api,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>null);
    if(res.status===400)return {status:'invalid',error:data?.ralat||'Sila semak maklumat anda.'};
    if(res.ok)globalThis.amData?.simpan(data?.padam);
    if(res.ok&&data?.created===true)return {status:'created'};
    if(res.ok&&data?.ok===true)return {status:'unconfirmed'};
    return {status:'unavailable'};
  }catch{return {status:'unavailable'}}finally{clearTimeout(timer)}
}
if(typeof document!=='undefined'){
  const f=document.getElementById('leadForm');
  const campaign=captureCampaign();
  if(f){
    const msg=document.getElementById('formMsg'), link=document.getElementById('leadWhatsapp');
    const button=f.querySelector('[type="submit"]');
    const api=document.querySelector('meta[name="am-lead-api"]')?.content;
    const pre=topicForPath(location.pathname);
    if(pre)f.elements.topik.value=pre;
    let opened=Date.now(),busy=false,waUrl="";
    const hideWhatsApp=()=>{waUrl="";link.hidden=true;link.style.display="none"};
    link.addEventListener("click",()=>{if(waUrl){window.AMTracking?.whatsapp(waUrl);location.assign(waUrl.split("#")[0]);}});
    const details=f.closest('details');
    details?.addEventListener('toggle',()=>{if(details.open)opened=Date.now()});
    document.querySelectorAll('[data-lead-intent="appointment"]').forEach(a=>a.addEventListener('click',()=>{if(details)details.open=true;f.elements.tujuan.value='appointment';opened=Date.now()}));
    // Avoid exposing contact details in browser storage or analytics. Nothing submitted without consent.
    f.addEventListener('input',()=>{if(!busy)hideWhatsApp()});
    f.addEventListener('submit',async e=>{
      e.preventDefault();if(busy)return;
      hideWhatsApp();msg.textContent='';
      const values=Object.fromEntries(new FormData(f));values.pdpa=f.elements.pdpa.checked;
      const lead=buildLead(values,location.pathname,campaign,Date.now()-opened);
      if(lead.spam)return;
      if(lead.error){msg.textContent=tx(lead.error);f.elements[lead.field]?.focus();return}
      busy=true;button.disabled=true;const controls=[...f.querySelectorAll('input,select,textarea')].filter(el=>!el.disabled);controls.forEach(el=>el.disabled=true);msg.textContent=tx('Menghantar permintaan…');
      const result=await submitLead(api,lead.payload);
      if(result.status==='invalid'){msg.textContent=tx(result.error);}
      else{
        if(result.status==='created'){
          window.AMTracking?.contactLead();
          msg.textContent=tx('Terima kasih! Permintaan anda telah direkodkan. Anda boleh teruskan ke WhatsApp untuk perbincangan.');
        }else if(result.status==='unconfirmed'){
          msg.textContent=tx('Permintaan diterima, tetapi rekod baharu tidak dapat disahkan (mungkin sudah dihantar). Sila gunakan WhatsApp untuk susulan.');
        }else{
          msg.textContent=tx('Simpanan belum dapat disahkan. Anda masih boleh WhatsApp saya terus.');
        }
        const url=whatsappLink(f.dataset.wa,lead);
        if(url){waUrl=url;link.hidden=false;link.style.display="";}
      }
      controls.forEach(el=>el.disabled=false);busy=false;button.disabled=false;
    });
  }
}
