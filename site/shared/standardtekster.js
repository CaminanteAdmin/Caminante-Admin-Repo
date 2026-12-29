// Standardtekster for NYE gruppetilbud (29.12.2026).
// Tekstene redigeres i standardtekster.html og ligger i tabellen
// «standardtekster» (én rad per felt i forslag; «ikke_inkludert» har ett
// punkt per linje). Brukes av forslag.html (Nytt gruppetilbud) og
// kalkyle-editor.html (Opprett gruppetilbud fra kalkyle).
//
// Svarer med feltene som skal med i insert-en. Mangler tabellen eller noe går
// galt, svarer den med reserven: databasens egne standardverdier for
// tekstfeltene (feltene utelates) og de tre faste «Ikke inkludert»-punktene.

const STANDARD_IKKE_INKLUDERT_RESERVE = ["Øvrige måltider", "Reiseforsikring", "Eventuell tips til guide og sjåfør"];

const STANDARDTEKST_FELT = [
  "tilbud_forbehold_tekst", "forbehold_tekst", "betalingsbetingelser", "navneliste_tekst",
  "avbestillingsbetingelser", "saerlige_vilkaar", "veien_videre_tekst",
];

async function hentStandardtekster(){
  const ut = { ikke_inkludert: STANDARD_IKKE_INKLUDERT_RESERVE.slice() };
  try{
    const { data, error } = await window.sb.from("standardtekster").select("nokkel, tekst");
    if(error || !data){
      if(error) console.warn("Standardtekster kunne ikke leses - bruker reserven.", error.message);
      return ut;
    }
    data.forEach((r) => {
      if(r.nokkel === "ikke_inkludert"){
        ut.ikke_inkludert = (r.tekst || "").split("\n").map((s) => s.trim()).filter(Boolean);
      } else if(STANDARDTEKST_FELT.includes(r.nokkel)){
        ut[r.nokkel] = r.tekst || "";
      }
    });
  } catch(e){
    console.warn("Standardtekster kunne ikke leses - bruker reserven.", e);
  }
  return ut;
}
