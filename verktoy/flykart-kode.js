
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
    const rutePunkter = [];   // punkter langs rutene - navnene unngår dem om mulig
    const FLY = "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";
    linjer.forEach(l=>{
      const [x0, y0] = proj(l.fra), [x1, y1] = proj(l.til);
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      // Høyre for retningen (dx, dy) i skjermkoordinater (y nedover).
      const nx = -dy / len, ny = dx / len;
      const bue = Math.min(60, len * 0.18);
      const cx = (x0 + x1) / 2 + nx * bue, cy = (y0 + y1) / 2 + ny * bue;
      for(let k = 1; k < 24; k++){ const t = k / 24, u = 1 - t; rutePunkter.push([u*u*x0 + 2*u*t*cx + t*t*x1, u*u*y0 + 2*u*t*cy + t*t*y1]); }
      svg += `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${F.rute}" stroke-width="1.4" stroke-dasharray="5 4" stroke-linecap="round"/>`;
      // 30.12.2026: flyene er mindre, og skaleres etter strekningens lengde
      // (0,38-0,6), så også korte strekninger (internfly) får et fly.
      if(len > 14){
        // Punkt og retning midt på kurven (t = 0,5).
        const mx = 0.25 * x0 + 0.5 * cx + 0.25 * x1, my = 0.25 * y0 + 0.5 * cy + 0.25 * y1;
        const vinkel = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90;
        svg += `<g transform="translate(${mx.toFixed(1)},${my.toFixed(1)}) rotate(${vinkel.toFixed(1)}) scale(${Math.max(0.38, Math.min(0.6, len / 160)).toFixed(2)}) translate(-12,-12)"><path d="${FLY}" fill="${F.fly}" stroke="${F.flyKant}" stroke-width="0.9" stroke-linejoin="round"/></g>`;
      }
    });
    // Navnene (30.12.2026): hvert navn prøver flere plasseringer rundt
    // punktet - høyre/venstre, under, over og skrått - og får den første som
    // ikke treffer et annet navn, et annet punkt, kanten eller «FLYRUTE»-
    // overskriften øverst til venstre. Treffer alle noe, velges den som
    // treffer minst; rutelinjene teller svakt. Plassene i rekkefølgen de
    // først dukker opp i (hjemsted først). Bredden er et anslag (DM Sans/Roboto 13 px).
    const opptatt = [[0, 0, 170, 66]];   // FLYRUTE-overskriften (HTML over kartet)
    const punkter = [...plasser.values()].map(p=> proj(p.pos));
    const overlapp = (a, b)=> Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    let tekster = "";
    [...plasser.values()].forEach((p, pi)=>{
      const [x, y] = punkter[pi];
      const w = p.navn.length * 7.6 + 4 + p.kode.length * 7.2;
      const hoyreForst = x <= W * 0.58;
      const kand = [
        { a:"start", tx: x + 11, ty: y + 4.5 },        // høyre
        { a:"end",   tx: x - 11, ty: y + 4.5 },        // venstre
        { a:"middle", tx: x, ty: y + 21 },             // under
        { a:"middle", tx: x, ty: y - 10 },             // over
        { a:"start", tx: x + 7, ty: y + 18 },          // under til høyre
        { a:"start", tx: x + 7, ty: y - 8 },           // over til høyre
        { a:"end",   tx: x - 7, ty: y + 18 },          // under til venstre
        { a:"end",   tx: x - 7, ty: y - 8 },           // over til venstre
      ];
      if(!hoyreForst){ const t = kand[0]; kand[0] = kand[1]; kand[1] = t; const u = kand[4]; kand[4] = kand[6]; kand[6] = u; const v = kand[5]; kand[5] = kand[7]; kand[7] = v; }
      let best = null;
      kand.forEach((k, ki)=>{
        const x0 = k.a === "start" ? k.tx : k.a === "end" ? k.tx - w : k.tx - w / 2;
        const boks = [x0 - 2, k.ty - 12, x0 + w + 2, k.ty + 3];
        let straff = 0;
        if(boks[0] < 6 || boks[2] > W - 6 || boks[1] < 6 || boks[3] > H - 6) straff += 5000;
        opptatt.forEach(o=>{ straff += overlapp(boks, o) * 10; });
        punkter.forEach((q, qi)=>{ if(qi !== pi) straff += overlapp(boks, [q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6]) * 10; });
        rutePunkter.forEach(r=>{ if(r[0] > boks[0] && r[0] < boks[2] && r[1] > boks[1] && r[1] < boks[3]) straff += 3; });
        straff += ki * 0.5;   // lik straff: rekkefølgen over avgjør
        if(!best || straff < best.straff) best = { ...k, boks, straff };
      });
      opptatt.push(best.boks);
      tekster += `<text x="${best.tx.toFixed(1)}" y="${best.ty.toFixed(1)}" text-anchor="${best.a}" font-size="13" font-weight="700" fill="${F.tekst}" paint-order="stroke" stroke="${F.land}" stroke-width="3.5" stroke-linejoin="round">${esc(p.navn)} <tspan font-weight="400" fill="${F.kode}">${esc(p.kode)}</tspan></text>`;
    });
    // Punktene først, så alle navnene over (et navn dekker aldri et punkt).
    punkter.forEach(([x, y])=>{
      svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#fff" stroke="${F.punkt}" stroke-width="1.6"/>`
        + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="${F.punkt}"/>`;
    });
    svg += tekster;
    svg += `</g><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${F.ramme}"/></svg>`;
    return svg;
  };
})();
