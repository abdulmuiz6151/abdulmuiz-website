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
  const copyright=()=>text('\u00a9 '+new Date().getFullYear()+' Abdul Mu\u2019iz Abu Bakar \u00b7 abdulmuiz.my \u00b7 Hak cipta terpelihara. Alat proprietari. Dilarang menyalin atau menerbitkan semula tanpa kebenaran bertulis.',297.5-262.5,831,6.5,'#5a6680',false,525,false,true);
  function finish(link){
    copyright();
    const jpeg=canvas.toDataURL('image/jpeg',.92).split(',')[1];
    lines.forEach(l=>l.draw());
    const preview=canvas.toDataURL('image/jpeg',.94);
    canvas.width=canvas.height=1;
    return {jpeg,preview,link,content:lines.map(l=>l.pdf).join('\n')};
  }
  return {c,text,box,finish};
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
  pages.forEach(({jpeg,content,link},i)=>{
    const id=5+i*3,bytes=Uint8Array.from(atob(jpeg),v=>v.charCodeAt(0));
    const commands='q 595 0 0 842 0 0 cm /Art Do Q\n'+content;
    const annotation=link&&/^https:\/\/wa\.me\/\d+$/.test(link)?' /Annots [<< /Type /Annot /Subtype /Link /Rect [35 162 560 285] /Border [0 0 0] /A << /S /URI /URI ('+link+') >> >>]':'';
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
// Borang leads: nama + WhatsApp + persetujuan PDPA wajib sebelum PDF dijana (disimpan di Cloudflare D1).
const SUMBER={persaraan:'PDF Kalkulator Persaraan',pelaburan:'PDF Kalkulator Pelaburan',kwsp:'PDF Kalkulator KWSP',perlindungan:'PDF Kalkulator Perlindungan'};
function leadGate(el){
  const api=document.querySelector('meta[name="am-lead-api"]')?.content;
  const person=el('person'),label=person.closest('label');
  if(!api||!label)return null;
  if(!document.getElementById('am-lead-css')){
    const st=document.createElement('style');st.id='am-lead-css';
    st.textContent='.am-lead{display:grid;gap:8px;margin:8px 0 12px}.am-lead label{display:block!important;font-size:14px}.am-lead input[type=tel],.am-lead input[type=email]{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:9px 10px;border:1px solid #c9d3e3;border-radius:9px;font:inherit}.am-lead .am-setuju{display:flex!important;justify-content:flex-start!important;text-align:left;gap:8px;align-items:flex-start;font-size:13px;line-height:1.4}.am-lead .am-setuju input{margin-top:3px;flex:none}.am-lead small{color:#5a6680}';
    document.head.append(st);
  }
  for(const n of label.childNodes)if(n.nodeType===3&&/pilihan/i.test(n.textContent))n.textContent='Nama anda (wajib)';
  person.required=true;
  const box=document.createElement('div');box.className='am-lead';
  box.innerHTML='<label>No. WhatsApp (wajib)<input type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="cth. 012-345 6789" data-f="telefon"></label>'+
    '<label>Emel (pilihan)<input type="email" autocomplete="email" maxlength="120" placeholder="nama@contoh.com" data-f="emel"></label>'+
    '<input type="text" tabindex="-1" autocomplete="off" aria-hidden="true" data-f="laman_web" style="position:absolute;left:-9999px;height:0;width:0;opacity:0">'+
    '<label class="am-setuju"><input type="checkbox" data-f="setuju"><span>Saya setuju Abdul Mu\'iz menyimpan nama dan nombor saya untuk menghubungi saya tentang laporan ini, mengikut <a href="/notis-pdpa/" target="_blank">Notis Privasi</a>.</span></label>'+
    '<small>Angka kalkulator anda tidak dihantar. Laporan dijana dalam peranti anda.</small>';
  label.after(box);
  const f=n=>box.querySelector('[data-f="'+n+'"]'),dibuka=Date.now();
  try{const s=JSON.parse(localStorage.getItem('am_lead')||'{}');if(s.nama&&!person.value)person.value=s.nama;if(s.telefon)f('telefon').value=s.telefon;if(s.emel)f('emel').value=s.emel}catch{}
  return async()=>{
    const nama=person.value.trim(),telefon=f('telefon').value.trim(),emel=f('emel').value.trim();
    const digit=telefon.replace(/\D/g,'').replace(/^60/,'0');
    if(nama.length<2){person.focus();return 'Sila tulis nama anda.'}
    if(!/^01\d{8,9}$/.test(digit)){f('telefon').focus();return 'Sila masukkan nombor WhatsApp yang sah (cth. 012-345 6789).'}
    if(emel&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emel)){f('emel').focus();return 'Alamat emel tidak sah.'}
    if(!f('setuju').checked){f('setuju').focus();return 'Sila tandakan persetujuan Notis Privasi untuk menerima laporan.'}
    try{localStorage.setItem('am_lead',JSON.stringify({nama,telefon,emel}))}catch{}
    const kalk=location.hash.slice(1)||'persaraan';
    const hantar=fetch(api,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({nama,telefon,emel,setuju:true,sumber:SUMBER[kalk]||('PDF '+kalk),halaman:location.pathname+location.hash,laman_web:f('laman_web').value,masa:Date.now()-dibuka})})
      .then(r=>{if(r.ok)window.gtag?.('event','lead_borang',{kalkulator:kalk})}).catch(()=>{});
    await Promise.race([hantar,new Promise(r=>setTimeout(r,3000))]);
    return '';
  };
}
export function bindReport(el,build){
  let version=0,url,file;
  const gate=leadGate(el);
  const reset=()=>{
    version++;
    if(url)URL.revokeObjectURL(url);
    url=file=null;
    el('save').removeAttribute('href');
    el('ready').hidden=true;
    el('pages').replaceChildren();
    el('feedback').textContent='';
  };
  el('person').oninput=reset;
  const kalk=()=>(location.hash.slice(1)||'persaraan');
  el('save').addEventListener('click',()=>{if(el('save').href)window.gtag?.('event','laporan_pdf_muat_turun',{kalkulator:kalk()})});
  el('generate').onclick=async()=>{
    if(gate){const salah=await gate();if(salah){el('feedback').textContent=salah;return}}
    reset();const id=version;
    el('feedback').textContent='Menjana laporan…';
    try{
      const {pages,filename}=await build(el('person').value.trim());
      if(id!==version)return;
      const blob=pdf(pages);
      url=URL.createObjectURL(blob);
      el('save').href=url;el('save').download=filename;
      window.gtag?.('event','laporan_pdf_jana',{kalkulator:kalk()});
      for(const [i,page] of pages.entries()){
        const img=new Image();img.alt='Halaman '+(i+1);img.src=page.preview;el('pages').append(img);
      }
      let supported=false;
      try{file=new File([blob],filename,{type:blob.type});supported=!!navigator.share&&navigator.canShare({files:[file]})}catch{}
      el('share').hidden=!supported;
      el('guide').textContent=supported?'Pilih WhatsApp atau e-mel dalam menu kongsi jika tersedia. Semak penerima sebelum menghantar.':'Untuk WhatsApp atau e-mel, muat turun PDF dan lampirkan fail dalam aplikasi anda.';
      el('ready').hidden=false;
      el('feedback').textContent='Laporan siap. Leret untuk melihat semua halaman.';
    }catch{if(id===version)el('feedback').textContent='Laporan gagal dijana. Semak input dan sambungan, kemudian cuba lagi.'}
  };
  el('share').onclick=async()=>{
    try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')el('feedback').textContent='Muat turun PDF dan lampirkan secara manual.'}
  };
  el('print').onclick=async()=>{
    const id=version,paper=el('pages').cloneNode(true);paper.id='rp-paper';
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
    }catch{paper.remove();document.body.classList.remove('rp-printing');el('feedback').textContent='Muat turun PDF untuk mencetak.'}
  };
  return reset;
}
