-- Personer deles i Reiserådgivere og Eksterne, 29.12.2026 (CAMINANTE-versjonen).
-- Kjøres i Caminante-prosjektet (SQL Editor). Kan trygt kjøres på nytt.
-- trip_leaders.type: 'radgiver' eller 'ekstern'. Jan-Tore (bruker i Admin) og Magne Olsen
-- blir reiserådgivere, alle andre (f.eks. Youssef) eksterne. Kan endres i Personer.

alter table public.trip_leaders
  add column if not exists type text not null default 'ekstern';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'trip_leaders_type_gyldig') then
    alter table public.trip_leaders add constraint trip_leaders_type_gyldig check (type in ('radgiver', 'ekstern'));
  end if;
end $$;
comment on column public.trip_leaders.type is 'radgiver (reiserådgiver) eller ekstern.';

update public.trip_leaders
   set type = 'radgiver'
 where type <> 'radgiver'
   and (profil_id is not null or lower(trim(name)) = 'magne olsen');

select name, type, (profil_id is not null) as er_bruker from public.trip_leaders order by type desc, name;
