"""Kemas kini sejarah indeks FBM KLCI untuk garis perbandingan carta di /perkhidmatan/grow/.

Sumber: Yahoo Finance (simbol ^KLSE, harga tutup harian, data awam percuma).
Dijalankan oleh .github/workflows/harga-dana.yml setiap hari bekerja.
Format sama dengan harga-sejarah-astute.json: harian untuk 400 hari terakhir,
mingguan (tutup terakhir setiap minggu) sebelum itu, sejak 2016.
Jika sumber tidak dapat dibaca, data lama dikekalkan.
"""
import datetime as dt
import json
import pathlib
import sys
import urllib.request

FAIL = pathlib.Path(__file__).resolve().parent.parent / "assets" / "data" / "klci.json"
MULA = dt.date(2016, 1, 1)
HARIAN_HARI = 400
EPOCH = dt.date(1970, 1, 1)
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
HOS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]


def ambil():
    p1 = int(dt.datetime(MULA.year, MULA.month, MULA.day, tzinfo=dt.timezone.utc).timestamp())
    p2 = int(dt.datetime.now(dt.timezone.utc).timestamp()) + 86400
    ralat = None
    for hos in HOS:
        url = f"https://{hos}/v8/finance/chart/%5EKLSE?period1={p1}&period2={p2}&interval=1d&events=history"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                j = json.load(r)
            res = j["chart"]["result"][0]
            off = res["meta"].get("gmtoffset", 28800)
            siri = {}
            for ts, c in zip(res["timestamp"], res["indicators"]["quote"][0]["close"]):
                if c is None:
                    continue
                h = (dt.datetime.fromtimestamp(ts + off, dt.timezone.utc).date() - EPOCH).days
                siri[h] = round(float(c), 2)
            if len(siri) > 500:
                return siri
            ralat = f"{hos}: hanya {len(siri)} titik"
        except Exception as e:  # cuba hos seterusnya
            ralat = f"{hos}: {e}"
    raise RuntimeError(ralat)


def nipis(siri, hari_ini):
    had = hari_ini - HARIAN_HARI
    hari_list = sorted(siri)
    simpan = {}
    for i, h in enumerate(hari_list):
        nx = hari_list[i + 1] if i + 1 < len(hari_list) else None
        if h >= had or nx is None or (nx + 3) // 7 != (h + 3) // 7:
            simpan[h] = siri[h]
    return simpan


def main():
    try:
        siri = ambil()
    except Exception as e:
        print("KLCI tidak dapat diambil, data lama dikekalkan:", e)
        return 0
    hari_ini = (dt.date.today() - EPOCH).days
    s = nipis(siri, hari_ini)
    t, n, p, q = [], [], 0, 0
    for h in sorted(s):
        v = int(round(s[h] * 100))
        t.append(h - p); n.append(v - q); p, q = h, v
    out = {
        "dikemaskini": dt.date.today().isoformat(),
        "nama": "FBM KLCI",
        "sumber": "Yahoo Finance (^KLSE)",
        "nota": "t = beza hari sejak 1970-01-01 (kumulatif), n = beza indeks x 100 (kumulatif). Mingguan sebelum 400 hari terakhir.",
        "t": t, "n": n,
    }
    FAIL.parent.mkdir(parents=True, exist_ok=True)
    FAIL.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"KLCI: {len(t)} titik disimpan, terakhir {(EPOCH + dt.timedelta(days=p)).isoformat()} {q / 100}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
