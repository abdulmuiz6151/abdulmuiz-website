import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import worker from '../cloudflare/komen/src/index.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('js/analytics.js');
function setup(hash='',path='/kalkulator/'){
 const events=[],location={hash,pathname:path,href:'https://abdulmuiz.my'+path+hash};
 let tab='iv-tab0';
 const window={gtag:(...args)=>events.push(JSON.parse(JSON.stringify(args)))};
 vm.runInNewContext(source,{window,location,document:{querySelector:()=>({id:tab})},URL});
 return {a:window.AMTracking,events,location,tab:id=>tab=id,window};
}
const modules=['persaraan','compound','dca','comparison','kwsp','perlindungan'];
for(const id of modules)test(id+' canonical conversion funnel',()=>{
 const {a,events}=setup();a.start(id);a.start(id);a.complete(id);
 for(const event of ['report_request','laporan_pdf_jana','lead_form_open','lead_borang','laporan_pdf_muat_turun'])a.calc(event,id,'save');
 assert.equal(events.length,8);
 assert.deepEqual(events.map(e=>e[1]),['calculator_start','calculator_calculate','calculator_analysis_view','report_request','laporan_pdf_jana','lead_form_open','lead_borang','laporan_pdf_muat_turun']);
 for(const [,event,p] of events){assert.equal(p.calculator,id);assert.equal(p.kalkulator,id);assert.ok(Object.keys(p).every(k=>['calculator','kalkulator','report_action'].includes(k)))}
});
test('direct links, tab changes and repeat rendering do not double count views',()=>{
 const {a,events,location,tab}=setup();
 a.view();a.view();location.hash='#persaraan';a.view();a.view();
 location.hash='#pelaburan';a.view();tab('iv-tab1');a.view();tab('iv-tab2');a.view();a.view();
 location.hash='#kwsp';a.view();location.hash='#perlindungan';a.view();location.hash='';a.view();
 assert.deepEqual(events.map(e=>e[2].calculator||e[1]),['calculator_hub_view',...modules,'calculator_hub_view']);
});
test('standalone canonical routes retain module attribution and do not emit hub views',()=>{
 for(const [path,id] of [['persaraan','persaraan'],['pertumbuhan-pelaburan','compound'],['pelaburan-kwsp','kwsp'],['perlindungan-kewangan','perlindungan']]){
   const {a,events,tab}=setup('','/kalkulator/'+path+'/');
   assert.equal(a.active(),id);a.view();a.view();
   assert.deepEqual(events.map(e=>[e[1],e[2].calculator]),[['calculator_view',id]]);
   if(id==='compound'){tab('iv-tab1');a.view();assert.equal(events.at(-1)[2].calculator,'dca')}
 }
});
test('invalid events or IDs never send arbitrary personal inputs',()=>{
 const {a,events}=setup();a.calc('lead_borang','person@example.org','0134567890');a.calc('arbitrary','dca');a.calc('lead_borang','dca','secret@example.org');assert.deepEqual(events,[['event','lead_borang',{calculator:'dca',kalkulator:'dca'}]]);
});
test('WhatsApp intent is distinct from confirmed appointment and strips message',()=>{
 const {a,events}=setup('#pelaburan');
 a.whatsapp('https://wa.me/60123456789?text=PRIVATE%20AMOUNT%20500000#Temu%20Janji%20%C2%B7%20Kalkulator');
 a.whatsapp('https://wa.me/?text=share');a.whatsapp('https://evilwhatsapp.com/60123456789');
 assert.deepEqual(events.map(e=>e[1]),['whatsapp_klik','appointment_click']);assert.equal(events[0][2].calculator,'compound');assert.doesNotMatch(JSON.stringify(events),/PRIVATE|500000|60123456789/);
});
test('missing or failing analytics never interrupts calculator',()=>{
 const {a,window}=setup();window.gtag=()=>{throw Error('blocked')};assert.doesNotThrow(()=>a.complete('dca'));delete window.gtag;assert.doesNotThrow(()=>a.calc('lead_borang','dca'));
});
test('rendering hooks remain success-only; no broad legacy submit tracker',()=>{
 assert.doesNotMatch(read('js/main.js'),/kalkulator_kira/);
 for(const path of ['retirement','investment','kwsp','protection'])assert.match(read('js/'+path+'.js'),/AMTracking\?\.complete/);
 assert.match(read('js/report.js'),/dataset.analyticsCalculator=calculator/);
 assert.match(read('js/retirement-leads.js'),/r.ok&&response\?\.created===true/);
});
test('actual Worker + SQLite: database insert, duplicate, concurrent duplicate, spam and invalid requests',async()=>{
 const db=new DatabaseSync(':memory:');
 const DB={prepare(sql){const call=(args=[])=>({first:async()=>db.prepare(sql).get(...args)??null,run:async()=>db.prepare(sql).run(...args)});return {...call(),bind:(...args)=>call(args)}},batch:async cmds=>Promise.all(cmds.map(c=>c.run()))};
 const env={DB,SITE:'https://abdulmuiz.my',ADMIN_KEY:'fixture-only'};
 const ctx={waitUntil(){}};
 const submit=async changes=>{const req=new Request('https://fixture.invalid/api/lead',{method:'POST',headers:{origin:env.SITE,'content-type':'application/json','cf-connecting-ip':'192.0.2.1'},body:JSON.stringify({nama:'QA Fixture',telefon:'60129483726',emel:'',setuju:true,sumber:'PDF Kalkulator Pelaburan',halaman:'/kalkulator/#pelaburan',masa:1500,...changes})});const res=await worker.fetch(req,env,ctx);return [res.status,await res.json()]};
 const [kod,{padam,...baru}]=await submit({});assert.deepEqual([kod,baru],[200,{ok:true,created:true}]);assert.equal(padam.j,'lead');assert.match(padam.k,/^[a-f0-9]{40}$/);
 assert.deepEqual(await submit({}),[200,{ok:true}]);
 const pair=await Promise.all([submit({sumber:'PDF Kalkulator KWSP'}),submit({sumber:'PDF Kalkulator KWSP'})]);assert.equal(pair.filter(([,body])=>body.created===true).length,1);
 assert.deepEqual(await submit({laman_web:'bot'}),[200,{ok:true}]);assert.deepEqual(await submit({masa:100}),[200,{ok:true}]);assert.equal((await submit({setuju:false}))[0],400);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM leads').get().n,2);db.close();
});
