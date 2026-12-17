// Only Tally's own contact form is embedded. No calculator values in the URL.
const dialog=document.getElementById('am-lead');
let save;
const host=dialog.querySelector('#am-host');
const retry=dialog.querySelector('#am-retry');
const done=dialog.querySelector('#am-done');
const request=dialog.querySelector('#am-lead-request');
const title=dialog.querySelector('#am-title');
const delay=dialog.querySelector('#am-delay');
const origin='https://tally.so',formId='Eq1KYX';
let frame,report,completed,timer;

function clearForm(){
  clearTimeout(timer);
  host.replaceChildren();
  frame=null;
  retry.removeAttribute('href');
}
for(const button of document.querySelectorAll('#rp-save,#iv-save,#kw-save,#pc-save'))button.addEventListener('click',event=>{
  save=button;
  const subject=save.id==='pc-save'?'perlindungan':save.id==='kw-save'?'KWSP':save.id==='iv-save'?'pelaburan':'persaraan';
  dialog.querySelector('.am-tag').textContent='LAPORAN '+subject.toUpperCase()+' · PERCUMA';
  if(!save.hasAttribute('href')||completed===save.href)return;
  event.preventDefault();
  clearForm();
  report=save.href;
  done.hidden=delay.hidden=true;
  title.hidden=request.hidden=false;
  frame=document.createElement('iframe');
  frame.title='Permintaan laporan '+subject;
  frame.referrerPolicy='no-referrer';
  frame.src=origin+'/embed/'+formId+'?hideTitle=1&transparentBackground=1&alignLeft=1&dynamicHeight=1';
  timer=setTimeout(()=>{delay.hidden=false},15000);
  dialog.showModal();
  dialog.scrollTop=0;
  host.append(frame);
});
window.addEventListener('message',event=>{
  if(!frame||!dialog.open||event.origin!==origin||event.source!==frame.contentWindow)return;
  let data=event.data;
  if(typeof data==='string'){try{data=JSON.parse(data)}catch{return}}
  if(!data||data.payload?.formId&&data.payload.formId!==formId)return;
  const height=Number(data.payload?.height);
  if(data.event==='Tally.FormLoaded'||data.event==='Tally.FormPageView'||data.event==='Tally.FormHeightChanged'){
    clearTimeout(timer);delay.hidden=true;
    if(height>250&&height<3000)frame.style.height=Math.ceil(height)+'px';
  }
  if(((save.id==='iv-save'||save.id==='kw-save'||save.id==='pc-save')&&data.payload?.formId!==formId)||data.event!=='Tally.FormSubmitted'||report!==save.href||completed===report)return;
  completed=report;
  if(save.id==='pc-save')save.dispatchEvent(new CustomEvent('pc-lead-complete',{detail:{href:report}}));
  clearForm();
  retry.href=report;
  retry.download=save.download;
  title.hidden=request.hidden=true;
  done.hidden=false;
  dialog.scrollTop=0;
  done.querySelector('h2').focus();
  retry.click();
});
dialog.querySelector('.am-exit').onclick=()=>dialog.close();
dialog.addEventListener('close',clearForm);
for(const button of document.querySelectorAll("#rp-save,#iv-save,#kw-save,#pc-save"))new MutationObserver(()=>{if(dialog.open&&report!==save.href)dialog.close()}).observe(button,{attributes:true,attributeFilter:['href']});
