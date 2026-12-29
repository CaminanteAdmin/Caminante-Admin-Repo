// Hotelbeds (29.12.2026): felles kode for hotellsøk og -bilder fra Hotelbeds,
// brukt av hoteller.html (hotelloversikten) og forslag-editor.html (Hotell-
// fanen i tilbudet). Krever shared/bildebank.js (innlogging og mappenavn).
// Bare firma med FIRMA.moduler.hotelbeds bruker dette; workeren stenger
// /api/hotelbeds/* for alle andre.

const HB_ALIAS = { roma:"rome", kobenhavn:"copenhagen", athen:"athens", lisboa:"lisbon", praha:"prague", munchen:"munich", brussel:"brussels", firenze:"florence", venezia:"venice", napoli:"naples", milano:"milan", sevilla:"seville", wien:"vienna", warszawa:"warsaw", bilbao:"vizcaya bilbao", "san sebastian":"guipuzcoa san sebastian", alicante:"alicante costa blanca", porto:"porto and north of portugal", amsterdam:"amsterdam and vicinity", goteborg:"gothenburg", "las palmas":"gran canaria", torino:"turin", genova:"genoa", moskva:"moscow", kairo:"cairo",
  // Steder Hotelbeds legger under en større destinasjon (29.12.2026)
  eastbourne:"east sussex", hastings:"east sussex", rye:"east sussex", lewes:"east sussex", battle:"east sussex",
  arundel:"west sussex", chichester:"west sussex", brisighella:"ravenna", faenza:"ravenna",
  cusco:"cuzco", split:"split middle dalmatia", podstrana:"split middle dalmatia", brela:"split middle dalmatia", makarska:"split middle dalmatia",
  "baska voda":"split middle dalmatia", tucepi:"split middle dalmatia", omis:"split middle dalmatia", trogir:"split middle dalmatia", hvar:"split middle dalmatia",
  bol:"split middle dalmatia", dubrovnik:"dubrovnik south dalmatia", cavtat:"dubrovnik south dalmatia", zadar:"zadar north dalmatia", sibenik:"sibensko", "santa susanna":"costa brava costa barcelona maresme",
  sliema:"malta", gzira:"malta", valletta:"malta", "st julians":"malta" };
const HB_LAND = { italia:"IT", danmark:"DK", spania:"ES", frankrike:"FR", hellas:"GR", polen:"PL", malta:"MT", marokko:"MA", estland:"EE", latvia:"LV", litauen:"LT", nederland:"NL", finland:"FI", storbritannia:"UK", england:"UK", skottland:"UK", wales:"UK", belgia:"BE", osterrike:"AT", tyskland:"DE", tsjekkia:"CZ", portugal:"PT", norge:"NO", sverige:"SE", irland:"IE", kroatia:"HR", ungarn:"HU", island:"IS", sveits:"CH", tyrkia:"TR", egypt:"EG", usa:"US", kypros:"CY", slovenia:"SI", montenegro:"ME" };
const HB_TYPER = { GEN:"Generelt", HAB:"Rom", RES:"Restaurant", PIS:"Basseng", COM:"Fellesareal", BAR:"Bar", CON:"Konferanse", DEP:"Sport", PLA:"Strand", TER:"Terrasse", LOB:"Lobby", SPA:"Spa", OTR:"Annet" };
// Rekkefølgen bildene foreslås i: oversikt og fellesareal først, så rom og mat.
const HB_TYPE_PRIORITET = ["GEN", "COM", "HAB", "RES", "BAR", "PIS", "TER", "CON"];

// Samme normalisering som i workeren: små bokstaver, uten aksenter, ø/æ/å = o/ae/a.
function hbNorm(t){
  return String(t || "").toLowerCase().replace(/ø/g,"o").replace(/æ/g,"ae").replace(/å/g,"a")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
}

let hbDestLaster = null;
function lastHbDestinasjoner(){
  if(window.HB_DESTINASJONER) return Promise.resolve();
  if(!hbDestLaster) hbDestLaster = new Promise((ok, feil)=>{
    const sc = document.createElement("script");
    sc.src = "shared/hotelbeds-destinasjoner.js";
    sc.onload = ok;
    sc.onerror = ()=>{ hbDestLaster = null; feil(new Error("Fant ikke destinasjonslisten.")); };
    document.head.appendChild(sc);
  });
  return hbDestLaster;
}

