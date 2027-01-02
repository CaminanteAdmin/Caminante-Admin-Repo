// Reisemål i kalkylene (2.1.2027): feltet foreslår reisemålene fra Reisemål
// (datalist), og når et gruppetilbud lages fra kalkylen, kobles det til
// reisemålet med samme navn (store/små bokstaver spiller ingen rolle).
// Finnes ikke navnet, eller flere har samme navn, kobles ingenting.
(function(){
  let liste = null;
  async function hent(){
    if(liste) return liste;
    const { data, error } = await window.sb.from("reisemaal").select("id,navn,om_reisemaalet");
    liste = error ? [] : (data || []).filter(r=> (r.navn || "").trim());
    return liste;
  }
  // Kobler et tekstfelt til listen over reisemål (forslag mens man skriver).
  window.reisemaalForslag = async function(input){
    if(!input) return;
    let dl = document.getElementById("reisemaalListe");
    if(!dl){ dl = document.createElement("datalist"); dl.id = "reisemaalListe"; document.body.appendChild(dl); }
    input.setAttribute("list", "reisemaalListe");
    input.setAttribute("autocomplete", "off");
    const rader = await hent();
    dl.innerHTML = rader.map(r=> `<option value="${String(r.navn).replace(/"/g, "&quot;")}">`).join("");
  };
  // Reisemålet med nøyaktig dette navnet, eller null.
  window.finnReisemaal = async function(navn){
    const n = String(navn || "").trim().toLowerCase();
    if(!n) return null;
    const treff = (await hent()).filter(r=> r.navn.trim().toLowerCase() === n);
    return treff.length === 1 ? treff[0] : null;
  };
})();
