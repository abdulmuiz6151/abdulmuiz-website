import test from 'node:test';
import assert from 'node:assert/strict';
import {growth,dca,curves,money,rate} from '../js/investment-engine.js';
const base={P:60000,C:12000,k:4,h:20,n:20,r:.06};
const run=o=>growth({...base,...o});
const near=(a,b)=>assert.ok(Math.abs(a-b)<.005,a+' != '+b);
for(const [r,value] of [[0,300000],[4,494120.59],[5,563353.53],[6,643666.77],[7,736858.55],[8,845011.19]]){
 test('Projection '+r,()=>{const p=run({r:r/100});near(p.value,value);near(p.gain,value-300000);assert.equal(p.fees,0)});
}
for(const k of [1,2,4,12])for(const h of [0,3,20])test('Independent FV '+k+' / '+h,()=>{
 const p=run({k,h});
 let v=60000*1.06**20;
 for(let i=1;i<=h*k;i++)v+=12000/k*1.06**(20-i/k);
 near(p.value,v);assert.equal(p.rows.at(-1)[1],60000+h*12000);
});
test('Deductions',()=>{const p=run({P:1000,C:1200,h:1,n:1,k:1,r:0,entry:.02,annual:.01,top:.03});near(p.fees,65.8);near(p.value,2134.2);near(p.gain,-65.8)});
test('Effective annual fee',()=>near(run({h:0,n:1,r:0,annual:.1}).value,54000));
test('All entry charges',()=>near(run({entry:1,top:1}).value,0));
test('Loss, zero, ties',()=>{assert.ok(run({r:-.05}).gain<0);assert.equal(run({P:0,C:0}).pct,null);assert.equal(run({}).value,run({annual:0,top:0,entry:0}).value)});
for(const args of [{r:-1},{r:Infinity},{n:51},{n:1.5},{h:-1},{n:10},{annual:1},{entry:1.1},{top:-.1},{r:100},{P:-1},{k:0}])test('Reject '+JSON.stringify(args),()=>assert.throws(()=>run(args)));
test('Input validation',()=>{assert.equal(money('500,000,000'),5e8);for(const s of ['1,20','5.999','1e2','-1','x','Infinity'])assert.throws(()=>money(s));for(const s of ['-100','Infinity',''])assert.throws(()=>rate(s))});
test('Recovery',()=>{const p=dca(12000,12,1,curves.recovery);near(p.diff,2705.12);near(p.periodic.value,14705.12);near(p.periodic.units,14705.1159195);near(p.periodic.cost,.816);near(p.periodic.pct,22.54);near(p.rows[5][3],1538.46)});
for(const n of [4,6,12])test('DCA timing '+n,()=>{
 const sim=(path,s=1)=>dca(12000,n,s,path);
 assert.ok(sim(curves.rising).diff<0);assert.ok(sim(curves.falling).diff>0);
 near(sim(Array(12).fill(1)).diff,0);near(sim(curves.recovery,7).diff,sim(curves.recovery).diff);
 assert.equal(sim(curves.rising).rows.filter(r=>r[2]).length,n);
});
test('Zero budget or price',()=>{assert.throws(()=>dca(1,12,0,curves.rising));assert.equal(dca(0,12,1,curves.rising).periodic.cost,null)});