// Destinasjoner som passer det som er skrevet («Praha» finner Prague).
// Treff i hotellets land kommer først.
function hbDestTreff(q, land){
  let n = hbNorm(q); if(!n) return [];
  n = HB_ALIAS[n] || n;
  const iso = HB_LAND[hbNorm(land)] || "";
  return window.HB_DESTINASJONER.map(d=>{
    const dn = hbNorm(d[1]);
    const grad = dn === n ? 0 : dn.startsWith(n) ? 1 : (" " + dn).includes(" " + n) ? 2 : dn.includes(n) ? 3 : 9;
    return { d, grad: grad + (iso && d[2] !== iso ? 4 : 0) };
  }).filter(x=> x.grad < 9).sort((a,b)=> a.grad - b.grad || a.d[1].length - b.d[1].length).slice(0, 8).map(x=> x.d);
}
function hbDestinasjon(kode){
  return (window.HB_DESTINASJONER || []).find(x=> x[0] === kode) || null;
}

// Gjetter destinasjonen: først den som er lagret på reisemålet, så et
// eksakt navnetreff på byen eller reisemålets navn (Roma = Rome, IT).
function hbGjettDestinasjon({ by, land, reisemaal }){
  if(reisemaal && reisemaal.hotelbeds_destinasjon){
    const d = hbDestinasjon(reisemaal.hotelbeds_destinasjon);
    if(d) return d;
  }
  const l = land || (reisemaal && reisemaal.land) || "";
  const kandidater = [by, ...(reisemaal && reisemaal.navn ? reisemaal.navn.split(/\s*(?:&|,|\/|\bog\b|–)\s*/) : [])].filter(Boolean);
  for(const k of kandidater){
    const n = HB_ALIAS[hbNorm(k)] || hbNorm(k);
    const treff = hbDestTreff(n, l);
    // Eksakt navn, eller et navn som begynner med stedet («Split» = «Split-Middle Dalmatia»).
    if(treff.length && (hbNorm(treff[0][1]) === n || hbNorm(treff[0][1]).startsWith(n + " "))) return treff[0];
  }
  return null;
}

// Husker destinasjonen på reisemålet, så neste søk slipper å gjette.
async function hbHuskDestinasjon(reisemaal, kode){
  if(!reisemaal || !kode || reisemaal.hotelbeds_destinasjon === kode || !("hotelbeds_destinasjon" in reisemaal)) return;
  const { error } = await window.sb.from("reisemaal").update({ hotelbeds_destinasjon: kode }).eq("id", reisemaal.id);
  if(!error) reisemaal.hotelbeds_destinasjon = kode;
}

async function hbApi(sti, body){
  const headers = await bildebankAuthHeader();
  const res = body
    ? await fetch(sti, { method:"POST", headers:{ ...headers, "Content-Type":"application/json" }, body: JSON.stringify(body) })
    : await fetch(sti, { headers });
  const data = await res.json();
  if(!res.ok) throw new Error(data.error || "Noe gikk galt hos Hotelbeds.");
  return data;
}
const hbSok = (dest, q) => hbApi(`/api/hotelbeds/sok?dest=${encodeURIComponent(dest)}&q=${encodeURIComponent(q)}`);
const hbDetaljer = (kode) => hbApi(`/api/hotelbeds/bilder?kode=${encodeURIComponent(kode)}`);
// KI-utkast til hotellbeskrivelse (29.12.2026), laget av workeren med Claude
// ut fra Hotelbeds-innholdet. Gir { tekst } eller kaster feil med melding.
// reserve: { navn, by, land, beskrivelse } brukes hvis Hotelbeds ikke svarer.
const hbKiBeskrivelse = (kode, reserve) => hbApi("/api/hotelbeds/ki-beskrivelse", { kode: String(kode ?? ""), ...(reserve || {}) });

