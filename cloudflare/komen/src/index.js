// Ruangan komen untuk artikel Ilmu Kewangan di abdulmuiz.my.
// - Pembaca hantar nama + komen (tiada log masuk).
// - Komen disimpan "tunggu" dan pemilik laman dapat emel dengan butang Lulus / Padam / Balas.
// - Hanya komen yang diluluskan dipaparkan di laman.
// - Padam bermaksud padam: barisnya dibuang daripada pangkalan data. Tempoh simpanan di bawah mesti sama dengan notis privasi laman.

const MAKS_NAMA = 60;
const MAKS_TEKS = 2000;
const HAD_SEJAM = 5; // komen setiap pembaca (IP) sejam
const SIMPAN_LEAD = 24; // bulan, bagi lead yang tidak menjadi klien (lihat notis-pdpa)
const SIMPAN_TUNGGU = 6; // bulan, bagi komen yang tidak diluluskan
const HAD_SEHARI = 300; // jumlah komen baru sehari (perlindungan spam besar-besaran)

let skemaSiap = false;
async function skema(env) {
  if (skemaSiap) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS komen (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      halaman TEXT NOT NULL,
      tajuk TEXT,
      nama TEXT NOT NULL,
      teks TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'tunggu',
      balasan TEXT,
      dibuat INTEGER NOT NULL,
      dibalas INTEGER,
      ip TEXT
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS komen_halaman ON komen (halaman, status)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS komen_ip ON komen (ip, dibuat)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS gagal_masuk (ip TEXT NOT NULL, masa INTEGER NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS gagal_masuk_ip ON gagal_masuk (ip, masa)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      telefon TEXT NOT NULL,
      emel TEXT,
      sumber TEXT NOT NULL,
      halaman TEXT,
      setuju INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'baru',
      catatan TEXT,
      dibuat INTEGER NOT NULL,
      ip TEXT
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS leads_dibuat ON leads (dibuat)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS leads_ip ON leads (ip, dibuat)'),
  ]);
  skemaSiap = true;
}

// Kemas harian: laksanakan tempoh simpanan yang dijanjikan dalam notis privasi.
async function kemas(env) {
  const t = Date.now(), HARI = 86400e3, BULAN = 30.5 * HARI;
  await env.DB.batch([
    env.DB.prepare('UPDATE komen SET ip = NULL WHERE ip IS NOT NULL AND dibuat < ?').bind(t - 30 * HARI),
    env.DB.prepare('UPDATE leads SET ip = NULL WHERE ip IS NOT NULL AND dibuat < ?').bind(t - 30 * HARI),
    env.DB.prepare('DELETE FROM gagal_masuk WHERE masa < ?').bind(t - HARI),
    env.DB.prepare("DELETE FROM komen WHERE status = 'padam' OR (status = 'tunggu' AND dibuat < ?)").bind(t - SIMPAN_TUNGGU * BULAN),
    env.DB.prepare("DELETE FROM leads WHERE status <> 'klien' AND dibuat < ?").bind(t - SIMPAN_LEAD * BULAN),
  ]);
}

// Pelawat padam data yang dihantar dari pelayarnya sendiri. Kunci ditandatangani semasa borang dihantar,
// jadi nombor telefon orang lain tidak boleh digunakan untuk memadam atau menyemak rekod.
const kunciPadam = (env, j, id) => tandatangan(env, 'padam:' + j + ':' + id);
async function padamSendiri(req, env, cors) {
  let d;
  try { d = await req.json(); } catch { return json({ ok: false, ralat: 'Data tidak sah' }, 400, cors); }
  const buang = [];
  for (const x of (Array.isArray(d?.senarai) ? d.senarai : []).slice(0, 50)) {
    const id = Number(x?.id);
    if (!Number.isInteger(id) || !['lead', 'komen'].includes(x.j) || !samaSelamat(x.k, await kunciPadam(env, x.j, id))) continue;
    buang.push(env.DB.prepare(x.j === 'lead' ? 'DELETE FROM leads WHERE id = ?' : 'DELETE FROM komen WHERE id = ?').bind(id));
  }
  const r = buang.length ? await env.DB.batch(buang) : [];
  return json({ ok: true, dipadam: r.reduce((n, x) => n + x.meta.changes, 0) }, 200, cors);
}

