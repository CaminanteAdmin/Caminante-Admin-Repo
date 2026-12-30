-- 30.12.2026: hvert høydepunkt i et reisemål kan ha ett ferdig valgt bilde
-- fra reisemålets bildebank. Det legges inn automatisk når høydepunktet
-- velges i et gruppetilbud, og rådgiveren kan bytte det der.
-- Kjøres i begge databasene (OK og Caminante).
alter table public.reisemaal_hoydepunkter
  add column if not exists standard_bilde_id uuid references public.reisemaal_bilder(id) on delete set null;
