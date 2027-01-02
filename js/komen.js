/* Ruangan komen artikel: baca komen yang diluluskan dan hantar komen baru ke Cloudflare Worker. */
(function () {
  var EN = document.documentElement.lang === 'en';
  var box = document.querySelector('.komen');
  if (!box) return;
  var api = box.dataset.api.replace(/\/$/, '') + '/api/komen';
  var halaman = box.dataset.halaman;
  var senarai = box.querySelector('.komen-senarai');
  var n = box.querySelector('.komen-n');
  var form = box.querySelector('.komen-form');
  var status = form.querySelector('.komen-status');
  var mula = Date.now();
  var penulis = box.dataset.penulis || "Abdul Mu'iz";

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function tarikh(ms) { return new Date(ms).toLocaleDateString(EN ? 'en-MY' : 'ms-MY', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function huruf(nama) { return (nama.trim()[0] || '?').toUpperCase(); }

  function papar(list) {
    senarai.textContent = '';
    if (!list.length) { senarai.appendChild(el('p', 'muted small', (EN ? 'No comments yet. Be the first to share your thoughts!' : 'Belum ada komen. Jadilah yang pertama berkongsi pendapat!'))); return; }
    n.textContent = '(' + list.length + ')'; n.hidden = false;
    list.forEach(function (k) {
      var c = el('article', 'komen-item');
      var h = el('div', 'komen-h');
      h.appendChild(el('span', 'komen-av', huruf(k.nama)));
      var who = el('div'); who.appendChild(el('b', null, k.nama)); who.appendChild(el('time', 'muted small', tarikh(k.dibuat)));
      h.appendChild(who); c.appendChild(h);
      c.appendChild(el('p', 'komen-teks', k.teks));
      if (k.balasan) {
        var r = el('div', 'komen-balas');
        var rh = el('div', 'komen-h'); rh.appendChild(el('span', 'komen-av am', 'AM'));
        var rw = el('div'); rw.appendChild(el('b', null, penulis)); rw.appendChild(el('span', 'komen-penulis', 'Penulis'));
        rh.appendChild(rw); r.appendChild(rh); r.appendChild(el('p', 'komen-teks', k.balasan)); c.appendChild(r);
      }
      senarai.appendChild(c);
    });
  }

  fetch(api + '?halaman=' + encodeURIComponent(halaman))
    .then(function (r) { return r.json(); })
    .then(function (d) { papar(d.komen || []); })
    .catch(function () { senarai.textContent = ''; senarai.appendChild(el('p', 'muted small', (EN ? 'Comments cannot be loaded right now.' : 'Komen tidak dapat dimuatkan sekarang.'))); });

  function say(msg, ok) { status.textContent = msg; status.hidden = false; status.className = 'komen-status ' + (ok ? 'ok' : 'err'); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nama = form.nama.value.trim(), teks = form.teks.value.trim();
    if (nama.length < 2) { form.nama.focus(); return say(EN ? 'Please write your name.' : 'Sila tulis nama anda.'); }
    if (teks.length < 3) { form.teks.focus(); return say(EN ? 'Please write your comment.' : 'Sila tulis komen anda.'); }
    var btn = form.querySelector('button'); btn.disabled = true; btn.textContent = EN ? 'Sending…' : 'Menghantar…';
    fetch(api, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ halaman: halaman, tajuk: box.dataset.tajuk, nama: nama, teks: teks, laman_web: form.laman_web.value, masa: Date.now() - mula })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error(d.ralat || 'Gagal');
      if (window.amData) amData.simpan(d.padam);
      form.teks.value = '';
      say(EN ? 'Thank you, ' + nama + '! Your comment has been received and will appear after review.' : 'Terima kasih, ' + nama + '! Komen anda telah diterima dan akan dipaparkan selepas disemak.', true);
      if (window.gtag) gtag('event', 'komen_hantar', { item_id: halaman });
    }).catch(function (err) {
      say(err.message && err.message !== 'Failed to fetch' ? err.message : (EN ? 'Sorry, your comment could not be sent. Try again or WhatsApp me.' : 'Maaf, komen tidak dapat dihantar. Cuba lagi atau WhatsApp saya.'));
    }).finally(function () { btn.disabled = false; btn.textContent = EN ? 'Post comment' : 'Hantar komen'; });
  });
})();
