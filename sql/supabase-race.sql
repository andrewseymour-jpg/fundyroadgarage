-- =====================================================================
--  Fundy Road Garage: shared race board add-on (run once in Supabase > SQL editor, AFTER supabase-secure.sql)
--
--  The fastest laps at the speedway from every class on this database, for the board in the game's
--  race office. A teacher can take their class off the board on the dashboard (Settings: "Show this
--  class on the shared race board"); classes are on the board unless their teacher turns it off.
--  Only the shop name, the class code and the lap time are shown.
--
--  Safe to run more than once. Until it is run, the game shows lap times saved on that computer.
-- =====================================================================

alter table frg_classes add column if not exists settings text not null default '{}';

create or replace function frg__race_best(p_save text) returns numeric
language plpgsql immutable as $$
declare v text;
begin
  v := (p_save::jsonb) -> 'race' ->> 'best';
  if v ~ '^[0-9]+(\.[0-9]+)?$' then return v::numeric; end if;
  return null;
exception when others then
  return null;
end $$;

create or replace function frg_race_board() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', q.shop_name, 'cls', q.class_code, 'best', q.best) order by q.best), '[]'::jsonb)
  from (
    select s.shop_name, s.class_code, frg__race_best(s.save_json) as best
    from frg_saves s
    left join frg_classes c on c.class_code = s.class_code
    where s.save_json like '%"best"%'
      and frg__race_best(s.save_json) > 10
      and coalesce(case when c.settings ~ '^\s*\{' then (c.settings::jsonb) ->> 'raceBoard' end, 'true') <> 'false'
    order by best
    limit 25
  ) q
$$;

revoke all on function frg_race_board() from public;
grant execute on function frg_race_board() to anon, authenticated;
