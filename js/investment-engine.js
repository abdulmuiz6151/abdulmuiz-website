const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
export {money} from './retirement-engine.js';
function check(ok,msg=(EN?'Value outside calculation precision.':'Nilai di luar ketepatan pengiraan.')){
  if(!ok) throw new RangeError(msg);
}
function safe(x){
  check(Number.isFinite(x)&&Math.abs(x)*100<=Number.MAX_SAFE_INTEGER);
  return x;
}
export function rate(raw){
  const s=String(raw).trim();
  check(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)&&Number.isFinite(+s)&&+s>-100,(EN?'Enter a valid rate above −100%.':'Masukkan kadar sah melebihi −100%.'));
  return +s/100;
}
const result=(value,paid)=>{
  safe(value);
  const gain=Math.abs(value-paid)<1e-8?0:value-paid;
  return {value,gain,pct:paid?safe(100*gain/paid):null};
};
// Effective rates, cash flows at the end of each period. No intermediate rounding.
export function growth({P,C,k,h,n,r,entry=0,top=0,annual=0}){
  check(safe(P)>=0&&safe(C)>=0&&[1,2,4,12].includes(k),(EN?'Check the capital and frequency.':'Semak modal dan kekerapan.'));
  check(Number.isInteger(n)&&n>=1&&n<=50&&Number.isInteger(h)&&h>=0&&h<=Math.min(40,n),(EN?'Simulation period 1–50 years. Regular investment up to 40 years or the simulation period.':'Tempoh simulasi 1–50 tahun. Pelaburan berkala maksimum 40 tahun atau tempoh simulasi.'));
  check(Number.isFinite(r)&&r>-1,(EN?'Check the annual return.':'Semak pulangan tahunan.'));
  check(entry>=0&&entry<=1&&top>=0&&top<=1&&annual>=0&&annual<1,(EN?'Charges must be 0–100%. The annual charge must be less than 100%.':'Caj mesti 0–100%. Caj tahunan mesti kurang daripada 100%.'));
  const q=Math.expm1(Math.log1p(r)/k), f=-Math.expm1(Math.log1p(-annual)/k);
  let fees=P*entry,value=P-fees;
  const rows=[[0,P,value,fees]];
  for(let t=1;t<=n*k;t++){
    const grown=safe(value+value*q), add=t<=h*k?C/k:0;
    fees=safe(fees+grown*f+add*top);
    value=safe(grown*(1-f)+add*(1-top));
    if(t%k===0)rows.push([t/k,safe(P+C*Math.min(t/k,h)),value,fees]);
  }
  const paid=P+C*h;
  return {...result(value,paid),paid,fees,rows};
}
export const curves={
  rising:[1,1.03,1.01,1.07,1.09,1.06,1.14,1.17,1.13,1.20,1.23,1.25],
  falling:[1,.98,.93,.95,.88,.86,.89,.83,.81,.83,.77,.75],
  recovery:[1,.95,.85,.75,.70,.65,.70,.75,.80,.90,.95,1]
};
export const months=(EN?'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec':'Jan Feb Mac Apr Mei Jun Jul Ogo Sep Okt Nov Dis').split(' ');
export function dca(B,N,S,path){
  check(safe(B)>=0&&[4,6,12].includes(N)&&safe(S)>0&&Array.isArray(path)&&path.length===12,(EN?'Check the unit price, capital and schedule.':'Semak harga unit, modal dan jadual.'));
  let units=0;
  const rows=path.map((p,i)=>{
    const price=safe(S*p);
    check(price>0,(EN?'Price must be positive.':'Harga perlu positif.'));
    const add=i%(12/N)===0?B/N:0;
    units=safe(units+add/price);
    return [months[i],price,add,add/price,units];
  });
  const plan=u=>({...result(u*rows[11][1],B),units:u,cost:u?B/u:null});
  const lump=plan(safe(B/rows[0][1])),periodic=plan(units);
  return {rows,lump,periodic,diff:periodic.gain-lump.gain};
}
