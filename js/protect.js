/* Halaman PROTECT / AIA PUBLIC Takaful: tab kategori, jejak klik, animasi skrol */
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- tab kategori (tanpa JS: semua kategori dipapar bersusun) ----------
  var sec = document.getElementById('pelan');
  var tabs = sec ? sec.querySelector('.pt-tabs') : null;
  function pilih(id, fokus) {
    if (!tabs) return;
    tabs.querySelectorAll('[data-tab]').forEach(function (b) {
      var on = b.dataset.tab === id;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on && fokus) b.focus();
    });
    sec.querySelectorAll('.pt-grp').forEach(function (g) { g.hidden = g.dataset.grp !== id; });
  }
  if (tabs) {
    tabs.hidden = false;
    sec.classList.add('js-tabs');
    pilih(tabs.querySelector('[data-tab]').dataset.tab);
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (b) pilih(b.dataset.tab);
    });
    tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var bs = Array.prototype.slice.call(tabs.querySelectorAll('[data-tab]'));
      var i = bs.indexOf(document.activeElement); if (i < 0) return;
      i = (i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length;
      pilih(bs[i].dataset.tab, true); e.preventDefault();
    });
    // pautan "Lihat pelan ..." dari bahagian edukasi
    document.querySelectorAll('a[data-tab]').forEach(function (a) {
      a.addEventListener('click', function () { pilih(a.dataset.tab); });
    });
  }

  // ---------- klik di mana-mana pada kad = buka "Maklumat penuh" ----------
  document.querySelectorAll('.pt-card').forEach(function (c) {
    var rb = c.querySelector('.pt-ribbon'); if (!rb) return;
    c.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;            // pautan sendiri (WhatsApp / reben) jalan seperti biasa
      if (window.getSelection && String(getSelection()).length) return; // pengguna sedang pilih teks
      rb.click();
    });
  });

  // ---------- jejak klik "Maklumat penuh" (GA4) ----------
  document.querySelectorAll('.pt-ribbon').forEach(function (a) {
    a.addEventListener('click', function () { if (window.gtag) gtag('event', 'aia_maklumat_penuh', { pelan: a.dataset.pelan }); });
  });

  // ---------- muncul semasa skrol ----------
  if ('IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target, i = Array.prototype.indexOf.call(t.parentNode.children, t);
        t.style.transitionDelay = Math.min(i, 5) * 90 + 'ms';
        t.classList.remove('rv-wait'); io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) {
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rv-wait'); io.observe(el); }
    });
  }
})();
