/* Halaman SECURE / i-Lindung: kalkulator sebut harga, salin kod, promosi bertarikh, animasi skrol */
(function () {
  var EN = document.documentElement.lang === 'en';
  function T(bm, en) { return EN ? en : bm; }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- promosi: sembunyi selepas tarikh tamat ----------
  var promo = document.getElementById('promosi');
  if (promo && Date.now() > Date.parse(promo.dataset.tamat)) promo.hidden = true;

  // ---------- muncul semasa skrol + kiraan ----------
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
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var to = +el.dataset.count, t0 = null;
      function step(ts) { t0 = t0 || ts; var k = Math.min(1, (ts - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
      el.textContent = 0; requestAnimationFrame(step);
    });
  }

  // ---------- salin kod affiliate ----------
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.dataset.copy, old = b.textContent;
      function done() { b.textContent = T('Disalin ✓', 'Copied ✓'); setTimeout(function () { b.textContent = old; }, 1800); }
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done);
      else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); }
    });
  });

  // ---------- kalkulator ----------
  var form = document.getElementById('sc-form');
  var dataEl = document.getElementById('sc-kadar');
  if (!form || !dataEl) return;
  var K = JSON.parse(dataEl.textContent);
  var umur = document.getElementById('sc-umur'), umurN = document.getElementById('sc-umur-n');
  var cover = document.getElementById('sc-cover'), coverV = document.getElementById('sc-cover-v');
  var anbTxt = document.getElementById('sc-anb'), out = document.getElementById('sc-out'), more = document.getElementById('sc-more');
  var waBtn = document.getElementById('sc-wa');
  var imgL = document.querySelector('.sc-plan.hibah img'), imgC = document.querySelector('.sc-plan.pk img');

  function rm(n, dp) { return 'RM' + n.toLocaleString('en-MY', { minimumFractionDigits: dp, maximumFractionDigits: dp }); }
  function val(name) { return form.querySelector('input[name=' + name + ']:checked').value; }
  function clampAge(v) { v = Math.round(+v); if (!isFinite(v)) v = 30; return Math.max(+umur.min, Math.min(+umur.max, v)); }
  function syncLabels() {
    anbTxt.textContent = T('Umur hari jadi akan datang: ', 'Age next birthday: ') + (+umur.value + 1);
    coverV.textContent = rm(+cover.value, 0);
  }
  umur.addEventListener('input', function () { umurN.value = umur.value; syncLabels(); });
  umurN.addEventListener('change', function () { umur.value = umurN.value = clampAge(umurN.value); syncLabels(); });
  cover.addEventListener('input', syncLabels);
  syncLabels();

  function card(cls, img, lbl, name, rate, sa, note) {
    var yr = Math.round(rate * sa / 1000 * 100) / 100;
    return '<article class="sc-card ' + cls + '"><img src="' + img + '" alt="" width="830" height="300">' +
      '<div class="bd"><p class="lbl">' + lbl + '</p><h3>' + name + '</h3>' +
      '<p class="amt">' + rm(yr, 2) + ' <small>' + T('/ tahun', '/ year') + '</small></p>' +
      '<p class="per">≈ ' + rm(yr / 12, 2) + T(' sebulan · ', ' a month · ') + rm(yr / 365, 2) + T(' sehari</p>', ' a day</p>') +
      '<p class="cv">' + T('Perlindungan', 'Cover') + ' <b>' + rm(sa, 0) + '</b>' + (note ? '<br><small>' + note + '</small>' : '') + '</p></div></article>';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    umur.value = umurN.value = clampAge(umurN.value); syncLabels();
    var j = val('jantina'), r = val('rokok'), anb = +umur.value + 1, sa = +cover.value;
    var lRate = K.lindung[j][anb - 1], cRate = K.cegah[j + r][anb - 1];
    if (anb < K.umur_masuk_min || anb > K.umur_masuk_maks) {
      out.innerHTML = '<div class="sc-wait"><p>' + T('Permohonan baharu dibuka untuk umur hari jadi akan datang ' + K.umur_masuk_min + ' hingga ' + K.umur_masuk_maks + ' tahun.', 'New applications are open for age next birthday ' + K.umur_masuk_min + ' to ' + K.umur_masuk_maks + '.') + '</p></div>';
      more.hidden = true; return;
    }
    var lYr = Math.round(lRate * sa / 10) / 100, cYr = Math.round(cRate * sa / 10) / 100;
    var prof = EN ? (j === 'L' ? 'Male' : 'Female') + ', age ' + umur.value + ' (next birthday ' + anb + '), ' + (r === 'R' ? 'smoker' : 'non-smoker') : (j === 'L' ? 'Lelaki' : 'Perempuan') + ', umur ' + umur.value + ' (hari jadi akan datang ' + anb + '), ' + (r === 'R' ? 'perokok' : 'bukan perokok');
    out.innerHTML = '<div class="sc-res">' +
      card('hibah', imgL.currentSrc || imgL.src, T('Pelan Hibah', 'Hibah Plan'), 'PruBSN Lindung Famili', lRate, sa, T('Kematian &amp; TPD + tambahan kemalangan', 'Death &amp; TPD + extra accident cover')) +
      card('pk', imgC.currentSrc || imgC.src, T('Pelan Penyakit Kritikal', 'Critical Illness Plan'), 'PruBSN Cegah Famili', cRate, sa, T('43 penyakit kritikal + manfaat kematian', '43 critical illnesses + death benefit')) +
      '<div class="sc-total"><span>' + T('Ambil kedua-dua pelan', 'Take both plans') + '</span><b>' + rm(lYr + cYr, 2) + T(' / tahun', ' / year') + '</b></div>' +
      '<p class="sc-prof">' + T('Profil: ', 'Profile: ') + prof + T('. Dipotong setahun sekali daripada KWSP. Anggaran sahaja.', '. Deducted once a year from your EPF. Estimate only.') + '</p></div>';
    more.hidden = false;
    if (waBtn) {
      var u = new URL(waBtn.href);
      u.searchParams.set('text', EN ? "(abdulmuiz.my EN) Hi Mu'iz, I calculated an i-Lindung quote on your site: " + prof + ', cover ' + rm(sa, 0) +
        '. Lindung Famili ' + rm(lYr, 2) + '/year, Cegah Famili ' + rm(cYr, 2) + '/year. Can you help me register?' : "(abdulmuiz.my) Assalamualaikum Mu'iz, saya dah kira sebut harga i-Lindung di laman anda: " + prof + ', perlindungan ' + rm(sa, 0) +
        '. Lindung Famili ' + rm(lYr, 2) + '/tahun, Cegah Famili ' + rm(cYr, 2) + '/tahun. Boleh bantu saya daftar?');
      u.hash = encodeURIComponent('i-Lindung · Kalkulator');
      waBtn.href = u.toString().replace(/\+/g, '%20');
    }
    if (window.gtag) gtag('event', 'ilindung_kira', { umur: anb, perlindungan: sa });
    out.focus({ preventScroll: true });
    if (out.getBoundingClientRect().top < 0 || out.getBoundingClientRect().top > innerHeight * .6) out.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  });
})();
