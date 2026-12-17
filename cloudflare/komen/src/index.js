// Ruangan komen untuk artikel Ilmu Kewangan di abdulmuiz.my.
// - Pembaca hantar nama + komen (tiada log masuk).
// - Komen disimpan "tunggu" dan pemilik laman dapat emel dengan butang Lulus / Padam / Balas.
// - Hanya komen yang diluluskan dipaparkan di laman.

const MAKS_NAMA = 60;
const MAKS_TEKS = 2000;
const HAD_SEJAM = 5; // komen setiap pembaca (IP) sejam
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
  ]);
  skemaSiap = true;
}

export default {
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
  return json({ ok: true }, 200, cors);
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
    return halamanHtml('Urus komen', `<h1>Urus komen</h1>${mesej ? `<p style="color:#c4161c;font-weight:bold">${mesej}</p>` : ''}<form method="post" action="/urus"><p>Masukkan kunci admin:</p><input name="k" type="password" style="padding:8px;width:100%;box-sizing:border-box"><div class="b"><button class="ba">Masuk</button></div></form>`);
  }
  const auth = `<input type="hidden" name="k" value="${esc(k)}">`;
  const t = await env.DB.prepare("SELECT * FROM komen WHERE status = 'tunggu' ORDER BY dibuat DESC LIMIT 100").all();
  const l = await env.DB.prepare("SELECT * FROM komen WHERE status = 'lulus' ORDER BY dibuat DESC LIMIT 30").all();
  const kira = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM komen GROUP BY status").all();
  const n = Object.fromEntries(kira.results.map((r) => [r.status, r.n]));
  return halamanHtml('Urus komen', `<h1>Urus komen abdulmuiz.my</h1>
  <form method="post" action="/urus/uji-emel">${auth}<div class="b"><button class="ba">Uji emel notifikasi</button></div></form>
  <p>Dipaparkan: <b>${n.lulus || 0}</b> · Menunggu: <b>${n.tunggu || 0}</b> · Dipadam: ${n.padam || 0}</p>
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
  if (act === 'padam') {
    await env.DB.prepare("UPDATE komen SET status = 'padam', teks = '[dipadam]', nama = '-', balasan = NULL WHERE id = ?").bind(id).run();
  } else if (act === 'lulus') {
    await env.DB.prepare("UPDATE komen SET status = 'lulus', balasan = ?, dibalas = CASE WHEN ? IS NULL THEN NULL ELSE ? END WHERE id = ?")
      .bind(balasan, balasan, Date.now(), id).run();
  } else {
    return halamanHtml('Ralat', '<h1>Tindakan tidak dikenali</h1>');
  }
  const kmn = await env.DB.prepare('SELECT halaman FROM komen WHERE id = ?').bind(id).first();
  const balik = k && kunciSah(env, k) ? butangKembali(k) : '';
  return halamanHtml('Siap', `<h1>${act === 'padam' ? 'Komen telah dipadam.' : 'Komen telah dipaparkan di laman.'}</h1>
  ${balik}<p><a href="${esc(env.SITE + (kmn?.halaman || '/'))}#komen" target="_blank">Lihat artikel</a></p>`);
}
