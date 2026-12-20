(() => {
  document.querySelector('#nav .drop:has(a[href="/kalkulator/#kwsp"]) summary')?.setAttribute('aria-current','page');
  const tools = document.getElementById('ch-tools');
  const cards = Array.from(document.querySelectorAll('[data-select]'));
  function show() {
    const investing = location.hash === '#pelaburan';
    const kwsp = location.hash === '#kwsp';
    const protection = location.hash === '#perlindungan';
    const planning = investing || kwsp || protection || location.hash === '#persaraan';
    const protectionPanel = document.getElementById('protection');
    protectionPanel.hidden = !protection;
    document.getElementById('kwsp-planner').hidden = !kwsp;
    document.getElementById('investment').hidden = !investing;
    const planner = document.getElementById('retirement');
    planner.hidden = investing || kwsp || protection || !planning;
    document.querySelectorAll('.calhub').forEach(el => el.hidden = planning);
    if (planning) {
      (protection ? protectionPanel : kwsp ? document.getElementById("kwsp-planner") : investing ? document.getElementById("investment") : planner).focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
    window.AMTracking?.view();
    tools.hidden = planning || !cards.some(a => a.hash === location.hash);
    if (!tools.hidden) {
      tools.focus({preventScroll:true});
      tools.scrollIntoView({behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', show);
  show();
  window.addEventListener('load', () => {
    if (!tools.hidden && tools.contains(document.activeElement)) tools.scrollIntoView({behavior:'instant'});
  });
  cards.forEach(a => a.addEventListener('click', () => {
    window.AMTracking?.calc('calculator_select', a.dataset.select === 'pelaburan' ? window.AMTracking.investmentId() : a.dataset.select);
    if (a.hash === location.hash) show();
  }));
})();
