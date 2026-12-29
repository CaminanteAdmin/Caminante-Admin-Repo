
// ---------- Rutekart for flyinformasjonen (29.12.2026) ----------
// Tegner flyrutene i tilbudet på et ekte kart: kystlinjer fra Natural Earth
// (world-atlas land-50m, allemannseie), flyplassenes koordinater fra
// airportsdata (MIT). Rutene tegnes som buede linjer med flyikon.
// Ingen landegrenser - bare land og hav. Utsnittet velges ut fra
// flyplassene, med luft rundt. Returnerer en SVG-streng, eller "" hvis
// færre enn to flyplasser har kjente koordinater.
//
// flyKartSvg(strekninger, { bredde, hoyde, farger })
//   strekninger: [{ fra: { kode, navn }, til: { kode, navn }, retur }, …]
//   retur: true for hjemreisen. Utreise og hjemreise tegnes som hver sin bue,
//   på hver sin side av den rette linjen mellom flyplassene (29.12.2026).
(function(){
  let land = null;
  function hentLand(){
    if(!land) land = topojson.feature(window.FLYKART_LAND, window.FLYKART_LAND.objects.land);
    return land;
  }
  const esc = s=> String(s == null ? "" : s).replace(/[&<>"]/g, c=> ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

  window.flyKartSvg = function(strekninger, valg){
    valg = valg || {};
    const W = valg.bredde || 666, H = valg.hoyde || 300;
    // Farger (29.12.2026): varm sandfarge på land og lyst hav, så siden ikke
    // blir bare blå; rute og fly i OKs gule (mørkere variant for kontrast).
    const F = Object.assign({ hav:"#eaf1f8", land:"#f6f1e7", kyst:"#ddd2bf", rute:"#d99a00", fly:"#f7bb0a", flyKant:"#8a6200", punkt:"#003059", tekst:"#003059", kode:"#6b6458", ramme:"#e3dccd" }, valg.farger || {});
    const K = window.FLYKART_KOORD || {};
    // Unike flyplasser (med navn) og unike strekninger per retning: utreise
    // A-B og hjemreise B-A blir to buer.
    const plasser = new Map(), linjer = new Map();
    strekninger.forEach(s=>{
      const a = s.fra && K[s.fra.kode], b = s.til && K[s.til.kode];
      if(a && !plasser.has(s.fra.kode)) plasser.set(s.fra.kode, { kode: s.fra.kode, navn: s.fra.navn || s.fra.kode, pos: a });
      if(b && !plasser.has(s.til.kode)) plasser.set(s.til.kode, { kode: s.til.kode, navn: s.til.navn || s.til.kode, pos: b });
      if(a && b && s.fra.kode !== s.til.kode){
        const n = s.fra.kode + "-" + s.til.kode + (s.retur ? "-r" : "");
        if(!linjer.has(n)) linjer.set(n, { fra: a, til: b, retur: !!s.retur });
      }
    });
    if(plasser.size < 2 || !linjer.size) return "";
    const pkt = [...plasser.values()].map(p=> p.pos);
    // Midtpunkt på kula, så projeksjonen sentreres riktig også over lange avstander.
    const midt = d3.geoCentroid({ type:"MultiPoint", coordinates: pkt });
    const proj = d3.geoAzimuthalEqualArea().rotate([-midt[0], -midt[1]]).clipAngle(90);
    // Flyplassene + en sirkel på 4 grader rundt midten (så et kort hopp ikke
    // zoomes helt inn), plassert i midten av kartet med god luft på sidene.
    const ramme = { type:"GeometryCollection", geometries:[
      { type:"MultiPoint", coordinates: pkt },
      d3.geoCircle().center(midt).radius(4)(),
    ]};
    proj.fitExtent([[W * 0.2, H * 0.12], [W * 0.8, H * 0.88]], ramme);
    proj.clipExtent([[-4, -4], [W + 4, H + 4]]);
    const sti = d3.geoPath(proj).digits(1);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="flykart-svg">`
      + `<defs><clipPath id="flykart-klipp"><rect width="${W}" height="${H}" rx="10"/></clipPath></defs>`
      + `<g clip-path="url(#flykart-klipp)"><rect width="${W}" height="${H}" fill="${F.hav}"/>`
      + `<path d="${sti(hentLand())}" fill="${F.land}" stroke="${F.kyst}" stroke-width="0.7"/>`;
    // Rutene: tynn, buet stiplet linje mellom flyplassene (posisjonene er
    // eksakte; buen er en tegnet kurve, ikke en målt flyrute), med et
    // flyikon midt på som peker i flyretningen. «Høyrekjøring»: hver strekning
    // buer ut til høyre for flyretningen, så A-B og B-A alltid ligger på hver
    // sin side av den rette linjen.
    const FLY = "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";
    linjer.forEach(l=>{
      const [x0, y0] = proj(l.fra), [x1, y1] = proj(l.til);
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      // Høyre for retningen (dx, dy) i skjermkoordinater (y nedover).
      const nx = -dy / len, ny = dx / len;
      const bue = Math.min(60, len * 0.18);
      const cx = (x0 + x1) / 2 + nx * bue, cy = (y0 + y1) / 2 + ny * bue;
      svg += `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${F.rute}" stroke-width="1.4" stroke-dasharray="5 4" stroke-linecap="round"/>`;
      if(len > 46){
        // Punkt og retning midt på kurven (t = 0,5).
        const mx = 0.25 * x0 + 0.5 * cx + 0.25 * x1, my = 0.25 * y0 + 0.5 * cy + 0.25 * y1;
        const vinkel = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90;
        svg += `<g transform="translate(${mx.toFixed(1)},${my.toFixed(1)}) rotate(${vinkel.toFixed(1)}) scale(0.82) translate(-12,-12)"><path d="${FLY}" fill="${F.fly}" stroke="${F.flyKant}" stroke-width="0.9" stroke-linejoin="round"/></g>`;
      }
    });
    plasser.forEach(p=>{
      const [x, y] = proj(p.pos);
      const venstre = x > W * 0.58;
      svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#fff" stroke="${F.punkt}" stroke-width="1.6"/>`
        + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="${F.punkt}"/>`
        + `<text x="${(x + (venstre ? -11 : 11)).toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="${venstre ? "end" : "start"}" font-size="13" font-weight="700" fill="${F.tekst}" paint-order="stroke" stroke="${F.land}" stroke-width="3.5" stroke-linejoin="round">${esc(p.navn)} <tspan font-weight="400" fill="${F.kode}">${esc(p.kode)}</tspan></text>`;
    });
    svg += `</g><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${F.ramme}"/></svg>`;
    return svg;
  };
})();
