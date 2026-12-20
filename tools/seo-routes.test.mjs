import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const modules=[['persaraan','retirement'],['pertumbuhan-pelaburan','investment'],['pelaburan-kwsp','kwsp'],['perlindungan-kewangan','protection']];
test('one standalone visible H1, unique metadata, crawlable direct links',()=>{
 const titles=new Set(),descs=new Set();
 for(const [slug,inc] of modules){
  const url='/kalkulator/'+slug+'/',html=read('kalkulator/'+slug+'/index.html'),partial=read('_includes/'+inc+'.html');
  assert.ok(html.includes('permalink: '+url));
  assert.ok(html.includes('layout: calculator'));
  titles.add(html.match(/^title: (.+)$/m)[1]);descs.add(html.match(/^description: (.+)$/m)[1]);
  assert.ok(html.includes('{% include '+inc+'.html %}'));
  assert.equal((partial.match(/<h1\b/g)||[]).length,1);
  assert.doesNotMatch(partial,/<section[^>]*\bhidden\b/);
  assert.ok(read('index.html').includes('href="'+url+'"'));
  assert.ok(read('_data/navigation.yml').includes(url));
  assert.ok(read('_data/cal00.yml').includes(url));
 }
 assert.equal(titles.size,4);assert.equal(descs.size,4);
 const hub=read('kalkulator/index.html');
 assert.equal((hub.match(/<h1\b/g)||[]).length,1);
 for(const [,inc] of modules)assert.ok(!hub.includes('include '+inc+'.html'));
 assert.match(hub,/href="\{\{ c.url \}\}"/);
});
test('shared dialog and approved CTA remain available on all four pages',()=>{
 const layout=read('_layouts/calculator.html');
 assert.match(layout,/layout: default/);
 assert.match(layout,/include calculator-lead.html/);
 assert.match(layout,/include am-cta-001.html/);
 assert.match(layout,/penafian-popup.js/);
 assert.match(read('_includes/calculator-lead.html'),/<dialog id="am-lead"/);
 assert.match(read('_includes/calculator-lead.html'),/retirement-leads.js/);
 for(const [,inc] of modules)assert.doesNotMatch(read('_includes/'+inc+'.html'),/id="am-lead"/);
});
test('canonical origin and automated sitemap remain configured',()=>{
 assert.match(read('_config.yml'),/^url: "https:\/\/abdulmuiz.my"/m);
 assert.match(read('_config.yml'),/- jekyll-sitemap/);
 assert.match(read('robots.txt'),/Sitemap: \{\{ site.url \}\}\/sitemap.xml/);
 assert.match(read('_includes/head.html'),/\{% seo %\}/);
});
test('retirement handoff still passes session storage locally, never via query string',()=>{
 assert.match(read('js/retirement.js'),/handoff\(x,out,sessionStorage\)/);
 assert.match(read('js/retirement.js'),/location.assign\('\/kalkulator\/pertumbuhan-pelaburan\/'\)/);
 assert.match(read('js/investment.js'),/sessionStorage.getItem\('am.retirement.v1'\)/);
 assert.match(read('js/retirement.js'),/function enter\(\).*location.pathname/);
 assert.match(read('js/investment.js'),/isInvestmentPage\(\)/);
});
test('hub view and selection preserved, hash changes redirect from hub only',()=>{
 let callback,click;const calls=[],events=[];
 const location={pathname:'/kalkulator/',hash:'',search:'',replace:x=>calls.push(x)};
 const document={querySelector:()=>null,querySelectorAll:()=>[{dataset:{select:'pelaburan'},addEventListener:(_,fn)=>click=fn}]};
 const window={AMTracking:{view:()=>events.push('view'),calc:(...args)=>events.push(args)},addEventListener:(_,fn)=>callback=fn};
 vm.runInNewContext(read('js/cal00.js'),{document,location,window});
 click();location.hash='#kwsp';callback();
 assert.equal(events[0],'view');assert.equal(events[1][0],'calculator_select');assert.equal(events[1][1],'compound');
 assert.deepEqual(calls,['/kalkulator/pelaburan-kwsp/']);
});
