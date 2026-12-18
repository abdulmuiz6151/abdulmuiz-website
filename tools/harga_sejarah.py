"""Kemas kini harga sejarah (NAB) dana Astute untuk carta di /perkhidmatan/grow/.

Sumber: laman rasmi Astute, Daily & Historical Fund Prices
(https://www.astutefm.com.my/resources/fundinfo/historical_fund_prices).
Dijalankan oleh .github/workflows/harga-dana.yml setiap hari bekerja.

- Jika fail data belum ada (atau dana baru), ambil sejarah penuh sejak MULA.
- Jika sudah ada, ambil 21 hari terakhir dan gabungkan.
- Harga lebih lama daripada HARIAN_HARI disimpan mingguan (harga terakhir setiap minggu)
  supaya fail kekal kecil untuk pelawat telefon.
Jika laman tidak dapat dibaca, data lama dikekalkan.
"""
import datetime as dt
import html
import http.cookiejar
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

URL = "https://www.astutefm.com.my/resources/fundinfo/historical_fund_prices"
FAIL = pathlib.Path(__file__).resolve().parent.parent / "assets" / "data" / "harga-sejarah-astute.json"
MULA = "2016-01-01"
HARIAN_HARI = 400
EPOCH = dt.date(1970, 1, 1)
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"

# kod borang Astute -> (kunci, nama paparan, singkatan)
DANA = [
    ("01", "AMGT", "Astute Malaysia Growth Trust"),
    ("02", "AQF", "Astute Quantum Fund"),
    ("03", "ADA", "Astute Dana Aslah"),
    ("04", "ADAS-I", "Astute Dana Al-Sofi-I"),
    ("05", "ADAF-I", "Astute Dana Al-Faiz-I"),
    ("06", "ADF", "Astute Dynamic Fund"),
    ("07", "ADAK-A", "Astute Dana Al-Kanz (Kelas A)"),
    ("08", "AAEJF", "Astute Asian (Ex Japan) Fund"),
    ("09", "ADAK-B", "Astute Dana Al-Kanz (Kelas B)"),
    ("10", "ADMF", "Astute Dividend Maximiser Fund"),
]


def hari(s):
    return (dt.date.fromisoformat(s) - EPOCH).days


def iso(n):
    return (EPOCH + dt.timedelta(days=n)).isoformat()


class Laman:
    def __init__(self):
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.medan = None

    def buka(self, data=None):
        req = urllib.request.Request(URL, data=data, headers={"User-Agent": UA, "Referer": URL})
        return self.op.open(req, timeout=90).read().decode("utf-8", "replace")

    def borang(self, teks):
        m = {}
        for tag in re.findall(r"<input\b[^>]*>", teks, re.I):
            jenis = re.search(r'type="([^"]*)"', tag, re.I)
            nama = re.search(r'name="([^"]*)"', tag, re.I)
            nilai = re.search(r'value="([^"]*)"', tag, re.I)
            if nama and jenis and jenis.group(1).lower() == "hidden":
                m[html.unescape(nama.group(1))] = html.unescape(nilai.group(1)) if nilai else ""
        return m

    def harga(self, kod, dari, hingga):
        if self.medan is None:
            self.medan = self.borang(self.buka())
        data = dict(self.medan)
        data.update({
            "ctl00$MainContent$ddlFund": kod,
            "ctl00$MainContent$calendar1": dari,
            "ctl00$MainContent$calendar2": hingga,
            "ctl00$MainContent$search": "Search",
            "show_funds_1_length": "10",
            "ctl00$MainContent$ddlFund2": "All",
            "UStable_length": "10",
        })
        teks = self.buka(urllib.parse.urlencode(data).encode())
        self.medan = self.borang(teks) or self.medan
        m = re.search(r'id="show_funds_2".*?</table>', teks, re.S | re.I)
        if not m:
            raise RuntimeError("jadual harga tidak dijumpai")
        out = {}
        for d, mth, y, nav in re.findall(r"(\d{2})/(\d{2})/(\d{4})\s*</td>\s*<td[^>]*>\s*([\d.]+)", m.group(0)):
            out[hari(f"{y}-{mth}-{d}")] = round(float(nav), 4)
        return out


def nipis(siri, hari_ini):
    """Harian untuk HARIAN_HARI terakhir, mingguan (harga terakhir minggu) sebelum itu."""
    had = hari_ini - HARIAN_HARI
    hari_list = sorted(siri)
    simpan = {}
    for i, h in enumerate(hari_list):
        if h >= had:
            simpan[h] = siri[h]
            continue
        nx = hari_list[i + 1] if i + 1 < len(hari_list) else None
        if nx is None or (nx + 3) // 7 != (h + 3) // 7:
            simpan[h] = siri[h]
    return simpan


def main():
    lama = {}
    if FAIL.exists():
        try:
            lama = json.loads(FAIL.read_text(encoding="utf-8")).get("dana", {})
        except Exception:  # noqa: BLE001
            lama = {}
    hari_ini = (dt.date.today() - EPOCH).days
    laman = Laman()
    baru, berubah = {}, 0
    for kod, kunci, nama in DANA:
        siri = {}
        if kunci in lama:
            o = lama[kunci]
            p, q = 0, 0
            for dd, vv in zip(o["t"], o["n"]):
                p += dd
                q += vv
                siri[p] = q / 10000
        dari = iso(max(siri) - 21) if siri else MULA
        try:
            segar = laman.harga(kod, dari, iso(hari_ini))
        except Exception as e:  # noqa: BLE001
            print(f"{kunci}: gagal ({e}); data lama dikekalkan")
            segar = {}
        sebelum = dict(siri)
        siri.update(segar)
        if not siri:
            continue
        siri = nipis(siri, hari_ini)
        if siri != sebelum:
            berubah += 1
        t, n, p, q = [], [], 0, 0
        for h in sorted(siri):
            v = int(round(siri[h] * 10000))
            t.append(h - p)
            n.append(v - q)
            p, q = h, v
        baru[kunci] = {"nama": nama, "t": t, "n": n}
        print(f"{kunci}: {len(segar)} harga diambil, {len(t)} titik disimpan, terakhir {iso(p)} {q / 10000}")
    if not baru or berubah == 0:
        print("Tiada perubahan.")
        return 0
    out = {
        "sumber": URL,
        "nota": "t = beza hari sejak 1970-01-01 (kumulatif), n = beza NAB x 10000 (kumulatif). Mingguan sebelum "
                f"{HARIAN_HARI} hari terakhir, harian selepas itu.",
        "dikemaskini": dt.date.today().isoformat(),
        "dana": baru,
    }
    FAIL.parent.mkdir(parents=True, exist_ok=True)
    FAIL.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{berubah} dana dikemas kini.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
