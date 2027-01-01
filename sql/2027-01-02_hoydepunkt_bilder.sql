-- 2.1.2027: bilder fra steder utenfor selve reisemålet (for eksempel Braga og
-- Guimarães under Porto) lastes opp på høydepunktet. De brukes bare når
-- høydepunktet er valgt i tilbudet, og aldri som forside- eller avslutningsbilde.
-- Slettes høydepunktet, slettes bildene også, så de aldri havner i reisemålets
-- egen bank.
alter table public.reisemaal_bilder
  add column if not exists hoydepunkt_id uuid references public.reisemaal_hoydepunkter(id) on delete cascade;
create index if not exists reisemaal_bilder_hoydepunkt_idx on public.reisemaal_bilder (hoydepunkt_id);
