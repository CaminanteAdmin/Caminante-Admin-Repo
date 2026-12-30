#!/usr/bin/env python3
"""Lager site/shared/skrifter.js: PDF-ens skrifter bakt inn som data-URI-er
(30.12.2026), så PDF-en ikke er avhengig av Google Fonts når den lages.

Kilde: variable WOFF2-filer fra Fontsource (npm @fontsource-variable/<navn>),
alle med SIL Open Font License. Bare tegnsettene latin og latin-ext (æøå,
Kraków, Łódź osv.). Kjør fra repoet etter `npm pack` + utpakking av pakkene:

  for p in jost roboto dm-sans fraunces; do npm pack @fontsource-variable/$p; done
  for f in *.tgz; do mkdir -p x/${f%.tgz}; tar xzf $f -C x/${f%.tgz}; done
  python3 verktoy/lag_skrifter.py <mappe med x/>
"""
import base64, glob, os, sys

kilde = sys.argv[1] if len(sys.argv) > 1 else "."
LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"
EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF"
# (familie, pakke, filprefiks, akse-variant, vekter). Vektene er de samme som
# Google-lenken hadde: CSS-en ber om f.eks. 750, og det skal gi 700 som før,
# ikke en ekte 750 fra den variable skriften.
SKRIFTER = [
    ("Jost", "jost", "jost", "wght", "300 700"),
    ("Roboto", "roboto", "roboto", "wght", "400 700"),
    ("DM Sans", "dm-sans", "dm-sans", "wght", "400 700"),
    ("Fraunces", "fraunces", "fraunces", "opsz", "500 700"),   # opsz + wght, som Google-lenken hadde
]
css = []
for familie, pakke, prefiks, akse, vekter in SKRIFTER:
    mappe = glob.glob(os.path.join(kilde, "x", f"fontsource-variable-{pakke}-*", "package", "files"))[0]
    for sett, omraade in (("latin", LATIN), ("latin-ext", EXT)):
        fil = os.path.join(mappe, f"{prefiks}-{sett}-{akse}-normal.woff2")
        b64 = base64.b64encode(open(fil, "rb").read()).decode()
        css.append(f"@font-face{{font-family:'{familie}';font-style:normal;font-weight:{vekter};font-display:block;"
                   f"src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{omraade};}}")
import json
js = ("/* shared/skrifter.js - GENERERT av verktoy/lag_skrifter.py (30.12.2026). Ikke rediger.\n"
      "   PDF-ens skrifter (Jost, Roboto, DM Sans, Fraunces; SIL Open Font License, via Fontsource)\n"
      "   bakt inn som data-URI-er, så PDF-en ikke trenger Google Fonts. */\n"
      "(function(){ var s = document.createElement('style'); s.textContent = " + json.dumps("".join(css)) +
      "; (document.head || document.documentElement).appendChild(s); })();\n")
ut = os.path.join(os.path.dirname(__file__), "..", "site", "shared", "skrifter.js")
open(ut, "w").write(js)
print(ut, len(js) // 1024, "KB")
