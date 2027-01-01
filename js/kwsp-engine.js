const EN=typeof document!=='undefined'&&document.documentElement.lang==='en';
// CAL-03 v2.2 locked concept, independent calculation engine.
// Month-end contributions, quarterly transfers at the start of selected months.
// Fixed 2027 age table is an explicitly labelled scenario, not future eligibility.
export const BASIC=Object.freeze(Object.fromEntries([1000,1300,1600,2100,4400,6900,9500,12300,15300,18400,21800,25400,29300,33400,37700,42400,47200,52400,57800,63500,69500,75800,82400,89400,96600,104000,112000,120000,129000,138000,147000,157000,167000,178000,189000,201000,213000,226000].map((n,i)=>[i+18,n])));
export const DEFAULT=Object.freeze({age:40,retire:60,balance:300000,salary:6000,raise:5,employee:11,employer:12,initial:60000,annual:20000,frequency:4,period:3,dividend:5.5,returnRate:8,entry:0,top:0,annualFee:0,switchFee:0,switchYear:0});
const finite=(v,label,min=0,max=Number.MAX_SAFE_INTEGER)=>{if(!Number.isFinite(v)||v<min||v>max)throw Error(label+(EN?' is not valid.':' tidak sah.'));return v};
export function eligible(balance,age){if(!Number.isInteger(age)||age<18||age>=55)return 0;let n=Math.max(0,(balance-BASIC[age])*.3);return n>=1000?n:0}
export function simulate(x){
  x={...DEFAULT,...x};
  for(const key of ['age','retire','period','frequency','switchYear'])if(!Number.isInteger(x[key]))throw Error((EN?'Enter a valid year or frequency.':'Masukkan tahun atau kekerapan yang sah.'));
  finite(x.age,(EN?'Age':'Umur'),18,54);finite(x.retire,(EN?'Retirement age':'Umur persaraan'),x.age+1,75);
  const years=x.retire-x.age;
  finite(x.period,(EN?'Investment period':'Tempoh pelaburan'),1,years);
  if(![1,2,4].includes(x.frequency))throw Error((EN?'Choose yearly, half-yearly or quarterly.':'Pilih tahunan, setengah tahun atau suku tahunan.'));
  for(const key of ['balance','salary','initial','annual'])finite(x[key],key);
  for(const key of ['raise','employee','employer','entry','top','annualFee','switchFee'])finite(x[key],key,0,100);
  finite(x.dividend,(EN?'Dividend':'Dividen'),-99.99,100);finite(x.returnRate,(EN?'Return':'Pulangan'),-99.99,100);
  finite(x.switchYear,(EN?'Switching year':'Tahun pertukaran'),0,years);
  if(x.switchFee>0&&!x.switchYear)throw Error((EN?'Choose a switching year to apply the switching charge.':'Pilih tahun pertukaran untuk mengenakan caj pertukaran.'));
  for(const key of ['balance','salary','initial','annual']){
    if(x[key]*100>Number.MAX_SAFE_INTEGER||Number(x[key].toFixed(2))!==x[key])throw Error((EN?'Enter a valid amount with up to two decimal places.':'Masukkan amaun sah sehingga dua tempat perpuluhan.'));
  }
  if(x.initial>eligible(x.balance,x.age)+1e-7)throw Error((EN?'The initial investment exceeds the current eligibility estimate.':'Pelaburan awal melebihi anggaran kelayakan semasa.'));
  if(x.initial>0&&x.initial<1000)throw Error((EN?'Minimum initial transfer RM1,000.':'Minimum pindahan awal RM1,000.'));
  const epfFactor=(1+x.dividend/100)**(1/12), grossFactor=(1+x.returnRate/100)**(1/12), feeFactor=(1-x.annualFee/100)**(1/12);
  let epf=x.balance,base=x.balance,value=0,capital=0,fees=0,cycles=0;
  const rows=[],quarters=[],series=[{year:0,base,combined:base}];
  for(let y=0;y<years;y++){
    const age=x.age+y,salary=x.salary*(1+x.raise/100)**y;
    const allocation=age<55?.75:1; // contribution after 55 credited to Akaun Emas; modeled assets only
    const monthly=salary*(x.employee+x.employer)/100*allocation;
    const opening=epf;
    let maxPath=epf,annualMax=0,paid=0,contributed=0;
    let qopening=epf,qcap=0,qpaid=0,qcon=0;
    for(let m=0;m<12;m++){
      if(m%3===0){
        qopening=epf;qcap=eligible(epf,age);qpaid=0;qcon=0;
        const altCap=eligible(maxPath,age);annualMax+=altCap;maxPath-=altCap;
        if(age<55&&y<x.period&&m%(12/x.frequency)===0){
          const first=y===0&&m===0;
          const target=first?x.initial:x.annual/x.frequency;
          let p=Math.min(target,qcap);
          if(p<1000)p=0; // conservative per modeled transfer; actual platform may allow lower subsequent fund purchases
          epf-=p;paid+=p;capital+=p;qpaid=p;
          if(p>0){cycles++;const charge=p*(first?x.entry:x.top)/100;fees+=charge;value+=p-charge}
        }
      }
      value*=grossFactor;
      const charge=value*(1-feeFactor);fees+=charge;value-=charge;
      epf=epf*epfFactor+monthly;base=base*epfFactor+monthly;maxPath=maxPath*epfFactor+monthly;contributed+=monthly;qcon+=monthly;
      if(![epf,base,value,maxPath,capital,fees,epf+value,annualMax,salary,contributed].every(v=>Number.isFinite(v)&&Math.abs(v)*100<=Number.MAX_SAFE_INTEGER))throw Error((EN?'The projection exceeds calculation precision. Reduce the inputs.':'Unjuran melebihi ketepatan pengiraan. Kurangkan input.'));
      if(m%3===2)quarters.push({year:y+1,age,q:Math.floor(m/3)+1,opening:qopening,eligible:age<55?qcap:null,paid:qpaid,contributed:qcon,balance:epf});
    }
    if(x.switchYear===y+1){const charge=value*x.switchFee/100;fees+=charge;value-=charge}
    rows.push({year:y+1,age,salary,opening,basic:age<55?BASIC[age]:null,contributed,max:age<55?annualMax:null,paid,capital,balance:epf,value,roi:capital?(value-capital)/capital*100:null,base,combined:epf+value});
    series.push({year:y+1,base,combined:epf+value});
  }
  return {x,years,rows,quarters,series,cycles,fees,initialEligible:eligible(x.balance,x.age),last:rows.at(-1)};
}
