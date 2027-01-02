/* ====================================================================
   Delt venstremeny for Caminante Admin og OK Admin.

   Bruk: legg til denne linjen på hver innlogget side, rett etter de
   andre delte script-taggene (supabase-client.js / auth.js):

     <script src="shared/nav.js"></script>

   Filen injiserer selv all HTML/CSS/JS den trenger (meny, hamburger-
   knapp på mobil, overlay) - ingen andre endringer kreves på siden.
   Skal IKKE inkluderes på login.html.

   Menypunktene står i FIRMA.meny (shared/firma.js). Sett `href` for et
   fungerende punkt, eller `disabled:true` for et kommende punkt (vises
   gråtonet med en "Snart"-merking, uten lenke).
   31.12.2026: et punkt kan ha `under: [...]` med underpunkter. De vises
   alltid, med mindre skrift og innrykk, under hovedpunktet. `ogsaa: [...]`
   er andre sider som også markerer punktet (f.eks. forslag-editor.html
   under Gruppetilbud). `ikon` er navnet på et ikon i IKONER under.
   `tilgang` skjuler punktet til databasen har bekreftet tilgang (1.1.2027).
   ==================================================================== */
(function(){

  // Menypunktene står i shared/firma.js (FIRMA.meny), ett sett per firma.
  const CAM_NAV_ITEMS = FIRMA.meny;
  // Ikoner (Tabler Icons, MIT-lisens, outline), brukt med `ikon` i FIRMA.meny.
  const IKONER = {
    "layout-dashboard": ["M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1", "M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1", "M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1", "M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1"],
    "calculator": ["M4 5a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -14", "M8 8a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v1a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1l0 -1", "M8 14l0 .01", "M12 14l0 .01", "M16 14l0 .01", "M8 17l0 .01", "M12 17l0 .01", "M16 17l0 .01"],
    "users-group": ["M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0", "M8 20a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1", "M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0", "M17 10h2a2 2 0 0 1 2 2a1 1 0 0 1 -1 1h-2", "M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0", "M6 13h-2a1 1 0 0 1 -1 -1a2 2 0 0 1 2 -2h2"]
  };
  IKONER["speakerphone"] = ["M18 8a3 3 0 0 1 0 6", "M10 8v11a1 1 0 0 1 -1 1h-1a1 1 0 0 1 -1 -1v-5", "M12 8l4.524 -3.77a.9 .9 0 0 1 1.476 .692v12.156a.9 .9 0 0 1 -1.476 .692l-4.524 -3.77h-8a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h8"];
  // 3.1.2027: Verktøy (Tabler «tool»).
  IKONER["tool"] = ["M7 10h3v-3l-3.5 -3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1 -3 3l-6 -6a6 6 0 0 1 -8 -8l3.5 3.5"];
  const ikonSvg = (navn)=> IKONER[navn] ? `<svg class="cam-ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONER[navn].map(d=> `<path d="${d}"/>`).join("")}</svg>` : "";
  const ALLE_PUNKTER = CAM_NAV_ITEMS.flatMap(p=> [p, ...(p.under || [])]);

  const CAM_SIDEBAR_WIDTH = 208; // px

  // Cloudflare serverer sidene uten .html (markedsforing.html → /markedsforing),
  // så navnet får .html igjen før det sammenlignes med lenkene i menyen.
  function currentFile(){
    const path = decodeURIComponent(window.location.pathname.split("/").pop());
    if(path === "") return "index.html";
    return /\.[a-z0-9]+$/i.test(path) ? path : path + ".html";
  }

  function injectStyle(){
    const style = document.createElement("style");
    style.textContent = `
      @media (min-width:901px){
        body.cam-has-sidebar{ margin-left:${CAM_SIDEBAR_WIDTH}px; }
      }
      .cam-sidebar{
        position:fixed; top:0; left:0; bottom:0;
        width:${CAM_SIDEBAR_WIDTH}px;
        background:var(--nav-bg, #fcfcfb);
        border-right:1px solid var(--nav-kant, #e1e0d9);
        display:flex; flex-direction:column;
        z-index:15;
        transform:translateX(-100%);
        transition:transform .18s ease;
      }
      @media (min-width:901px){
        .cam-sidebar{ transform:translateX(0); }
      }
      .cam-sidebar.cam-open{ transform:translateX(0); }
      .cam-sidebar-brand{
        padding:16px 18px 14px;
        border-bottom:1px solid var(--nav-kant, #e1e0d9);
      }
      .cam-sidebar-brand .cam-company{
        font-weight:650; font-size:14.5px; color:#0b0b0b; display:block;
      }
      .cam-sidebar-brand .cam-logo{ display:block; height:42px; width:auto; }
      .cam-sidebar-brand a{ text-decoration:none; display:inline-block; }
      .cam-sidebar-brand .cam-tagline{
        font-size:11px; color:#898781; margin-top:2px; display:block;
      }
      .cam-bruker{
        display:flex; align-items:center; gap:10px;
        padding:12px 16px; border-top:1px solid var(--nav-kant, #e1e0d9);
      }
      .cam-bruker-bilde{
        width:36px; height:36px; flex:0 0 36px; border-radius:50%;
        object-fit:cover; background:${FIRMA.farger.navAktivBg};
        display:flex; align-items:center; justify-content:center;
        font-size:14px; font-weight:650; color:${FIRMA.farger.navAktiv};
      }
      .cam-bruker-navn{ flex:1 1 auto; min-width:0; font-size:15px; font-weight:650; color:#0b0b0b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .cam-loggut{
        border:0; background:none; padding:0; cursor:pointer;
        font:inherit; font-size:12px; color:#6b6a66; text-decoration:underline; text-underline-offset:2px;
        flex:0 0 auto; margin-left:auto; align-self:flex-end;
      }
      .cam-loggut:hover{ color:${FIRMA.farger.navAktiv}; }
      .cam-sidebar-nav{
        list-style:none; margin:0; padding:10px 0 16px;
        overflow-y:auto; flex:1 1 auto;
      }
      .cam-sidebar-nav li{ margin:0; }
      .cam-nav-item{
        display:flex; align-items:center; gap:9px;
        margin:1px 10px; padding:7px 10px;
        border-radius:8px;
        font-size:13.5px; font-weight:500;
        color:#3d3c39;
        text-decoration:none;
        cursor:pointer;
      }
      .cam-nav-item > span:first-of-type{ flex:1 1 auto; }
      .cam-ikon{ width:17px; height:17px; flex:0 0 17px; }
      a.cam-nav-item:hover{ background:var(--nav-hover, #f4f3ef); }
      .cam-nav-item.cam-active{
        background:${FIRMA.farger.navAktivBg};
        color:${FIRMA.farger.navAktiv};
        font-weight:650;
      }
      .cam-nav-item.cam-forelder{ color:#0b0b0b; font-weight:650; }
      .cam-nav-sub{
        list-style:none; margin:2px 0 8px 28px; padding:0 0 0 6px;
        border-left:2px solid color-mix(in srgb, ${FIRMA.farger.navAktiv} 30%, transparent);
      }
      .cam-nav-sub .cam-nav-item{
        margin:0 10px 0 0; padding:4px 10px;
        font-size:12.5px; font-weight:400;
        color:color-mix(in srgb, ${FIRMA.farger.navAktiv} 30%, #555);
      }
      .cam-nav-sub .cam-nav-item.cam-active{ font-weight:650; color:${FIRMA.farger.navAktiv}; }
      .cam-nav-item.cam-disabled{
        color:#b3b1a9;
        cursor:default;
      }
      .cam-soon-tag{
        font-size:9.5px;
        text-transform:uppercase;
        letter-spacing:0.03em;
        color:#b3b1a9;
        border:1px solid var(--nav-kant, #e1e0d9);
        border-radius:20px;
        padding:1.5px 6px;
        white-space:nowrap;
      }
      .cam-hamburger{
        display:none;
        position:fixed; top:7px; left:12px;
        width:34px; height:34px;
        border:1px solid var(--nav-kant, #e1e0d9); border-radius:8px;
        background:var(--nav-bg, #fcfcfb);
        font-size:16px; line-height:1;
        align-items:center; justify-content:center;
        cursor:pointer;
        z-index:16;
      }
      .cam-overlay{
        display:none;
        position:fixed; inset:0;
        background:rgba(11,11,11,0.30);
        z-index:14;
      }
      .cam-overlay.cam-open{ display:block; }
      @media (max-width:900px){
        .cam-hamburger{ display:flex; }
        body.cam-has-sidebar{ padding-top:48px; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildSidebar(){
    const file = currentFile();

    const aside = document.createElement("aside");
    aside.className = "cam-sidebar";
    aside.id = "camSidebar";

    const brand = document.createElement("div");
    brand.className = "cam-sidebar-brand";
    // 31.12.2026: FIRMA.navLogo (bildefil i site/) vises i stedet for firmanavnet.
    // 3.1.2027: logoen/firmanavnet går til startsiden (OK: Dashboard, Caminante: Gruppetilbud).
    const hjem = FIRMA.startside || "index.html";
    brand.innerHTML = FIRMA.navLogo
      ? `<a href="${hjem}"><img class="cam-logo" src="${FIRMA.navLogo}" alt="${FIRMA.tekst.merke}"></a><span class="cam-tagline">Admin</span>`
      : `<a class="cam-company" href="${hjem}">${FIRMA.tekst.merke}</a><span class="cam-tagline">Admin</span>`;
    aside.appendChild(brand);

    const nav = document.createElement("nav");
    nav.style.cssText = "flex:1 1 auto; overflow-y:auto; min-height:0;";
    const ul = document.createElement("ul");
    ul.className = "cam-sidebar-nav";

    // Et menypunkt kan peke på samme fil med ulik spørrestreng
    // (reiser.html vs. reiser.html?type=bibelcamp). Aktiv-markeringen
    // sammenligner derfor både fil og spørrestreng: et punkt MED
    // spørrestreng er aktivt når den matcher nøyaktig, et punkt UTEN er
    // aktivt når siden ikke har noen spørrestreng som et annet punkt eier.
    const sidensSporring = window.location.search.replace(/^\?/, "");
    // 1.1.2027: et punkt med spørrestreng er aktivt når alle parameterne
    // dets finnes på siden (markedsforing.html?vis=rapporter er aktivt også
    // med &rapport=…).
    const sideParams = new URLSearchParams(sidensSporring);
    const treffer = (o)=> o.href && o.href.split("?")[0] === file && o.href.includes("?")
      && [...new URLSearchParams(o.href.split("?")[1])].every(([k, v])=> sideParams.get(k) === v);
    function erAktiv(item){
      if(item.disabled || !item.href) return false;
      if((item.ogsaa || []).includes(file)) return true;
      const hrefFil = item.href.split("?")[0];
      if(item.href.includes("?")) return treffer(item);
      const eidAvAnnet = ALLE_PUNKTER.some(o => o !== item && treffer(o));
      return hrefFil === file && !eidAvAnnet;
    }
    function lagPunkt(item, ekstraKlasse, ikkeAktiv){
      const el = document.createElement(item.disabled ? "span" : "a");
      el.className = "cam-nav-item" + (erAktiv(item) && !ikkeAktiv ? " cam-active" : "") + (item.disabled ? " cam-disabled" : "") + (ekstraKlasse || "");
      if(!item.disabled) el.href = item.href;
      if(item.ikon && IKONER[item.ikon]) el.insertAdjacentHTML("beforeend", ikonSvg(item.ikon));
      const labelSpan = document.createElement("span");
      labelSpan.textContent = item.label;
      el.appendChild(labelSpan);
      if(item.disabled){
        const tag = document.createElement("span");
        tag.className = "cam-soon-tag";
        tag.textContent = "Snart";
        el.appendChild(tag);
      }
      return el;
    }

    CAM_NAV_ITEMS.forEach(item=>{
      const li = document.createElement("li");
      const under = item.under || [];
      // Hovedpunktet er uthevet (men ikke markert) når man står på et underpunkt.
      const barnAktivt = under.some(erAktiv);
      // Er et underpunkt aktivt, markeres det, og hovedpunktet bare utheves
      // (også når de peker på samme side).
      li.appendChild(lagPunkt(item, barnAktivt ? " cam-forelder" : "", barnAktivt));
      // 1.1.2027: `tilgang: "markedsforing"` skjuler punktet til databasen
      // har bekreftet tilgang (rpc markedsforing_har_tilgang). 3.1.2027: samme
      // for alle (`tilgang: "verktoy"` → rpc verktoy_har_tilgang).
      if(item.tilgang){ li.hidden = true; li.dataset.tilgang = item.tilgang; }
      if(under.length){
        const sub = document.createElement("ul");
        sub.className = "cam-nav-sub";
        under.forEach(u=>{ const l = document.createElement("li"); l.appendChild(lagPunkt(u)); sub.appendChild(l); });
        li.appendChild(sub);
      }
      ul.appendChild(li);
    });

    nav.appendChild(ul);
    aside.appendChild(nav);

    // 31.12.2026: innlogget bruker nederst i menyen: bilde fra Personer
    // (trip_leaders.profil_id), bare fornavn, og «Logg ut». Erstatter
    // topplinjen som sidene hadde før.
    const bruker = document.createElement("div");
    bruker.className = "cam-bruker";
    bruker.innerHTML = `<div class="cam-bruker-bilde" aria-hidden="true"></div>
      <span class="cam-bruker-navn"></span>
      <button type="button" class="cam-loggut">Logg ut</button>`;
    bruker.querySelector(".cam-loggut").addEventListener("click", async ()=>{
      if(typeof doLogout === "function") return doLogout();
      if(window.sb) await window.sb.auth.signOut();
      location.href = "login.html";
    });
    aside.appendChild(bruker);
    fyllBruker(bruker);
    return aside;
  }

  async function fyllBruker(el){
    try{
      if(!window.sb) return;
      const { data: { session } } = await window.sb.auth.getSession();
      if(!session) return;
      const uid = session.user.id;
      const [{ data: profil }, { data: person }] = await Promise.all([
        window.sb.from("profiles").select("navn").eq("id", uid).maybeSingle(),
        window.sb.from("trip_leaders").select("id").eq("profil_id", uid).limit(1).maybeSingle()
      ]);
      document.querySelectorAll('li[data-tilgang]').forEach(async (li)=>{
        try{
          const { data: ok } = await window.sb.rpc(li.dataset.tilgang + "_har_tilgang");
          if(ok === true) li.hidden = false;
        } catch(err){ /* punktet forblir skjult */ }
      });
      const fullt = (profil && profil.navn) || session.user.email || "";
      const fornavn = String(fullt).trim().split(/[\s@]+/)[0];
      el.querySelector(".cam-bruker-navn").textContent = fornavn;
      const plass = el.querySelector(".cam-bruker-bilde");
      plass.textContent = fornavn.charAt(0).toUpperCase();
      if(person){
        const { data: bilde } = await window.sb.from("trip_leader_images").select("bilde_url")
          .eq("trip_leader_id", person.id).order("sortering").limit(1).maybeSingle();
        if(bilde && bilde.bilde_url){
          const img = document.createElement("img");
          img.className = "cam-bruker-bilde"; img.alt = ""; img.src = bilde.bilde_url;
          img.onload = ()=> plass.replaceWith(img);
        }
      }
    } catch(err){ /* menyen virker uten brukerfeltet */ }
  }

  function init(){
    injectStyle();
    document.body.classList.add("cam-has-sidebar");

    const overlay = document.createElement("div");
    overlay.className = "cam-overlay";
    overlay.id = "camOverlay";

    const hamburger = document.createElement("button");
    hamburger.type = "button";
    hamburger.className = "cam-hamburger";
    hamburger.id = "camHamburger";
    hamburger.setAttribute("aria-label", "Åpne meny");
    hamburger.textContent = "☰";

    const sidebar = buildSidebar();

    document.body.appendChild(overlay);
    document.body.appendChild(hamburger);
    document.body.appendChild(sidebar);

    function openMenu(){ sidebar.classList.add("cam-open"); overlay.classList.add("cam-open"); }
    function closeMenu(){ sidebar.classList.remove("cam-open"); overlay.classList.remove("cam-open"); }

    hamburger.addEventListener("click", ()=>{
      sidebar.classList.contains("cam-open") ? closeMenu() : openMenu();
    });
    overlay.addEventListener("click", closeMenu);
    sidebar.querySelectorAll("a.cam-nav-item").forEach(a=> a.addEventListener("click", closeMenu));
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

// KI-chatten (30.12.2026): lastes på alle sider med meny når firmaet har
// FIRMA.moduler.kiChat. Innlogging og PDF-siden laster ikke nav.js.
if(window.FIRMA && FIRMA.moduler && FIRMA.moduler.kiChat && !document.querySelector('script[src^="shared/ki-chat.js"]')){
  const kc = document.createElement("script");
  kc.src = "shared/ki-chat.js";
  document.body ? document.body.appendChild(kc) : document.head.appendChild(kc);
}
