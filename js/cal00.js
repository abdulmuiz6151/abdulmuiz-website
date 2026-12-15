(() => {
  document.querySelector('#nav .drop:has(a[href="/kalkulator/#kwsp"]) summary')?.setAttribute('aria-current','page');
  const tools = document.getElementById('ch-tools');
  const cards = Array.from(document.querySelectorAll('[data-select]'));
  function show() {
    const planning = location.hash === '#persaraan';
    const planner = document.getElementById('retirement');
    planner.hidden = !planning;
    document.querySelectorAll('.calhub').forEach(el => el.hidden = planning);
    if (planning) {
      planner.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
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
  window.gtag?.('event', 'calculator_hub_view');
  cards.forEach(a => a.addEventListener('click', () => {
    window.gtag?.('event', 'calculator_select', {calculator:a.dataset.select});
    if (a.hash === location.hash) show();
  }));
})();