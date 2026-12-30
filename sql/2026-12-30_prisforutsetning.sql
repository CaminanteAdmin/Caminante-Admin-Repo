-- 30.12.2026: standardteksten ved siden av prisen heter «Prisforutsetning».
update public.standardtekster
set tittel = 'Prisforutsetning',
    forklaring = 'Står ved siden av prisen i PDF-en. {antall} byttes med «Antall personer» under Priser. Kan endres i hvert tilbud (feltet «Prisforutsetning»). Er teksten tom, vises ingen linje.'
where nokkel = 'pris_antall_tekst';