export default {
  async scheduled(ev, env) {
    await skema(env);
    await kemas(env);
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      await skema(env);
      if (url.pathname === '/api/komen' && req.method === 'GET') return senarai(url, env, cors);
      if (url.pathname === '/api/komen' && req.method === 'POST') return hantar(req, env, ctx, cors);
      if (url.pathname === '/urus' && req.method === 'GET') return halamanUrus(req, env, null);
      if (url.pathname === '/urus' && req.method === 'POST') return halamanUrus(req, env, (await req.formData()).get('k'));
      if (url.pathname === '/urus/satu' && req.method === 'GET') return halamanSatu(url, req, env);
      if (url.pathname === '/urus/tindakan' && req.method === 'POST') return tindakan(req, env);
      if (url.pathname === '/urus/uji-emel' && req.method === 'POST') return ujiEmel(req, env);
      if (url.pathname === '/api/lead' && req.method === 'POST') return leadBaru(req, env, ctx, cors);
      if (url.pathname === '/api/padam' && req.method === 'POST') return padamSendiri(req, env, cors);
      if (url.pathname === '/urus/leads' && req.method === 'POST') return halamanLeads(req, env);
      if (url.pathname === '/urus/leads.csv' && req.method === 'POST') return leadsCsv(req, env);
      if (url.pathname === '/urus/lead' && req.method === 'POST') return kemasLead(req, env);
      if (url.pathname === '/') return new Response('Ruangan komen abdulmuiz.my', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
      return new Response('Tiada', { status: 404 });
    } catch (e) {
      console.error(e);
      return json({ ok: false, ralat: 'Maaf, ada masalah teknikal. Cuba sebentar lagi.' }, 500, cors);
    }
  },
};

function corsHeaders(req, env) {
  const asal = req.headers.get('origin') || '';
  const dibenar = [env.SITE, env.SITE.replace('://', '://www.'), env.EXTRA_ORIGIN].filter(Boolean);
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
  if (dibenar.includes(asal)) h['access-control-allow-origin'] = asal;
  return h;
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
}

function halamanSah(h) {
  return typeof h === 'string' && h.length < 200 && /^\/ilmu-kewangan\/[a-z0-9\-\/]+$/.test(h);
}

async function senarai(url, env, cors) {
  const halaman = url.searchParams.get('halaman');
  if (!halamanSah(halaman)) return json({ ok: false, ralat: 'Halaman tidak sah' }, 400, cors);
  const { results } = await env.DB.prepare(
    "SELECT id, nama, teks, dibuat, balasan, dibalas FROM komen WHERE halaman = ? AND status = 'lulus' ORDER BY dibuat ASC LIMIT 500"
  ).bind(halaman).all();
  return json({ ok: true, komen: results }, 200, { ...cors, 'cache-control': 'public, max-age=30' });
}

