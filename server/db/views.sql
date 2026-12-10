-- Views + indexes for the RR3 Event Planner.
-- Run once in the Supabase SQL editor (safe to re-run). Each view summarises one event (or one meal or
-- dietary requirement at one event), so the API never has to count tens of thousands of rows itself.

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
