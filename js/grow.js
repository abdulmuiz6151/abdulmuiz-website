/* Halaman GROW: tab "Cara melabur" + carta harga sejarah dana Astute */
(function () {
  // ---------- tab ----------
  document.querySelectorAll('[data-gw-tabs]').forEach(function (box) {
    var btns = box.querySelectorAll('[role=tab]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) {
          var on = x === b;
          x.setAttribute('aria-selected', on);
          document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
        });
      });
    });
  });

  // ---------- muncul semasa skrol + kiraan ----------
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      var to = +el.dataset.count, from = to > 100 ? to - 60 : 0, t0 = null;
      function step(ts) { t0 = t0 || ts; var k = Math.min(1, (ts - t0) / 1400); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
      el.textContent = from; requestAnimationFrame(step);
    });
  }

  // ---------- carta ----------
  var root = document.getElementById('gw-chart');
  if (!root) return;
  var DAY = 864e5;
  var COL = { AMGT: '#1146b5', AQF: '#7b3fbf', ADA: '#138a3d', 'ADAS-I': '#0f8f8a', 'ADAF-I': '#5b8f1c', ADF: '#c4161c', 'ADAK-A': '#b9861b', 'ADAK-B': '#d4a63a', AAEJF: '#d9631e', ADMF: '#0b1f4b' };
  var JENIS = { AMGT: 'Ekuiti · Konvensional', AQF: 'Ekuiti · Konvensional', ADF: 'Ekuiti · Konvensional', AAEJF: 'Ekuiti serantau · Konvensional', ADMF: 'Dana borong · Konvensional', ADA: 'Patuh Syariah', 'ADAS-I': 'Ekuiti · Patuh Syariah', 'ADAF-I': 'Ekuiti · Patuh Syariah', 'ADAK-A': 'Pasaran wang · Patuh Syariah', 'ADAK-B': 'Pasaran wang · Patuh Syariah' };
  var BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  var PER = { '1B': 31, '6B': 183, '1T': 366, '3T': 1096, '5T': 1827, 'Semua': 1e9 };
  var data = {}, cur = root.dataset.mula || 'AMGT', per = '1T';
  var svg = root.querySelector('svg'), tip = root.querySelector('.tip');
  var W = 760, H = 300, L = 56, R = 14, T = 16, B = 30;
  function ukur() { var w = root.querySelector('.gw-plot').clientWidth || 760; W = Math.max(320, Math.min(760, Math.round(w))); H = W < 520 ? Math.round(W * 0.72) : 300; L = W < 520 ? 46 : 56; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); }

  function tgl(d) { var x = new Date(d * DAY); return x.getUTCDate() + ' ' + BULAN[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function rm(v) { return 'RM' + v.toFixed(4); }
  function el(n, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', n); for (var k in a) e.setAttribute(k, a[k]); return e; }

  fetch(root.dataset.src).then(function (r) { return r.json(); }).then(function (j) {
    Object.keys(j.dana).forEach(function (k) {
      var o = j.dana[k], p = 0, q = 0, d = [], v = [];
      for (var i = 0; i < o.t.length; i++) { p += o.t[i]; q += o.n[i]; d.push(p); v.push(q / 10000); }
      data[k] = { nama: o.nama, d: d, v: v };
    });
    var fb = root.querySelector('.gw-funds');
    Object.keys(COL).forEach(function (k) {
      if (!data[k]) return;
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.k = k;
      b.innerHTML = '<span class="k" style="background:' + COL[k] + '"></span>' + k;
      b.title = data[k].nama;
      b.addEventListener('click', function () { cur = k; draw(); });
      fb.appendChild(b);
    });
    root.querySelector('[data-kemaskini]').textContent = tgl(Math.floor(Date.parse(j.dikemaskini) / DAY));
    if (!data[cur]) cur = Object.keys(data)[0];
    draw();
  }).catch(function () {
    root.querySelector('.gw-plot').innerHTML = '<p class="gw-ch-note">Carta tidak dapat dimuatkan sekarang. Sila rujuk <a href="https://www.astutefm.com.my/resources/fundinfo/historical_fund_prices" target="_blank" rel="noopener">harga sejarah di laman rasmi Astute</a>.</p>';
  });

  root.querySelectorAll('.gw-per button').forEach(function (b) {
    b.addEventListener('click', function () { per = b.dataset.p; draw(); });
  });

  var pts = [];
  function draw() {
    var s = data[cur]; if (!s) return;
    ukur();
    root.querySelectorAll('.gw-funds button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === cur); });
    root.querySelectorAll('.gw-per button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.p === per); });
    var end = s.d[s.d.length - 1], start = end - PER[per], i0 = 0;
    while (i0 < s.d.length - 1 && s.d[i0] < start) i0++;
    if (i0 > 0 && per !== 'Semua') i0--; // mula dari harga terakhir sebelum tempoh
    var d = s.d.slice(i0), v = s.v.slice(i0);
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    var pad = (hi - lo) * 0.08 || hi * 0.01 || 0.01, y0 = lo - pad, y1 = hi + pad;
    var x = function (t) { return L + (t - d[0]) / Math.max(1, d[d.length - 1] - d[0]) * (W - L - R); };
    var y = function (val) { return T + (1 - (val - y0) / (y1 - y0)) * (H - T - B); };
    var c = COL[cur] || '#138a3d';
    svg.innerHTML = '';
    var defs = el('defs', {}), g = el('linearGradient', { id: 'gwfill', x1: 0, y1: 0, x2: 0, y2: 1 });
    g.appendChild(el('stop', { offset: '0%', 'stop-color': c, 'stop-opacity': .28 }));
    g.appendChild(el('stop', { offset: '100%', 'stop-color': c, 'stop-opacity': 0 }));
    defs.appendChild(g); svg.appendChild(defs);
    // grid + paksi Y
    var rg = y1 - y0, dec = rg > 0.4 ? 2 : rg > 0.04 ? 3 : 4;
    for (var k = 0; k <= 4; k++) {
      var val = y0 + (y1 - y0) * k / 4, yy = y(val);
      svg.appendChild(el('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'gw-grid' }));
      var tx = el('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end', class: 'gw-axis' }); tx.textContent = val.toFixed(dec); svg.appendChild(tx);
    }
    // paksi X
    var span = d[d.length - 1] - d[0], n = W < 520 ? 3 : 5;
    for (k = 0; k <= n; k++) {
      var t = d[0] + span * k / n, dt = new Date(t * DAY);
      var lab = span > 1500 ? String(dt.getUTCFullYear()) : (span > 70 ? BULAN[dt.getUTCMonth()] + " '" + String(dt.getUTCFullYear()).slice(2) : dt.getUTCDate() + ' ' + BULAN[dt.getUTCMonth()]);
      var tx2 = el('text', { x: x(t), y: H - 8, 'text-anchor': k === 0 ? 'start' : k === n ? 'end' : 'middle', class: 'gw-axis' }); tx2.textContent = lab; svg.appendChild(tx2);
    }
    var path = '';
    pts = d.map(function (t, i) { var px = x(t), py = y(v[i]); path += (i ? 'L' : 'M') + px.toFixed(1) + ',' + py.toFixed(1); return [px, py, t, v[i]]; });
    svg.appendChild(el('path', { d: path + 'L' + x(d[d.length - 1]).toFixed(1) + ',' + (H - B) + 'L' + L + ',' + (H - B) + 'Z', fill: 'url(#gwfill)' }));
    svg.appendChild(el('path', { d: path, fill: 'none', stroke: c, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    var last = pts[pts.length - 1];
    svg.appendChild(el('circle', { cx: last[0], cy: last[1], r: 4.5, fill: c, stroke: '#fff', 'stroke-width': 2 }));
    svg.appendChild(el('line', { class: 'cross', x1: 0, x2: 0, y1: T, y2: H - B, stroke: 'var(--soft)', 'stroke-dasharray': '3 3', opacity: 0 }));
    svg.appendChild(el('circle', { class: 'dotc', r: 5, fill: c, stroke: '#fff', 'stroke-width': 2, opacity: 0 }));
    // tajuk + KPI
    root.querySelector('[data-nama]').textContent = s.nama + ' (' + cur + ')';
    root.querySelector('[data-jenis]').textContent = (JENIS[cur] || '') + ' · harga sehingga ' + tgl(end);
    var iHi = v.indexOf(hi), iLo = v.indexOf(lo);
    var kpi = root.querySelectorAll('.gw-kpi b'), sm = root.querySelectorAll('.gw-kpi small');
    kpi[0].textContent = rm(v[v.length - 1]); sm[0].textContent = tgl(end);
    kpi[1].textContent = rm(v[0]); sm[1].textContent = tgl(d[0]);
    kpi[2].textContent = rm(hi); sm[2].textContent = tgl(d[iHi]);
    kpi[3].textContent = rm(lo); sm[3].textContent = tgl(d[iLo]);
  }

  function hover(ev) {
    if (!pts.length) return;
    var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
    var lo = 0, hi = pts.length - 1;
    while (lo < hi) { var m = (lo + hi) >> 1; if (pts[m][0] < px) lo = m + 1; else hi = m; }
    if (lo > 0 && Math.abs(pts[lo - 1][0] - px) < Math.abs(pts[lo][0] - px)) lo--;
    var p = pts[lo], cr = svg.querySelector('.cross'), dc = svg.querySelector('.dotc');
    cr.setAttribute('x1', p[0]); cr.setAttribute('x2', p[0]); cr.setAttribute('opacity', 1);
    dc.setAttribute('cx', p[0]); dc.setAttribute('cy', p[1]); dc.setAttribute('opacity', 1);
    tip.innerHTML = '<b>' + rm(p[3]) + '</b>' + tgl(p[2]);
    var left = p[0] / W * r.width; left = Math.max(60, Math.min(r.width - 60, left));
    tip.style.left = left + 'px'; tip.style.opacity = 1;
  }
  function out() {
    tip.style.opacity = 0;
    var cr = svg.querySelector('.cross'), dc = svg.querySelector('.dotc');
    if (cr) cr.setAttribute('opacity', 0); if (dc) dc.setAttribute('opacity', 0);
  }
  svg.addEventListener('pointermove', hover);
  svg.addEventListener('pointerdown', hover);
  svg.addEventListener('pointerleave', out);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 150); });
})();
