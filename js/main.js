/* ===== Jejak lead WhatsApp =====
   Setiap klik ke WhatsApp dihantar ke Google Analytics sebagai acara "whatsapp_klik".
   Topik & sumber dibaca dari tag selepas # dalam pautan (pelanggan tak nampak), cth "#Astute · Grow". */
function amWaTrack(url) {
  try {
    var u = new URL(url, location.href);
    if (!/(^|\.)wa\.me$|whatsapp\.com$/.test(u.hostname) || u.pathname === '/') return; // bukan butang kongsi
    var tag = decodeURIComponent(u.hash.slice(1)) || 'Tiada tag';
    var p = tag.split(' · ');
    if (window.gtag) gtag('event', 'whatsapp_klik', { topik: p[0], sumber: p[1] || '', tag_wa: tag, halaman: location.pathname, transport_type: 'beacon' });
  } catch (e) {}
}
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="api.whatsapp.com/"]');
  if (a) amWaTrack(a.href);
}, true);

/* ===== Jejak penggunaan kalkulator: acara "kalkulator_kira" ===== */
document.addEventListener('submit', function (e) {
  if (location.pathname.indexOf('/kalkulator') !== 0 || !e.target.closest('form')) return;
  if (window.gtag) gtag('event', 'kalkulator_kira', { kalkulator: location.hash.slice(1) || 'persaraan' });
}, true);

/* abdulmuiz.my — skrip laman. Tetapan hubungan & media sosial kini di _config.yml */
{
  /* menu mudah alih */
  const btn = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.tagName === 'A') { nav.classList.remove('open'); btn.setAttribute('aria-expanded', false); }
  });

  const groups = [...nav.querySelectorAll('details')];
  const close = except => groups.forEach(g => { if (g !== except) g.open = false; });
  groups.forEach(g => g.addEventListener('toggle', () => { if (g.open) close(g); }));
  document.addEventListener('click', e => {
    if (!nav.contains(e.target) || e.target.closest('a')) close();
    if (!e.target.closest('.bar') && nav.classList.contains('open')) btn.click();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const modal = document.querySelector('dialog[open]');
    if (modal && modal.id === 'searchBox') {
      e.preventDefault();
      modal.close();
      return;
    }
    const current = groups.find(g => g.open);
    if (current) { close(); current.querySelector('summary').focus(); }
    else if (nav.classList.contains('open')) { btn.click(); btn.focus(); }
  });
  const search = document.getElementById('searchBox');
  document.querySelector('.finder').onclick = () => search.showModal();
  search.querySelector('input').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    search.querySelectorAll('a').forEach(a => a.hidden = !a.textContent.toLowerCase().includes(q));
    search.querySelector('p').hidden = !!search.querySelector('a:not([hidden])');
  };
  const quick = document.getElementById('quick');
  if (quick) quick.onclick = () => document.getElementById('estimate').showModal();
  if (location.hash === '#borang') document.querySelector('.contact-panel').open = true;

  /* kalkulator */
  const rm = n => 'RM ' + Math.round(n).toLocaleString('en-MY');
  const num = id => Math.max(0, parseFloat(document.getElementById(id).value) || 0);
  const calc = () => {
    const total = num('rExp') * 12 * num('rYrs');
    const ok = Number.isFinite(total) && num('rYrs') >= 1 && num('rYrs') <= 50;
    document.getElementById('rOut').textContent = ok ? rm(total) : 'Semak input anda';
    if (quick) {
      document.getElementById('summaryValue').textContent = ok ? rm(total) : '—';
      document.getElementById('example').textContent = ok ? rm(num('rExp')) + ' × 12 × ' + num('rYrs') + ' tahun' : 'Masukkan tempoh 1 hingga 50 tahun';
    }
    if (!document.getElementById('iOut')) return;
    const P = num('iAmt'), n = Math.round(num('iYrs') * 12), r = num('iRate') / 100 / 12;
    const fv = r ? P * ((1 + r) ** n - 1) / r : P * n;
    document.getElementById('iOut').textContent = rm(fv);
    document.getElementById('iHow').textContent = `Jumlah simpanan anda sendiri: ${rm(P * n)}. Selebihnya ialah kesan pengkompaunan pada kadar ${num('iRate')}% setahun yang anda andaikan. Pelaburan sebenar boleh naik atau turun.`;
  };
  if (document.getElementById('rOut')) {
  document.querySelectorAll('.calc input').forEach(i => i.addEventListener('input', calc));
  calc();
  }
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    document.querySelectorAll('.pane').forEach(p => p.hidden = p.dataset.pane !== t.dataset.tab);
  }));

  /* tapis artikel blog */
  const fl = document.querySelectorAll('.filters button');
  fl.forEach(b => b.addEventListener('click', () => {
    fl.forEach(x => x.setAttribute('aria-pressed', x === b));
    let count = 0;
    const limit = document.querySelector('.landing') ? 3 : Infinity;
    document.querySelectorAll('#postList .art').forEach(a => {
      a.hidden = (!!b.dataset.f && a.dataset.cat !== b.dataset.f) || ++count > limit;
    });
  }));
  const h = decodeURIComponent(location.hash.slice(1));
  const pre = [...fl].find(b => b.dataset.f && b.dataset.f === h);
  if (pre) pre.click();
}

