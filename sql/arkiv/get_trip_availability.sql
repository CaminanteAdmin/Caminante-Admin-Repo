-- ARKIV (2.1.2027): funksjonen ble slettet fra databasene i OK Admin og Caminante Admin
-- fordi påmeldingsturer ikke er i bruk nå. Den ga ledige plasser per tur til
-- tursidene/påmeldingen (Caminante-Web, som aldri ble lansert). Kjøres på nytt
-- den dagen påmeldingsturer bygges, og krever tabellene trips, bookings og booking_travelers.
-- Definisjonen er hentet fra OK-databasen med pg_get_functiondef.

CREATE OR REPLACE FUNCTION public.get_trip_availability(p_trip_id uuid)
 RETURNS TABLE(booked_count integer, spots_left integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with booked as (
    select count(bt.id)::integer as n
    from public.bookings b
    join public.booking_travelers bt on bt.booking_id = b.id
    where b.trip_id = p_trip_id
      and b.status not in ('kansellert', 'venteliste')
  )
  select
    booked.n as booked_count,
    case when t.capacity is null then null else t.capacity - booked.n end as spots_left
  from public.trips t, booked
  where t.id = p_trip_id;
$function$;

-- Den offentlige tursiden kalte den uten innlogging. Vurder på nytt hvem som skal få kjøre den:
-- grant execute on function public.get_trip_availability(uuid) to anon, authenticated;
