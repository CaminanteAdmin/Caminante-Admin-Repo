// Felles oppsett som bruker innstillingene i shared/firma.js (window.FIRMA).
// Lastes i <head> rett etter firma.js:
//   <script src="shared/firma.js"></script>
//   <script src="shared/firma-oppsett.js"></script>
// PDF-siden har <meta name="firma-side" content="print"> foran, tilbuds- og
// kalkylesidene content="blaa". Ikke legg attributter på script-taggene:
// PDF-workeren baker bare inn taggene på formen <script src="shared/…"></script>.
//
// - Bytter {{nøkkel}} i <title> med FIRMA.tekst.nøkkel.
// - Legger fargene inn før sidens egne stiler, så mørk modus i sidene
//   fortsatt kan overstyre dem.
// - Elementer med data-f får {{nøkkel}} byttet i tekst, placeholder, title og alt.
//   De er skjult til de er fylt ut, så kunden aldri ser {{…}}.
// - <select data-f-kundetyper> fylles med FIRMA.kundetyper.
// Utfyllingen kjøres av supabase-client.js (som lastes etter innholdet på
// hver side, før sidens egne skript) og igjen ved DOMContentLoaded.
(function(){
  const F = window.FIRMA;
  if(!F){ console.error("shared/firma.js mangler"); return; }
  const T = F.tekst;
  if(!T.kiNavn) T.kiNavn = "Claude";   // navnet på KI-hjelpen, kan settes i firma.js
  const bytt = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in T ? T[k] : m));
  document.title = bytt(document.title);

  // Sidetypen leses fra <meta name="firma-side"> og ikke fra script-taggen: PDF-workeren
  // baker skriptene inn i siden, og da forsvinner attributtene på taggen.
  const meta = document.querySelector('meta[name="firma-side"]');
  const side = meta ? meta.getAttribute("content") : "";

  // Firma uten egen oversiktsside (Caminante: Gruppetilbud er startsiden).
  // Gjelder også innlogging og «/», som begge lander på index.html.
  if(side === "oversikt" && F.startside && F.startside !== "index.html"){
    location.replace(F.startside + location.search);
    return;
  }
  // Sidene med egne blåtoner (tilbud og kalkyler) har data-side="blaa".
  // (--accent fra style.css er med overalt; på sider uten style.css har den ingen virkning.)
  const vars = side === "print" ? F.pdf.farger
    : side === "blaa" ? Object.assign({}, F.farger.css, F.farger.blaa)
    : F.farger.css;
  const stil = document.createElement("style");
  stil.textContent = ":root{" + Object.entries(vars).map(([k, v]) => `${k}:${v};`).join("") + "}"
    + "[data-f]:not([data-f-ferdig]){visibility:hidden;}";
  document.head.appendChild(stil);

  function fyll(){
    document.querySelectorAll("[data-f]:not([data-f-ferdig])").forEach((el) => {
      el.childNodes.forEach((n) => {
        if(n.nodeType === 3 && n.nodeValue.includes("{{")) n.nodeValue = bytt(n.nodeValue);
      });
      ["placeholder", "title", "alt"].forEach((a) => {
        const v = el.getAttribute(a);
        if(v && v.includes("{{")) el.setAttribute(a, bytt(v));
      });
      el.setAttribute("data-f-ferdig", "");
    });
    document.querySelectorAll("select[data-f-kundetyper]").forEach((sel) => {
      if(sel.options.length) return;
      F.kundetyper.forEach((k) => {
        const o = document.createElement("option");
        o.value = k; o.textContent = k;
        sel.appendChild(o);
      });
    });
  }
  window.FIRMA_FYLL = fyll;
  document.addEventListener("DOMContentLoaded", fyll);
})();
