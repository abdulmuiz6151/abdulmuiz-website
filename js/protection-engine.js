const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
// Pure educational arithmetic; amounts are RM, duration is whole years/months.
export const defaults=Object.freeze({expenses:5000,continuing:3000,debt:60000,years:10,deathCover:100000,recovery:24,illnessCover:50000,months:6,cash:12000});
const isDuration=new Set(['years','recovery','months']);
export function calculate(input){
  const x={};
  // Above this magnitude adjacent cents can round to the same JS number.
  const centLimit=2**46;
  const cents=n=>Math.round(n*100);
  for(const key of Object.keys(defaults)){
    const raw=input[key];
    if((typeof raw!=='number' && typeof raw!=='string') || !/^\d+(\.\d{1,2})?$/.test(String(raw).trim()))throw new Error((EN?'Enter non-negative numbers in all fields.':'Masukkan angka bukan negatif dalam semua medan.'));
    const n=Number(raw);
    if(!Number.isFinite(n)||n<0||!Number.isSafeInteger(Math.round(n*100))||n>=centLimit|| (isDuration.has(key)&&!Number.isSafeInteger(n)))throw new Error((EN?'Check the values and periods. Use valid numbers and periods in whole units.':'Semak nilai dan tempoh. Gunakan nombor yang sah dan tempoh dalam unit penuh.'));
    const [whole,fraction='']=String(raw).trim().split('.');
    if(cents(n)!==Number(whole+fraction.padEnd(2,'0')))throw new Error((EN?'Check the precision of values in sen.':'Semak ketepatan nilai dalam sen.'));
    x[key]=n;
  }
  const money=n=>n/100;
  const expense=cents(x.expenses),continuing=cents(x.continuing);
  function metric(target,existing){
    if(!Number.isSafeInteger(target)||target<0||target>=centLimit*100)throw new Error((EN?'The total target is too large for calculation precision.':'Jumlah sasaran terlalu besar untuk ketepatan pengiraan.'));
    const gap=Math.max(0,target-existing),surplus=Math.max(0,existing-target);
    return {target:money(target),existing:money(existing),gap:money(gap),surplus:money(surplus),coverage:target===0?null:Math.min(100,existing/target*100)};
  }
  return {inputs:x,monthlyGap:money(Math.max(0,expense-continuing)),
    hibah:metric(Math.max(0,expense-continuing)*12*x.years+cents(x.debt),cents(x.deathCover)),
    illness:metric(expense*x.recovery,cents(x.illnessCover)),
    emergency:metric(expense*x.months,cents(x.cash))};
}
export const formatRM=n=>'RM'+n.toLocaleString('en-MY',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
export const formatPct=n=>n===null?'N/A':n.toFixed(1)+'%';
export function describe(m){
  const d=m.inputs,rm=formatRM;
  const status=(r,kind)=>r.target===0?(EN?'No target based on current assumptions.':'Tiada sasaran berdasarkan andaian semasa.'):r.gap>0?(EN?'Gap ':'Jurang ')+kind+': '+rm(r.gap)+'.':(EN?'Estimated target met':'Sasaran anggaran dipenuhi')+(r.surplus>0?(EN?' with a surplus of ':' dengan lebihan ')+rm(r.surplus):'')+'.';
  return [
    (EN?'Hibah: family income shortfall ':'Hibah: kekurangan pendapatan keluarga ')+rm(m.monthlyGap)+(EN?' a month × 12 × ':' sebulan × 12 × ')+d.years+(EN?' years, plus unprotected debts of ':' tahun, ditambah hutang belum dilindungi ')+rm(d.debt)+'. '+status(m.hibah,'hibah'),
    (EN?'Critical Illness: basic spending ':'Critical Illness: perbelanjaan asas ')+rm(d.expenses)+' × '+d.recovery+(EN?' months of recovery, without deducting family income or adding treatment costs. ':' bulan pemulihan, tanpa menolak pendapatan keluarga atau menambah kos rawatan. ')+status(m.illness,(EN?'critical illness':'penyakit kritikal')),
    (EN?'Emergency fund: basic spending ':'Dana kecemasan: perbelanjaan asas ')+rm(d.expenses)+' × '+d.months+(EN?' months. ':' bulan. ')+status(m.emergency,(EN?'cash savings':'simpanan tunai'))
  ];
}