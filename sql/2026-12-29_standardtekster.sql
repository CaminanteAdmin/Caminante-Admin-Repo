-- Standardtekster for gruppetilbud, redigerbare i Admin (fanen «Standardtekster»), 29.12.2026.
-- Kjøres én gang i hver database (OK: ok-admin; Caminante: lim inn i SQL Editor).
-- Kan trygt kjøres på nytt: tabellen lages bare hvis den mangler, og radene som
-- finnes fra før, røres ikke.
--
-- Startverdiene hentes fra databasens egne standardverdier (column default) i
-- forslag, så hvert firma beholder sine nåværende tekster. Standardverdiene i
-- forslag blir liggende som reserve.
--
-- Nye gruppetilbud (forslag.html, kalkyle-editor.html) leser tekstene herfra.
-- Eksisterende gruppetilbud endres ikke.

create table if not exists public.standardtekster (
  nokkel      text primary key,          -- kolonnenavnet i forslag
  tittel      text not null,             -- overskrift i Admin
  forklaring  text,                      -- hjelpetekst i Admin
  tekst       text not null default '',  -- «ikke_inkludert»: ett punkt per linje
  sortering   integer not null default 0,
  sist_endret timestamptz not null default now(),
  endret_av   uuid references auth.users(id) on delete set null
);

alter table public.standardtekster enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'standardtekster' and policyname = 'ansatte_full_tilgang_standardtekster') then
    create policy ansatte_full_tilgang_standardtekster on public.standardtekster
      for all to authenticated using (true) with check (true);
  end if;
end $$;

-- Startverdier fra standardverdiene i forslag
do $$
declare
  r record;
  verdi text;
begin
  for r in
    select * from (values
      ('tilbud_forbehold_tekst',   'Forbehold (tilbud)',              'Står i tilbuds-PDF-en.', 10),
      ('forbehold_tekst',          'Forbehold (reiseforslag)',        'Liten tekst nederst i reiseforslaget.', 20),
      ('betalingsbetingelser',     'Betalingsbetingelser',            null, 30),
      ('navneliste_tekst',         'Navneliste og navneendringer',    null, 40),
      ('avbestillingsbetingelser', 'Avbestillingsbetingelser',        'Én periode per linje.', 50),
      ('saerlige_vilkaar',         'Øvrige betingelser',              null, 60),
      ('veien_videre_tekst',       'Veien videre',                    'Avslutningen i reiseforslaget og tilbudet.', 70)
    ) as t(nokkel, tittel, forklaring, sortering)
  loop
    select column_default into verdi from information_schema.columns
     where table_schema = 'public' and table_name = 'forslag' and column_name = r.nokkel;
    if verdi is not null then
      execute 'select ' || verdi into verdi;   -- gjør «'tekst'::text» om til selve teksten
    end if;
    insert into public.standardtekster (nokkel, tittel, forklaring, tekst, sortering)
    values (r.nokkel, r.tittel, r.forklaring, coalesce(verdi, ''), r.sortering)
    on conflict (nokkel) do nothing;
  end loop;
end $$;

-- «Ikke inkludert» lå fast i koden (forslag.html) - samme tre punkter som startverdi.
insert into public.standardtekster (nokkel, tittel, forklaring, tekst, sortering)
values ('ikke_inkludert', 'Ikke inkludert', 'Standardpunktene. Ett punkt per linje.',
        E'Øvrige måltider\nReiseforsikring\nEventuell tips til guide og sjåfør', 80)
on conflict (nokkel) do nothing;