// Foreslår de beste bildene til et tilbud (29.12.2026): en fast miks som
// selger et hotell - fasade/oversikt først (blir hovedbildet), så rom,
// fellesareal, mat, basseng/uteområde og bar - i Hotelbeds' egen
// rekkefølge innenfor hver type. Mangler en type, fylles plassen med neste
// i listen, og til slutt med de øvrige bildene i Hotelbeds' rekkefølge.
const HB_FORSLAG_PLASSER = [["GEN"], ["HAB"], ["COM", "LOB"], ["RES"], ["GEN"], ["HAB"], ["PIS", "TER", "PLA"], ["BAR", "RES"], ["COM", "LOB", "SPA"], ["HAB", "TER", "GEN"]];
function hbForeslatteBilder(bilder, antall){
  const valgt = [];
  // Første type i listen som finnes, vinner («BAR», ellers «RES»).
  const neste = (typer)=>{ for(const t of typer){ const b = bilder.find(x=> x.type === t && !valgt.includes(x)); if(b) return b; } return null; };
  for(const plass of HB_FORSLAG_PLASSER){
    if(valgt.length >= antall) break;
    const b = neste(plass);
    if(b) valgt.push(b);
  }
  // Fyll opp med det som er igjen - helst ikke møterom og «annet» først.
  const resten = bilder.filter(b=> !valgt.includes(b)).sort((a, b)=> (["CON","OTR","DEP"].includes(a.type) ? 1 : 0) - (["CON","OTR","DEP"].includes(b.type) ? 1 : 0));
  for(const b of resten){ if(valgt.length >= antall) break; valgt.push(b); }
  return valgt.slice(0, antall);
}

// Kopierer valgte Hotelbeds-bilder inn i hotellets bildebank (R2 +
// hotell_bilder, kilde «Hotelbeds»). Returnerer de nye radene.
async function hbLeggBilderIHotell(hotell, bilder, framdrift){
  const slug = slugifyBildebank(hotell.navn);
  if(!slug) throw new Error("Hotellet mangler navn.");
  const start = (hotell.bilder || []).length;
  const nye = []; let feilet = 0;
  for(const [i, b] of bilder.entries()){
    if(framdrift) framdrift(i + 1, bilder.length);
    try{
      const svar = await hbApi("/api/hotelbeds/kopier", { path: b.path, slug });
      const { data: rad, error } = await window.sb.from("hotell_bilder").insert({
        hotell_id: hotell.id, bilde_url: svar.url, sortering: start + nye.length, kilde: "Hotelbeds",
        alt_tekst: HB_TYPER[b.type] && b.type !== "GEN" ? HB_TYPER[b.type] : null,
      }).select().single();
      if(error) throw error;
      nye.push(rad);
    } catch(err){ feilet++; console.error(err); }
  }
  return { nye, feilet };
}

// Bildevelger: rutenett med Hotelbeds-bildene, klikk for å velge.
// forhandsvalgt: bilder som er huket av fra start. Returnerer elementet;
// knappene kaller valg.onBruk(valgteBilder) og valg.onAvbryt().
function hbBildeVelger(data, valg){
  const maks = valg.maks || 20;
  const valgt = new Set(valg.forhandsvalgt || []);
  const boks = document.createElement("div");
  boks.className = "hb-velger";
  boks.innerHTML = `
    <div class="hb-velger-topp"><span><b>${escapeHtmlHb(data.navn || "")}</b>${data.by ? ", " + escapeHtmlHb(data.by) : ""} – ${data.bilder.length} bilder. Klikk for å velge${maks < 20 ? ` (maks ${maks})` : ""}.</span>
      <span>${valg.annet ? '<button type="button" class="hb-knapp" data-hb="annet">Feil hotell? Søk på nytt</button> ' : ""}<button type="button" class="hb-knapp hb-primar" data-hb="bruk"></button> <button type="button" class="hb-knapp" data-hb="avbryt">${valg.avbrytTekst || "Lukk"}</button></span></div>
    <div class="hb-filter"></div>
    <div class="hb-grid"></div>`;
  const grid = boks.querySelector(".hb-grid"), bruk = boks.querySelector('[data-hb="bruk"]'), filter = boks.querySelector(".hb-filter");
  const oppdater = ()=>{ bruk.disabled = !valgt.size; bruk.textContent = valgt.size ? `${valg.brukTekst || "Legg til"} ${valgt.size} valgte` : (valg.brukTekst || "Legg til") + " valgte"; };
  const typer = [...new Set(data.bilder.map(b=> b.type))].sort((a,b)=> (HB_TYPE_PRIORITET.indexOf(a)+99)%99 - (HB_TYPE_PRIORITET.indexOf(b)+99)%99);
  let aktivType = "";
  filter.innerHTML = `<button type="button" class="hb-chip aktiv" data-type="">Alle</button>` + typer.map(t=> `<button type="button" class="hb-chip" data-type="${escapeHtmlHb(t)}">${escapeHtmlHb(HB_TYPER[t] || t)} (${data.bilder.filter(b=>b.type===t).length})</button>`).join("");
  filter.addEventListener("click", e=>{
    const c = e.target.closest(".hb-chip"); if(!c) return;
    aktivType = c.dataset.type;
    filter.querySelectorAll(".hb-chip").forEach(x=> x.classList.toggle("aktiv", x === c));
    grid.querySelectorAll(".hb-bilde").forEach(k=> { k.style.display = !aktivType || k.dataset.type === aktivType ? "" : "none"; });
  });
  data.bilder.forEach(b=>{
    const kort = document.createElement("div");
    kort.className = "hb-bilde" + (valgt.has(b) ? " valgt" : "");
    kort.dataset.type = b.type;
    kort.innerHTML = `<img src="${escapeHtmlHb(b.liten)}" loading="lazy" alt=""><span>${escapeHtmlHb(HB_TYPER[b.type] || b.type || "")}</span>`;
    kort.addEventListener("click", ()=>{
      if(valgt.has(b)){ valgt.delete(b); kort.classList.remove("valgt"); }
      else if(valgt.size >= maks){ alert(`Du kan velge maks ${maks} bilder.`); return; }
      else { valgt.add(b); kort.classList.add("valgt"); }
      oppdater();
    });
    grid.appendChild(kort);
  });
  boks.addEventListener("click", e=>{
    const k = e.target.closest("[data-hb]"); if(!k) return;
    if(k.dataset.hb === "bruk"){ bruk.disabled = true; valg.onBruk([...valgt], bruk); }
    if(k.dataset.hb === "avbryt" && valg.onAvbryt) valg.onAvbryt();
    if(k.dataset.hb === "annet" && valg.annet) valg.annet();
  });
  oppdater();
  return boks;
}