/* borang Hubungi Saya: Web3Forms jika ada key, jika tidak buka WhatsApp */
{
  const f = document.getElementById('leadForm');
  if (f) {
    const msg = document.getElementById('formMsg');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const d = new FormData(f);
      if (!d.get('nama') || !d.get('telefon')) { msg.textContent = 'Sila isi nama dan nombor telefon.'; return; }
      if (!d.get('pdpa')) { msg.textContent = 'Sila tandakan persetujuan PDPA.'; return; }
      if (d.get('botcheck')) return;
      const key = f.dataset.key;
      if (key) {
        d.append('access_key', key);
        msg.textContent = 'Menghantar...';
        try {
          const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: d });
          const j = await r.json();
          if (j.success) { f.reset(); msg.textContent = 'Terima kasih! Saya akan menghubungi anda secepat mungkin.'; return; }
          throw new Error();
        } catch (err) { msg.textContent = 'Maaf, borang gagal dihantar. Sila WhatsApp saya terus.'; return; }
      }
      const tag = 'Borang · ' + String(d.get('topik')).split(' (')[0].split(' / ')[0];
      const t = `(abdulmuiz.my) Assalamualaikum Mu'iz, saya ${d.get('nama')} (${d.get('telefon')}). Topik: ${d.get('topik')}.` + (d.get('mesej') ? ` ${d.get('mesej')}` : '');
      const url = 'https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(t);
      amWaTrack(url + '#' + encodeURIComponent(tag));
      window.open(url, '_blank', 'noopener');
      msg.textContent = 'WhatsApp dibuka. Tekan Hantar di WhatsApp untuk menghantar mesej anda.';
    });
  }
}

