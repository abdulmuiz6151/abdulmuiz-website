const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
// Capture only the active calculation, synchronously before any image loads.
// Never copy the report panel, contact dialog or inactive simulator inputs.
function copyView(source){
  const copy=source.cloneNode(true);
  const original=source.querySelectorAll('input,select,canvas');
  copy.querySelectorAll('input,select,canvas').forEach((node,i)=>{
    const live=original[i];
    if(node.tagName==='CANVAS'){
      const image=new Image();
      image.width=live.width;image.height=live.height;
      image.src=live.toDataURL('image/png');
      image.style.cssText='display:block;width:100%;height:auto;aspect-ratio:'+live.width+'/'+live.height;
      node.replaceWith(image);
    }else if(node.type==='range'){
      node.setAttribute('value',live.value);
    }else{
      const value=document.createElement('span');
      value.className='printed-value';
      value.textContent=live.tagName==='SELECT'?live.selectedOptions[0].textContent:live.value||live.placeholder||'—';
      node.replaceWith(value);
    }
  });
  copy.querySelectorAll('[hidden],.iv-arrows,.iv-buttons,[role=tooltip],.kw-buttons,#kw-error').forEach(n=>n.remove());
  copy.querySelectorAll('details').forEach(n=>n.open=true);
  return copy;
}
function card(title,content){
  const section=document.createElement('section');
  section.className='rp-box';
  const h=document.createElement('h2');
  h.textContent=title;
  const body=document.createElement('div');
  body.className='rp-content';
  body.append(content);
  section.append(h,body);
  return section;
}
// Keep whole rows and repeat column headings on every continuation.
function tables(node,title,limit=24){
  const rows=[...node.querySelectorAll('tbody tr')];
  const header=node.querySelector('thead')?null:rows.shift();
  const chunks=[];
  for(let i=0;i<rows.length;i+=limit){
    const part=node.cloneNode(true);
    const cells=rows.slice(i,i+limit);
    part.querySelector('tbody').replaceChildren(...(header?[header,...cells]:cells).map(r=>r.cloneNode(true)));
    chunks.push(card(title+(rows.length>limit?' · '+(i+1)+'–'+(i+cells.length):''),part));
  }
  return chunks;
}
function kwsp(){
  const inputs=copyView(document.getElementById('kw-inputs'));
  const [annual,chart,analysis,rules]=copyView(document.getElementById('kw-results')).children;
  const [full,quarters]=annual.querySelectorAll('details .kw-scroll');
  const series=chart.querySelector('.kw-series');
  annual.querySelector('details').remove();
  chart.querySelector('details').remove();
  return [
    [(EN?'Profile, contributions and strategy':'Profil, caruman dan strategi'),...inputs.children],
    [(EN?'Eligibility and performance':'Kelayakan dan prestasi'),annual],
    [(EN?'Analysis and summary':'Analisis dan rumusan'),chart,analysis,rules],
    [(EN?'Chart values by year':'Nilai graf mengikut tahun'),...tables(series,(EN?'Chart values by year (RM)':'Nilai graf mengikut tahun (RM)'),26)],
    [(EN?'Full yearly table':'Jadual tahunan penuh'),...tables(full,(EN?'Contributions, eligibility and performance':'Caruman, kelayakan dan prestasi'),24)],
    [(EN?'Quarterly breakdown':'Pecahan suku tahunan'),...tables(quarters,(EN?'Transfers and balance by quarter':'Pindahan dan baki mengikut suku'),28)]
  ];
}
function investment(){
  const view=copyView(document.querySelector('#iv-panels > [role=tabpanel]:not([hidden])'));
  const form=view.querySelector('form');
  const [metrics,graphs,grid,take]=view.querySelector('.iv-results').children;
  const [notes,...panels]=grid.children;
  const comparison=view.id==='iv-view2';
  const groups=[];
  if(comparison){
    const choices=form.querySelector('.iv-grid');
    const cards=[...choices.children];
    choices.remove();
    groups.push([(EN?'Settings and investment options':'Tetapan dan pilihan pelaburan'),form,...cards]);
  }else groups.push([(EN?'Investment plan and results':'Pelan pelaburan dan hasil'),form,metrics,graphs]);
  const content=comparison?[metrics,graphs,notes]:[notes];
  for(const panel of panels){
    const table=panel.querySelector('.iv-scroll');
    if(table&&table.querySelectorAll('tr').length>22){
      content.push(...tables(table,panel.querySelector('h2').textContent,22));
    }else content.push(panel);
  }
  groups.push([(EN?'Analysis and tables':'Analisis dan jadual'),...content,take]);
  return groups;
}
function styleFor(kw){
  const selectors=kw?/kw-|kwsp-planner|rp-/:/iv-|#investment|rp-/;
  const styles=[...document.styleSheets].flatMap(s=>{
    try{return [...s.cssRules]}catch{return []}
  }).filter(r=>r.selectorText&&selectors.test(r.selectorText)&&!r.cssText.includes('url('))
    .map(r=>r.cssText).join('\n');
  return styles+'\n'+`
    *{box-sizing:border-box}
    h2,form,summary{margin:0}
    #investment,#kwsp-planner{display:flow-root;font:16px/1.36 Arial,sans-serif;padding:12px;width:100%;color:#041d4b;background:#eef5ff}
    #investment>*+*,#kwsp-planner>*+*{margin-top:12px}
    #investment .rp-box,#kwsp-planner .rp-box{margin-bottom:0;overflow:visible}
    .rp-box h2{border-radius:14px 14px 0 0;font:italic bold 19px/1.2 Arial,sans-serif}
    .rp-content,.rp-box label,.kw-stat,.kw-note{font-size:16px}
    .printed-value{display:block;font:bold 16px/1.35 Arial,sans-serif;color:#002962;background:#f6faff;border:1px solid #a6bcd4;border-radius:7px;padding:7px;overflow-wrap:anywhere}
    .iv-scroll,.kw-scroll{overflow:visible;max-height:none}
    .kw-scroll table,#investment table{min-width:0;width:100%;font-size:14px}
    #investment table :is(th,td),.kw-scroll td,.kw-scroll th{white-space:normal;padding:7px 4px;overflow-wrap:anywhere}
    .kw-scroll th{padding-top:21px}
    .kw-scroll td{font-variant-numeric:tabular-nums}
    #investment .iv-stat strong,.kw-stat strong{font-size:22px}
    .iv-graphs{display:grid;grid-template-columns:1.55fr 1fr}
    .iv-grid:has(.iv-stat){grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
    .iv-stat,.iv-take{font-size:16px}
    .kw-cards{grid-template-columns:repeat(3,minmax(0,1fr))}
    #kw-plan,.kw-grid:has(#kw-chart) .kw-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
    .kw-grid:has(#kw-chart){grid-template-columns:minmax(0,58fr) minmax(0,42fr)}
    .kw-grid:has(#kw-chart) .kw-stat:last-child{grid-column:1/-1}
    .kw-grid:has(#kw-chart) svg{display:none}
    .kw-grid:has(#kw-chart) .kw-stat{padding:10px}
    .kw-rules{grid-template-columns:1fr 1fr}
    #investment .iv-field{padding:5px 0}
    #investment .iv-field label{font-size:16px}
    #investment .iv-plot{overflow:visible}
    #investment summary{display:none}
  `;
}
// A shadow tree gives print layout a stable desktop width on phones without
// introducing duplicate IDs into the calculator or changing its open panels.
export function snapshots(isKwsp){
  const groups=isKwsp?kwsp():investment();
  const host=document.createElement('div');
  host.style.cssText='position:fixed;top:0;left:-5000px;visibility:hidden;pointer-events:none';
  const wrap=document.createElement('div'), style=document.createElement('style');
  wrap.id=isKwsp?'kwsp-planner':'investment';
  style.textContent=styleFor(isKwsp);
  host.attachShadow({mode:'closed'}).append(wrap);
  document.body.append(host);
  const pages=[];
  try{
    for(const [title,...blocks] of groups){
      const width=isKwsp?1000:860;
      host.style.width=width+'px';
      const save=()=>{
        const height=wrap.offsetHeight+24;
        const xml=new XMLSerializer().serializeToString(wrap);
        pages.push({title,width,height,xml});
      };
      wrap.replaceChildren(style);
      for(const block of blocks){
        wrap.append(block);
        if(wrap.offsetHeight>width*(isKwsp?1.12:1.22)&&wrap.children.length>2){
          block.remove();save();wrap.replaceChildren(style,block);
        }
      }
      save();
    }
  }finally{host.remove()}
  return pages;
}
export async function drawSnapshot({xml,width,height},page){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><foreignObject width="100%" height="100%">'+xml+'</foreignObject></svg>';
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();
  const scale=Math.min(545/width,613/height);
  page.c.drawImage(img,(595-width*scale)/2,156,width*scale,height*scale);
}
