-- 2027-01-02: Verktøy (Standardtekster) bare for dem i verktoy_tilgang.
-- Kjøres i SQL Editor i Supabase-prosjektet til Caminante Admin FØR koden pushes
-- (uten funksjonen verktoy_har_tilgang blir menypunktet og siden skjult for alle).
-- Alle innloggede kan fortsatt LESE standardtekstene (nye gruppetilbud henter dem),
-- men bare dem i verktoy_tilgang kan endre dem.

create table if not exists public.verktoy_tilgang (
  bruker_id uuid primary key references auth.users(id) on delete cascade,
  lagt_til timestamptz not null default now()
);
alter table public.verktoy_tilgang enable row level security;
-- Ingen regler: listen leses bare av funksjonen under.

create or replace function public.verktoy_har_tilgang()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.verktoy_tilgang where bruker_id = auth.uid());
$$;
revoke execute on function public.verktoy_har_tilgang() from public, anon;
grant execute on function public.verktoy_har_tilgang() to authenticated;

insert into public.verktoy_tilgang (bruker_id)
select id from auth.users   -- Caminante: alle brukerne som finnes nå (Jan Tore)
on conflict do nothing;

-- Standardtekster: les for alle innloggede, endre bare med verktøytilgang.
drop policy if exists ansatte_full_tilgang_standardtekster on public.standardtekster;
drop policy if exists standardtekster_les on public.standardtekster;
drop policy if exists standardtekster_endre on public.standardtekster;
create policy standardtekster_les on public.standardtekster
  for select to authenticated using (true);
create policy standardtekster_endre on public.standardtekster
  for all to authenticated using (public.verktoy_har_tilgang()) with check (public.verktoy_har_tilgang());

-- Kontroll: brukerne med tilgang
select u.email from public.verktoy_tilgang t join auth.users u on u.id = t.bruker_id;
