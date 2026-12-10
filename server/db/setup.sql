-- Everything the RR3 Event Planner adds to the database, on top of the tables themselves.
-- Run once in the Supabase SQL editor after the tables exist. It is safe to run again: every step checks
-- whether its change is already there.
--
--   1. Venues can be retired           (a column on location)
--   2. Check-in and walk-ins           (two columns on event_attendees, and the walk-in function)
--   3. Views and indexes               (the summaries of each event that the API reads)
--   4. Security                        (row level security on every table; only the API's secret key gets in)
--
-- After adding a new table, run it again so row level security covers that table too.

-- 1. Venues -----------------------------------------------------------------------------------------------

--
-- Why "retire": events point at their venue, so a venue that has events cannot simply be deleted without
-- changing the past. A retired venue stays on its old events and in the reports, but the API no longer offers
-- it when creating events.

alter table public.location
  add column if not exists active boolean not null default true;

-- 2. Check-in and walk-ins --------------------------------------------------------------------------------

-- Two new columns on the registration table.
--    walk_in       true for people who were added on the day (not registered beforehand)
--    checked_in_at when they were ticked off as arrived (null = not arrived; also null for historic rows)
alter table public.event_attendees
  add column if not exists walk_in boolean not null default false,
  add column if not exists checked_in_at timestamptz;

-- Add a walk-in in one atomic step: (optionally) create the person, register them, mark them arrived.
--    Doing it in the database means two people adding walk-ins at the same moment cannot both take the
--    last portion of a meal: the menu row is locked while we count what is left.
--
--    Either p_attendee_id (someone already in the system) or p_name (a new person) is required.
--    p_requirement_ids are the new person's dietary requirements (ignored for an existing person, whose
--    saved requirements are used). p_meal_id is optional; if given it must be on the event's menu,
--    suit the person's requirements, and still have portions left.
--    Walk-ins are allowed past capacity; the result says so (overCapacity) so the screen can warn.
--    Errors are short codes the API turns into plain-language messages.
create or replace function public.register_walk_in(
  p_event_id        bigint,
  p_name            text    default null,
  p_attendee_id     bigint  default null,
  p_meal_id         bigint  default null,
  p_requirement_ids bigint[] default '{}'
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_attendee   bigint := p_attendee_id;
  v_reqs       bigint[];
  v_capacity   bigint;
  v_stock      bigint;
  v_taken      bigint;
  v_registered bigint;
begin
  select capacity into v_capacity from events where event_id = p_event_id;
  if not found then raise exception 'EVENT_NOT_FOUND' using errcode = 'P0001'; end if;

  if v_attendee is null then
    if p_name is null or btrim(p_name) = '' then raise exception 'NAME_REQUIRED' using errcode = 'P0001'; end if;
    v_reqs := coalesce(p_requirement_ids, '{}');
    if exists (select 1 from unnest(v_reqs) r
               where not exists (select 1 from dietary_requirements d where d.requirement_id = r)) then
      raise exception 'BAD_REQUIREMENT' using errcode = 'P0001';
    end if;
  else
    perform 1 from attendees where attendee_id = v_attendee;
    if not found then raise exception 'ATTENDEE_NOT_FOUND' using errcode = 'P0001'; end if;
    if exists (select 1 from event_attendees where event_id = p_event_id and attendee_id = v_attendee) then
      raise exception 'ALREADY_REGISTERED' using errcode = 'P0001';
    end if;
    select coalesce(array_agg(requirement_id), '{}') into v_reqs
    from attendee_requirements where attendee_id = v_attendee;
  end if;

  if p_meal_id is not null then
    -- lock this menu row so concurrent walk-ins are counted one after another
    select meal_stock into v_stock from event_meals
      where event_id = p_event_id and meal_id = p_meal_id for update;
    if not found then raise exception 'MEAL_NOT_ON_MENU' using errcode = 'P0001'; end if;

    if exists (select 1 from unnest(v_reqs) r
               where not exists (select 1 from meal_requirements mr
                                 where mr.meal_id = p_meal_id and mr.requirement_id = r)) then
      raise exception 'MEAL_UNSUITABLE' using errcode = 'P0001';
    end if;

    select count(*) into v_taken from event_attendees where event_id = p_event_id and meal_id = p_meal_id;
    if v_taken >= v_stock then raise exception 'MEAL_SOLD_OUT' using errcode = 'P0001'; end if;
  end if;

  if v_attendee is null then
    insert into attendees (attendee_name) values (btrim(p_name)) returning attendee_id into v_attendee;
    insert into attendee_requirements (attendee_id, requirement_id)
      select v_attendee, r from (select distinct unnest(v_reqs) as r) x;
  end if;

  insert into event_attendees (event_id, attendee_id, meal_id, attended, registered_at, walk_in, checked_in_at)
  values (p_event_id, v_attendee, p_meal_id, true, now(), true, now());

  select count(*) into v_registered from event_attendees where event_id = p_event_id;

  return jsonb_build_object(
    'attendeeId', v_attendee,
    'registered', v_registered,
    'capacity', v_capacity,
    'overCapacity', v_registered > v_capacity
  );
end;
$$;

-- Only the API (secret key) may call it, never the browser's public key.
revoke all on function public.register_walk_in(bigint, text, bigint, bigint, bigint[]) from public, anon, authenticated;
grant execute on function public.register_walk_in(bigint, text, bigint, bigint, bigint[]) to service_role;

-- 3. Views and indexes ------------------------------------------------------------------------------------

-- Indexes for the common lookups (the primary keys already cover event_id lookups).
create index if not exists events_start_idx on public.events (event_start_datetime);
create index if not exists events_location_idx on public.events (location_id);
create index if not exists event_attendees_attendee_idx on public.event_attendees (attendee_id);
create index if not exists event_volunteers_volunteer_idx on public.event_volunteers (volunteer_id);

-- One row per event, with location and live counts. Used by GET /api/events.
create or replace view public.event_summary with (security_invoker = true) as
select e.event_id, e.name, e.location_id,
       l.location_venue_name, l.location_city, l.location_postcode,
       e.event_start_datetime, e.event_end_datetime,
       e.capacity, e.predicted_attendance, e.volunteers_needed,
       coalesce(r.registered, 0) as registered,
       coalesce(r.attended, 0)   as attended,
       coalesce(v.booked, 0)     as volunteers_booked
from public.events e
join public.location l using (location_id)
left join (select event_id, count(*) as registered,
                  count(*) filter (where attended) as attended
           from public.event_attendees group by event_id) r using (event_id)
left join (select event_id, count(*) as booked
           from public.event_volunteers group by event_id) v using (event_id);

-- Meals per event: stock prepared vs chosen vs eaten (waste / demand analysis).
create or replace view public.event_meal_summary with (security_invoker = true) as
select em.event_id, em.meal_id, m.meal_name, em.meal_stock,
       count(ea.attendee_id) as chosen,
       count(*) filter (where ea.attended) as eaten
from public.event_meals em
join public.meals m using (meal_id)
left join public.event_attendees ea
       on ea.event_id = em.event_id and ea.meal_id = em.meal_id
group by em.event_id, em.meal_id, m.meal_name, em.meal_stock;

-- Dietary demand per event (how many registered / attended people have each requirement).
create or replace view public.event_dietary_demand with (security_invoker = true) as
select ea.event_id, ar.requirement_id, dr.requirement_name,
       count(*) as registered,
       count(*) filter (where ea.attended) as attended
from public.event_attendees ea
join public.attendee_requirements ar using (attendee_id)
join public.dietary_requirements dr using (requirement_id)
group by ea.event_id, ar.requirement_id, dr.requirement_name;

-- 4. Security ---------------------------------------------------------------------------------------------

-- Lock the database down so ONLY the API server (secret key) can touch it.
--
-- Why: tables created in the dashboard are readable AND writable by anyone who has your project
-- URL and the public (anon) key, because Row Level Security (RLS) is off. This project never
-- uses the browser-side Supabase client, so we can switch RLS on for everything and add no
-- policies. The server's secret key bypasses RLS, so the API keeps working; anon/authenticated
-- get nothing.
--
-- If the browser ever needs to query Supabase directly, policies have to be written first.

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- The reporting views are security_invoker (they respect RLS), but take the grants away too.
revoke all on public.event_summary, public.event_meal_summary, public.event_dietary_demand
  from anon, authenticated;