/* ===== halaman kalkulator penuh ===== */
{
  const page = document.querySelector('.calc-page');
  if (page) {
    const $ = id => document.getElementById(id);
    const v = id => {
      const input = $(id), n = input.valueAsNumber;
      return Number.isFinite(n) ? Math.min(Number(input.max || 1e12), Math.max(0, n)) : 0;
    };
    const rm = n => 'RM' + Math.round(n).toLocaleString('en-MY');
    const rmS = n => n >= 1e6 ? 'RM' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + ' juta' : rm(n);
    /* nilai masa depan: modal L, tambahan C setiap tempoh, k kali setahun (0 = tiada), kadar tahunan r, t tahun */
    const fvL = (L, r, t) => L * (1 + r) ** t;
    const af = (r, k, t) => { if (!k) return 0; const i = (1 + r) ** (1 / k) - 1, n = Math.round(t * k); return i ? ((1 + i) ** n - 1) / i : n; };
    const modeTxt = k => k == 12 ? 'setiap bulan' : 'setiap tahun';

    /* tab (berdasarkan #hash) */
    const tabs = page.querySelectorAll('.ctabs a');
    const show = () => {
      const h = location.hash.slice(1); const t = ['persaraan', 'pelaburan', 'kwsp'].includes(h) ? h : 'persaraan';
      tabs.forEach(a => a.setAttribute('aria-selected', a.dataset.t === t));
      page.querySelectorAll('.cpanel').forEach(p => p.hidden = p.dataset.p !== t);
    };
    window.addEventListener('hashchange', show); show();

    const bars = (el, rows, max, target) => {
      el.innerHTML = rows.map(r => `<div class="br"><span>${r.l}</span><div class="bt">` +
        `<i class="b1" style="width:${(r.a / max * 100).toFixed(2)}%"></i><i class="b2" style="width:${(r.b / max * 100).toFixed(2)}%"></i>` +
        (target ? `<u style="left:${Math.min(100, target / max * 100).toFixed(2)}%"></u>` : '') +
        `</div><b>${rmS(r.a + r.b)}</b></div>`).join('');
    };
    const pick = (t, cap) => { const s = Math.max(1, Math.ceil(t / cap)); const out = []; for (let y = s; y < t; y += s) out.push(y); out.push(t); return out; };

    /* Pelaburan */
    const I = () => {
      const t = Math.max(1, Math.round(v('i_yrs'))), r = v('i_rate') / 100, k = +$('i_mode').value, C = k ? v('i_add') : 0, L = v('i_lump');
      const fv = fvL(L, r, t) + C * af(r, k, t), put = L + C * k * t;
      $('i_fv').textContent = rmS(fv); $('i_put').textContent = rmS(put); $('i_gain').textContent = rmS(fv - put);
      $('i_story').textContent = `Modal permulaan ${rm(L)}` + (C ? ` dan tambahan ${rm(C)} ${modeTxt(k)}` : ' tanpa tambahan') +
        ` selama ${t} tahun, pada kadar andaian ${v('i_rate')}% setahun, memberi anggaran nilai ${rm(fv)}. Daripada jumlah itu, ${rm(put)} ialah modal anda sendiri.`;
      bars($('i_chart'), pick(t, 10).map(y => { const a = L + C * k * y, tot = fvL(L, r, y) + C * af(r, k, y); return { l: 'Tahun ' + y, a, b: Math.max(0, tot - a) }; }), fv * 1.02);
    };

    /* KWSP: pilih jadual terbaru yang sudah berkuat kuasa mengikut tarikh hari ini */
    const d0 = new Date(), today = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
    const tabs2 = (window.SIMPANAN_ASAS || []).slice().sort((a, b) => b.mula.localeCompare(a.mula));
    const kTab = tabs2.find(t => t.mula <= today) || tabs2[tabs2.length - 1] || {};
    const nextTab = tabs2.find(t => t.mula > today);
    if ($('k_src')) {
      $('k_src').textContent = kTab.sumber || '';
      $('k_eff').textContent = kTab.label ? `(jadual ${kTab.label})` : '';
      $('k_grid').innerHTML = Object.entries(kTab.nilai || {}).map(([a, n]) => `<span><b>${a}</b> ${rm(n)}</span>`).join('') +
        (nextTab ? `<p class="hint" style="grid-column:1/-1">Jadual baharu berkuat kuasa ${nextTab.label} akan digunakan secara automatik mulai tarikh itu.</p>` : '');
    }
    const K = () => {
      const T = kTab.nilai || {}, age = Math.round(v('k_age')), bal = v('k_bal');
      $('k_a').textContent = age; $('k_b').textContent = rm(bal);
      if (age > 55 || age < 18) {
        $('k_req').textContent = '-'; $('k_out').textContent = '-'; $('k_formula').textContent = '';
        $('k_story').textContent = age > 55 ? 'Jadual Simpanan Asas terpakai sehingga umur 55. Bagi ahli berumur 55 ke atas, syarat berbeza; sila semak dengan KWSP atau hubungi saya.' : 'Masukkan umur antara 18 hingga 55.';
        return;
      }
      const req = T[age] || 0, ex = Math.max(0, bal - req), out = ex * 0.3;
      $('k_req').textContent = rm(req); $('k_out').textContent = rm(out);
      $('k_formula').innerHTML = `Formula: (Baki Akaun Persaraan − Simpanan Asas) × 30%<br><b>(${rm(bal)} − ${rm(req)}) × 30% = ${rm(out)}</b>`;
      $('k_story').textContent = ex <= 0 ? `Baki anda belum melebihi Simpanan Asas untuk umur ${age}, jadi belum layak untuk Skim Pelaburan Ahli.`
        : out < 1000 ? `Jumlah layak di bawah minimum pelaburan RM1,000, jadi belum boleh dilaburkan melalui skim ini.`
        : `Anda dianggarkan layak memindahkan sehingga ${rm(out)} daripada Akaun Persaraan untuk dilaburkan melalui institusi pengurusan dana yang dilantik KWSP.`;
    };

    /* butang WhatsApp: sertakan ringkasan pengiraan tab semasa */
    const waSync = () => {
      const b = $('calcWa'); if (!b) return;
      const t = (location.hash.slice(1) || 'persaraan');
      const tag = { pelaburan: 'Pelaburan', kwsp: 'KWSP', perlindungan: 'Perlindungan' }[t] || 'Persaraan';
      let m = `(abdulmuiz.my) Assalamualaikum Mu'iz, saya baru guna kalkulator di abdulmuiz.my. `;
      if (t === 'pelaburan') m += `Kalkulator Pertumbuhan Pelaburan: ${$('i_story').textContent}`;
      else if (t === 'kwsp') m += `Kelayakan Pelaburan KWSP: umur ${$('k_a').textContent}, baki ${$('k_b').textContent}, anggaran layak dilabur ${$('k_out').textContent}.`;
      else if (t === 'perlindungan') m += 'Saya ingin bertanya tentang keperluan perlindungan kewangan.';
      else m += 'Saya ingin bertanya tentang persaraan.';
      b.href = 'https://wa.me/' + b.dataset.wa + '?text=' + encodeURIComponent(m + ' Saya ingin berbincang.') + '#' + encodeURIComponent('Kalkulator · ' + tag);
    };
    window.addEventListener('hashchange', waSync);
    const forms = [...page.querySelectorAll('.cpanel .cform')];
    for (const form of forms) {
      const warning = document.createElement('p');
      warning.className = 'input-warning';
      warning.setAttribute('role','status');
      form.append(warning);
    }
    const all = () => {
      I(); K(); waSync();
      for (const form of forms) {
        const bad = [...form.querySelectorAll('input[type=number]')].find(input =>
          input.value === '' || input.validity.rangeUnderflow || input.validity.rangeOverflow ||
          input.valueAsNumber < 0 || input.valueAsNumber > 1e12);
        const warning = form.querySelector('.input-warning');
        warning.textContent = bad ? 'Semak nilai untuk ' + bad.closest('label').firstChild.textContent.trim() + '.' : '';
        warning.hidden = !bad;
        const result = form.parentElement.querySelector('.cres');
        if (result) result.hidden = !!bad;
      }
    };
    page.querySelectorAll('input,select').forEach(el => el.addEventListener('input', all));
    all();
  }
}

