import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,money,handoff} from '../js/retirement-engine.js';
const ref={A:40,R:60,L:80,P:60000,C:12000,k:4,r:.06,i:.03,q:0,D:300000,O:0,E:2500};
const calc=changes=>calculate({...ref,...changes});
const close=(a,b)=>assert.ok(Math.abs(a-b)<.005, a+' vs '+b);
test('reference and independently discounted monthly cash flows',()=>{
 const y=calc();
 for(const [key,v] of Object.entries({gross:643666.77,net:343666.77,living:1475838.71,target:1775838.71,gap:1132171.94,adequacy:23.2862,extra:30108.38,revised:42108.38,revisedPer:10527.09,extraPer:7527.09,adjusted:100,affordable:1051.44}))close(y[key],v);
 assert.equal(y.noInflation,900000);
 for(const q of [0,-.03,.03,.05]){
  const z=calc({q});let balance=0;
  for(let t=239;t>=0;t--)balance=(balance+2500*1.03**(20+t/12))/(1+q)**(1/12);
  close(z.living,balance);close(z.revisedGross,z.target);
 }
});
for(const k of [1,2,4,12])test('end of period deposits x'+k,()=>{
 for(const r of [-.08,0,.06,1e-11]){
  const y=calc({k,r});let fund=60000;
  for(let j=0;j<20*k;j++)fund=fund*(1+r)**(1/k)+12000/k;
  close(y.investment,fund);close(y.revisedGross,y.target);close(y.revisedPer*k,y.revised);
  close(y.rows.at(-1).value,fund);
 }
});
test('zero contributions, rates, debt and expenditure',()=>{
 const y=calc({C:0,r:0,i:0,D:0});assert.equal(y.gross,60000);assert.equal(y.target,600000);
 assert.equal(y.extra,27000);assert.equal(calc({E:0,D:0}).adequacy,null);
 assert.equal(calc({C:0,P:0,E:0}).gap,300000)
});
test('unpaid debt and other funds exactly once',()=>{
 const y=calc({O:100000,D:1000000});close(y.gross,743666.77);close(y.unpaid,256333.23);
 assert.equal(y.net,0);close(y.gap,y.livingGap+y.unpaid);close(y.revisedGross,y.target)
});
test('surplus needs no increase',()=>{const y=calc({O:3000000});assert.equal(y.extra,0);assert.equal(y.revised,12000);assert.ok(y.adjusted>100)});
test('retiring today',()=>{const y=calc({R:40});assert.equal(y.gross,60000);assert.equal(y.extra,null);assert.equal(y.adjusted,0);assert.equal(y.rows.length,1)});
test('invalid ages, rates and non-finite input',()=>{
 for(const x of [{A:61},{R:80},{L:50},{A:-1},{L:90.5},{k:3},{P:-1},{C:NaN},{E:Infinity},{r:-1},{i:-1.2},{q:-1},{r:1e120}])assert.throws(()=>calc(x))
});
test('currency precision and grouping',()=>{
 for(const x of ['-4','1,2','12,34,567','1e7','NaN','Infinity','1.232','abc','','1.','9007199254740993'])assert.throws(()=>money(x));
 assert.equal(money('5,000,000.01'),5000000.01);assert.equal(money('500,000,000'),5e8);close(calc({P:5e8}).initial,5e8*1.06**20)
});
test('versioned, explicit handoff excludes double counting',()=>{
 const x={...ref,O:10000};let data;
 handoff(x,calculate(x),{setItem:(k,s)=>{assert.equal(k,'am.retirement.v1');data=JSON.parse(s)}});
 close(data.investmentOnlyTarget+data.otherAtRetirement,data.totalIncludingDebt);close(data.livingTarget+data.debt,data.totalIncludingDebt);
});
test('limited contributions compound after payments stop',()=>{
 for(const k of [1,2,4,12])for(const years of [1,3,5,20])for(const r of [0,.08,-.02]){
  const y=calc({k,years,r});
  let balance=ref.P;
  for(let t=1;t<=20*k;t++){
   balance=balance*(1+r)**(1/k)+(t<=years*k?ref.C/k:0);
   if(t%k===0){
    close(y.rows[t/k].value,balance);
    close(y.rows[t/k].capital,ref.P+ref.C*Math.min(years,t/k));
   }
  }
  close(y.gross,balance);
  close(y.revisedGross,y.target);
  close(y.rows.at(-1).adjustedValue,y.target);
 }
 for(const years of [0,1.5,21])assert.throws(()=>calc({years}));
 assert.equal(calc({A:18}).years,40);
 assert.equal(calc({A:60}).years,0);
});
test('other savings compound independently until retirement exactly once',()=>{
 const base=calc({years:3}),y=calc({years:3,O:10000,otherRate:.05});
 close(y.other,26532.98);close(y.gross,base.gross+y.other);close(y.revisedGross,y.target);
 close(y.investment,base.investment);close(y.gap,base.gap-y.other);
 close(calc({O:10000,otherRate:.15,r:.08}).other,163665.37);
 close(calc({O:10000,otherRate:.01,A:60}).other,10000);
 close(calc({O:10000,otherRate:null}).other,10000);
 for(const otherRate of [0,.16,NaN])assert.throws(()=>calc({otherRate}));
});
