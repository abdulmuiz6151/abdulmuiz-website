(() => {
  const routes = {'#persaraan':'/kalkulator/persaraan/','#pelaburan':'/kalkulator/pertumbuhan-pelaburan/','#kwsp':'/kalkulator/pelaburan-kwsp/','#perlindungan':'/kalkulator/perlindungan-kewangan/'};
  const hub = /^\/kalkulator\/?$/.test(location.pathname);
  function legacyRoute() {
    if (!hub || !Object.hasOwn(routes,location.hash)) return false;
    location.replace(routes[location.hash] + location.search);
    return true;
  }
  if (legacyRoute()) return;
  if (hub) window.addEventListener('hashchange',legacyRoute);
  document.querySelector('#nav .drop:has(a[href="/kalkulator/pelaburan-kwsp/"]) summary, #nav .drop:has(a[href="/en/calculators/epf-investment/"]) summary')?.setAttribute('aria-current','page');
  document.querySelectorAll('[data-select]').forEach(a => a.addEventListener('click', () => {
    window.AMTracking?.calc('calculator_select',a.dataset.select === 'pelaburan' ? 'compound' : a.dataset.select);
  }));
  window.AMTracking?.view();
})();
