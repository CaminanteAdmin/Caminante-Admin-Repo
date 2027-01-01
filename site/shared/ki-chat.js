// KI-chatten, versjon 1 (30.12.2026). Lastes av shared/nav.js på alle sider
// med meny (ikke innlogging og PDF) når FIRMA.moduler.kiChat er på.
// Knappen vises bare når workeren svarer ja på /api/ki/chat/tilgang
// (KI_CHAT_BRUKERE i wrangler.jsonc). Navnet kommer fra FIRMA.tekst.kiNavn.
//
// 31.12.2026: har siden et element med id="kiChatInnebygd" (Dashboard),
// vises chatten inne i det i stedet for som sidepanel, og knappen nede til
// høyre vises ikke. Samtalen er den samme. Siden får hendelsen
// "kiChat:tilgang" med detail {ok:true|false}.
//
// Samtalene ligger i ki_samtaler/ki_meldinger (private, RLS). Felles minne
// ligger i ki_minne og lagres bare når rådgiveren trykker «Lagre for alle».
// Svaret fra workeren strømmes som server-sent events: {t:"tekst"|"status"|
// "utkast"|"instruks"|"kilder"|"samtale"|"feil"|"ferdig", v}.
//
// 1.1.2027: en side med <meta name="ki-agent" content="markedsforing"> får
// agenten for markedsføring i stedet (navnet fra FIRMA.tekst.markedsKiNavn;
// uten navn ingen chat på siden). Egne samtaler (ki_samtaler.agent), ikke
// felles minne. I stedet «Lag instruks til Claude»: agenten skriver hva som
// skal endres, og kortet har en Kopier-knapp, så teksten kan limes inn i
// Claude, der endringen gjøres. Ingenting lagres eller endres fra OK Admin.
(function(){
  if(!window.FIRMA || !FIRMA.moduler || !FIRMA.moduler.kiChat || !window.sb) return;
  if(window.__kiChat) return;
  window.__kiChat = true;
  const AGENT = (document.querySelector('meta[name="ki-agent"]') || {}).content || null;
  if(AGENT && (AGENT !== "markedsforing" || !FIRMA.tekst.markedsKiNavn)) return;
  const NAVN = AGENT ? FIRMA.tekst.markedsKiNavn : (FIRMA.tekst.kiNavn || "Claude");
  const LAGER = "kiChat." + (AGENT ? AGENT + "." : "");
  const lagerHent = (k)=>{ try{ return localStorage.getItem(LAGER + k); } catch(e){ return null; } };
  const lagerSett = (k, v)=>{ try{ v == null ? localStorage.removeItem(LAGER + k) : localStorage.setItem(LAGER + k, v); } catch(e){} };
  const esc = (s)=> String(s == null ? "" : s).replace(/[&<>"']/g, c=> ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const dato = (t)=> t ? new Date(t).toLocaleDateString("nb-NO", { day:"numeric", month:"short", year:"numeric" }) : "";

  async function authHeader(){
    const { data } = await window.sb.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if(!token) throw new Error("Ikke innlogget.");
    return { Authorization: `Bearer ${token}` };
  }

  // ---------- Trygg, enkel markdown ----------
  // HTML escapes først; bare http(s)- og interne lenker (/…) blir lenker.
  function lenke(tekst, url){
    const u = url.trim();
    const intern = /^\/[\w\-./?=&%#]*$/.test(u);
    if(!intern && !/^https?:\/\/[^\s"<>]+$/i.test(u)) return tekst;
    return `<a href="${u}"${intern ? "" : ' target="_blank" rel="noopener noreferrer"'}>${tekst}</a>`;
  }
  function inline(s){
    let t = esc(s);
    t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u)=> lenke(a, u.replace(/&amp;/g, "&")));
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, p, u)=> p + lenke(u, u.replace(/&amp;/g, "&")));
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    return t;
  }
  function markdown(md){
    const linjer = String(md || "").replace(/\r/g, "").split("\n");
    let ut = "", liste = null, avsnitt = [];
    const tomAvsnitt = ()=>{ if(avsnitt.length){ ut += `<p>${avsnitt.map(inline).join("<br>")}</p>`; avsnitt = []; } };
    const tomListe = ()=>{ if(liste){ ut += `</${liste}>`; liste = null; } };
    for(const l of linjer){
      let m;
      if(!l.trim()){ tomAvsnitt(); tomListe(); continue; }
      if((m = /^\s*#{1,4}\s+(.*)$/.exec(l))){ tomAvsnitt(); tomListe(); ut += `<p class="kc-h">${inline(m[1])}</p>`; continue; }
      if((m = /^\s*[-*•]\s+(.*)$/.exec(l))){ tomAvsnitt(); if(liste !== "ul"){ tomListe(); ut += "<ul>"; liste = "ul"; } ut += `<li>${inline(m[1])}</li>`; continue; }
      if((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))){ tomAvsnitt(); if(liste !== "ol"){ tomListe(); ut += "<ol>"; liste = "ol"; } ut += `<li>${inline(m[1])}</li>`; continue; }
      tomListe(); avsnitt.push(l);
    }
    tomAvsnitt(); tomListe();
    return ut;
  }

  // ---------- Stil ----------
  const stil = document.createElement("style");
  stil.textContent = `
  .kc-knapp{ position:fixed; right:22px; bottom:22px; z-index:900; border:0; border-radius:999px; padding:14px 24px; font-family:inherit; font-weight:700; font-size:16.5px; line-height:1; letter-spacing:.01em; color:#fff; background:var(--accent, #0c5bd8); box-shadow:0 4px 14px rgba(0,30,60,.22); cursor:pointer; }
  .kc-knapp:hover{ filter:brightness(1.08); }
  body.kc-apen .kc-knapp{ display:none; }
  .kc-panel{ position:fixed; top:0; right:0; bottom:0; width:630px; max-width:100vw; z-index:950; background:var(--surface-1, #fff); border-left:1px solid var(--hairline, #d8dee8); box-shadow:-8px 0 24px rgba(0,20,40,.12); display:flex; flex-direction:column; font-family:inherit; font-size:13.5px; color:var(--ink-primary, #1f2a37); transform:translateX(105%); transition:transform .18s ease; }
  body.kc-apen .kc-panel{ transform:none; }
  @media (max-width:700px){ .kc-panel{ width:100vw; } }
  .kc-panel.kc-innebygd{ position:relative; top:auto; right:auto; bottom:auto; width:auto; max-width:none; height:100%; min-height:520px; z-index:auto; transform:none; transition:none; box-shadow:none; border:1px solid var(--card-border, #d8dee8); border-radius:12px; overflow:hidden; }
  .kc-panel.kc-innebygd .kc-lukk{ display:none; }
  .kc-hoved{ flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; }
  /* Innebygd (Dashboard, Markedsføring): tidligere samtaler som åpen kolonne til høyre, kan skyves inn. */
  .kc-sidekol{ display:none; }
  .kc-panel.kc-innebygd{ flex-direction:row; }
  .kc-panel.kc-innebygd [data-k="samtaler"]{ display:none; }
  .kc-panel.kc-innebygd .kc-sidekol{ position:relative; display:flex; flex-direction:column; width:240px; flex:0 0 240px; border-left:1px solid var(--hairline, #d8dee8); min-height:0; transition:width .18s ease, flex-basis .18s ease; background:var(--page, #f4f7fb); }
  .kc-side-topp{ display:flex; align-items:center; gap:6px; padding:14px 8px 10px 12px; }
  .kc-side-tittel{ flex:1; font-size:12px; font-weight:650; text-transform:uppercase; letter-spacing:.03em; color:var(--ink-secondary, #4b5563); white-space:nowrap; overflow:hidden; }
  /* Knappen sitter på kanten mellom chatten og kolonnen, midt i høyden. › skjuler, ‹ viser. */
  .kc-side-veksle{ position:absolute; left:-17px; top:50%; transform:translateY(-50%); z-index:2; border:1px solid var(--hairline, #d8dee8); background:var(--surface-1, #fff); border-radius:50%; width:34px; height:34px; padding:0; cursor:pointer; font-size:22px; line-height:29px; text-align:center; color:var(--ink-secondary, #4b5563); box-shadow:0 1px 3px rgba(0,20,40,.12); }
  .kc-side-veksle:hover{ color:var(--accent, #0c5bd8); border-color:var(--accent, #0c5bd8); }
  .kc-side-liste{ flex:1; overflow:auto; padding:0 8px 10px; }
  /* Hver samtale som et eget hvitt kort, så de skiller seg fra hverandre og fra bakgrunnen. */
  .kc-side-rad{ position:relative; padding:8px 26px 8px 10px; border-radius:8px; cursor:pointer; margin-bottom:6px; background:var(--surface-1, #fff); border:1px solid var(--hairline, #d8dee8); box-shadow:0 1px 2px rgba(0,20,40,.05); }
  .kc-side-rad:hover{ border-color:var(--accent, #0c5bd8); }
  .kc-side-rad.kc-aktiv{ border-color:var(--accent, #0c5bd8); box-shadow:inset 3px 0 0 var(--accent, #0c5bd8); }
  .kc-side-rad .kc-lt{ font-size:12.5px; line-height:1.35; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  .kc-side-rad .kc-ls{ font-size:11px; color:var(--ink-muted, #6b7280); margin-top:1px; }
  .kc-side-rad .kc-side-slett{ position:absolute; top:6px; right:4px; border:0; background:none; cursor:pointer; color:var(--ink-muted, #6b7280); font-size:14px; line-height:1; padding:2px 4px; opacity:0; }
  .kc-side-rad:hover .kc-side-slett{ opacity:1; }
  .kc-side-rad .kc-side-slett:hover{ color:#b3261e; }
  .kc-side-tom{ font-size:12px; color:var(--ink-muted, #6b7280); padding:4px 8px; line-height:1.45; }
  .kc-panel.kc-innebygd.kc-side-skjult .kc-sidekol{ width:18px; flex-basis:18px; }
  .kc-panel.kc-side-fast .kc-side-veksle{ display:none; }
  .kc-panel.kc-side-skjult .kc-side-topp, .kc-panel.kc-side-skjult .kc-side-liste{ display:none; }
  @media (max-width:900px){ .kc-panel.kc-innebygd .kc-sidekol{ display:none; } .kc-panel.kc-innebygd [data-k="samtaler"]{ display:inline-block; } }
  .kc-topp{ display:flex; align-items:center; gap:4px; padding:12px 10px 12px 14px; border-bottom:1px solid var(--hairline, #d8dee8); }
  .kc-tittel{ font-weight:700; font-size:19px; color:var(--accent, #0c5bd8); margin-right:auto; white-space:nowrap; }
  /* Knappene i aksentfargen, lys bakgrunn; aktiv visning fylt. */
  .kc-tbtn{ border:1px solid color-mix(in srgb, var(--accent, #0c5bd8) 35%, transparent); background:color-mix(in srgb, var(--accent, #0c5bd8) 9%, var(--surface-1, #fff)); color:var(--accent, #0c5bd8); border-radius:7px; padding:6px 10px; font:inherit; font-size:12.5px; font-weight:600; cursor:pointer; white-space:nowrap; }
  .kc-tbtn:hover{ background:color-mix(in srgb, var(--accent, #0c5bd8) 16%, var(--surface-1, #fff)); }
  .kc-tbtn.aktiv{ background:var(--accent, #0c5bd8); color:#fff; border-color:var(--accent, #0c5bd8); }
  .kc-lukk{ border:0; background:none; font-size:20px; line-height:1; cursor:pointer; color:var(--ink-secondary, #4b5563); padding:2px 4px; }
  .kc-innhold{ flex:1; overflow:auto; padding:14px; }
  .kc-m{ margin-bottom:14px; }
  .kc-m-bruker{ margin-left:40px; background:var(--page, #f1f4f8); border-radius:10px; padding:9px 12px; white-space:pre-wrap; word-wrap:break-word; }
  .kc-m-svar{ line-height:1.5; word-wrap:break-word; }
  .kc-m-svar p{ margin:0 0 8px; } .kc-m-svar ul, .kc-m-svar ol{ margin:0 0 8px; padding-left:20px; } .kc-m-svar li{ margin:2px 0; }
  .kc-m-svar .kc-h{ font-weight:700; margin-top:10px; }
  .kc-m-svar code{ background:var(--page, #f1f4f8); padding:1px 4px; border-radius:4px; font-size:12.5px; }
  .kc-m-svar a{ color:var(--accent, #0c5bd8); }
  .kc-status{ color:var(--ink-muted, #6b7280); font-size:12.5px; font-style:italic; margin:4px 0; }
  .kc-feil{ color:#b3261e; font-size:12.5px; margin:4px 0; }
  .kc-kilder{ font-size:12px; color:var(--ink-muted, #6b7280); margin:6px 0 0; } .kc-kilder a{ color:var(--accent, #0c5bd8); }
  .kc-m-handling{ display:flex; gap:6px; margin-top:6px; }
  .kc-lbtn{ border:0; background:none; padding:2px 0; margin-right:10px; font:inherit; font-size:12px; color:var(--ink-muted, #6b7280); cursor:pointer; }
  .kc-lbtn:hover{ color:var(--accent, #0c5bd8); text-decoration:underline; }
  .kc-forslag{ display:flex; flex-direction:column; gap:8px; margin-top:6px; }
  .kc-forslag button{ text-align:left; border:1px solid var(--hairline, #d8dee8); background:var(--surface-1, #fff); border-radius:9px; padding:10px 12px; font:inherit; cursor:pointer; color:var(--ink-primary, #1f2a37); }
  .kc-forslag button:hover{ border-color:var(--accent, #0c5bd8); }
  .kc-intro{ color:var(--ink-secondary, #4b5563); margin:4px 0 12px; }
  .kc-bunn{ border-top:1px solid var(--hairline, #d8dee8); padding:10px 14px 12px; }
  .kc-vedlegg{ display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; } .kc-vedlegg span{ background:var(--page, #f1f4f8); border-radius:6px; padding:2px 8px; font-size:12px; }
  .kc-vedlegg button{ border:0; background:none; cursor:pointer; color:var(--ink-muted, #6b7280); }
  .kc-tekst{ width:100%; box-sizing:border-box; min-height:60px; max-height:200px; resize:vertical; border:1px solid var(--card-border, #d8dee8); border-radius:8px; padding:9px 10px; font:inherit; font-size:13.5px; color:inherit; background:var(--surface-1, #fff); }
  .kc-rad{ display:flex; align-items:center; gap:8px; margin-top:8px; flex-wrap:wrap; }
  .kc-send{ margin-left:auto; border:0; border-radius:8px; padding:8px 14px; font:inherit; font-weight:600; color:#fff; background:var(--accent, #0c5bd8); cursor:pointer; }
  .kc-send.stopp{ background:#6b7280; }
  .kc-merk{ font-size:11.5px; color:var(--ink-muted, #6b7280); margin-top:8px; }
  .kc-kort{ border:1px solid var(--hairline, #d8dee8); border-radius:10px; padding:12px; margin-bottom:12px; background:var(--surface-1, #fff); }
  .kc-kort label{ display:block; font-size:11.5px; font-weight:700; color:var(--ink-secondary, #4b5563); margin:8px 0 3px; text-transform:uppercase; letter-spacing:.04em; }
  .kc-kort input, .kc-kort textarea{ width:100%; box-sizing:border-box; border:1px solid var(--card-border, #d8dee8); border-radius:6px; padding:7px 9px; font:inherit; font-size:13px; color:inherit; background:var(--surface-1, #fff); }
  .kc-kort textarea{ min-height:54px; resize:vertical; }
  .kc-notat{ background:color-mix(in srgb, var(--accent, #0c5bd8) 6%, var(--surface-1, #fff)); border-color:color-mix(in srgb, var(--accent, #0c5bd8) 30%, transparent); }
  .kc-notat-tekst{ font-size:14px; line-height:1.5; }
  .kc-notat textarea{ min-height:80px; font-size:14px; }
  .kc-notat-rad{ display:flex; align-items:center; gap:10px; margin-top:10px; }
  .kc-notat-merk{ flex:1; font-size:11.5px; color:var(--ink-secondary, #6b7280); }
  .kc-advarsel{ font-size:12px; color:#8a5300; background:#fef3d0; border-radius:6px; padding:7px 9px; margin-top:10px; }
  .kc-kort-knapper{ display:flex; gap:8px; margin-top:10px; justify-content:flex-end; }
  .kc-primar{ border:0; border-radius:7px; padding:7px 12px; font:inherit; font-weight:600; color:#fff; background:var(--accent, #0c5bd8); cursor:pointer; }
  .kc-liste-rad{ border:1px solid var(--hairline, #d8dee8); border-radius:9px; padding:10px 12px; margin-bottom:8px; cursor:pointer; background:var(--surface-1, #fff); }
  .kc-liste-rad:hover{ border-color:var(--accent, #0c5bd8); }
  .kc-liste-rad .kc-lt{ font-weight:600; } .kc-liste-rad .kc-ls{ font-size:12px; color:var(--ink-muted, #6b7280); margin-top:2px; }
  .kc-liste-rad .kc-slett{ float:right; border:0; background:none; color:#b3261e; cursor:pointer; font:inherit; font-size:12px; }
  .kc-sok{ width:100%; box-sizing:border-box; border:1px solid var(--card-border, #d8dee8); border-radius:7px; padding:8px 10px; font:inherit; margin-bottom:10px; }
  .kc-tom{ color:var(--ink-muted, #6b7280); font-size:12.5px; }
  .kc-koblet{ font-size:12px; color:var(--ink-secondary, #4b5563); margin-top:8px; }
  .kc-best-tittel{ font-weight:700; font-size:14px; margin-bottom:4px; }
  .kc-best-tekst{ font-size:13px; line-height:1.5; white-space:pre-wrap; }
  .kc-best-kanal{ display:inline-block; font-size:11px; font-weight:600; color:#3b4a63; background:#eef1f6; border-radius:999px; padding:1px 8px; margin-left:6px; vertical-align:1px; }
  `;
  document.head.appendChild(stil);

  // ---------- Oppbygging ----------
  // 1.1.2027: etter 10 minutter uten aktivitet starter en ny, tom samtale
  // (når siden lastes, panelet åpnes eller fanen blir synlig igjen). Den gamle
  // ligger under «Tidligere samtaler». Hver agent har sin egen tid.
  const PAUSE_MS = 10 * 60 * 1000;
  const merkAktiv = ()=> lagerSett("sist", String(Date.now()));
  const forGammel = ()=>{ const t = Number(lagerHent("sist") || 0); return !t || Date.now() - t > PAUSE_MS; };
  if(lagerHent("samtale") && forGammel()) lagerSett("samtale", null);
  let samtaleId = lagerHent("samtale");
  let visning = "chat";        // chat | samtaler | minne
  let meldinger = [];          // {rolle, innhold, kilder?, status?, feil?}
  let vedlegg = [];            // {navn, type, data}
  let pagar = null;            // AbortController mens svaret strømmes
  let utkast = null;           // utkast til felles minne som vises
  let instruks = null;         // instruks til Claude (agenten for markedsføring)
  let minneSok = "";

  const knapp = document.createElement("button");
  knapp.type = "button"; knapp.className = "kc-knapp"; knapp.textContent = `✦ ${NAVN}`;
  const panel = document.createElement("aside");
  panel.className = "kc-panel"; panel.setAttribute("aria-label", NAVN);
  panel.innerHTML = `
    <div class="kc-hoved">
    <div class="kc-topp">
      <span class="kc-tittel">✦ ${esc(NAVN)}</span>
      <button type="button" class="kc-tbtn" data-k="ny">Ny samtale</button>
      <button type="button" class="kc-tbtn" data-k="samtaler">Tidligere samtaler</button>
      ${AGENT ? "" : '<button type="button" class="kc-tbtn" data-k="minne">Felles minne</button>'}
      <button type="button" class="kc-lukk" data-k="lukk" aria-label="Lukk">×</button>
    </div>
    <div class="kc-innhold"></div>
    <div class="kc-bunn">
      <div class="kc-vedlegg"></div>
      <textarea class="kc-tekst" placeholder="Skriv til ${esc(NAVN)} … (Enter sender, Shift+Enter gir ny linje)"></textarea>
      <div class="kc-rad">
        <label class="kc-tbtn">Last opp<input type="file" accept="image/*,application/pdf" multiple hidden></label>
        ${AGENT ? '<button type="button" class="kc-tbtn" data-k="instruks-fast">Lag instruks til Claude</button>' : '<button type="button" class="kc-tbtn" data-k="minne-fast">Legg til i felles minne</button>'}
        <button type="button" class="kc-send">Send</button>
      </div>
      <div class="kc-merk">${esc(NAVN)} kan ta feil. ${AGENT ? "Endringer gjøres i Claude, ikke herfra." : "Ikke lim inn pass-, kort- eller helseopplysninger."}</div>
    </div>
    </div>
    <aside class="kc-sidekol" aria-label="Tidligere samtaler">
      <button type="button" class="kc-side-veksle" aria-label="Skjul tidligere samtaler" title="Skjul tidligere samtaler">›</button>
      <div class="kc-side-topp"><span class="kc-side-tittel">Tidligere samtaler</span></div>
      <div class="kc-side-liste"></div>
    </aside>`;
  const innhold = panel.querySelector(".kc-innhold");
  const ta = panel.querySelector(".kc-tekst");
  const sendKnapp = panel.querySelector(".kc-send");
  const vedleggBoks = panel.querySelector(".kc-vedlegg");
  const bunn = panel.querySelector(".kc-bunn");

  // Ny samtale hvis den forrige har ligget i ro for lenge (ikke midt i et svar
  // eller med tekst i feltet).
  function nyHvisGammel(){
    if(pagar || ta.value.trim() || !samtaleId || !forGammel()) return;
    samtaleId = null; lagerSett("samtale", null); meldinger = []; utkast = null; instruks = null; visning = "chat"; tegn(); oppdaterSide();
  }
  function apne(){ nyHvisGammel(); document.body.classList.add("kc-apen"); lagerSett("apen", "1"); if(visning === "chat") setTimeout(()=> ta.focus(), 50); }
  function lukk(){ document.body.classList.remove("kc-apen"); lagerSett("apen", null); }

  // ---------- Visning ----------
  function tegn(){
    panel.querySelectorAll(".kc-tbtn[data-k]").forEach(b=> b.classList.toggle("aktiv", b.dataset.k === visning));
    bunn.style.display = visning === "chat" ? "" : "none";
    if(visning === "samtaler") return tegnSamtaler();
    if(visning === "minne") return tegnMinne();
    tegnChat();
  }

  function tegnChat(){
    if(!meldinger.length && !utkast && !instruks){
      const forslag = AGENT
        ? ["Hvordan gikk forrige uke?", "Hvorfor endret kostnaden per forespørsel seg i …?", "Bør vi flytte budsjett mellom kampanjene?", "Skriv en annonsetekst for …"]
        : ["Hvilke hoteller har vi tilbudt i …?", "Skriv et svar til en kunde om …", "Foreslå et dagsprogram for …", "Oversett til engelsk: …"];
      innhold.innerHTML = `<div class="kc-intro">${AGENT ? "Hei! Spør meg om tallene, rapportene og endringene. Skal noe endres, skriver jeg en instruks du kan kopiere inn i Claude." : `Hei! Spør meg om tilbud, hoteller og reisemål i ${esc(FIRMA.tekst.adminNavn)}, eller om alt annet du lurer på.`}</div>
        <div class="kc-forslag">${forslag.map(f=> `<button type="button">${esc(f)}</button>`).join("")}</div>`;
      innhold.querySelectorAll(".kc-forslag button").forEach(b=> b.addEventListener("click", ()=>{
        ta.value = b.textContent.replace(/…\??$/, ""); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      }));
      return;
    }
    innhold.innerHTML = "";
    meldinger.forEach((m, i)=> innhold.appendChild(meldingEl(m, i)));
    if(utkast) innhold.appendChild(utkastEl());
    if(instruks) innhold.appendChild(instruksEl());
    innhold.scrollTop = innhold.scrollHeight;
  }

  function meldingEl(m, i){
    const el = document.createElement("div");
    el.className = "kc-m";
    if(m.rolle === "user"){ el.innerHTML = `<div class="kc-m-bruker">${esc(m.innhold)}</div>`; return el; }
    el.innerHTML = `<div class="kc-m-svar">${markdown(m.innhold)}</div>`
      + (m.status ? `<div class="kc-status">${esc(m.status)}</div>` : "")
      + (m.feil ? `<div class="kc-feil">${esc(m.feil)}</div>` : "")
      + (m.kilder && m.kilder.length ? `<div class="kc-kilder">Kilder: ${m.kilder.map(k=> lenke(esc(k.tittel || k.url), k.url)).join(" · ")}</div>` : "")
      + (m.ferdig !== false && m.innhold ? `<div class="kc-m-handling"><button type="button" class="kc-lbtn" data-h="kopier">Kopier</button>${AGENT ? '<button type="button" class="kc-lbtn" data-h="instruks">Lag instruks til Claude</button>' : '<button type="button" class="kc-lbtn" data-h="minne">Legg til i felles minne</button>'}</div>` : "");
    const kopier = el.querySelector('[data-h="kopier"]');
    if(kopier) kopier.addEventListener("click", async ()=>{
      try{ await navigator.clipboard.writeText(m.innhold); kopier.textContent = "Kopiert"; setTimeout(()=> kopier.textContent = "Kopier", 1500); }
      catch(e){ kopier.textContent = "Kunne ikke kopiere"; }
    });
    const ins = el.querySelector('[data-h="instruks"]');
    if(ins) ins.addEventListener("click", ()=>{
      if(pagar) return;
      send(`Skriv en instruks til Claude for endringen i svaret ditt som begynner med «${m.innhold.replace(/\s+/g, " ").slice(0, 120)}».`);
    });
    const minne = el.querySelector('[data-h="minne"]');
    if(minne) minne.addEventListener("click", ()=>{
      if(pagar) return;
      send(`Lagre dette i felles minne (svaret ditt som begynner med «${m.innhold.replace(/\s+/g, " ").slice(0, 120)}»).`);
    });
    return el;
  }

  // Utkast til felles minne: et kort notat med Lagre / Endre / Avbryt.
  // Lagres først når rådgiveren trykker Lagre. Tom tittel (eget notat uten
  // hjelp) blir første setning av notatet.
  function utkastEl(){
    const u = utkast;
    const el = document.createElement("div");
    el.className = "kc-kort kc-notat";
    const tegnKort = ()=>{
      el.innerHTML = (u.endres
        ? `<textarea data-kf="sak" placeholder="Skriv notatet: hva skjedde, og hva gjør vi neste gang?">${esc(u.sak)}</textarea>`
        : `<div class="kc-notat-tekst">📌 ${u.tittel ? `<b>${esc(u.tittel)}:</b> ` : ""}${esc(u.sak)}</div>`)
        + `<div class="kc-koblet"></div>
        <div class="kc-notat-rad"><span class="kc-notat-merk">Blir synlig for alle rådgiverne. Ingen kundenavn.</span>
          <button type="button" class="kc-primar" data-u="lagre">Lagre</button>
          ${u.endres ? "" : `<button type="button" class="kc-lbtn" data-u="endre">Endre</button>`}
          <button type="button" class="kc-lbtn" data-u="avbryt">Avbryt</button></div>`;
      visKobling(el.querySelector(".kc-koblet"), u);
      const f = el.querySelector('[data-kf="sak"]');
      if(f){ f.addEventListener("input", ()=>{ u.sak = f.value; }); setTimeout(()=>{ f.focus(); f.setSelectionRange(f.value.length, f.value.length); }, 0); }
      const endre = el.querySelector('[data-u="endre"]');
      if(endre) endre.addEventListener("click", ()=>{ u.endres = true; tegnKort(); });
      el.querySelector('[data-u="avbryt"]').addEventListener("click", ()=>{ utkast = null; tegn(); });
      el.querySelector('[data-u="lagre"]').addEventListener("click", async (e)=>{
        const sak = String(u.sak || "").trim();
        if(!sak){ alert("Notatet er tomt."); return; }
        let tittel = String(u.tittel || "").trim();
        if(!tittel){ tittel = sak.split(/(?<=[.!?])\s/)[0].replace(/[.!?]+$/, ""); if(tittel.length > 60) tittel = tittel.slice(0, 57).replace(/\s+\S*$/, "") + " …"; }
        e.target.disabled = true; e.target.textContent = "Lagrer …";
        const { error } = await window.sb.from("ki_minne").insert({ tittel, sak, losning: u.losning || "", neste_gang: u.neste_gang || "",
          stikkord: u.stikkord || [], hotell_id: u.hotell_id || null, reisemaal_id: u.reisemaal_id || null });
        if(error){ alert("Kunne ikke lagre: " + error.message); e.target.disabled = false; e.target.textContent = "Lagre"; return; }
        utkast = null; minneRader = null;
        meldinger.push({ rolle: "assistant", innhold: `Lagret i felles minne: **${tittel}**`, ferdig: false });
        tegn();
      });
    };
    tegnKort();
    return el;
  }
  // Instruks til Claude: Kopier / Endre / Lukk. Teksten er skrevet så Claude
  // kan gjøre endringen uten å ha sett samtalen. Ingenting lagres her.
  const KANAL = { google_ads: "Google Ads", nettside: "Nettside", meta: "Meta" };
  const instruksTekst = (u)=> `${NAVN} i ${FIRMA.tekst.adminNavn} (${dato(new Date())}) ber om denne endringen (${KANAL[u.kanal] || u.kanal}): ${String(u.tittel || "").trim()}

${String(u.instruks || "").trim()}

Kontroller den mot budsjettet og søkeordreglene før du gjør den, og kontroller etterpå at den ligger der. Logg endringen både i endringsloggen på markedsføringssiden i ${FIRMA.tekst.adminNavn} (tabellen markedsforing_endringer, kilde «Instruks fra ${NAVN}») og i prosjektoversikten.`;
  function instruksEl(){
    const u = instruks;
    const el = document.createElement("div");
    el.className = "kc-kort kc-notat";
    const tegnKort = ()=>{
      el.innerHTML = (u.endres
        ? `<input data-bf="tittel" value="${esc(u.tittel)}" placeholder="Kort tittel"><textarea data-bf="instruks" style="margin-top:6px;min-height:110px;">${esc(u.instruks)}</textarea>`
        : `<div class="kc-best-tittel">🛠 ${esc(u.tittel)}<span class="kc-best-kanal">${esc(KANAL[u.kanal] || u.kanal)}</span></div><div class="kc-best-tekst">${esc(u.instruks)}</div>`)
        + `<div class="kc-notat-rad"><span class="kc-notat-merk">Kopier og lim inn i OK Reiser-prosjektet i Claude.</span>
          <button type="button" class="kc-primar" data-b="kopier">Kopier</button>
          ${u.endres ? `<button type="button" class="kc-lbtn" data-b="ferdig">Ferdig</button>` : `<button type="button" class="kc-lbtn" data-b="endre">Endre</button>`}
          <button type="button" class="kc-lbtn" data-b="lukk">Lukk</button></div>`;
      el.querySelectorAll("[data-bf]").forEach(f=> f.addEventListener("input", ()=>{ u[f.dataset.bf] = f.value; }));
      const endre = el.querySelector('[data-b="endre"]');
      if(endre) endre.addEventListener("click", ()=>{ u.endres = true; tegnKort(); });
      const ferdig = el.querySelector('[data-b="ferdig"]');
      if(ferdig) ferdig.addEventListener("click", ()=>{ u.endres = false; tegnKort(); });
      el.querySelector('[data-b="lukk"]').addEventListener("click", ()=>{ instruks = null; tegn(); });
      const kop = el.querySelector('[data-b="kopier"]');
      kop.addEventListener("click", async ()=>{
        try{ await navigator.clipboard.writeText(instruksTekst(u)); kop.textContent = "Kopiert ✓"; setTimeout(()=>{ kop.textContent = "Kopier"; }, 2000); }
        catch(e){ kop.textContent = "Kunne ikke kopiere"; }
      });
    };
    tegnKort();
    return el;
  }
  async function visKobling(boks, u){
    const deler = [];
    if(u.hotell_id){ const { data } = await window.sb.from("hoteller").select("navn").eq("id", u.hotell_id).maybeSingle(); if(data) deler.push(["hotell_id", "Hotell: " + data.navn]); }
    if(u.reisemaal_id){ const { data } = await window.sb.from("reisemaal").select("navn").eq("id", u.reisemaal_id).maybeSingle(); if(data) deler.push(["reisemaal_id", "Reisemål: " + data.navn]); }
    boks.innerHTML = deler.map(([k, t])=> `<span>Koblet til ${esc(t)} <button type="button" class="kc-lbtn" data-fjern="${k}">fjern</button></span>`).join(" · ");
    boks.querySelectorAll("[data-fjern]").forEach(b=> b.addEventListener("click", ()=>{ u[b.dataset.fjern] = null; visKobling(boks, u); }));
  }

  async function tegnSamtaler(){
    innhold.innerHTML = '<div class="kc-tom">Henter samtaler …</div>';
    let q = window.sb.from("ki_samtaler").select("id,tittel,sist_brukt");
    q = AGENT ? q.eq("agent", AGENT) : q.is("agent", null);
    const { data, error } = await q.order("sist_brukt", { ascending:false }).limit(100);
    if(visning !== "samtaler") return;
    if(error){ innhold.innerHTML = `<div class="kc-feil">${esc(error.message)}</div>`; return; }
    if(!data.length){ innhold.innerHTML = '<div class="kc-tom">Ingen tidligere samtaler. Samtalene slettes automatisk 90 dager etter at de sist ble brukt.</div>'; return; }
    innhold.innerHTML = '<div class="kc-tom" style="margin-bottom:10px;">Samtalene er private og slettes automatisk 90 dager etter at de sist ble brukt.</div>'
      + data.map(s=> `<div class="kc-liste-rad" data-id="${esc(s.id)}"><button type="button" class="kc-slett">Slett</button><div class="kc-lt">${esc(s.tittel || "Uten tittel")}</div><div class="kc-ls">${esc(dato(s.sist_brukt))}</div></div>`).join("");
    innhold.querySelectorAll(".kc-liste-rad").forEach(r=>{
      r.addEventListener("click", ()=> apneSamtale(r.dataset.id));
      r.querySelector(".kc-slett").addEventListener("click", async (e)=>{
        e.stopPropagation();
        if(!confirm("Slette samtalen? Den kan ikke hentes tilbake. Notater i felles minne blir liggende.")) return;
        const { error } = await window.sb.from("ki_samtaler").delete().eq("id", r.dataset.id);
        if(error){ alert(error.message); return; }
        if(samtaleId === r.dataset.id){ samtaleId = null; lagerSett("samtale", null); meldinger = []; }
        tegnSamtaler();
      });
    });
  }

  async function apneSamtale(id){
    const { data, error } = await window.sb.from("ki_meldinger").select("rolle,innhold,opprettet").eq("samtale_id", id).order("opprettet", { ascending:true });
    if(error){ alert(error.message); return; }
    samtaleId = id; lagerSett("samtale", id); merkAktiv();
    meldinger = (data || []).map(m=> ({ rolle: m.rolle, innhold: m.innhold }));
    utkast = null; instruks = null; visning = "chat"; tegn(); oppdaterSide();
  }

  // Kolonnen med tidligere samtaler (bare innebygd). Skjult/vist huskes i nettleseren.
  const sideliste = panel.querySelector(".kc-side-liste");
  const veksle = panel.querySelector(".kc-side-veksle");
  function settSide(skjult){
    panel.classList.toggle("kc-side-skjult", skjult);
    veksle.textContent = skjult ? "‹" : "›";
    veksle.title = skjult ? "Vis tidligere samtaler" : "Skjul tidligere samtaler";
    veksle.setAttribute("aria-label", skjult ? "Vis tidligere samtaler" : "Skjul tidligere samtaler");
  }
  veksle.addEventListener("click", ()=>{ const skjult = !panel.classList.contains("kc-side-skjult"); settSide(skjult); lagerSett("sideSkjult", skjult ? "1" : null); if(!skjult) tegnSideliste(); });
  let sideTimer = null;
  async function tegnSideliste(){
    if(!panel.classList.contains("kc-innebygd") || panel.classList.contains("kc-side-skjult")) return;
    let q = window.sb.from("ki_samtaler").select("id,tittel,sist_brukt");
    q = AGENT ? q.eq("agent", AGENT) : q.is("agent", null);
    const { data, error } = await q.order("sist_brukt", { ascending:false }).limit(60);
    if(error){ sideliste.innerHTML = `<div class="kc-side-tom">${esc(error.message)}</div>`; return; }
    if(!data.length){ sideliste.innerHTML = '<div class="kc-side-tom">Ingen tidligere samtaler ennå. De slettes automatisk 90 dager etter at de sist ble brukt.</div>'; return; }
    sideliste.innerHTML = data.map(x=> `<div class="kc-side-rad${x.id === samtaleId ? " kc-aktiv" : ""}" data-id="${esc(x.id)}" title="${esc(x.tittel || "Uten tittel")}"><button type="button" class="kc-side-slett" aria-label="Slett samtalen" title="Slett">×</button><div class="kc-lt">${esc(x.tittel || "Uten tittel")}</div><div class="kc-ls">${esc(dato(x.sist_brukt))}</div></div>`).join("");
    sideliste.querySelectorAll(".kc-side-rad").forEach(r=>{
      r.addEventListener("click", ()=>{ if(!pagar) apneSamtale(r.dataset.id); });
      r.querySelector(".kc-side-slett").addEventListener("click", async (e)=>{
        e.stopPropagation();
        if(!confirm("Slette samtalen? Den kan ikke hentes tilbake.")) return;
        const { error } = await window.sb.from("ki_samtaler").delete().eq("id", r.dataset.id);
        if(error){ alert(error.message); return; }
        if(samtaleId === r.dataset.id){ samtaleId = null; lagerSett("samtale", null); meldinger = []; utkast = null; instruks = null; tegn(); }
        tegnSideliste();
      });
    });
  }
  const oppdaterSide = ()=>{ clearTimeout(sideTimer); sideTimer = setTimeout(tegnSideliste, 300); };

  async function tegnMinne(){
    innhold.innerHTML = `<input class="kc-sok" placeholder="Søk i felles minne" value="${esc(minneSok)}"><div class="kc-minne-liste"><div class="kc-tom">Henter …</div></div>`;
    const sok = innhold.querySelector(".kc-sok");
    sok.addEventListener("input", ()=>{ minneSok = sok.value; tegnMinneListe(); });
    tegnMinneListe();
  }
  let minneRader = null, minneNavn = new Map();
  async function hentMinne(){
    const { data, error } = await window.sb.from("ki_minne").select("id,tittel,sak,losning,neste_gang,stikkord,hotell_id,reisemaal_id,opprettet_av,opprettet,endret_av,endret").order("opprettet", { ascending:false });
    if(error) throw error;
    const ider = [...new Set(data.flatMap(r=> [r.opprettet_av, r.endret_av]).filter(Boolean))];
    if(ider.length){ const { data: p } = await window.sb.from("profiles").select("id,navn").in("id", ider); (p || []).forEach(x=> minneNavn.set(x.id, x.navn)); }
    minneRader = data;
  }
  async function tegnMinneListe(){
    const boks = innhold.querySelector(".kc-minne-liste"); if(!boks) return;
    try{ if(!minneRader) await hentMinne(); } catch(err){ boks.innerHTML = `<div class="kc-feil">${esc(err.message)}</div>`; return; }
    const q = minneSok.trim().toLowerCase();
    const rader = minneRader.filter(r=> !q || [r.tittel, r.sak, r.losning, r.neste_gang, (r.stikkord || []).join(" ")].join(" ").toLowerCase().includes(q));
    if(!rader.length){ boks.innerHTML = `<div class="kc-tom">${minneRader.length ? "Ingen treff." : "Felles minne er tomt. Trykk «Legg til i felles minne» under et svar i chatten."}</div>`; return; }
    boks.innerHTML = rader.map(r=> `<div class="kc-liste-rad" data-id="${esc(r.id)}"><div class="kc-lt">${esc(r.tittel)}</div>
      <div class="kc-ls">${esc(minneNavn.get(r.opprettet_av) || "Ukjent")}, ${esc(dato(r.opprettet))}${r.endret ? ` · rettet av ${esc(minneNavn.get(r.endret_av) || "ukjent")}, ${esc(dato(r.endret))}` : ""}</div>
      <div class="kc-ls" style="margin-top:3px;">${esc([r.sak, r.losning, r.neste_gang].filter(Boolean).join(" ").slice(0, 160))}</div></div>`).join("");
    boks.querySelectorAll(".kc-liste-rad").forEach(el=> el.addEventListener("click", ()=> redigerMinne(el, minneRader.find(r=> r.id === el.dataset.id))));
  }
  function redigerMinne(rad, r){
    const u = { ...r, stikkord: [...(r.stikkord || [])] };
    const el = document.createElement("div");
    el.className = "kc-kort";
    // Ett tekstfelt. Eldre notater med løsning/neste gang slås sammen til én tekst.
    u.sak = [r.sak, r.losning, r.neste_gang].map(x=> String(x || "").trim()).filter(Boolean).join(" ");
    el.className = "kc-kort kc-notat";
    el.innerHTML = `<div class="kc-notat-tekst" style="margin-bottom:6px;">📌 <b>${esc(u.tittel)}</b></div>
      <textarea data-kf="sak">${esc(u.sak)}</textarea>
      <div class="kc-ls" style="font-size:12px;color:var(--ink-muted,#6b7280);margin-top:8px;">Lagt inn av ${esc(minneNavn.get(r.opprettet_av) || "ukjent")}, ${esc(dato(r.opprettet))}${r.endret ? `. Rettet av ${esc(minneNavn.get(r.endret_av) || "ukjent")}, ${esc(dato(r.endret))}` : ""}.</div>
      <div class="kc-kort-knapper"><button type="button" class="kc-tbtn" data-u="slett" style="margin-right:auto;color:#b3261e;">Slett</button><button type="button" class="kc-tbtn" data-u="avbryt">Avbryt</button><button type="button" class="kc-primar" data-u="lagre">Lagre</button></div>`;
    const felt = el.querySelector("textarea");
    felt.addEventListener("input", ()=>{ u.sak = felt.value; });
    el.querySelector('[data-u="avbryt"]').addEventListener("click", ()=> tegnMinneListe());
    el.querySelector('[data-u="lagre"]').addEventListener("click", async ()=>{
      if(!String(u.sak || "").trim()){ alert("Notatet er tomt. Bruk Slett for å fjerne det."); return; }
      const { error } = await window.sb.from("ki_minne").update({ sak: u.sak.trim(), losning: "", neste_gang: "" }).eq("id", r.id);
      if(error){ alert("Kunne ikke lagre: " + error.message); return; }
      minneRader = null; tegnMinneListe();
    });
    el.querySelector('[data-u="slett"]').addEventListener("click", async ()=>{
      if(!confirm(`Slette «${r.tittel}» fra felles minne? Det kan ikke angres.`)) return;
      const { error } = await window.sb.from("ki_minne").delete().eq("id", r.id);
      if(error){ alert("Kunne ikke slette: " + error.message); return; }
      minneRader = null; tegnMinneListe();
    });
    rad.replaceWith(el);
  }

  // ---------- Vedlegg ----------
  function tegnVedlegg(){
    vedleggBoks.innerHTML = vedlegg.map((v, i)=> `<span>${esc(v.navn)} <button type="button" data-i="${i}" aria-label="Fjern">×</button></span>`).join("");
    vedleggBoks.querySelectorAll("button").forEach(b=> b.addEventListener("click", ()=>{ vedlegg.splice(+b.dataset.i, 1); tegnVedlegg(); }));
  }
  function filTilData(fil){ return new Promise((ok, feil)=>{ const r = new FileReader(); r.onload = ()=> ok(String(r.result).split(",")[1]); r.onerror = feil; r.readAsDataURL(fil); }); }
  async function bildeTilJpeg(fil){
    const url = URL.createObjectURL(fil);
    try{
      const img = await new Promise((ok, feil)=>{ const i = new Image(); i.onload = ()=> ok(i); i.onerror = feil; i.src = url; });
      const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.85).split(",")[1];
    } finally { URL.revokeObjectURL(url); }
  }
  async function leggTilFiler(filer){
    for(const fil of filer){
      if(vedlegg.length >= 4){ alert("Maks 4 vedlegg per melding."); break; }
      if(/^image\//.test(fil.type)) vedlegg.push({ navn: fil.name || "Skjermbilde", type: "image/jpeg", data: await bildeTilJpeg(fil) });
      else if(fil.type === "application/pdf"){
        if(fil.size > 5 * 1024 * 1024){ alert("PDF-en er for stor (maks 5 MB)."); continue; }
        vedlegg.push({ navn: fil.name, type: "application/pdf", data: await filTilData(fil) });
      }
    }
    tegnVedlegg();
  }

  // ---------- Sending og strømming ----------
  async function send(tekst){
    if(pagar) return;
    merkAktiv();
    tekst = String(tekst || "").trim();
    if(!tekst && !vedlegg.length) return;
    const filer = vedlegg; vedlegg = []; tegnVedlegg();
    meldinger.push({ rolle: "user", innhold: tekst + (filer.length ? `\n[${filer.map(f=> f.navn).join(", ")}]` : "") });
    const svar = { rolle: "assistant", innhold: "", status: "Tenker …", ferdig: false };
    meldinger.push(svar);
    visning = "chat"; tegn();
    pagar = new AbortController();
    sendKnapp.textContent = "Stopp"; sendKnapp.classList.add("stopp");
    let tegnTid = 0;
    const tegnSnart = ()=>{ const n = Date.now(); if(n - tegnTid > 60){ tegnTid = n; tegn(); } };
    try{
      const res = await fetch("/api/ki/chat", { method:"POST", signal: pagar.signal, headers:{ ...(await authHeader()), "Content-Type":"application/json" },
        body: JSON.stringify({ samtale_id: samtaleId, melding: tekst, vedlegg: filer.map(f=> ({ type: f.type, data: f.data })), ...(AGENT ? { agent: AGENT } : {}) }) });
      if(!res.ok){ const d = await res.json().catch(()=> ({})); throw new Error(d.error || `Feil ${res.status}.`); }
      const leser = res.body.getReader(), dek = new TextDecoder();
      let buffer = "";
      while(true){
        const { value, done } = await leser.read();
        if(done) break;
        buffer += dek.decode(value, { stream:true });
        let i;
        while((i = buffer.indexOf("\n\n")) >= 0){
          const linje = buffer.slice(0, i); buffer = buffer.slice(i + 2);
          if(!linje.startsWith("data: ")) continue;
          let e; try{ e = JSON.parse(linje.slice(6)); } catch(err){ continue; }
          if(e.t === "samtale"){ samtaleId = e.v; lagerSett("samtale", e.v); oppdaterSide(); }
          else if(e.t === "tekst"){ svar.innhold += e.v; svar.status = null; tegnSnart(); }
          else if(e.t === "status"){ svar.status = e.v; tegnSnart(); }
          else if(e.t === "kilder"){ svar.kilder = e.v; }
          else if(e.t === "instruks" && AGENT){ instruks = { kanal:"google_ads", tittel:"", instruks:"", ...e.v }; }
          else if(e.t === "utkast"){ utkast = { tittel:"", sak:"", losning:"", neste_gang:"", stikkord:[], ...e.v }; }
          else if(e.t === "feil"){ svar.feil = e.v; }
        }
      }
    } catch(err){
      if(err.name !== "AbortError") svar.feil = err.message || "Noe gikk galt.";
      else svar.innhold += (svar.innhold ? "\n\n" : "") + "(stoppet)";
    } finally {
      pagar = null; svar.status = null; svar.ferdig = true; merkAktiv(); oppdaterSide();
      sendKnapp.textContent = "Send"; sendKnapp.classList.remove("stopp");
      tegn();
    }
  }

  // ---------- Hendelser ----------
  knapp.addEventListener("click", apne);
  panel.addEventListener("click", (e)=>{
    const k = e.target.closest("[data-k]"); if(!k) return;
    if(k.dataset.k === "lukk") return lukk();
    if(k.dataset.k === "ny"){ if(pagar) return; samtaleId = null; lagerSett("samtale", null); meldinger = []; utkast = null; instruks = null; visning = "chat"; tegn(); oppdaterSide(); ta.focus(); return; }
    if(k.dataset.k === "samtaler" || k.dataset.k === "minne"){ visning = visning === k.dataset.k ? "chat" : k.dataset.k; if(visning === "minne") minneRader = null; tegn(); return; }
    if(k.dataset.k === "instruks-fast"){
      const t = ta.value.trim();
      if(pagar) return;
      if(t){ ta.value = ""; send("Skriv en instruks til Claude for denne endringen: " + t); }
      else if(meldinger.some(m=> m.rolle === "user")) send("Skriv en instruks til Claude for endringen vi har snakket om.");
      else { ta.placeholder = "Skriv hva som skal endres, og trykk «Lag instruks til Claude» igjen."; ta.focus(); }
      return;
    }
    if(k.dataset.k === "minne-fast"){
      const t = ta.value.trim();
      // KI-hjelpen lager notatet: av teksten i feltet, ellers av samtalen så langt.
      if(pagar) return;
      if(t){ ta.value = ""; send("Lagre dette i felles minne: " + t); }
      else if(meldinger.some(m=> m.rolle === "user")) send("Lagre det viktigste fra samtalen over i felles minne.");
      else { ta.placeholder = `Skriv det ${NAVN} skal huske, og trykk «Legg til i felles minne» igjen.`; ta.focus(); }
    }
  });
  sendKnapp.addEventListener("click", ()=>{
    if(pagar){ pagar.abort(); return; }
    const t = ta.value; ta.value = ""; send(t);
  });
  ta.addEventListener("keydown", (e)=>{
    if(e.key === "Enter" && !e.shiftKey && !e.isComposing){ e.preventDefault(); if(!pagar){ const t = ta.value; ta.value = ""; send(t); } }
  });
  ta.addEventListener("paste", (e)=>{
    const filer = [...((e.clipboardData && e.clipboardData.files) || [])].filter(f=> /^image\//.test(f.type) || f.type === "application/pdf");
    if(filer.length){ e.preventDefault(); leggTilFiler(filer); }
  });
  panel.querySelector('input[type="file"]').addEventListener("change", (e)=>{ const f = [...e.target.files]; e.target.value = ""; leggTilFiler(f); });
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible") nyHvisGammel(); });
  ta.addEventListener("input", ()=>{ if(samtaleId) merkAktiv(); });
  document.addEventListener("keydown", (e)=>{ if(e.key === "Escape" && document.body.classList.contains("kc-apen") && !panel.classList.contains("kc-innebygd")) lukk(); });

  // ---------- Start: bare når workeren sier ja ----------
  (async ()=>{
    const meld = (ok)=> window.dispatchEvent(new CustomEvent("kiChat:tilgang", { detail:{ ok } }));
    try{
      const res = await fetch("/api/ki/chat/tilgang" + (AGENT ? "?agent=" + encodeURIComponent(AGENT) : ""), { headers: await authHeader() });
      if(!res.ok){ meld(false); return; }
    } catch(err){ meld(false); return; }
    const plass = document.getElementById("kiChatInnebygd");
    // 2.1.2027: på agentens egen side (data-samtaler-fast) er tidligere samtaler alltid synlige.
    const fast = plass && plass.hasAttribute("data-samtaler-fast");
    if(plass){ panel.classList.add("kc-innebygd"); panel.classList.toggle("kc-side-fast", fast); settSide(!fast && lagerHent("sideSkjult") === "1"); plass.appendChild(panel); tegnSideliste(); }
    else { document.body.appendChild(knapp); document.body.appendChild(panel); }
    meld(true);
    if(samtaleId){
      const { data } = await window.sb.from("ki_meldinger").select("rolle,innhold,opprettet").eq("samtale_id", samtaleId).order("opprettet", { ascending:true });
      if(data && data.length) meldinger = data.map(m=> ({ rolle: m.rolle, innhold: m.innhold }));
      else { samtaleId = null; lagerSett("samtale", null); }
    }
    tegn();
    if(!plass && lagerHent("apen")) apne();
  })();
})();