/* media sosial: muat embed hanya bila kotak kelihatan (laju & jimat data) */
{
  const sec = document.getElementById('media-sosial');
  if (sec) {
    const load = () => {
      sec.querySelectorAll('iframe[data-src]').forEach(f => { f.src = f.dataset.src; });
      sec.querySelectorAll('.lazy-embed').forEach(el => {
        if (el.dataset.kind === 'tiktok') {
          const u = el.dataset.user, fb = el.innerHTML;
          el.innerHTML = `<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@${u}" data-unique-id="${u}" data-embed-type="creator" style="max-width:780px;min-width:288px;margin:0;height:100%"><section style="height:100%">${fb}</section></blockquote>`;
          const s = document.createElement('script'); s.src = 'https://www.tiktok.com/embed.js'; s.async = true; document.body.appendChild(s);
        } else if (el.dataset.kind === 'behold') {
          fetch('https://feeds.behold.so/' + el.dataset.id).then(r => r.ok ? r.json() : Promise.reject()).then(j => {
            const posts = (Array.isArray(j) ? j : j.posts || []).slice(0, 6);
            if (!posts.length) return;
            const esc = t => String(t || '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
            el.innerHTML = '<div class="ig-grid">' + posts.map(p => {
              const img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || p.thumbnailUrl || p.mediaUrl;
              const cap = esc((p.prunedCaption || p.caption || '').slice(0, 120));
              return `<a href="${esc(p.permalink)}" target="_blank" rel="noopener" title="${cap}"><img src="${esc(img)}" alt="${cap || 'Hantaran Instagram'}" loading="lazy">${p.mediaType === 'VIDEO' ? '<span class="ig-play">▶</span>' : ''}</a>`;
            }).join('') + '</div>';
          }).catch(() => {});
        }
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '300px' });
      io.observe(sec);
    } else load();
  }
}

/* kilauan butang kalkulator: selaraskan supaya satu garis bergerak serentak merentasi semua butang */
{
  const box = document.querySelector('.calc-body');
  if (box) {
    const sync = () => {
      const b = box.getBoundingClientRect();
      box.querySelectorAll('.calc-go, .calc-links a').forEach(el => {
        el.style.setProperty('--x', (el.getBoundingClientRect().left - b.left) + 'px');
        el.style.setProperty('--w', b.width + 'px');
      });
    };
    sync(); addEventListener('resize', sync);
  }
}

/* video YouTube: muat hanya bila ditekan (laman lebih laju) */
document.querySelectorAll('.vid-facade').forEach(v => {
  v.querySelector('button').addEventListener('click', () => {
    v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v.dataset.yt + '?autoplay=1&rel=0" title="Video i-Lindung" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
  });
});

// Borang soalan di bawah artikel: hantar melalui WhatsApp
document.querySelectorAll('.ask-form').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = '(abdulmuiz.my) Assalamualaikum Mu\'iz, saya ' + f.nama.value.trim() + '. Soalan/komen tentang artikel "' + f.dataset.title + '" di abdulmuiz.my:\n\n' + f.soalan.value.trim();
    var url = 'https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(t);
    amWaTrack(url + '#' + encodeURIComponent('Soalan Artikel · Borang'));
    window.open(url, '_blank', 'noopener');
  });
});

