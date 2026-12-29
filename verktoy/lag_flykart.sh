#!/bin/sh
# Bygger site/shared/flykart.js (29.12.2026): d3-array, d3-geo og
# topojson-client (ISC-lisens, Mike Bostock), kystlinjer fra world-atlas
# land-50m (Natural Earth, allemannseie), flyplasskoordinater fra
# airportsdata (MIT) og koden som tegner rutekartet (verktoy/flykart-kode.js).
# Krever node/npm og python3 med airportsdata. Kjør fra repoets rot.
set -e
T=$(mktemp -d)
(cd "$T" && npm init -y >/dev/null && npm i d3-array@3 d3-geo@3 topojson-client@3 world-atlas@2 >/dev/null)
python3 - "$T/koord.json" <<'PY'
import json, re, sys, airportsdata
a = airportsdata.load("IATA")
src = open("site/shared/flyplasser.js").read()
liste = json.loads(re.search(r"window\.FLYPLASS_LISTE\s*=\s*(\[.*\]);", src, re.S).group(1))
json.dump({r[0]: [round(a[r[0]]["lon"], 3), round(a[r[0]]["lat"], 3)] for r in liste if r[0] in a}, open(sys.argv[1], "w"), separators=(",", ":"))
PY
{
  echo "// Rutekart for flyinformasjonen i PDF-en - BYGGET FIL, ikke rediger her."
  echo "// Lages av verktoy/lag_flykart.sh. Innhold: d3-array, d3-geo og topojson-client"
  echo "// (ISC-lisens, Mike Bostock), kystlinjer fra world-atlas land-50m (Natural Earth,"
  echo "// allemannseie), flyplasskoordinater fra airportsdata (MIT) og verktoy/flykart-kode.js."
  cat "$T/node_modules/d3-array/dist/d3-array.min.js"; echo
  cat "$T/node_modules/d3-geo/dist/d3-geo.min.js"; echo
  cat "$T/node_modules/topojson-client/dist/topojson-client.min.js"; echo
  printf "window.FLYKART_LAND = "; cat "$T/node_modules/world-atlas/land-50m.json"; echo ";"
  printf "window.FLYKART_KOORD = "; cat "$T/koord.json"; echo ";"
  cat verktoy/flykart-kode.js
} > site/shared/flykart.js
rm -rf "$T"
ls -l site/shared/flykart.js
