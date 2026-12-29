-- Nytt firmanavn i Caminantes tekster, 29.12.2026.
-- Caminante Travel AS avvikles. «Caminante Travel AS» → «Caminante – Events, Tours & Adventures».
-- Kjøres i Caminante-prosjektet (Supabase › SQL Editor). Kun for Caminante - ikke kjør i OK.
-- Kan trygt kjøres flere ganger.

-- 1) Standardtekstene (fanen Standardtekster)
update public.standardtekster
   set tekst = replace(tekst, 'Caminante Travel AS', 'Caminante – Events, Tours & Adventures'),
       sist_endret = now()
 where tekst like '%Caminante Travel AS%';

-- 2) Reserven i databasen (standardverdiene i forslag)
do $$
declare r record; verdi text;
begin
  for r in select column_name from information_schema.columns
            where table_schema = 'public' and table_name = 'forslag'
              and column_default like '%Caminante Travel AS%'
  loop
    select column_default into verdi from information_schema.columns
     where table_schema = 'public' and table_name = 'forslag' and column_name = r.column_name;
    execute 'select ' || verdi into verdi;
    verdi := replace(verdi, 'Caminante Travel AS', 'Caminante – Events, Tours & Adventures');
    execute format('alter table public.forslag alter column %I set default %L', r.column_name, verdi);
  end loop;
end $$;

-- 3) Kontroll: tekster over grensen (500 tegn for vilkår, 200 forbehold reiseforslag, 250 veien videre)
--    vises med «For lang tekst» i Standardtekster og må kortes ned der.
select nokkel, length(tekst) as tegn
  from public.standardtekster
 order by sortering;