/* Galeri: tapis kategori + lightbox */
{
  const chips = document.querySelectorAll('.gal-chips .chip');
  chips.forEach(c => c.addEventListener('click', () => {
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    document.querySelectorAll('.gal-album').forEach(a => { a.hidden = c.dataset.k && a.dataset.k !== c.dataset.k; });
  }));
  const lb = document.getElementById('lightbox');
  if (lb && lb.showModal) {
    const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let list = [], i = 0;
    const show = n => { i = (n + list.length) % list.length; img.src = list[i].href; img.alt = list[i].dataset.cap; cap.textContent = list[i].dataset.cap; };
    document.querySelectorAll('.gal-item').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      list = [...document.querySelectorAll('.gal-album:not([hidden]) .gal-item')];
      show(list.indexOf(a)); lb.showModal();
    }));
    lb.querySelector('.lb-x').onclick = () => lb.close();
    lb.querySelector('.lb-p').onclick = () => show(i - 1);
    lb.querySelector('.lb-n').onclick = () => show(i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  }
}

/* Butang kongsi artikel (_includes/share.html) */
document.querySelectorAll('.share').forEach(function (box) {
  var url = box.dataset.url, title = box.dataset.title, tip = box.querySelector('.share-tip');
  var e = encodeURIComponent;
  function u(src) { return url + '?utm_source=' + src + '&utm_medium=share'; }
  var links = {
    whatsapp: 'https://wa.me/?text=' + e(title + '\n' + u('whatsapp')),
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + e(u('facebook')),
    threads: 'https://www.threads.com/intent/post?text=' + e(title) + '&url=' + e(u('threads')),
    x: 'https://x.com/intent/post?text=' + e(title) + '&url=' + e(u('x'))
  };
  function track(net) { if (window.gtag) gtag('event', 'share', { method: net, content_type: 'artikel', item_id: location.pathname }); }
  function say(msg) { tip.textContent = msg; tip.hidden = false; clearTimeout(say.t); say.t = setTimeout(function () { tip.hidden = true; }, 6000); }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return fallback(text); });
    return fallback(text);
  }
  function fallback(text) {
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (err) {}
    ta.remove(); return Promise.resolve();
  }
  box.querySelectorAll('.sh').forEach(function (b) {
    var net = b.dataset.net;
    if (links[net]) b.href = links[net];
    b.addEventListener('click', function (ev) {
      track(net);
      if (links[net]) return; /* pautan biasa terbuka dalam tab baru */
      ev.preventDefault();
      var link = u(net === 'copy' ? 'salin' : net);
      var app = net === 'instagram' ? 'Instagram' : net === 'tiktok' ? 'TikTok' : '';
      /* Telefon: buka menu kongsi telefon (ada Instagram, TikTok, Telegram dll.) */
      if (app && navigator.share && matchMedia('(pointer:coarse)').matches) {
        navigator.share({ title: title, text: title, url: link }).catch(function () {});
        return;
      }
      copy(title + '\n' + link).then(function () {
        say(app ? 'Pautan disalin. Buka ' + app + ', kemudian tampal (paste) pautan dalam Story, bio atau mesej anda.'
                : 'Pautan artikel telah disalin. Tampal (paste) di mana-mana untuk kongsi.');
      });
    });
  });
});
