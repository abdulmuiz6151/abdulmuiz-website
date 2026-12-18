/* Halaman PROTECT / AIA PUBLIC Takaful: tab kategori, kad flip, animasi skrol */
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

  // ---------- kad flip ----------
  document.querySelectorAll('.pt-card').forEach(function (c) {
    var front = c.querySelector('.pt-front'), back = c.querySelector('.pt-back');
    function set(on) {
      c.classList.toggle('on', on);
      front.setAttribute('aria-expanded', on ? 'true' : 'false');
      back.setAttribute('aria-hidden', on ? 'false' : 'true');
      front.tabIndex = on ? -1 : 0;
      back.querySelectorAll('a,button').forEach(function (x) { x.tabIndex = on ? 0 : -1; });
    }
    set(false);
    front.addEventListener('click', function () {
      set(true);
      var dl = back.querySelector('a'); if (dl) setTimeout(function () { dl.focus({ preventScroll: true }); }, 300);
      if (window.gtag) gtag('event', 'aia_kad_buka', { pelan: c.querySelector('.pt-name').textContent });
    });
    back.querySelector('.pt-back-btn').addEventListener('click', function () { set(false); front.focus({ preventScroll: true }); });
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