async function hantar(req, env, ctx, cors) {
  let d;
  try { d = await req.json(); } catch { return json({ ok: false, ralat: 'Data tidak sah' }, 400, cors); }
  const nama = String(d.nama || '').trim().replace(/\s+/g, ' ');
  const teks = String(d.teks || '').trim().replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  const halaman = d.halaman;
  const tajuk = String(d.tajuk || '').slice(0, 200);

  // Perangkap bot: medan tersembunyi mesti kosong, dan borang mesti dibuka sekurang-kurangnya 3 saat.
  if (d.laman_web || (Number(d.masa) && Number(d.masa) < 3000)) return json({ ok: true }, 200, cors);
  if (!halamanSah(halaman)) return json({ ok: false, ralat: 'Halaman tidak sah' }, 400, cors);
  if (nama.length < 2 || nama.length > MAKS_NAMA) return json({ ok: false, ralat: 'Sila tulis nama anda (2 hingga 60 huruf).' }, 400, cors);
  if (teks.length < 3 || teks.length > MAKS_TEKS) return json({ ok: false, ralat: 'Komen mesti antara 3 hingga 2,000 huruf.' }, 400, cors);
  if ((teks.match(/https?:\/\/|www\./gi) || []).length > 2) return json({ ok: false, ralat: 'Komen tidak boleh mengandungi banyak pautan.' }, 400, cors);

  const sekarang = Date.now();
  const ip = await hash((req.headers.get('cf-connecting-ip') || '') + (env.ADMIN_KEY || ''));
  const sejam = await env.DB.prepare('SELECT COUNT(*) AS n FROM komen WHERE ip = ? AND dibuat > ?').bind(ip, sekarang - 3600e3).first();
  if (sejam.n >= HAD_SEJAM) return json({ ok: false, ralat: 'Anda telah menghantar banyak komen. Cuba lagi selepas sejam.' }, 429, cors);
  const sehari = await env.DB.prepare('SELECT COUNT(*) AS n FROM komen WHERE dibuat > ?').bind(sekarang - 86400e3).first();
  if (sehari.n >= HAD_SEHARI) return json({ ok: false, ralat: 'Ruangan komen sibuk. Cuba lagi esok.' }, 429, cors);

  const r = await env.DB.prepare('INSERT INTO komen (halaman, tajuk, nama, teks, dibuat, ip) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(halaman, tajuk, nama, teks, sekarang, ip).first();
  // PDPA: buang cap IP (yang sudah disamarkan) selepas 30 hari.
  ctx.waitUntil(env.DB.prepare('UPDATE komen SET ip = NULL WHERE ip IS NOT NULL AND dibuat < ?').bind(sekarang - 30 * 86400e3).run());
  ctx.waitUntil(emelNotifikasi(env, req, { id: r.id, halaman, tajuk, nama, teks }));
  return json({ ok: true, padam: { j: 'komen', id: r.id, k: await kunciPadam(env, 'komen', r.id) } }, 200, cors);
}

async function emelNotifikasi(env, req, k) {
  if (!env.EMAIL || !env.ADMIN_EMAIL) {
    console.error('Emel tidak dihantar: ' + (!env.EMAIL ? 'binding EMAIL tiada' : 'rahsia ADMIN_EMAIL belum diisi'));
    return 'TIADA_TETAPAN';
  }
  const base = new URL(req.url).origin;
  const s = await tandatangan(env, k.id);
  const pautan = `${base}/urus/satu?id=${k.id}&s=${s}`;
  const artikel = env.SITE + k.halaman;
  const text = `Komen baru di abdulmuiz.my\n\nArtikel: ${k.tajuk}\n${artikel}\n\nDaripada: ${k.nama}\n\n${k.teks}\n\nLulus, padam atau balas di sini:\n${pautan}\n\nSemua komen yang menunggu: ${base}/urus`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px">
    <p style="color:#0b1f4b;font-size:18px;font-weight:bold">Komen baru di abdulmuiz.my</p>
    <p style="color:#555">Artikel: <a href="${esc(artikel)}">${esc(k.tajuk)}</a></p>
    <p><b>${esc(k.nama)}</b> menulis:</p>
    <blockquote style="border-left:4px solid #d4a63a;margin:0;padding:8px 14px;background:#f2f5fa;white-space:pre-wrap">${esc(k.teks)}</blockquote>
    <p style="margin:22px 0"><a href="${esc(pautan)}" style="background:#0b1f4b;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Lulus / Padam / Balas</a></p>
    <p style="color:#888;font-size:12px">Komen ini belum dipaparkan di laman sehingga anda luluskan.</p></div>`;
  try {
    await env.EMAIL.send({
      from: { email: env.FROM_EMAIL, name: 'Komen abdulmuiz.my' },
      to: env.ADMIN_EMAIL,
      subject: `Komen baru: ${k.nama} di "${k.tajuk}"`.slice(0, 180),
      text, html,
    });
    console.log('Emel notifikasi dihantar untuk komen #' + k.id);
    return 'OK';
  } catch (e) {
    console.error('Emel gagal', e.code || '', e.message);
    return (e.code || 'RALAT') + ': ' + e.message;
  }
}

// Butang "Uji emel" di halaman urus: hantar emel ujian dan tunjuk keputusan terus di skrin.
async function ujiEmel(req, env) {
  const f = await req.formData();
  const k = f.get('k');
  if (!(await semakKunci(req, env, k))) return halamanHtml('Tidak dibenarkan', '<h1>Kunci tidak sah</h1>');
  const hasil = await emelNotifikasi(env, req, { id: 0, halaman: '/ilmu-kewangan/', tajuk: 'Ujian notifikasi', nama: 'Ujian sistem', teks: 'Ini emel ujian daripada halaman urus komen. Jika anda terima emel ini, notifikasi berfungsi.' });
  const ok = hasil === 'OK';
  return halamanHtml('Uji emel', `<h1>${ok ? 'Emel ujian telah dihantar. Semak Gmail anda (termasuk Spam).' : 'Emel ujian GAGAL'}</h1>
  ${ok ? '' : `<p>Sebab: <code>${esc(hasil)}</code></p><p>Hantar screenshot halaman ini kepada Claude.</p>`}
  ${butangKembali(k)}`);
}

// ---------- Halaman urus (untuk pemilik laman sahaja) ----------

async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function tandatangan(env, id) {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.ADMIN_KEY || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', kunci, new TextEncoder().encode('komen:' + id));
  return [...new Uint8Array(sig)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
}

function samaSelamat(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function kunciAdmin(env) {
  return String(env.ADMIN_KEY || '').trim();
}

function kunciSah(env, k) {
  const a = kunciAdmin(env);
  return a.length >= 8 && samaSelamat(String(k || '').trim(), a);
}

// Had cubaan kunci salah: 10 kali sejam bagi setiap pelawat (IP disamarkan).
const HAD_GAGAL = 10;
async function ipSamar(req, env) {
  return hash('masuk:' + (req.headers.get('cf-connecting-ip') || '') + (env.ADMIN_KEY || ''));
}
async function dikunci(req, env) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM gagal_masuk WHERE ip = ? AND masa > ?')
    .bind(await ipSamar(req, env), Date.now() - 3600e3).first();
  return r.n >= HAD_GAGAL;
}
async function semakKunci(req, env, k) {
  if (!k) return false;
  if (await dikunci(req, env)) return false;
  if (kunciSah(env, k)) return true;
  const sekarang = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO gagal_masuk (ip, masa) VALUES (?, ?)').bind(await ipSamar(req, env), sekarang),
    env.DB.prepare('DELETE FROM gagal_masuk WHERE masa < ?').bind(sekarang - 86400e3),
  ]);
  return false;
}
function butangKembali(k, teks = '← Kembali ke senarai komen') {
  return `<form method="post" action="/urus" style="display:inline"><input type="hidden" name="k" value="${esc(k)}"><button class="ba">${teks}</button></form>`;
}

async function sahId(req, env, id, s, k) {
  if (k && (await semakKunci(req, env, k))) return true;
  return env.ADMIN_KEY && samaSelamat(s, await tandatangan(env, id));
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function tarikh(ms) {
  return new Date(ms).toLocaleString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short' });
}

function halamanHtml(tajuk, isi) {
  return new Response(`<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(tajuk)}</title><style>
body{font-family:system-ui,Arial,sans-serif;background:#f2f5fa;color:#0f1c3a;margin:0;padding:16px}
main{max-width:720px;margin:auto}h1{font-size:22px;color:#0b1f4b}
.k{background:#fff;border:1px solid #e1e6ef;border-radius:14px;padding:16px;margin:14px 0}
.k .m{color:#4f5b73;font-size:13px}.k blockquote{white-space:pre-wrap;margin:10px 0;padding:8px 12px;border-left:4px solid #d4a63a;background:#f8f9fc}
.k.lulus{border-color:#138a3d}.tag{display:inline-block;font-size:12px;font-weight:bold;padding:2px 8px;border-radius:99px;background:#fdf3dc;color:#8a6410}
.k.lulus .tag{background:#e3f5ea;color:#138a3d}
textarea{width:100%;box-sizing:border-box;padding:8px;border:1px solid #cfd8e3;border-radius:10px;font:inherit;min-height:70px}
.b{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}button{font:inherit;font-weight:bold;border:0;border-radius:99px;padding:10px 18px;cursor:pointer;color:#fff}
.lu{background:#138a3d}.pa{background:#c4161c}.ba{background:#0b1f4b}a{color:#1146b5}
</style></head><body><main>${isi}</main></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } });
}

function kad(env, k, auth) {
  const tunggu = k.status === 'tunggu';
  return `<div class="k ${k.status}"><span class="tag">${tunggu ? 'Menunggu kelulusan' : 'Dipaparkan'}</span>
  <p class="m"><b>${esc(k.nama)}</b> · ${tarikh(k.dibuat)} · <a href="${esc(env.SITE + k.halaman)}#komen" target="_blank">${esc(k.tajuk || k.halaman)}</a></p>
  <blockquote>${esc(k.teks)}</blockquote>
  <form method="post" action="/urus/tindakan">${auth}<input type="hidden" name="id" value="${k.id}">
  <label>Balasan anda (pilihan, akan dipaparkan di bawah komen):<textarea name="balasan">${esc(k.balasan || '')}</textarea></label>
  <div class="b">${tunggu ? '<button class="lu" name="act" value="lulus">Lulus &amp; papar</button>' : '<button class="ba" name="act" value="lulus">Simpan balasan</button>'}
  <button class="pa" name="act" value="padam" onclick="return confirm('Padam komen ini?')">Padam</button></div></form></div>`;
}

async function halamanSatu(url, req, env) {
  const id = Number(url.searchParams.get('id'));
  const s = url.searchParams.get('s');
  if (!id || !(await sahId(req, env, id, s))) return halamanHtml('Tidak dibenarkan', '<h1>Pautan tidak sah</h1>');
  const k = await env.DB.prepare('SELECT * FROM komen WHERE id = ?').bind(id).first();
  if (!k || k.status === 'padam') return halamanHtml('Tiada', '<h1>Komen ini telah dipadam.</h1>');
  return halamanHtml('Urus komen', `<h1>Urus komen</h1>${kad(env, k, `<input type="hidden" name="s" value="${esc(s)}">`)}`);
}

async function halamanUrus(req, env, k) {
  if (!(await semakKunci(req, env, k))) {
    const a = kunciAdmin(env);
    let mesej = '';
    if (!a) mesej = 'Rahsia ADMIN_KEY belum dibaca oleh sistem. Semak Settings &gt; Variables and Secrets, kemudian tunggu 1 minit.';
    else if (a.length < 8) mesej = 'ADMIN_KEY terlalu pendek (minimum 8 aksara). Tukar kepada kata laluan yang lebih panjang.';
    else if (k && (await dikunci(req, env))) mesej = 'Terlalu banyak cubaan salah. Cuba lagi selepas 1 jam.';
    else if (k) mesej = 'Kunci salah. Pastikan huruf besar/kecil sama. Cuba salin-tampal dari Notes.';
    return halamanHtml('Urus komen', `<h1>Urus komen</h1>${mesej ? `<p style="color:#c4161c;font-weight:bold">${mesej}</p>` : ''}<form method="post" action="/urus"><p><label for="k">Masukkan kunci admin:</label></p><input id="k" name="k" type="password" autocomplete="current-password" style="padding:8px;width:100%;box-sizing:border-box"><div class="b"><button class="ba">Masuk</button></div></form>`);
  }
  const auth = `<input type="hidden" name="k" value="${esc(k)}">`;
  const t = await env.DB.prepare("SELECT * FROM komen WHERE status = 'tunggu' ORDER BY dibuat DESC LIMIT 100").all();
  const l = await env.DB.prepare("SELECT * FROM komen WHERE status = 'lulus' ORDER BY dibuat DESC LIMIT 30").all();
  const kira = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM komen GROUP BY status").all();
  const n = Object.fromEntries(kira.results.map((r) => [r.status, r.n]));
  const nl = await env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE status = 'baru'").first();
  return halamanHtml('Urus komen', `<h1>Urus komen abdulmuiz.my</h1>
  <div class="b"><form method="post" action="/urus/leads">${auth}<button class="lu">Senarai Leads (${nl.n} baru)</button></form>
  <form method="post" action="/urus/uji-emel">${auth}<button class="ba">Uji emel notifikasi</button></form></div>
  <p>Dipaparkan: <b>${n.lulus || 0}</b> · Menunggu: <b>${n.tunggu || 0}</b></p>
  <h2>Menunggu kelulusan</h2>${t.results.map((x) => kad(env, x, auth)).join('') || '<p>Tiada komen baru.</p>'}
  <h2>Terkini dipaparkan</h2>${l.results.map((x) => kad(env, x, auth)).join('') || '<p>Belum ada.</p>'}`);
}

async function tindakan(req, env) {
  const f = await req.formData();
  const id = Number(f.get('id'));
  const k = f.get('k');
  if (!id || !(await sahId(req, env, id, f.get('s'), k))) return halamanHtml('Tidak dibenarkan', '<h1>Pautan tidak sah</h1>');
  const act = f.get('act');
  const balasan = String(f.get('balasan') || '').trim().slice(0, MAKS_TEKS) || null;
  const kmn = await env.DB.prepare('SELECT halaman FROM komen WHERE id = ?').bind(id).first();
  if (act === 'padam') {
    await env.DB.prepare('DELETE FROM komen WHERE id = ?').bind(id).run();
  } else if (act === 'lulus') {
    await env.DB.prepare("UPDATE komen SET status = 'lulus', balasan = ?, dibalas = CASE WHEN ? IS NULL THEN NULL ELSE ? END WHERE id = ?")
      .bind(balasan, balasan, Date.now(), id).run();
  } else {
    return halamanHtml('Ralat', '<h1>Tindakan tidak dikenali</h1>');
  }
  const balik = k && kunciSah(env, k) ? butangKembali(k) : '';
  return halamanHtml('Siap', `<h1>${act === 'padam' ? 'Komen telah dipadam.' : 'Komen telah dipaparkan di laman.'}</h1>
  ${balik}<p><a href="${esc(env.SITE + (kmn?.halaman || '/'))}#komen" target="_blank">Lihat artikel</a></p>`);
}

// ---------- Leads (borang semasa muat turun / cetak / kongsi PDF kalkulator) ----------
// Disimpan dalam D1 selama SIMPAN_LEAD bulan, atau selagi berstatus klien. IP (disamarkan) dibuang selepas 30 hari.

const STATUS_LEAD = { baru: 'Baru', dihubungi: 'Sudah dihubungi', klien: 'Jadi klien', tidak: 'Tidak berminat' };

// Terima nombor antarabangsa (digit penuh dengan kod negara, cth. 60123884521).
// Malaysia: mesti telefon bimbit 01X. Tolak nombor berulang/bersiri (cth. 1111111, 1234567).
function telefonSah(t) {
  let d = String(t || '').replace(/[^0-9]/g, '');
  if (d.startsWith('0')) d = '6' + d;
  if (d.length < 8 || d.length > 15) return null;
  if (d.startsWith('60')) {
    const s = d.slice(2);
    if (!/^1[0-9]\d{7,8}$/.test(s) || (s[1] === '1' && s.length !== 10)) return null;
  }
  const akhir = d.slice(-7);
  if (/^(\d)\1+$/.test(akhir)) return null;
  let naik = 0, turun = 0;
  for (let i = 1; i < akhir.length; i++) { const x = akhir.charCodeAt(i) - akhir.charCodeAt(i - 1); if (x === 1) naik++; if (x === -1) turun++; }
  if (naik >= 5 || turun >= 5) return null;
  return d;
}

const EMEL_PALSU = /@(example\.(com|org|net)|test\.(com|my)|mailinator\.com|yopmail\.com|guerrillamail\.com|10minutemail\.com|tempmail\.com|temp-mail\.org|sharklasers\.com|trashmail\.com|getnada\.com|dispostable\.com)$/i;
function emelSah(e) {
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) || EMEL_PALSU.test(e)) return false;
  const [akaun, domain] = e.toLowerCase().split('@');
  const asas = akaun.split('+')[0].replace(/\./g, '');
  if (/^(test|testing|abc|abcd|asdf|qwerty|x+|a+|none|tiada|email|emel|admin|user|sample|contoh|\d{1,4})$/.test(asas)) return false;
  if ((domain === 'gmail.com' || domain === 'googlemail.com') && (asas.length < 6 || asas.length > 30)) return false;
  return true;
}

async function leadBaru(req, env, ctx, cors) {
  let d;
  try { d = await req.json(); } catch { return json({ ok: false, ralat: 'Data tidak sah' }, 400, cors); }
  if (d.laman_web || (Number(d.masa) && Number(d.masa) < 800)) return json({ ok: true }, 200, cors);
  const nama = String(d.nama || '').trim().replace(/\s+/g, ' ');
  const telefon = telefonSah(d.telefon);
  const emel = String(d.emel || '').trim().slice(0, 120) || null;
  const sumber = String(d.sumber || '').trim().slice(0, 80);
  const halaman = String(d.halaman || '').slice(0, 200);
  if (nama.length < 2 || nama.length > MAKS_NAMA) return json({ ok: false, ralat: 'Sila tulis nama anda.' }, 400, cors);
  if (!telefon) return json({ ok: false, ralat: 'Nombor WhatsApp tidak sah. Sila masukkan nombor sebenar anda, cth. 012-388 4521.' }, 400, cors);
  if (emel && !emelSah(emel)) return json({ ok: false, ralat: 'Sila gunakan alamat e-mel sebenar anda, atau biarkan kosong.' }, 400, cors);
  if (d.setuju !== true) return json({ ok: false, ralat: 'Sila tandakan persetujuan Notis Privasi.' }, 400, cors);
  if (!sumber || !halaman.startsWith('/')) return json({ ok: false, ralat: 'Data tidak sah' }, 400, cors);

  const sekarang = Date.now();
  const ip = await hash('lead:' + (req.headers.get('cf-connecting-ip') || '') + (env.ADMIN_KEY || ''));
  const sejam = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE ip = ? AND dibuat > ?').bind(ip, sekarang - 3600e3).first();
  if (sejam.n >= 10) return json({ ok: true }, 200, cors);
  const sehari = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE dibuat > ?').bind(sekarang - 86400e3).first();
  if (sehari.n >= 500) return json({ ok: true }, 200, cors);
  // Orang yang sama jana PDF yang sama berulang kali dalam sehari: simpan sekali sahaja.
  // Atomic conditional insert: concurrent submissions cannot both create the same lead.
  const r = await env.DB.prepare('INSERT INTO leads (nama, telefon, emel, sumber, halaman, setuju, dibuat, ip) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM leads WHERE telefon = ? AND sumber = ? AND dibuat > ?) RETURNING id')
    .bind(nama, telefon, emel, sumber, halaman, sekarang, sekarang, ip, telefon, sumber, sekarang - 86400e3).first();
  if (!r) return json({ ok: true }, 200, cors);
  ctx.waitUntil(env.DB.prepare('UPDATE leads SET ip = NULL WHERE ip IS NOT NULL AND dibuat < ?').bind(sekarang - 30 * 86400e3).run());
  ctx.waitUntil(emelLead(env, req, { id: r.id, nama, telefon, emel, sumber }));
  return json({ ok: true, created: true, padam: { j: 'lead', id: r.id, k: await kunciPadam(env, 'lead', r.id) } }, 200, cors);
}

async function emelLead(env, req, l) {
  if (!env.EMAIL || !env.ADMIN_EMAIL) return;
  const base = new URL(req.url).origin;
  const wa = `https://wa.me/${l.telefon}`;
  const text = `Lead baru di abdulmuiz.my\n\nNama: ${l.nama}\nWhatsApp: +${l.telefon} (${wa})\nEmel: ${l.emel || '-'}\nApa yang diminta: ${l.sumber}\n\nSemua leads: ${base}/urus`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px">
    <p style="color:#0b1f4b;font-size:18px;font-weight:bold">Lead baru di abdulmuiz.my</p>
    <p><b>${esc(l.nama)}</b><br>WhatsApp: +${esc(l.telefon)}<br>Emel: ${esc(l.emel || '-')}<br>Minta: <b>${esc(l.sumber)}</b></p>
    <p style="margin:22px 0"><a href="${esc(wa)}" style="background:#138a3d;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">WhatsApp ${esc(l.nama)}</a></p>
    <p style="color:#888;font-size:12px">Senarai penuh: <a href="${esc(base)}/urus">${esc(base)}/urus</a> &rarr; Senarai Leads.</p></div>`;
  try {
    await env.EMAIL.send({ from: { email: env.FROM_EMAIL, name: 'Leads abdulmuiz.my' }, to: env.ADMIN_EMAIL,
      subject: `Lead baru: ${l.nama} (${l.sumber})`.slice(0, 180), text, html });
  } catch (e) { console.error('Emel lead gagal', e.code || '', e.message); }
}

async function halamanLeads(req, env, f) {
  f = f || (await req.formData());
  const k = f.get('k');
  if (!(await semakKunci(req, env, k))) return halamanUrus(req, env, null);
  const auth = `<input type="hidden" name="k" value="${esc(k)}">`;
  const tapis = STATUS_LEAD[f.get('tapis')] ? f.get('tapis') : '';
  const q = tapis
    ? env.DB.prepare('SELECT * FROM leads WHERE status = ? ORDER BY dibuat DESC LIMIT 500').bind(tapis)
    : env.DB.prepare('SELECT * FROM leads ORDER BY dibuat DESC LIMIT 500');
  const { results } = await q.all();
  const kira = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM leads GROUP BY status').all();
  const n = Object.fromEntries(kira.results.map((r) => [r.status, r.n]));
  const jum = Object.values(n).reduce((a, b) => a + b, 0);
  const ikut = await env.DB.prepare('SELECT sumber, COUNT(*) AS n FROM leads GROUP BY sumber ORDER BY n DESC').all();
  const butangTapis = (v, label) => `<form method="post" action="/urus/leads" style="display:inline">${auth}<input type="hidden" name="tapis" value="${v}"><button class="${tapis === v ? 'lu' : 'ba'}" style="padding:6px 12px;font-size:13px">${label}</button></form>`;
  const kad = (l) => `<div class="k ${l.status === 'baru' ? '' : 'lulus'}"><span class="tag">${esc(STATUS_LEAD[l.status] || l.status)}</span>
    <p style="margin:8px 0 4px;font-size:17px"><b>${esc(l.nama)}</b></p>
    <p class="m">${tarikh(l.dibuat)} · Minta: <b>${esc(l.sumber)}</b></p>
    <p><a href="https://wa.me/${esc(l.telefon)}" target="_blank">WhatsApp +${esc(l.telefon)}</a>${l.emel ? ` · <a href="mailto:${esc(l.emel)}">${esc(l.emel)}</a>` : ''}</p>
    <form method="post" action="/urus/lead">${auth}<input type="hidden" name="id" value="${l.id}"><input type="hidden" name="tapis" value="${esc(tapis)}">
    <label>Catatan:<textarea name="catatan" style="min-height:44px">${esc(l.catatan || '')}</textarea></label>
    <div class="b"><select aria-label="Status" name="status" style="font:inherit;padding:8px;border-radius:10px">${Object.entries(STATUS_LEAD).map(([v, t]) => `<option value="${v}"${v === l.status ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <button class="ba">Simpan</button>
    <button class="pa" name="padam" value="1" onclick="return confirm('Padam lead ini terus? Tidak boleh dikembalikan.')">Padam</button>
    <button class="pa" name="padam" value="semua" onclick="return confirm('Padam SEMUA rekod dengan nombor ini? Guna apabila orang itu minta datanya dipadam. Padam juga emel makluman dan perbualan WhatsApp.')">Padam semua rekod nombor ini</button></div></form></div>`;
  return halamanHtml('Senarai Leads', `<h1>Senarai Leads abdulmuiz.my</h1>
  <p>Jumlah: <b>${jum}</b> · Baru: <b>${n.baru || 0}</b> · Sudah dihubungi: ${n.dihubungi || 0} · Jadi klien: ${n.klien || 0} · Tidak berminat: ${n.tidak || 0}</p>
  <p class="m">Ikut sumber: ${ikut.results.map((r) => `${esc(r.sumber)} (${r.n})`).join(' · ') || '-'}</p>
  <div class="b">${butangTapis('', 'Semua')}${Object.entries(STATUS_LEAD).map(([v, t]) => butangTapis(v, t)).join('')}</div>
  <div class="b"><form method="post" action="/urus/leads.csv">${auth}<button class="lu">Muat turun Excel (CSV)</button></form>${butangKembali(k, '← Komen')}</div>
  ${results.map(kad).join('') || '<p>Belum ada lead.</p>'}`);
}

async function kemasLead(req, env) {
  const f = await req.formData();
  const k = f.get('k');
  if (!(await semakKunci(req, env, k))) return halamanUrus(req, env, null);
  const id = Number(f.get('id'));
  if (id && f.get('padam') === 'semua') await env.DB.prepare('DELETE FROM leads WHERE telefon = (SELECT telefon FROM leads WHERE id = ?)').bind(id).run();
  else if (id && f.get('padam')) await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
  else if (id && STATUS_LEAD[f.get('status')]) {
    await env.DB.prepare('UPDATE leads SET status = ?, catatan = ? WHERE id = ?')
      .bind(f.get('status'), String(f.get('catatan') || '').trim().slice(0, 1000) || null, id).run();
  }
  return halamanLeads(req, env, f);
}

async function leadsCsv(req, env) {
  const f = await req.formData();
  if (!(await semakKunci(req, env, f.get('k')))) return halamanUrus(req, env, null);
  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY dibuat DESC').all();
  const sel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const baris = [['Tarikh', 'Nama', 'WhatsApp', 'Emel', 'Minta', 'Status', 'Catatan', 'Halaman'].map(sel).join(',')]
    .concat(results.map((l) => [tarikh(l.dibuat), l.nama, '+' + l.telefon, l.emel, l.sumber, STATUS_LEAD[l.status] || l.status, l.catatan, l.halaman].map(sel).join(',')));
  const nama = 'leads-abdulmuiz-' + new Date().toISOString().slice(0, 10) + '.csv';
  return new Response('\ufeff' + baris.join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${nama}"`, 'cache-control': 'no-store' } });
}

