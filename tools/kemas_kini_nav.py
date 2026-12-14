"""Kemas kini NAV dana Astute dalam _data/astute_dana.yml daripada laman rasmi Astute.

Dijalankan oleh GitHub Actions (.github/workflows/harga-dana.yml). Jika laman tidak dapat dibaca
atau format berubah, fail tidak diubah (data lama dikekalkan).
"""
import datetime, html, re, sys, urllib.request

URL = "https://www.astutefm.com.my/resources/fundinfo.aspx"
FAIL = "_data/astute_dana.yml"

def teks_laman():
    req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (abdulmuiz.my NAV updater)"})
    raw = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
    raw = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", raw)
    t = html.unescape(re.sub(r"<[^>]+>", " ", raw))
    return re.sub(r"\s+", " ", t).upper()

def cari_nav(t, nama):
    i = t.find(nama.upper())
    while i != -1:
        seg = t[i + len(nama): i + len(nama) + 80]
        nav = re.search(r"\b(\d+\.\d{3,4})\b", seg)
        tarikh = re.search(r"\b(\d{2}/\d{2}/\d{4})\b", seg)
        if nav and tarikh:
            return nav.group(1), tarikh.group(1)
        i = t.find(nama.upper(), i + 1)
    return None

def main():
    try:
        t = teks_laman()
    except Exception as e:
        print("Gagal membaca laman Astute:", e); return 0
    baris = open(FAIL, encoding="utf-8").read().split("\n")
    out, cari, dikemas = [], None, 0
    for b in baris:
        m = re.match(r'\s+cari: "(.*)"', b)
        if m:
            cari = cari_nav(t, m.group(1))
        elif cari and re.match(r'\s+nav: "', b):
            b = re.sub(r'nav: ".*"', f'nav: "{cari[0]}"', b)
        elif cari and re.match(r'\s+tarikh: "', b):
            b = re.sub(r'tarikh: ".*"', f'tarikh: "{cari[1]}"', b); dikemas += 1; cari = None
        out.append(b)
    if dikemas == 0:
        print("Tiada dana dijumpai, format laman mungkin berubah. Data lama dikekalkan."); return 0
    s = "\n".join(out)
    s = re.sub(r'dikemaskini: ".*"', f'dikemaskini: "{datetime.date.today().isoformat()}"', s, count=1)
    open(FAIL, "w", encoding="utf-8").write(s)
    print(f"{dikemas} dana dikemas kini.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
