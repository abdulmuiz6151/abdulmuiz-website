/* AM-OPT-01C: only fixed analytics metadata; no inputs, amounts, names or contact details. */
(() => {
  'use strict';
  const ids = new Set(['persaraan','compound','dca','comparison','kwsp','perlindungan']);
  const events = new Set(['calculator_view','calculator_select','calculator_start','calculator_calculate',
    'calculator_analysis_view','calculator_cross_navigation','report_request','laporan_pdf_jana',
    'laporan_pdf_muat_turun','report_print','report_share','lead_form_open','lead_borang']);
  const actions = new Set(['save','print','share','contact']);
  const started = new Set();
  let visible;
  function send(event, params = {}) {
    try { if (typeof window.gtag === 'function') window.gtag('event', event, params); } catch (_) { /* Analytics must not block the site. */ }
  }
  function calc(event, id, action) {
    if (!events.has(event) || !ids.has(id)) return;
    const params = {calculator:id, kalkulator:id};
    if (actions.has(action)) params.report_action = action;
    send(event, params);
  }
  function investmentId() {
    const tab = document.querySelector('#iv-tabs [aria-selected="true"]');
    return ({'iv-tab0':'compound','iv-tab1':'dca','iv-tab2':'comparison'})[tab?.id] || 'compound';
  }
  function active() {
    const path = location.pathname.replace(/\/$/,'');
    if (path === '/kalkulator/pertumbuhan-pelaburan') return investmentId();
    const direct = {'/kalkulator/persaraan':'persaraan','/kalkulator/pelaburan-kwsp':'kwsp','/kalkulator/perlindungan-kewangan':'perlindungan'}[path];
    if (direct) return direct;
    if (!/^\/kalkulator\/?$/.test(location.pathname)) return null;
    const route = location.hash;
    if (route === '#pelaburan') return investmentId();
    const id = route.slice(1);
    return ['persaraan','kwsp','perlindungan'].includes(id) ? id : null;
  }
  function view(id = active()) {
    if (id === visible) return;
    visible = id;
    if (ids.has(id)) calc('calculator_view', id);
    else if (/^\/kalkulator\/?$/.test(location.pathname)) send('calculator_hub_view');
  }
  function start(id) {
    if (!ids.has(id) || started.has(id)) return;
    started.add(id); calc('calculator_start', id);
  }
  function complete(id) {
    start(id); calc('calculator_calculate', id); calc('calculator_analysis_view', id);
  }
  // Fixed tags are rendered by wa.html. Never forward the WhatsApp URL or message.
  function whatsapp(url, appointment = false) {
    try {
      const u = new URL(url, location.href);
      if (!(u.hostname === 'wa.me' && /^\/\d+$/.test(u.pathname) ||
            u.hostname === 'api.whatsapp.com' && u.pathname === '/send' && /^\d+$/.test(u.searchParams.get('phone') || ''))) return;
      const raw = decodeURIComponent(u.hash.slice(1));
      const tag = /^[\p{L}\p{M}0-9 .·&/’'()_-]{1,90}$/u.test(raw) && !/\d{5,}/.test(raw) ? raw : 'Tiada tag';
      const [topik, sumber = ''] = tag.split(' · ');
      const id = active();
      const params = {topik,sumber,tag_wa:tag,halaman:location.pathname,transport_type:'beacon'};
      if (id) Object.assign(params,{calculator:id,kalkulator:id});
      send('whatsapp_klik',params);
      if (appointment || topik === 'Temu Janji') send('appointment_click',params);
    } catch (_) {}
  }
  window.AMTracking = Object.freeze({calc,active,investmentId,view,start,complete,whatsapp,
    contactLead:()=>send('contact_form_success',{report_action:'contact'})});
})();
