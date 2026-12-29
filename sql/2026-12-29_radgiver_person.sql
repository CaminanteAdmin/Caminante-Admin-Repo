-- Alle reiserådgivere ligger i Personer, 29.12.2026 - CAMINANTE-versjonen.
-- Kjøres i Caminante-prosjektet (SQL Editor). Kan trygt kjøres på nytt.
-- (OK har sin egen versjon av denne filen i ok-admin/sql.)
--
-- - forslag.radgiver_person_id: reiserådgiveren på gruppetilbudet (en person i Personer).
-- - trip_leaders.profil_id: kobler en person til en bruker som logger inn i Admin.
-- - Brukere får en person i Personer - UNNTATT Vidar, som ikke skal være rådgiver hos Caminante.
-- - Ny rådgiver: Magne Olsen (telefon og e-post legges inn i Personer).
-- - Eksisterende gruppetilbud får rådgiver der ansvarlig er en koblet bruker.

alter table public.forslag
  add column if not exists radgiver_person_id uuid references public.trip_leaders(id) on delete set null;
comment on column public.forslag.radgiver_person_id is
  'Reiserådgiver (person i Personer / trip_leaders).';

alter table public.trip_leaders
  add column if not exists profil_id uuid references auth.users(id) on delete set null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'trip_leaders_profil_id_unik') then
    alter table public.trip_leaders add constraint trip_leaders_profil_id_unik unique (profil_id);
  end if;
end $$;
comment on column public.trip_leaders.profil_id is
  'Brukeren i Admin som denne personen er. Tom for eksterne personer.';

-- 1) Koble eksisterende personer med samme navn som en bruker (ikke Vidar)
update public.trip_leaders t
   set profil_id = p.id,
       phone = coalesce(t.phone, p.telefon),
       email = coalesce(t.email, p.kontakt_epost),
       updated_at = now()
  from public.profiles p
 where t.profil_id is null
   and coalesce(p.pdf_navn, p.navn, '') not ilike 'vidar%'
   and lower(trim(t.name)) = lower(trim(coalesce(p.pdf_navn, p.navn)))
   and not exists (select 1 from public.trip_leaders x where x.profil_id = p.id);

-- 2) Lag en person for brukere som fortsatt mangler en (ikke Vidar)
insert into public.trip_leaders (name, phone, email, profil_id)
select coalesce(p.pdf_navn, p.navn, 'Uten navn'), p.telefon, p.kontakt_epost, p.id
  from public.profiles p
 where coalesce(p.pdf_navn, p.navn, '') not ilike 'vidar%'
   and not exists (select 1 from public.trip_leaders t where t.profil_id = p.id);

-- 3) Ny rådgiver
insert into public.trip_leaders (name)
select 'Magne Olsen'
 where not exists (select 1 from public.trip_leaders where lower(trim(name)) = 'magne olsen');

-- 4) Eksisterende gruppetilbud: rådgiver = personen som er koblet til ansvarlig
update public.forslag f
   set radgiver_person_id = t.id
  from public.trip_leaders t
 where f.radgiver_person_id is null
   and f.ansvarlig is not null
   and t.profil_id = f.ansvarlig;

-- Kontroll
select t.name, t.phone, t.email, (t.profil_id is not null) as er_bruker
  from public.trip_leaders t order by t.name;
