// Returdatoen starter på utreisedatoen (2.1.2027): når man går inn i et tomt
// «til»-felt og «fra»-feltet har en dato, fylles samme dato inn, så
// datovelgeren åpner i riktig måned og man slipper å klikke seg fremover.
// Datoen før utreisen kan heller ikke velges (min).
// Parene: <input type="date" data-dato-fra="<css-velger for fra-feltet>">.
// Velgeren søkes først i nærmeste [data-dato-gruppe], ellers i hele dokumentet.
(function(){
  function fraFelt(til){
    const sel = til.getAttribute("data-dato-fra");
    if(!sel) return null;
    const gruppe = til.closest("[data-dato-gruppe]");
    return (gruppe && gruppe.querySelector(sel)) || document.querySelector(sel);
  }
  function klargjor(e){
    const til = e.target;
    if(!til || til.tagName !== "INPUT" || til.type !== "date") return;
    const fra = fraFelt(til);
    if(!fra || !fra.value) return;
    til.min = fra.value;
    if(!til.value){
      til.value = fra.value;
      til.dispatchEvent(new Event("input", { bubbles:true }));
      til.dispatchEvent(new Event("change", { bubbles:true }));
    }
  }
  document.addEventListener("focusin", klargjor);
  document.addEventListener("mousedown", klargjor);
})();
