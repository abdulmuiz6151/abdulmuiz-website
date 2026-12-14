# abdulmuiz.my

Laman statik Jekyll untuk GitHub Pages. GitHub membina laman secara automatik setiap kali fail disimpan (commit).

## Struktur
- `_config.yml`: tetapan utama (tajuk, penerangan SEO, WhatsApp, emel, pautan media sosial, kod Google Search Console).
- `index.html`: Laman Utama.
- `ilmu-kewangan/index.html`: senarai artikel blog.
- `_posts/`: artikel blog (Markdown). URL: `/ilmu-kewangan/<tajuk-ringkas>/`.
- `_drafts/TEMPLAT-ARTIKEL.md`: templat artikel baru.
- `_layouts/`, `_includes/`: templat halaman (header, footer, artikel).
- `assets/photos/`: gambar sebenar (dioptimumkan, tanpa EXIF). `assets/blog/`: gambar kad artikel.

## Cara tulis artikel baru
1. Salin `_drafts/TEMPLAT-ARTIKEL.md` ke `_posts/` dengan nama `YYYY-MM-DD-tajuk-ringkas.md`.
2. Isi `title`, `description`, `category` (Pelaburan / Perlindungan / Persaraan) dan tulis isi.
3. Commit. Artikel muncul di Laman Utama, halaman Ilmu Kewangan, sitemap.xml dan feed secara automatik.

## SEO yang sudah ada
- Tajuk & meta description setiap halaman, Open Graph & Twitter card (jekyll-seo-tag).
- schema.org: Person (Laman Utama), BlogPosting (artikel), BreadcrumbList.
- sitemap.xml & feed RSS automatik, robots.txt, URL bersih, `lang="ms"`, 404.
- Gambar hero WebP dipramuat, gambar lain lazy-load, tiada skrip berat.

## Selepas lancar
1. GitHub: repo → Settings → Pages → sumber `main` branch; Custom domain `abdulmuiz.my`; tandakan Enforce HTTPS.
2. DNS domain .my: rekod A ke 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; CNAME `www` → `<username>.github.io`.
3. Google Search Console: tambah domain, tampal kod pengesahan di `_config.yml` (`webmaster_verifications.google`), hantar `https://abdulmuiz.my/sitemap.xml`.
4. Google Business Profile (pilihan) & pautkan website dalam bio Facebook/Instagram/TikTok.
5. Tulis artikel secara konsisten (cth. 1–2 seminggu), satu kata kunci utama setiap artikel, pautkan antara artikel.

## Pratonton tempatan
`bundle install && bundle exec jekyll serve`
