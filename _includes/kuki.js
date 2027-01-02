(function(w,d){
var K='am-kuki',GA='{{ site.google_analytics }}',D='am-data',sudah=false;
function baca(k){try{return localStorage.getItem(k)}catch(e){return null}}
function tulis(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
function muat(){if(!GA)return;w['ga-disable-'+GA]=false;if(sudah)return;sudah=true;w.dataLayer=w.dataLayer||[];w.gtag=function(){w.dataLayer.push(arguments)};w.gtag('js',new Date());w.gtag('config',GA);var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA;d.head.appendChild(s)}
function henti(){if(GA)w['ga-disable-'+GA]=true;d.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();if(/^_ga/.test(n))['','; domain='+location.hostname,'; domain=.'+location.hostname.replace(/^www\./,'')].forEach(function(x){d.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+x})})}
w.amKuki={izin:function(){return baca(K)},pilih:function(v){tulis(K,v);v==='ya'?muat():henti();d.dispatchEvent(new CustomEvent('am-kuki',{detail:v}))}};
// Kunci padam bagi borang dan komen yang dihantar dari pelayar ini. Tiada nama atau nombor di dalamnya.
w.amData={senarai:function(){try{var a=JSON.parse(baca(D)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},simpan:function(x){if(!x||!x.k)return;var a=w.amData.senarai();a.push({j:x.j,id:x.id,k:x.k,t:Date.now()});tulis(D,JSON.stringify(a.slice(-50)))},kosong:function(){tulis(D,null);tulis('am_lead',null)}};
if(baca(K)==='ya')muat();
})(window,document);