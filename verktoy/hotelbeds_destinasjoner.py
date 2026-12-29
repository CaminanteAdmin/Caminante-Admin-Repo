"""Henter Hotelbeds-destinasjonene og skriver site/shared/hotelbeds-destinasjoner.js.
Bruk: HOTELBEDS_API_KEY=… HOTELBEDS_SECRET=… python3 verktoy/hotelbeds_destinasjoner.py
Testmiljøet tillater bare 10 kall per døgn til /locations/destinations (8 trengs)."""
import os, time, hashlib, json, urllib.request, pathlib
k, s = os.environ["HOTELBEDS_API_KEY"], os.environ["HOTELBEDS_SECRET"]
base = os.environ.get("HOTELBEDS_BASE", "https://api.test.hotelbeds.com") + "/hotel-content-api/1.0"
def get(u):
    sig = hashlib.sha256((k + s + str(int(time.time()))).encode()).hexdigest()
    r = urllib.request.Request(u, headers={"Api-key": k, "X-Signature": sig, "Accept": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=60))
rader, f = [], 1
while True:
    d = get(f"{base}/locations/destinations?fields=code,name,countryCode&language=ENG&from={f}&to={f+999}")
    for x in d["destinations"]:
        n = (x.get("name") or {}).get("content")
        if n: rader.append([x["code"], n, x.get("countryCode") or ""])
    if len(d["destinations"]) < 1000: break
    f += 1000
rader.sort(key=lambda r: r[1])
ut = pathlib.Path(__file__).resolve().parent.parent / "site/shared/hotelbeds-destinasjoner.js"
gammel = ut.read_text().split("window.HB_DESTINASJONER")[0]
ut.write_text(gammel + "window.HB_DESTINASJONER = " + json.dumps(rader, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rader), "destinasjoner skrevet til", ut)
