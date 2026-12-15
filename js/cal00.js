(() => {
  const tools = document.getElementById('ch-tools');
  const cards = Array.from(document.querySelectorAll('[data-select]'));
  function show() {
    tools.hidden = !cards.some(a => a.hash === location.hash);
    if (!tools.hidden) {
      tools.focus({preventScroll:true});
      tools.scrollIntoView({behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', show);
  show();
  window.gtag?.('event', 'calculator_hub_view');
  cards.forEach(a => a.addEventListener('click', () => {
    window.gtag?.('event', 'calculator_select', {calculator:a.dataset.select});
    if (a.hash === location.hash) show();
  }));
})();