function escapeHtmlHb(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, c=> ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}

// Felles stil for søk og bildevelger, lagt inn én gang.
(function(){
  if(document.getElementById("hb-stil")) return;
  const st = document.createElement("style");
  st.id = "hb-stil";
  st.textContent = `
  .hb-velger{ margin-top:12px; border:1px solid var(--hairline); border-radius:8px; padding:12px; background:var(--surface-1); }
  .hb-velger-topp{ display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px; font-size:12.5px; flex-wrap:wrap; }
  .hb-knapp{ font:inherit; font-size:12px; padding:5px 10px; border:1px solid var(--hairline); border-radius:6px; background:#fff; cursor:pointer; color:var(--ink); }
  .hb-knapp.hb-primar{ background:var(--blue, #0c5bd8); border-color:var(--blue, #0c5bd8); color:#fff; }
  .hb-knapp:disabled{ opacity:.5; cursor:default; }
  .hb-filter{ display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px; }
  .hb-chip{ font:inherit; font-size:11.5px; padding:3px 9px; border:1px solid var(--hairline); border-radius:999px; background:#fff; cursor:pointer; color:var(--ink-secondary); }
  .hb-chip.aktiv{ background:var(--ink-primary, var(--ink, #1f2a37)); border-color:var(--ink-primary, var(--ink, #1f2a37)); color:#fff; }
  .hb-grid{ display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:8px; max-height:460px; overflow:auto; }
  .hb-bilde{ position:relative; border:2px solid transparent; border-radius:6px; overflow:hidden; cursor:pointer; background:#eef1f5; }
  .hb-bilde img{ width:100%; aspect-ratio:4/3; object-fit:cover; display:block; }
  .hb-bilde span{ position:absolute; left:4px; bottom:4px; font-size:10px; background:rgba(0,0,0,.55); color:#fff; padding:1px 5px; border-radius:3px; }
  .hb-bilde.valgt{ border-color:var(--blue, #0c5bd8); }
  .hb-bilde.valgt::after{ content:"✓"; position:absolute; top:4px; right:6px; color:#fff; background:var(--blue, #0c5bd8); border-radius:50%; width:20px; height:20px; font-size:13px; display:flex; align-items:center; justify-content:center; }
  .hb-status{ font-size:12px; color:var(--ink-muted); }
  .hb-stjerner{ color:#f7bb0a; font-size:12px; letter-spacing:1px; }
  .ki-merke{ display:inline-block; margin-left:8px; padding:1px 8px; border-radius:999px; background:#fff4d6; color:#7a5600; font-size:10.5px; font-weight:600; letter-spacing:.02em; text-transform:none; vertical-align:1px; }
  `;
  document.head.appendChild(st);
})();
