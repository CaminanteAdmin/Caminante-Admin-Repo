-- 29.12.2026: Linjen under prisen i PDF-en («Basert på min. 4 betalende
-- deltakere») blir en standardtekst. {antall} byttes med «Antall personer»
-- under Priser. Tom tekst = ingen linje. Gjelder alle tilbud når PDF-en lages.
insert into public.standardtekster (nokkel, tittel, forklaring, tekst, sortering)
values ('pris_antall_tekst', 'Linjen under prisen',
        'Står under prisen i PDF-en. {antall} byttes med «Antall personer» under Priser. Er teksten tom, vises ingen linje. Gjelder alle tilbud, også eksisterende.',
        'Basert på min. {antall} betalende deltakere', 75)
on conflict (nokkel) do nothing;
