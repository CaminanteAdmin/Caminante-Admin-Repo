-- 29.12.2026: «Uten fly (kun landprogram)» på gruppetilbudet.
-- Når den er på, skjules flyfeltene i editoren, og PDF-en får ingen
-- flyside, ingen avreiseflyplass på forsiden og ingen fly-linje i Inkludert.
alter table public.forslag
  add column if not exists uten_fly boolean not null default false;
