// Pop-up penafian + hak cipta sebelum laporan PDF dijana (diminta Mu'iz, 18 Dis 2026).
// Berdiri sendiri: memintas klik butang "Jana laporan" dan tanya SETIAP KALI (arahan Mu'iz).
(() => {
  const EN = document.documentElement.lang === 'en';
  const BUTANG = ['rp-generate', 'iv-generate', 'kw-generate', 'pc-generate'];
  const tahun = new Date().getFullYear();
  let lulus = false;

  const css = document.createElement('style');
  css.textContent = `
.amp-pn{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(6,18,40,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.amp-pn[hidden]{display:none}
.amp-pn-box{width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#14213d;border-radius:16px;border-top:5px solid #d4a63a;box-shadow:0 24px 60px rgba(0,0,0,.35);padding:22px 22px 18px;font:15px/1.55 Inter,system-ui,sans-serif;text-align:left}
.amp-pn-box h2{margin:0 0 4px;font:800 20px/1.3 Montserrat,Inter,sans-serif;color:#0b2a5b}
.amp-pn-box .amp-pn-sub{margin:0 0 14px;color:#5a6680;font-size:13px}
.amp-pn-box h3{margin:14px 0 4px;font:700 14px/1.3 Inter,sans-serif;color:#0b2a5b;text-transform:uppercase;letter-spacing:.04em}
.amp-pn-box p{margin:0 0 6px;font-size:14px}
.amp-pn-btns{display:grid;gap:10px;margin-top:18px}
.amp-pn-btns button{border:0;border-radius:999px;padding:12px 16px;font:700 15px Inter,sans-serif;cursor:pointer}
.amp-pn-ya{background:linear-gradient(90deg,#f3d27a,#d4a63a);color:#1a1300}
.amp-pn-tidak{background:#fff;color:#5a6680;border:1px solid #c9d3e3!important}
.amp-pn-btns button:focus-visible{outline:3px solid #0b62c4;outline-offset:2px}
@media(min-width:560px){.amp-pn-btns{grid-template-columns:1.4fr 1fr}}`;
  document.head.append(css);

  const wrap = document.createElement('div');
  wrap.className = 'amp-pn'; wrap.hidden = true;
  wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'amp-pn-t');
  wrap.innerHTML = EN ? `<div class="amp-pn-box">
  <h2 id="amp-pn-t">Before you continue</h2>
  <p class="amp-pn-sub">Please read and confirm the points below before your report is generated.</p>
  <h3>Disclaimer</h3>
  <p>This calculator was built for educational purposes, to help you understand your current financial situation. The results are estimates based on the information and assumptions you enter, not professional financial, investment or takaful advice, and not a guarantee of returns.</p>
  <p>For any financial decision, please consult a relevant adviser or licensed party.</p>
  <h3>Copyright</h3>
  <p>&copy; ${tahun} Abdul Mu'iz Abu Bakar &middot; abdulmuiz.my. All rights reserved. This calculator and report format are a proprietary tool owned by Abdul Mu'iz Abu Bakar, provided for the convenience of clients and prospective clients. No part of it may be copied, republished or used without written permission from Abdul Mu'iz Abu Bakar.</p>
  <div class="amp-pn-btns">
    <button type="button" class="amp-pn-ya">I understand, generate my report</button>
    <button type="button" class="amp-pn-tidak">I do not agree</button>
  </div></div>` : `<div class="amp-pn-box">
  <h2 id="amp-pn-t">Sebelum anda teruskan</h2>
  <p class="amp-pn-sub">Sila baca dan sahkan perkara di bawah sebelum laporan anda dijana.</p>
  <h3>Penafian</h3>
  <p>Kalkulator ini dibangunkan untuk tujuan pendidikan, bagi membantu anda memahami situasi kewangan semasa anda. Hasilnya ialah anggaran berdasarkan maklumat dan andaian yang anda masukkan, bukan nasihat kewangan, pelaburan atau takaful profesional, dan bukan jaminan pulangan.</p>
  <p>Untuk sebarang keputusan kewangan, sila rujuk penasihat atau pihak berlesen yang berkaitan.</p>
  <h3>Hak cipta</h3>
  <p>&copy; ${tahun} Abdul Mu'iz Abu Bakar &middot; abdulmuiz.my. Hak cipta terpelihara. Kalkulator dan format laporan ini ialah alat proprietari milik Abdul Mu'iz Abu Bakar, disediakan untuk memudahkan klien dan bakal klien. Mana-mana bahagiannya tidak boleh disalin, diterbitkan semula atau digunakan tanpa kebenaran bertulis daripada Abdul Mu'iz Abu Bakar.</p>
  <div class="amp-pn-btns">
    <button type="button" class="amp-pn-ya">Saya faham, jana laporan saya</button>
    <button type="button" class="amp-pn-tidak">Saya tidak bersetuju</button>
  </div></div>`;
  document.body.append(wrap);

  let butang = null, sebelum = null;
  const tutup = () => { wrap.hidden = true; document.removeEventListener('keydown', esc); sebelum?.focus?.(); };
  const esc = e => { if (e.key === 'Escape') tidak(); };
  function tidak() {
    tutup();
    const fb = butang && document.getElementById(butang.id.replace('-generate', '-feedback'));
    if (fb) fb.textContent = EN ? 'The report was not generated because the disclaimer was not accepted.' : 'Laporan tidak dijana kerana penafian tidak dipersetujui.';
    window.gtag?.('event', 'penafian_tidak_setuju', { butang: butang?.id });
  }
  wrap.querySelector('.amp-pn-ya').addEventListener('click', () => {
    tutup();
    window.gtag?.('event', 'penafian_setuju', { butang: butang?.id });
    lulus = true;
    try { butang?.click(); } finally { lulus = false; }
  });
  wrap.querySelector('.amp-pn-tidak').addEventListener('click', tidak);
  wrap.addEventListener('click', e => { if (e.target === wrap) tidak(); });

  document.addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (!b || !BUTANG.includes(b.id) || lulus) return;
    e.preventDefault(); e.stopImmediatePropagation();
    butang = b; sebelum = document.activeElement;
    wrap.hidden = false;
    document.addEventListener('keydown', esc);
    wrap.querySelector('.amp-pn-ya').focus();
  }, true);
})();
