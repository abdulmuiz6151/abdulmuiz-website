# Ruangan komen abdulmuiz.my

Ruangan komen percuma untuk artikel Ilmu Kewangan. Ia berjalan sebagai Cloudflare Worker
(`komen.abdulmuiz.my`) dengan pangkalan data D1. Kedua-duanya dalam pelan percuma Cloudflare.

## Cara ia berfungsi
1. Pembaca tulis nama + komen di bawah artikel (tiada log masuk).
2. Komen disimpan sebagai "menunggu" dan emel notifikasi dihantar kepada `ADMIN_EMAIL`.
3. Dalam emel, tekan **Lulus / Padam / Balas**. Hanya komen yang diluluskan dipaparkan.
4. Semua komen yang menunggu: `https://komen.abdulmuiz.my/urus` (masukkan `ADMIN_KEY`).

Perlindungan spam: medan perangkap bot, had 5 komen sejam setiap pembaca, had 300 komen sehari,
maksimum 2 pautan setiap komen, dan semua komen disemak sebelum dipaparkan.

## Tetapan sekali sahaja (papan pemuka Cloudflare)
1. **Emel**: Compute > Email Service > Email Sending > tambah (onboard) domain `abdulmuiz.my`
   (rekod DNS ditambah secara automatik). Kemudian Compute > Email Service > Email Routing >
   Destination Addresses > tambah Gmail penerima dan tekan "Verify email address" dalam Gmail.
2. **Worker**: Workers & Pages > Create > Import a repository > `abdulmuiz-website`.
   - Project name: `abdulmuiz-komen`
   - Root directory: `cloudflare/komen`
   - Deploy command: `npx wrangler deploy`
   - (Pilihan) Build watch paths: `cloudflare/komen/*` supaya ia tidak dibina semula setiap kali artikel ditambah.
3. **Rahsia**: dalam Worker `abdulmuiz-komen` > Settings > Variables and Secrets, tambah
   - `ADMIN_KEY` (jenis Secret): kata laluan panjang (sekurang-kurangnya 16 aksara) yang anda cipta sendiri.
   - `ADMIN_EMAIL` (jenis Secret): Gmail yang menerima notifikasi.
4. Buka `https://komen.abdulmuiz.my` dan pastikan tertulis "Ruangan komen abdulmuiz.my".
5. Isi `comments.api: "https://komen.abdulmuiz.my"` dalam `_config.yml` laman web.

Jika D1 tidak dicipta secara automatik: Storage & Databases > D1 > Create, nama `abdulmuiz-komen`,
kemudian Worker > Settings > Bindings > Add > D1 database, nama pembolehubah `DB`.

## Ujian di komputer
```
npm install
printf 'ADMIN_KEY="kunci-ujian-panjang-123"\nADMIN_EMAIL="ujian@example.com"\nEXTRA_ORIGIN="http://localhost:4000"\n' > .dev.vars
npx wrangler dev --local
```
