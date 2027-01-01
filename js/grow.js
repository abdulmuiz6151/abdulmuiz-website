/* Halaman GROW: tab "Cara melabur" + carta harga sejarah dana Astute */
(function () {
  var EN = document.documentElement.lang === 'en';
  function TX(bm, en) { return EN ? en : bm; }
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
  var COL = { AMGT: '#1146b5', AQF: '#7b3fbf', ADA: '#138a3d', 'ADAS-I': '#0f8f8a', 'ADAF-I': '#5b8f1c', ADF: '#c4161c', 'ADAK-A': '#b9861b', 'ADAK-B': '#d4a63a', AAEJF: '#d9631e', ADMF: '#0b1f4b', KLCI: '#6b7280' };
  var JENIS = { AMGT: 'Ekuiti · Konvensional', AQF: 'Ekuiti · Konvensional', ADF: 'Ekuiti · Konvensional', AAEJF: 'Ekuiti serantau · Konvensional', ADMF: 'Dana borong · Konvensional', ADA: 'Patuh Syariah', 'ADAS-I': 'Ekuiti · Patuh Syariah', 'ADAF-I': 'Ekuiti · Patuh Syariah', 'ADAK-A': 'Pasaran wang · Patuh Syariah', 'ADAK-B': 'Pasaran wang · Patuh Syariah' };
  if (EN) JENIS = { AMGT: 'Equity · Conventional', AQF: 'Equity · Conventional', ADF: 'Equity · Conventional', AAEJF: 'Regional equity · Conventional', ADMF: 'Wholesale fund · Conventional', ADA: 'Shariah-compliant', 'ADAS-I': 'Equity · Shariah-compliant', 'ADAF-I': 'Equity · Shariah-compliant', 'ADAK-A': 'Money market · Shariah-compliant', 'ADAK-B': 'Money market · Shariah-compliant' };
  var SYARIAH = { ADA: 1, 'ADAS-I': 1, 'ADAF-I': 1, 'ADAK-A': 1, 'ADAK-B': 1 };
  var BULAN = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  var PER = { '1B': 31, '6B': 183, '1T': 366, '3T': 1096, '5T': 1827, 'Semua': 1e9 };
  var data = {}, pilih = [root.dataset.mula || 'AMGT'], klci = true, per = '1T';
  var svg = root.querySelector('svg'), tip = root.querySelector('.tip');
  var W = 760, H = 300, L = 56, R = 14, T = 16, B = 30;
  function ukur() { var w = root.querySelector('.gw-plot').clientWidth || 760; W = Math.max(320, Math.min(760, Math.round(w))); H = W < 520 ? Math.round(W * 0.78) : 300; L = W < 520 ? 46 : 56; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); }

  function tgl(d) { var x = new Date(d * DAY); return x.getUTCDate() + ' ' + BULAN[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function rm(v) { return 'RM' + v.toFixed(4); }
  function pct(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; }
  function el(n, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function decode(o, sk) { var p = 0, q = 0, d = [], v = []; for (var i = 0; i < o.t.length; i++) { p += o.t[i]; q += o.n[i]; d.push(p); v.push(q / sk); } return { d: d, v: v }; }
  function at(s, t) { var lo = 0, hi = s.d.length - 1; if (t < s.d[0]) return -1; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (s.d[m] <= t) lo = m; else hi = m - 1; } return lo; }

  var fb = root.querySelector('.gw-funds');
  function butang(k, nama) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.k = k; b.title = nama;
    var pendek = k === 'KLCI' ? TX('Pasaran saham Malaysia', 'Malaysian stock market') : nama.replace(/^Astute\s+/, '').replace(/\s*\((?:Kelas|Class) ([AB])\)/, ' $1');
    if (SYARIAH[k]) b.classList.add('syariah');
    b.innerHTML = '<span class="cb" aria-hidden="true"></span><span class="k" style="background:' + COL[k] + '"></span><span class="nm"><b>' + k + '</b><small>' + pendek + '</small></span>';
    b.setAttribute('aria-label', k + ', ' + nama + (SYARIAH[k] ? TX(', patuh Syariah', ', Shariah-compliant') : ''));
    b.addEventListener('click', function () {
      if (k === 'KLCI') klci = !klci;
      else {
        var i = pilih.indexOf(k);
        if (i >= 0) { if (pilih.length > 1) pilih.splice(i, 1); } else pilih.push(k);
      }
      draw();
    });
    fb.appendChild(b);
  }

  Promise.all([
    fetch(root.dataset.src).then(function (r) { return r.json(); }),
    fetch(root.dataset.klci).then(function (r) { return r.json(); }).catch(function () { return null; })
  ]).then(function (a) {
    var j = a[0];
    Object.keys(j.dana).forEach(function (k) { var s = decode(j.dana[k], 10000); s.nama = j.dana[k].nama; data[k] = s; });
    Object.keys(COL).forEach(function (k) { if (data[k]) butang(k, data[k].nama); });
    if (a[1] && a[1].t) { var s = decode(a[1], 100); s.nama = TX('Indeks FBM KLCI (pasaran saham Malaysia)', 'FBM KLCI index (Malaysian stock market)'); data.KLCI = s; butang('KLCI', s.nama); }
    else klci = false;
    root.querySelector('[data-kemaskini]').textContent = tgl(Math.floor(Date.parse(j.dikemaskini) / DAY));
    pilih = pilih.filter(function (k) { return data[k]; });
    if (!pilih.length) pilih = [Object.keys(j.dana)[0]];
    draw();
  }).catch(function () {
    root.querySelector('.gw-plot').innerHTML = (EN ? '<p class="gw-ch-note">The chart cannot be loaded right now. Please see the <a href="https://www.astutefm.com.my/resources/fundinfo/historical_fund_prices" target="_blank" rel="noopener">historical prices on the official Astute website</a>.</p>' : '<p class="gw-ch-note">Carta tidak dapat dimuatkan sekarang. Sila rujuk <a href="https://www.astutefm.com.my/resources/fundinfo/historical_fund_prices" target="_blank" rel="noopener">harga sejarah di laman rasmi Astute</a>.</p>');
  });

  root.querySelectorAll('.gw-per button').forEach(function (b) {
    b.addEventListener('click', function () { per = b.dataset.p; draw(); });
  });

  var siri = [], mod = 'rm', xf = null, t0 = 0, t1 = 0;
  function draw() {
    if (!pilih.length || !data[pilih[0]]) return;
    ukur();
    root.querySelectorAll('.gw-funds button').forEach(function (b) { var k = b.dataset.k; b.setAttribute('aria-pressed', k === 'KLCI' ? klci : pilih.indexOf(k) >= 0); });
    root.querySelectorAll('.gw-per button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.p === per); });
    var keys = pilih.slice(); if (klci && data.KLCI) keys.push('KLCI');
    mod = keys.length > 1 ? 'pct' : 'rm';
    // tempoh: berakhir pada tarikh terkini dana yang dipilih
    t1 = Math.max.apply(null, pilih.map(function (k) { return data[k].d[data[k].d.length - 1]; }));
    var mula = per === 'Semua' ? Math.min.apply(null, pilih.map(function (k) { return data[k].d[0]; })) : t1 - PER[per];
    siri = keys.map(function (k) {
      var s = data[k], i0 = at(s, mula); if (i0 < 0) i0 = 0;
      var i1 = at(s, t1); if (i1 < 0) return null;
      var d = s.d.slice(i0, i1 + 1), v = s.v.slice(i0, i1 + 1), base = v[0];
      return { k: k, d: d, v: v, y: mod === 'pct' ? v.map(function (x) { return (x / base - 1) * 100; }) : v, c: COL[k], idx: k === 'KLCI' };
    }).filter(function (s) { return s && s.d.length > 1; });
    if (!siri.length) return;
    t0 = Math.min.apply(null, siri.map(function (s) { return s.d[0]; }));
    var all = [].concat.apply([], siri.map(function (s) { return s.y; }));
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    if (mod === 'pct') { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    var pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.01 || 1, y0 = lo - pad, y1 = hi + pad;
    var Rr = mod === 'pct' ? (W < 520 ? 60 : 128) : R;
    xf = function (t) { return L + (t - t0) / Math.max(1, t1 - t0) * (W - L - Rr); };
    var y = function (val) { return T + (1 - (val - y0) / (y1 - y0)) * (H - T - B); };
    svg.innerHTML = '';
    // grid + paksi Y
    var rg = y1 - y0, dec = mod === 'pct' ? (rg > 8 ? 0 : 1) : (rg > 0.4 ? 2 : rg > 0.04 ? 3 : 4);
    for (var k = 0; k <= 4; k++) {
      var val = y0 + (y1 - y0) * k / 4, yy = y(val);
      svg.appendChild(el('line', { x1: L, x2: W - Rr, y1: yy, y2: yy, class: 'gw-grid' }));
      var tx = el('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end', class: 'gw-axis' });
      tx.textContent = mod === 'pct' ? (val > 0.05 ? '+' : '') + val.toFixed(dec) + '%' : val.toFixed(dec); svg.appendChild(tx);
    }
    if (mod === 'pct') svg.appendChild(el('line', { x1: L, x2: W - Rr, y1: y(0), y2: y(0), class: 'gw-zero' }));
    // paksi X
    var span = t1 - t0, n = W < 520 ? 3 : 5;
    for (k = 0; k <= n; k++) {
      var t = t0 + span * k / n, dt = new Date(t * DAY);
      var lab = span > 1500 ? String(dt.getUTCFullYear()) : (span > 70 ? BULAN[dt.getUTCMonth()] + " '" + String(dt.getUTCFullYear()).slice(2) : dt.getUTCDate() + ' ' + BULAN[dt.getUTCMonth()]);
      var tx2 = el('text', { x: xf(t), y: H - 8, 'text-anchor': k === 0 ? 'start' : k === n ? 'end' : 'middle', class: 'gw-axis' }); tx2.textContent = lab; svg.appendChild(tx2);
    }
    var labels = [];
    siri.forEach(function (s) {
      var path = '';
      s.p = s.d.map(function (t, i) { var px = xf(t), py = y(s.y[i]); path += (i ? 'L' : 'M') + px.toFixed(1) + ',' + py.toFixed(1); return [px, py]; });
      if (mod === 'rm') {
        var defs = el('defs', {}), g = el('linearGradient', { id: 'gwfill', x1: 0, y1: 0, x2: 0, y2: 1 });
        g.appendChild(el('stop', { offset: '0%', 'stop-color': s.c, 'stop-opacity': .28 }));
        g.appendChild(el('stop', { offset: '100%', 'stop-color': s.c, 'stop-opacity': 0 }));
        defs.appendChild(g); svg.appendChild(defs);
        svg.appendChild(el('path', { d: path + 'L' + s.p[s.p.length - 1][0].toFixed(1) + ',' + (H - B) + 'L' + s.p[0][0].toFixed(1) + ',' + (H - B) + 'Z', fill: 'url(#gwfill)' }));
      }
      var a = { d: path, fill: 'none', stroke: s.c, 'stroke-width': s.idx ? 2 : 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
      if (s.idx) a['stroke-dasharray'] = '6 4';
      svg.appendChild(el('path', a));
      var last = s.p[s.p.length - 1];
      svg.appendChild(el('circle', { cx: last[0], cy: last[1], r: 4, fill: s.c, stroke: '#fff', 'stroke-width': 2 }));
      if (mod === 'pct') labels.push({ s: s, x: last[0] + 8, y: last[1] });
      s.dot = el('circle', { r: 4.5, fill: s.c, stroke: '#fff', 'stroke-width': 2, opacity: 0 });
    });
    // label di hujung garis, dijarakkan supaya tidak bertindih
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15;
    var over = labels.length ? labels[labels.length - 1].y - (H - B) : 0;
    if (over > 0) labels.forEach(function (l) { l.y -= over; });
    labels.forEach(function (l) {
      var tx = el('text', { x: l.x, y: l.y + 4, class: 'gw-lab', fill: l.s.c });
      tx.textContent = W < 520 ? l.s.k : l.s.k + ' ' + pct(l.s.y[l.s.y.length - 1]); svg.appendChild(tx);
    });
    svg.appendChild(el('line', { class: 'cross', x1: 0, x2: 0, y1: T, y2: H - B, stroke: 'var(--soft)', 'stroke-dasharray': '3 3', opacity: 0 }));
    siri.forEach(function (s) { svg.appendChild(s.dot); });
    // tajuk + ringkasan
    var f0 = data[pilih[0]];
    if (mod === 'rm') {
      root.querySelector('[data-nama]').textContent = f0.nama + ' (' + pilih[0] + ')';
      root.querySelector('[data-jenis]').textContent = (JENIS[pilih[0]] || '') + TX(' · harga sehingga ', ' · prices up to ') + tgl(t1);
    } else {
      root.querySelector('[data-nama]').textContent = TX('Perbandingan: ', 'Comparison: ') + siri.map(function (s) { return s.k; }).join(', ').replace(/, ([^,]*)$/, ' & $1');
      root.querySelector('[data-jenis]').textContent = TX('Perubahan harga sejak ', 'Price change since ') + tgl(t0) + TX(' · sehingga ', ' · up to ') + tgl(t1);
    }
    var ul = root.querySelector('.gw-kpi'); ul.innerHTML = '';
    if (mod === 'rm') {
      var s0 = siri[0], v = s0.v, hiV = Math.max.apply(null, v), loV = Math.min.apply(null, v);
      [[TX('Harga terkini', 'Latest price'), rm(v[v.length - 1]), tgl(s0.d[s0.d.length - 1])], [TX('Awal tempoh', 'Start of period'), rm(v[0]), tgl(s0.d[0])], [TX('Tertinggi', 'Highest'), rm(hiV), tgl(s0.d[v.indexOf(hiV)])], [TX('Terendah', 'Lowest'), rm(loV), tgl(s0.d[v.indexOf(loV)])]]
        .forEach(function (r) { ul.insertAdjacentHTML('beforeend', '<li><span>' + r[0] + '</span><b>' + r[1] + '</b><small>' + r[2] + '</small></li>'); });
    } else {
      siri.forEach(function (s) {
        var a0 = s.v[0], a1 = s.v[s.v.length - 1], f = s.idx ? function (x) { return x.toFixed(2) + TX(' mata', ' pts'); } : rm;
        ul.insertAdjacentHTML('beforeend', '<li><span><i class="k" style="background:' + s.c + '"></i>' + s.k + '</span><b>' + pct(s.y[s.y.length - 1]) + '</b><small>' + f(a0) + ' → ' + f(a1) + '</small></li>');
      });
    }
  }

  function hover(ev) {
    if (!siri.length || !xf) return;
    var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
    var t = t0 + (px - L) / Math.max(1, xf(t1) - L) * (t1 - t0);
    t = Math.max(t0, Math.min(t1, t));
    var rows = [], cx = null;
    siri.forEach(function (s) {
      var i = at(s, t); if (i < 0) { s.dot.setAttribute('opacity', 0); return; }
      if (i < s.d.length - 1 && Math.abs(s.d[i + 1] - t) < Math.abs(s.d[i] - t)) i++;
      var p = s.p[i]; if (cx === null) cx = p[0];
      s.dot.setAttribute('cx', p[0]); s.dot.setAttribute('cy', p[1]); s.dot.setAttribute('opacity', 1);
      rows.push(mod === 'rm' ? '<b>' + rm(s.v[i]) + '</b>' + tgl(s.d[i])
        : '<span class="r"><i class="k" style="background:' + s.c + '"></i>' + s.k + ' <b>' + pct(s.y[i]) + '</b></span>');
    });
    var cr = svg.querySelector('.cross'); cx = xf(t);
    cr.setAttribute('x1', cx); cr.setAttribute('x2', cx); cr.setAttribute('opacity', 1);
    tip.classList.toggle('multi', mod === 'pct');
    tip.innerHTML = mod === 'rm' ? rows.join('') : '<small>' + tgl(Math.round(t)) + '</small>' + rows.join('');
    var left = cx / W * r.width; left = Math.max(80, Math.min(r.width - 80, left));
    tip.style.left = left + 'px'; tip.style.opacity = 1;
  }
  function out() {
    tip.style.opacity = 0;
    var cr = svg.querySelector('.cross'); if (cr) cr.setAttribute('opacity', 0);
    siri.forEach(function (s) { if (s.dot) s.dot.setAttribute('opacity', 0); });
  }
  svg.addEventListener('pointermove', hover);
  svg.addEventListener('pointerdown', hover);
  svg.addEventListener('pointerleave', out);
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 150); });
})();
