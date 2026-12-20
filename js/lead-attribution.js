/* Fixed, bounded campaign attribution; no contact details or calculator inputs. */
const KEY='am_campaign_v1';
const FIELDS=['utm_source','utm_medium','utm_campaign'];
export function campaignValues(search){
  const p=new URLSearchParams(search||'');
  return Object.fromEntries(FIELDS.flatMap(k=>{
    const v=(p.get(k)||'').trim();
    return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/.test(v)?[[k,v]]:[];
  }));
}
export function rememberCampaign(search, storage){
  const incoming=campaignValues(search);
  try{
    if(Object.keys(incoming).length){storage?.setItem(KEY,new URLSearchParams(incoming).toString());return incoming;}
    return campaignValues(storage?.getItem(KEY)||'');
  }catch{return incoming;}
}
export function leadPage(path, campaign={}){
  const route=typeof path==='string'&&path.startsWith('/')&&!path.startsWith('//')?path.split(/[?#]/,1)[0].slice(0,200):'/';
  const p=new URLSearchParams(campaignValues(new URLSearchParams(campaign).toString()));
  while(p.size&&route.length+1+p.toString().length>200)p.delete([...p.keys()].at(-1));
  return route+(p.size?'?'+p.toString():'');
}
export function captureCampaign(){
  try{return rememberCampaign(location.search,window.sessionStorage)}catch{return campaignValues(location.search)}
}
