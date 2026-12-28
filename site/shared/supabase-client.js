// Fyller inn firmatekstene (shared/firma-oppsett.js) nå som innholdet over er lest inn.
window.FIRMA_FYLL && window.FIRMA_FYLL();
// Verdiene står i shared/firma.js (ett Supabase-prosjekt per firma).
// Anon-nøkkelen er trygg å ha i klientkoden – den er ment å være offentlig.
// All faktisk tilgangskontroll skjer via Row Level Security-reglene i Supabase,
// ikke ved å holde denne nøkkelen hemmelig.
window.SUPABASE_URL = FIRMA.supabase.url;
window.SUPABASE_ANON_KEY = FIRMA.supabase.anonKey;

window.sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
