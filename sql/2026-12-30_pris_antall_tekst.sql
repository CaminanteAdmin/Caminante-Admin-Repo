-- «Prisen er basert på» (30.12.2026): egen tekst per gruppetilbud.
-- Tomt felt = standardteksten «pris_antall_tekst» fra Standardtekster.
alter table public.forslag add column if not exists pris_antall_tekst text;

update public.standardtekster
set tittel = 'Prisen er basert på',
    forklaring = 'Står ved siden av prisen i PDF-en. {antall} byttes med «Antall personer» under Priser. Kan endres i hvert tilbud (feltet «Prisen er basert på»). Er teksten tom, vises ingen linje.'
where nokkel = 'pris_antall_tekst';
