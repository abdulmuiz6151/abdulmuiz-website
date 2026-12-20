import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,defaults,describe,formatPct} from '../js/protection-engine.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const base=(changes={})=>calculate({...defaults,...changes});
test('locked mockup default targets and gaps',()=>{
 const m=base();assert.equal(m.monthlyGap,2000);
 assert.deepEqual([m.hibah.target,m.hibah.gap,m.illness.target,m.illness.gap,m.emergency.target,m.emergency.gap],[300000,200000,120000,70000,30000,18000]);
});
test('default chart percentages',()=>{const m=base();assert.deepEqual([m.hibah,m.illness,m.emergency].map(x=>formatPct(x.coverage)),['33.3%','41.7%','40.0%'])});
test('continuing income exceeding expenses does not offset uncovered debt',()=>assert.equal(base({continuing:9000}).hibah.target,60000));
test('no debt',()=>assert.equal(base({debt:0}).hibah.target,240000));
test('zero duration and debt gives zero target',()=>{const m=base({years:0,debt:0,recovery:0,months:0});for(const r of [m.hibah,m.illness,m.emergency]){assert.equal(r.target,0);assert.equal(r.gap,0);assert.equal(r.coverage,null)}});
test('surplus separate and chart capped at 100%',()=>{const x=base({deathCover:500000}).hibah;assert.equal(x.gap,0);assert.equal(x.surplus,200000);assert.equal(x.coverage,100)});
test('zero cover gives 0%',()=>assert.equal(base({illnessCover:0}).illness.coverage,0));
test('exact target produces no gap or surplus',()=>{const r=base({cash:30000}).emergency;assert.equal(r.gap,0);assert.equal(r.surplus,0);assert.equal(r.coverage,100)});
test('cent precision',()=>assert.equal(base({expenses:'100.25',months:3,cash:0}).emergency.target,300.75));
test('large amount without arbitrary maximum',()=>assert.equal(base({expenses:500000000,months:6}).emergency.target,3000000000));
test('invalid input rejected',()=>{for(const val of ['','1,000','abc','1e3',-1,NaN,Infinity,'3.123'])assert.throws(()=>base({expenses:val}))});
test('fractional duration rejected',()=>assert.throws(()=>base({years:2.5})));
test('unsafe arithmetic rejected',()=>assert.throws(()=>base({expenses:Number.MAX_SAFE_INTEGER})));
test('analysis dynamic and no combined target',()=>{const s=describe(base()).join(' ');assert.match(s,/RM200,000/);assert.match(s,/RM70,000/);assert.match(s,/RM18,000/);assert.doesNotMatch(s,/RM288,000/)});
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('all three CAL04 entry points use canonical route',()=>{
 assert.match(read('index.html'),/href="\/kalkulator\/perlindungan-kewangan\/"/);
 assert.match(read('_data/cal00.yml'),/url: \/kalkulator\/perlindungan-kewangan\//);
 assert.match(read('_data/navigation.yml'),/Perlindungan Kewangan, \/kalkulator\/perlindungan-kewangan\//);
 assert.match(read('kalkulator/perlindungan-kewangan/index.html'),/include protection.html/);
});
test('all historic hub links route to the standalone calculators without losing UTMs',()=>{
 const routes={'#persaraan':'persaraan','#pelaburan':'pertumbuhan-pelaburan','#kwsp':'pelaburan-kwsp','#perlindungan':'perlindungan-kewangan'};
 for(const [hash,slug] of Object.entries(routes)){
  const calls=[],location={hash,pathname:'/kalkulator/',search:'?utm_source=test',replace:url=>calls.push(url)};
  vm.runInNewContext(read('js/cal00.js'),{location,document:{},window:{}});
  assert.deepEqual(calls,['/kalkulator/'+slug+'/?utm_source=test']);
 }
 const location={hash:'#kwsp',pathname:'/kalkulator/persaraan/',replace:()=>assert.fail('standalone must not redirect')};
 const document={querySelector:()=>null,querySelectorAll:()=>[]};
 vm.runInNewContext(read('js/cal00.js'),{location,document,window:{}});
});
test('native report lead gate covers CAL04 and sends no financial inputs',()=>{const s=read('js/retirement-leads.js');assert.match(s,/for\(const p of \['rp','iv','kw','pc'\]\)/);assert.match(s,/pc:'PDF Kalkulator Perlindungan'/);assert.match(s,/r.ok&&response\?\.created===true/);const body=s.match(/body:JSON.stringify\(\{([^}]+)\}\)/)[1];assert.doesNotMatch(body,/salary|balance|expenses|cash|income|investment|amount/);});
test('reject fractional cents and amounts beyond cent precision',()=>{
  for(const cash of [0.123,'0.123','80000000000000.01'])assert.throws(()=>base({cash}));
});

