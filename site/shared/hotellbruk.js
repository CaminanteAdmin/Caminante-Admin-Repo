// Hotellbruk (29.12.2026): hvilke rådgivere som har brukt et hotell i et
// tilbud, og når - hentet automatisk fra tilbudene, så ingen trenger å
// vedlikeholde noen status. Brukes av hoteller.html og forslag-editor.html.
//
// hentHotellBruk() gir et Map: hotell_id -> {
//   antall,                    // antall tilbud hotellet er brukt i
//   radgivere: ["Vidar", …],   // fornavn, sist brukt først
//   tilbud: [{ id, nummer, kunde, radgiver, dato }]  // sist endret først
// }
async function hentHotellBruk(){
  const [{ data: opphold }, { data: tilbud }, { data: personer }, { data: profiler }] = await Promise.all([
    window.sb.from("forslag_hotellopphold").select("hotell_id, forslag_id").not("hotell_id", "is", null),
    window.sb.from("forslag").select("id, forslagsnummer, kunde_navn, radgiver_person_id, ansvarlig, sist_endret"),
    window.sb.from("trip_leaders").select("id, name"),
    window.sb.from("profiles").select("id, navn"),
  ]);
  const tilbudById = new Map((tilbud || []).map(f=> [f.id, f]));
  const personNavn = new Map((personer || []).map(p=> [p.id, p.name]));
  const profilNavn = new Map((profiler || []).map(p=> [p.id, p.navn]));
  const bruk = new Map();
  (opphold || []).forEach(o=>{
    const f = tilbudById.get(o.forslag_id);
    if(!f) return;
    const b = bruk.get(o.hotell_id) || { tilbud: [] };
    if(b.tilbud.some(t=> t.id === f.id)) return;   // samme hotell to ganger i ett tilbud
    b.tilbud.push({
      id: f.id, nummer: f.forslagsnummer || "", kunde: f.kunde_navn || "",
      radgiver: (personNavn.get(f.radgiver_person_id) || profilNavn.get(f.ansvarlig) || "").trim(),
      dato: f.sist_endret || null,
    });
    bruk.set(o.hotell_id, b);
  });
  bruk.forEach(b=>{
    b.tilbud.sort((x, y)=> String(y.dato || "").localeCompare(String(x.dato || "")));
    b.antall = b.tilbud.length;
    b.radgivere = [...new Set(b.tilbud.map(t=> t.radgiver.split(/\s+/)[0]).filter(Boolean))];
  });
  return bruk;
}

// «Vidar og Tom har brukt hotellet» - så man vet hvem man kan spørre.
function hotellBrukNavn(navn){
  return navn.length > 1 ? navn.slice(0, -1).join(", ") + " og " + navn[navn.length - 1] : (navn[0] || "");
}
// Bare fornavn - vi er få nok til at det er entydig.
function hotellBrukTekst(b){
  const navn = b ? b.radgivere : [];
  if(!navn.length) return "Ingen har brukt hotellet i et tilbud ennå";
  return `${hotellBrukNavn(navn)} har brukt hotellet`;
}
