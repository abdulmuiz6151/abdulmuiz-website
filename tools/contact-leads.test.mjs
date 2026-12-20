import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../cloudflare/komen/src/index.js';
import {buildLead,topicForPath,whatsappLink,submitLead} from '../js/contact-leads.js';
import {campaignValues,rememberCampaign,leadPage} from '../js/lead-attribution.js';
const input={nama:'QA Fixture',telefon:'0129483726',emel:'',pdpa:true,topik:'grow',tujuan:'appointment',negeri:'Perak',mesej:'Private message only for WhatsApp'};
test('lead maps validated fields to the existing D1 API, not financial inputs or message',()=>{
 const a=buildLead(input,'/perkhidmatan/grow/',{utm_source:'facebook',utm_campaign:'retirement_2027'},1500);
 assert.equal(a.payload.sumber,'Temu Janji · GROW · Perak');
 assert.equal(a.payload.telefon,'60129483726');
 assert.equal(a.payload.halaman,'/perkhidmatan/grow/?utm_source=facebook&utm_campaign=retirement_2027');
 assert.equal(a.payload.setuju,true);
 assert.doesNotMatch(JSON.stringify(a.payload),/Private message/);
 assert.match(decodeURIComponent(whatsappLink('601112118547',a)),/Private message only for WhatsApp/);
 assert.equal(topicForPath('/kalkulator/pelaburan-kwsp/'),'kwsp');
 assert.equal(topicForPath('/perkhidmatan/secure/'),'secure');
 assert.equal(topicForPath('/perkhidmatan/protect/'),'protect');
});
test('requires consent, valid phone and email; rejects honeypot',()=>{
 for(const [patch,field] of [[{pdpa:false},'pdpa'],[{telefon:'abc'},'telefon'],[{emel:'test@example.com'},'emel'],[{nama:'1'},'nama']])assert.equal(buildLead({...input,...patch},'/',{},1500).field,field);
 assert.equal(buildLead({...input,botcheck:'spam'},'/',{},1500).spam,true);
});
test('campaign whitelist, bounded page and session propagation',()=>{
 let val='';const storage={setItem:(k,v)=>val=v,getItem:()=>val};
 assert.deepEqual(rememberCampaign('?utm_source=facebook&utm_campaign=Q1',storage),{utm_source:'facebook',utm_campaign:'Q1'});
 assert.deepEqual(rememberCampaign('',storage),{utm_source:'facebook',utm_campaign:'Q1'});
 assert.deepEqual(campaignValues('?utm_source=jane%40mail.com&utm_campaign=bad%20data&name=private'),{});
 assert.equal(leadPage('/kalkulator/?name=private#x',{utm_source:'instagram'}),'/kalkulator/?utm_source=instagram');
 assert.ok(leadPage('/'+ 'a'.repeat(195),{utm_medium:'social'}).length<=200);
});
test('actual Worker accepts the common payload: D1 row, duplicate and invalid consent',async()=>{
 const db=new DatabaseSync(':memory:');
 const DB={prepare(sql){const call=(args=[])=>({first:async()=>db.prepare(sql).get(...args)??null,run:async()=>db.prepare(sql).run(...args)});return {...call(),bind:(...args)=>call(args)}},batch:async cmds=>Promise.all(cmds.map(c=>c.run()))};
 const env={DB,SITE:'https://abdulmuiz.my',ADMIN_KEY:'fixture-only'},ctx={waitUntil(){}};
 const fetcher=async(url,opts)=>worker.fetch(new Request(url,{...opts,headers:{...opts.headers,origin:env.SITE,'cf-connecting-ip':'192.0.2.35'}}),env,ctx);
 const api='https://fixture.invalid/api/lead';
 const p=buildLead(input,'/perkhidmatan/grow/',{utm_source:'facebook'},1500).payload;
 assert.equal((await submitLead(api,p,fetcher)).status,'created');
 assert.equal((await submitLead(api,p,fetcher)).status,'unconfirmed');
 assert.equal((await submitLead(api,{...p,setuju:false},fetcher)).status,'invalid');
 assert.equal((await submitLead(api,{...p,masa:100},fetcher)).status,'unconfirmed');
 const rows=db.prepare('SELECT sumber,halaman,telefon FROM leads').all();
 assert.equal(rows.length,1);assert.equal(rows[0].sumber,'Temu Janji · GROW · Perak');assert.equal(rows[0].halaman,'/perkhidmatan/grow/?utm_source=facebook');
 db.close();
});
test('network failure and non-created response never become confirmed leads',async()=>{
 assert.equal((await submitLead('',{})).status,'unavailable');
 assert.equal((await submitLead('https://fixture.invalid',{},async()=>{throw Error('offline')})).status,'unavailable');
 assert.equal((await submitLead('https://fixture.invalid',{},async()=>Response.json({ok:true}))).status,'unconfirmed');
 const source=readFileSync(new URL('../js/contact-leads.js',import.meta.url),'utf8');
 assert.match(source,/result.status==='created'[\s\S]*?AMTracking\?\.contactLead\(\)/);
 assert.doesNotMatch(source,/localStorage/);
});
