const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
// Effective annual rates are fractions. All money stays in RM until presentation.
const ensure=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const precision=(EN?'Value outside calculation precision. Check your amounts, period and rates.':'Nilai di luar ketepatan pengiraan. Semak amaun, tempoh dan kadar anda.');
function safe(x) {
  ensure(Number.isFinite(x) && Math.abs(x)*100 <= Number.MAX_SAFE_INTEGER,precision);
  return x;
}
export function money(raw,optional=false){
  const s=String(raw).trim();
  if(!s && optional)return 0;
  ensure(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s),(EN?'Use a positive amount or zero, for example 12,000.50.':'Gunakan amaun positif atau sifar, contohnya 12,000.50.'));
  const plain=s.replaceAll(',',''),x=safe(Number(plain));
  const [whole,part='']=plain.split('.');
  ensure(BigInt(whole+part.padEnd(2,'0'))===BigInt(x.toFixed(2).replace('.','')),precision);
  return x;
}
export function factor(n,k,r,years=n){
  const log=Math.log1p(r);
  return log===0?years:Math.expm1(log*years)/(k*Math.expm1(log/k))*Math.exp(log*(n-years));
}
// PV of RM1 withdrawn at month end, then increased by monthly inflation.
function months(m,i,q){
  const a=Math.log1p(q)/12, d=Math.log1p(i)/12-a;
  const pv=Math.exp(-a)*(d===0?12*m:Math.expm1(d*12*m)/Math.expm1(d));
  ensure(pv>0 && Number.isFinite(pv),precision);
  return pv;
}
export function calculate(input){
  const {A,R,L,P,C,k,r,i,q,E,D,O}=input;
  ensure([A,R,L].every(Number.isSafeInteger)&&A>=0&&A<=R&&R<L&&L<=150,(EN?'Age must be in whole years. Retirement age must be at least your current age and lower than the final age (maximum 150).':'Umur mesti dalam tahun penuh. Umur bersara mesti sekurang-kurangnya umur sekarang dan lebih rendah daripada umur akhir (maksimum 150).'));
  ensure([1,2,4,12].includes(k),(EN?'Choose an investment frequency.':'Pilih kekerapan pelaburan.'));
  ensure([P,C,E,D,O].every(v=>Number.isFinite(v)&&v>=0&&safe(v)===v),(EN?'Check the amount.':'Semak amaun.'));
  ensure([r,i,q].every(v=>Number.isFinite(v)&&v>-1),(EN?'Each rate must be above −100%.':'Setiap kadar mesti melebihi −100%.'));
  const n=R-A,m=L-R, growth=Math.exp(Math.log1p(r)*n),infl=Math.exp(Math.log1p(i)*n);
  const years=input.years??Math.min(n,40);
  ensure(Number.isInteger(years)&&years>=(n?1:0)&&years<=Math.min(n,40),(EN?'Check the regular investment period before retirement.':'Semak tempoh pelaburan berkala sebelum bersara.'));
  const f=factor(n,k,r,years), pv=months(m,i,q);
  ensure((n===0||f>0)&&growth>0&&infl>0&&Number.isFinite(infl),precision);
  const initial=safe(P*growth),topup=safe(C*f),investment=safe(initial+topup);
  const otherRate=input.otherRate??null;
  ensure(otherRate===null||(Number.isFinite(otherRate)&&otherRate>=.01&&otherRate<=.15),(EN?'Other funds return must be between 1% and 15%.':'Pulangan dana lain mesti antara 1% hingga 15%.'));
  const other=safe(O*(1+(otherRate??0))**n);
  const gross=safe(investment+other),paid=Math.min(D,gross),net=Math.max(0,gross-D),unpaid=D-paid;
  const monthly=safe(E*infl),living=safe(monthly*pv),target=safe(living+D);
  ensure(!E||living>0,precision);
  const noInflation=safe(E*months(m,0,q)+D),affordable=safe(net/pv);
  const gap=Math.max(0,target-gross),livingGap=Math.max(0,living-net);
  const ratio=v=>living===0?null:100*(v/living);
  const extra=n?safe(gap/f):gap?null:0;
  const revised=extra===null?null:safe(C+extra);
  const revisedGross=revised===null?gross:safe(initial+revised*f+other);
  const adjustedNet=Math.max(0,revisedGross-D);
  const tolerance=8*Number.EPSILON*Math.max(target,revisedGross);
  const adjusted=gap>0&&n&&Math.abs(revisedGross-target)<=tolerance&&living>0?100:ratio(adjustedNet);
  const adequacy=ratio(net);
  for(const x of [adequacy,adjusted])ensure(x===null||Number.isFinite(x),precision);
  const rows=Array.from({length:n+1},(_,t)=>{
    const paidYears=Math.min(t,years);
    const value=annual=>safe(P*Math.exp(t*Math.log1p(r))+annual*factor(t,k,r,paidYears));
    return {age:A+t,capital:safe(P+C*paidYears),value:value(C),adjustedCapital:safe(P+(revised??C)*paidYears),adjustedValue:value(revised??C)};
  });
  return {other,years,n,m,initial,topup,investment,gross,paid,net,unpaid,monthly,living,target,noInflation,affordable,gap,livingGap,
    surplus:Math.max(0,gross-target),adequacy,adjusted,extra,revised,revisedGross,
    per:C/k,extraPer:extra===null?null:extra/k,revisedPer:revised===null?null:revised/k,rows};
}
// Future opt-in handoff. No storage until a supported destination explicitly requests it.
export function handoff(x,out,storage){
  const {P,C,O,k,r,i,q,D}=x;
  const data={version:1,livingTarget:out.living,totalIncludingDebt:out.target,debt:D,initial:P,annual:C,
    revisedAnnual:out.revised,frequency:k,years:out.n,contributionYears:out.years,returnRate:r,inflation:i,postRate:q,otherAtRetirement:out.other,
    investmentOnlyTarget:Math.max(0,out.target-out.other),basis:'totalIncludesDebt_otherDeductedOnce_useRevisedInsteadOfAnnual'};
  storage.setItem('am.retirement.v1',JSON.stringify(data));
}
