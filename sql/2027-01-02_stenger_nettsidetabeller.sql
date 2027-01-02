-- 2027-01-02: Stenger tabellene fra den planlagte nettsiden (turer, artikler, reiseledere o.l.)
-- for lesing UTEN innlogging. Innloggede beholder full tilgang som før (egne regler).
-- Gjelder både OK Admin og Caminante Admin (samme SQL, kjøres i begge prosjektene).
-- Nettsiden er ikke i bruk; åpnes igjen den dagen en offentlig nettside trenger det.

-- 1) Se hva som blir endret (kjør gjerne denne først):
select tablename, policyname, cmd, roles::text
from pg_policies
where schemaname = 'public' and 'anon' = any(roles)
order by tablename, policyname;

-- 2) Regler bare for anon slettes. Regler for både anon og innloggede
--    (f.eks. trip_room_types) beholdes, men gjelder bare innloggede.
do $$
declare p record;
begin
  for p in select tablename, policyname, roles from pg_policies
           where schemaname = 'public' and 'anon' = any(roles) loop
    if p.roles = array['anon']::name[] then
      execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    else
      execute format('alter policy %I on public.%I to %s', p.policyname, p.tablename,
        (select string_agg(quote_ident(r), ', ') from unnest(p.roles) r where r <> 'anon'));
    end if;
  end loop;
end $$;

-- 3) Kontroll: skal gi 0
select count(*) from pg_policies where schemaname = 'public' and 'anon' = any(roles);
