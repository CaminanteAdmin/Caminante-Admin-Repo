-- 29.12.2026: Reisetype på gruppetilbudet: 'pakkereise' (standard),
-- 'uten_fly' (landprogram) eller 'kun_fly' (gruppebilletter).
-- Erstatter uten_fly, som beholdes og holdes i synk av editoren.
alter table public.forslag
  add column if not exists reisetype text not null default 'pakkereise'
  check (reisetype in ('pakkereise','uten_fly','kun_fly'));
update public.forslag set reisetype = 'uten_fly' where uten_fly and reisetype = 'pakkereise';
