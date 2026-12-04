-- =====================================================================
--  Fundy Road Garage: teacher dashboard add-on (run once in Supabase > SQL editor, AFTER supabase-secure.sql)
--
--  Adds the class settings the teacher sets on the dashboard (teacher.html):
--  * the grading target level and the recent-attempt weighting
--  * the unit focus (which kinds of work orders fill the shop)
--  * which training blocks are practice
--  The game reads them when a student signs in. It also includes the class days off from
--  supabase-daily.sql, so you can run this one on its own.
--
--  Safe to run more than once. Until it is run, settings saved on the dashboard stay on that computer.
-- =====================================================================

alter table frg_classes add column if not exists off_days text not null default '';
alter table frg_classes add column if not exists settings text not null default '{}';

-- the server time (ms since 1970), the class's days off and its settings, for the game at sign-in.
-- Public, like the leaderboard: nothing in it is private.
create or replace function frg_class_info(p_class text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'now', floor(extract(epoch from clock_timestamp()) * 1000),
    'off', coalesce((select off_days from frg_classes where class_code = upper(btrim(coalesce(p_class, '')))), ''),
    'settings', coalesce((select settings from frg_classes where class_code = upper(btrim(coalesce(p_class, '')))), '{}'))
$$;

-- the teacher saves the days off: a comma-separated list of YYYY-MM-DD dates
create or replace function frg_class_set_off(p_class text, p_teacher_hash text, p_off text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text := upper(btrim(coalesce(p_class, ''))); k text := 'teacher:' || c; h text; wait int; clean text;
begin
  wait := frg__locked(k);
  if wait > 0 then return jsonb_build_object('status', 'locked', 'retry_after', wait); end if;
  select teacher_hash into h from frg_classes where class_code = c;
  if not found or h is distinct from p_teacher_hash then
    perform frg__fail(k);
    return jsonb_build_object('status', 'wrong');
  end if;
  select coalesce(string_agg(d, ',' order by d), '') into clean from (
    select distinct btrim(x) as d from unnest(string_to_array(coalesce(p_off, ''), ',')) as x
    where btrim(x) ~ '^\d{4}-\d{2}-\d{2}$' limit 400) q;
  update frg_classes set off_days = clean where class_code = c;
  return jsonb_build_object('status', 'ok', 'off', clean);
end $$;

-- the teacher saves the class settings: a small JSON object
create or replace function frg_class_set_settings(p_class text, p_teacher_hash text, p_settings text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text := upper(btrim(coalesce(p_class, ''))); k text := 'teacher:' || c; h text; wait int; j jsonb;
begin
  wait := frg__locked(k);
  if wait > 0 then return jsonb_build_object('status', 'locked', 'retry_after', wait); end if;
  select teacher_hash into h from frg_classes where class_code = c;
  if not found or h is distinct from p_teacher_hash then
    perform frg__fail(k);
    return jsonb_build_object('status', 'wrong');
  end if;
  if length(coalesce(p_settings, '')) > 4000 then return jsonb_build_object('status', 'too_large'); end if;
  begin
    j := coalesce(p_settings, '{}')::jsonb;
  exception when others then
    return jsonb_build_object('status', 'bad_request');
  end;
  if jsonb_typeof(j) <> 'object' then return jsonb_build_object('status', 'bad_request'); end if;
  update frg_classes set settings = j::text where class_code = c;
  return jsonb_build_object('status', 'ok');
end $$;

revoke all on function frg_class_info(text), frg_class_set_off(text, text, text), frg_class_set_settings(text, text, text) from public;
grant execute on function frg_class_info(text), frg_class_set_off(text, text, text), frg_class_set_settings(text, text, text) to anon, authenticated;
