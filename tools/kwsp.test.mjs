import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BASIC,eligible,simulate,DEFAULT} from '../js/kwsp-engine.js';
test('2027 age lookup',()=>{assert.equal(BASIC[40],82400);assert.equal(BASIC[54],213000);assert.equal(Object.keys(BASIC).length,38)});
test('initial eligibility',()=>assert.equal(eligible(300000,40),65280));
test('negative surplus, minimum and age',()=>{assert.equal(eligible(82400,40),0);assert.equal(eligible(84000,40),0);assert.equal(eligible(1e7,55),0)});
const m=simulate(DEFAULT);
test('locked sample annual transfers',()=>assert.deepEqual(m.rows.slice(0,4).map(r=>r.paid),[75000,20000,20000,0]));
test('12 cycles total capital',()=>{assert.equal(m.cycles,12);assert.equal(m.last.capital,115000)});
test('maximum path recomputes after each quarter',()=>{assert.equal(Math.round(m.rows[0].max),174000);assert.equal(Math.round(m.rows[1].max),130829);assert.equal(Math.round(m.rows[2].max),130646)});
test('contribution increase',()=>{assert.equal(Math.round(m.rows[0].contributed),12420);assert.equal(Math.round(m.rows[1].contributed),13041)});
test('initial and final fund values',()=>{assert.equal(Math.round(m.rows[0].value),80390);assert.equal(Math.round(m.last.value),508484)});
test('final comparator and ROI',()=>{assert.equal(Math.round(m.last.balance),1279481);assert.equal(Math.round(m.last.base),1602772);assert.equal(m.last.roi.toFixed(1),'342.2')});
test('55 transition',()=>{assert.equal(m.rows[15].max,null);assert.equal(m.rows[15].paid,0);assert.equal(Math.round(m.rows[15].contributed),34427)});
test('equal rates and zero fees preserve combined wealth',()=>{const a=simulate({...DEFAULT,returnRate:DEFAULT.dividend});assert.ok(Math.abs(a.last.base-a.last.combined)<1e-6)});
test('no transfers',()=>{const a=simulate({...DEFAULT,initial:0,annual:0});assert.equal(a.last.capital,0);assert.equal(a.last.roi,null);assert.equal(a.last.combined,a.last.base)});
test('no planned transfer exceeds simulated cap',()=>{const a=simulate({...DEFAULT,annual:1e7});assert.ok(a.quarters.every(q=>q.paid<=(q.eligible??0)+1e-6))});
test('negative returns and fees reduce investment value',()=>{assert.ok(simulate({...DEFAULT,returnRate:-8}).last.value<115000);assert.ok(simulate({...DEFAULT,entry:3,top:2,annualFee:1,switchFee:2,switchYear:3}).last.value<m.last.value)});
test('input rejection',()=>{for(const x of [{age:55},{initial:66000},{salary:NaN},{frequency:12},{period:21},{raise:101}])assert.throws(()=>simulate({...DEFAULT,...x}))});
test('annual frequency includes initial',()=>{const a=simulate({...DEFAULT,frequency:1});assert.equal(a.cycles,3);assert.equal(a.last.capital,100000)});
test('near 55 transfers cease',()=>{const a=simulate({...DEFAULT,age:54,balance:300000,initial:20000,period:3});assert.equal(a.rows[1].paid,0);assert.equal(a.rows[1].max,null)});
import {readFileSync} from 'node:fs';
test('All 38 fixed 2027 entries match site data',()=>{
 const data=readFileSync(new URL('../_data/simpanan_asas.yml',import.meta.url),'utf8');
 const row=data.split('2027-01-01')[1].match(/nilai: \{([^}]+)\}/)[1];
 assert.deepEqual(BASIC,Object.fromEntries(row.split(',').map(v=>v.trim().split(': ').map(Number))));
});
test('Semiannual initial replaces first event',()=>assert.equal(simulate({frequency:2}).last.capital,110000));
test('No balances or income',()=>assert.equal(simulate({balance:0,salary:0,initial:0}).last.combined,0));
test('One switching deduction after last monthly growth',()=>{
 const v=simulate({retire:41,period:1,initial:10000,annual:4000,frequency:2,returnRate:0,entry:2,top:3,switchFee:5,switchYear:1});
 assert.equal(v.last.value,(9800+1940)*.95);
 assert.equal(v.fees,260+587);
});
test('Effective annual fee on opening transfer',()=>assert.ok(Math.abs(simulate({retire:41,period:1,annual:0,returnRate:0,annualFee:1}).last.value-59400)<1e-6));
test('Reject unsafe amounts and incomplete switches',()=>{
 for(const x of [{balance:1e14},{age:18,retire:75,initial:0,raise:100},{salary:5.001},{switchFee:2}])assert.throws(()=>simulate(x));
});
test('Boundary and rounding',()=>{
 assert.equal(eligible(82400+3333.33,40),0);
 assert.ok(eligible(82400+3333.34,40)>=1000);
 assert.deepEqual(m.rows.slice(0,3).map(r=>[Math.round(r.balance),Math.round(r.value)]),[[250522,80390],[256985,107812],[264471,137427]]);
 assert.equal(Math.round(m.last.combined),1787965);
});
