import {semakTelefon,semakEmel} from './lead-semak.js';
import {captureCampaign,leadPage} from './lead-attribution.js';

export const TOPICS=Object.freeze({grow:'GROW',secure:'SECURE',protect:'PROTECT',retirement:'RETIREMENT',kwsp:'KWSP i-Invest',vip:'VIP',recruitment:'RECRUITMENT',other:'UMUM'});
const labels=Object.freeze({grow:'Pelaburan unit amanah / Private Mandate',secure:'i-Lindung KWSP',protect:'Takaful (AIA Public Takaful)',retirement:'Persediaan persaraan',kwsp:'Pelaburan KWSP i-Invest',vip:'Portfolio Review VIP',recruitment:'Sertai pasukan',other:'Lain-lain'});
const areas=new Set(['Pulau Pinang','Perak','Kedah','Perlis','Kuala Lumpur','Putrajaya','Selangor','Lain-lain']);
export function topicForPath(path){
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
  const sumber=(appointment?'Temu Janji':'Pertanyaan')+' · '+TOPICS[topic]+(state?' · '+state:'');
  return {payload:{nama,telefon:tel.nombor,emel,setuju:true,sumber,halaman:leadPage(path,campaign),laman_web:'',masa:elapsed},topic,appointment,state,message:String(input.mesej||'').trim().slice(0,500)};
}
export function whatsappLink(number,lead){
  if(!/^\d{8,15}$/.test(number))return '';
  const p=lead.payload;
  const t='(abdulmuiz.my) Assalamualaikum Muiz, saya '+p.nama+' ('+p.telefon+'). '+(lead.appointment?'Saya ingin memohon sesi perbincangan 45 minit. ':'Saya ingin bertanya. ')+'Topik: '+labels[lead.topic]+(lead.state?' · '+lead.state:'')+(lead.message?' · '+lead.message:'');
  return 'https://wa.me/'+number+'?text='+encodeURIComponent(t)+'#'+encodeURIComponent((lead.appointment?'Temu Janji':'Borang')+' · '+TOPICS[lead.topic]);
}
export async function submitLead(api,payload,fetcher=fetch){
  if(!api)return {status:'unavailable'};
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),7000);
  try{
    const res=await fetcher(api,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>null);
    if(res.status===400)return {status:'invalid',error:data?.ralat||'Sila semak maklumat anda.'};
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
      if(lead.error){msg.textContent=lead.error;f.elements[lead.field]?.focus();return}
      busy=true;button.disabled=true;const controls=[...f.querySelectorAll('input,select,textarea')].filter(el=>!el.disabled);controls.forEach(el=>el.disabled=true);msg.textContent='Menghantar permintaan…';
      const result=await submitLead(api,lead.payload);
      if(result.status==='invalid'){msg.textContent=result.error;}
      else{
        if(result.status==='created'){
          window.AMTracking?.contactLead();
          msg.textContent='Terima kasih! Permintaan anda telah direkodkan. Anda boleh teruskan ke WhatsApp untuk perbincangan.';
        }else if(result.status==='unconfirmed'){
          msg.textContent='Permintaan diterima, tetapi rekod baharu tidak dapat disahkan (mungkin sudah dihantar). Sila gunakan WhatsApp untuk susulan.';
        }else{
          msg.textContent='Simpanan belum dapat disahkan. Anda masih boleh WhatsApp saya terus.';
        }
        const url=whatsappLink(f.dataset.wa,lead);
        if(url){waUrl=url;link.hidden=false;link.style.display="";}
      }
      controls.forEach(el=>el.disabled=false);busy=false;button.disabled=false;
    });
  }
}
