const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
// Shared A4 renderer. Artwork is JPEG, body text uses standard PDF fonts.
export function sheet(){
  const canvas=document.createElement('canvas');
  canvas.width=1785;canvas.height=2526;
  const c=canvas.getContext('2d'),lines=[];
  c.scale(3,3);
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const text=(v,x,y,size,color,bold=false,width=510,right=false,art=false)=>{
    v=String(v);
    c.font=(bold?'bold ':'')+size+'px Arial,sans-serif';
    const scale=Math.min(1,width/Math.max(1,c.measureText(v).width));
    c.textAlign=right?'right':'left';c.fillStyle=color;
    if(art||scale<1||/[^ -~]/.test(v)){c.fillText(v,x,y,width);return}
    const left=right?x-c.measureText(v).width:x;
    const rgb=color.slice(1).match(/../g).map(h=>(parseInt(h,16)/255).toFixed(4)).join(' ');
    lines.push({draw:()=>{c.font=(bold?'bold ':'')+size+'px Arial';c.textAlign='left';c.fillStyle=color;c.fillText(v,left,y)},
      pdf:'BT /F'+(bold?2:1)+' '+size+' Tf '+rgb+' rg '+left.toFixed(2)+' '+(842-y)+' Td ('+v.replace(/[()\\]/g,'\\$&')+') Tj ET'});
  };
  box(0,0,595,842,'#ffffff');
  // Notis hak cipta pada setiap halaman PDF (diluluskan Mu'iz, 18 Dis 2026).
  const copyright=()=>text('\u00a9 '+new Date().getFullYear()+(EN?' Abdul Mu’iz Abu Bakar · abdulmuiz.my · All rights reserved. Proprietary tool. Copying or republishing without written permission is prohibited.':' Abdul Mu\u2019iz Abu Bakar \u00b7 abdulmuiz.my \u00b7 Hak cipta terpelihara. Alat proprietari. Dilarang menyalin atau menerbitkan semula tanpa kebenaran bertulis.'),297.5-262.5,831,6.5,'#5a6680',false,525,false,true);
  function discard(){canvas.width=canvas.height=1}
  function finish(link,linkArea){
    copyright();
    const jpeg=canvas.toDataURL('image/jpeg',.92).split(',')[1];
    lines.forEach(l=>l.draw());
    const preview=canvas.toDataURL('image/jpeg',.94);
    canvas.width=canvas.height=1;
    return {jpeg,preview,link,linkArea,content:lines.map(l=>l.pdf).join('\n')};
  }
  return {c,text,box,finish,discard};
}
function pdf(pages){
  const chunks=[],offsets=[0];let length=0;
  function write(v){chunks.push(v);length+=v.length}
  function obj(id,body,bytes){
    offsets[id]=length;write(id+' 0 obj\n'+body);
    if(bytes){write('\nstream\n');write(bytes);write('\nendstream')}
    write('\nendobj\n');
  }
  write('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*3)+' 0 R').join(' ')+'] >>');
  ['Helvetica','Helvetica-Bold'].forEach((font,i)=>obj(3+i,'<< /Type /Font /Subtype /Type1 /BaseFont /'+font+' >>'));
  pages.forEach(({jpeg,content,link,linkArea},i)=>{
    const id=5+i*3,bytes=Uint8Array.from(atob(jpeg),v=>v.charCodeAt(0));
    const commands='q 595 0 0 842 0 0 cm /Art Do Q\n'+content;
    const annotation=link&&/^https:\/\/wa\.me\/\d+(\?text=[\w%.~-]+)?$/.test(link)?' /Annots [<< /Type /Annot /Subtype /Link /Rect [35 '+(842-linkArea[1])+' 560 '+(842-linkArea[0])+'] /Border [0 0 0] /A << /S /URI /URI ('+link+') >> >>]':'';
    obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Art '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R'+annotation+' >>');
    obj(id+1,'<< /Type /XObject /Subtype /Image /Width 1785 /Height 2526 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>',bytes);
    obj(id+2,'<< /Length '+commands.length+' >>',commands);
  });
  const start=length;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(n=>write(String(n).padStart(10,'0')+' 00000 n \n'));
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
  return new Blob(chunks,{type:'application/pdf'});
}
export function bindReport(el,build,getCalculator=()=>window.AMTracking?.active()){
  let version=0,url,file;
  const reset=()=>{
    version++;
    if(url)URL.revokeObjectURL(url);
    url=file=null;
    el('save').removeAttribute('href');
    delete el('save').dataset.analyticsCalculator;
    el('ready').hidden=true;
    el('pages').replaceChildren();
    el('feedback').textContent='';
  };
  el('person').oninput=reset;
  const reportId=()=>el('save').dataset.analyticsCalculator;
  const track=(event,id,action)=>window.AMTracking?.calc(event,id,action);
  el('save').addEventListener('click',()=>{if(el('save').getAttribute('href'))track('laporan_pdf_muat_turun',reportId(),'save')});
  el('generate').onclick=async()=>{
    if(el('person').value.trim().length<2){el('feedback').textContent=(EN?'Please enter your name first.':'Sila tulis nama anda dahulu.');el('person').focus();return}
    reset();const id=version,calculator=getCalculator();
    track('report_request',calculator);
    el('feedback').textContent=(EN?'Generating report…':'Menjana laporan…');
    try{
      const {pages,filename}=await build(el('person').value.trim());
      if(id!==version)return;
      const blob=pdf(pages);
      url=URL.createObjectURL(blob);
      el('save').href=url;el('save').download=filename;
      el('save').dataset.analyticsCalculator=calculator;
      for(const [i,page] of pages.entries()){
        const img=new Image();img.alt=(EN?'Page ':'Halaman ')+(i+1);img.src=page.preview;el('pages').append(img);
      }
      let supported=false;
      try{file=new File([blob],filename,{type:blob.type});supported=!!navigator.share&&navigator.canShare({files:[file]})}catch{}
      el('share').hidden=!supported;
      el('guide').textContent=supported?(EN?'Choose WhatsApp or email in the share menu if available. Check the recipient before sending.':'Pilih WhatsApp atau e-mel dalam menu kongsi jika tersedia. Semak penerima sebelum menghantar.'):(EN?'For WhatsApp or email, download the PDF and attach the file in your app.':'Untuk WhatsApp atau e-mel, muat turun PDF dan lampirkan fail dalam aplikasi anda.');
      el('ready').hidden=false;
      el('feedback').textContent=(EN?'Report ready. Swipe to see all pages.':'Laporan siap. Leret untuk melihat semua halaman.');
      track('laporan_pdf_jana',calculator);
    }catch{if(id===version)el('feedback').textContent=(EN?'The report could not be generated. Check your inputs and connection, then try again.':'Laporan gagal dijana. Semak input dan sambungan, kemudian cuba lagi.')}
  };
  el('share').onclick=async()=>{
    const calculator=reportId();
    try{await navigator.share({files:[file]});track('report_share',calculator,'share')}catch(e){if(e.name!=='AbortError')el('feedback').textContent=(EN?'Download the PDF and attach it manually.':'Muat turun PDF dan lampirkan secara manual.')}
  };
  el('print').onclick=async()=>{
    const id=version,calculator=reportId(),paper=el('pages').cloneNode(true);paper.id='rp-paper';
    document.body.append(paper);
    try{
      // Wait for valid JPEGs without pinning every A4 page in the decode cache.
      await Promise.all([...paper.children].map(image=>{
        if(image.complete)return image.naturalWidth?undefined:Promise.reject(new Error('Invalid page'));
        return new Promise((resolve,reject)=>{
          image.onload=resolve;
          image.onerror=reject;
        });
      }));
      if(id!==version){paper.remove();return}
      document.body.classList.add('rp-printing');
      window.addEventListener('afterprint',()=>{paper.remove();document.body.classList.remove('rp-printing')},{once:true});
      window.print();
      track('report_print',calculator,'print');
    }catch{paper.remove();document.body.classList.remove('rp-printing');el('feedback').textContent=(EN?'Download the PDF to print.':'Muat turun PDF untuk mencetak.')}
  };
  return reset;
}

