-- Venues: let a venue be retired instead of deleted, and a summary view for the venues screen.
-- Run once in the Supabase SQL editor (safe to re-run).
--
-- Why "retire": events point at their venue, so a venue that has events cannot simply be deleted without
-- changing the past. A retired venue stays on its old events and in the reports, but the API no longer offers
-- it when creating events.

alter table public.location
  add column if not exists active boolean not null default true;

-- One row per venue with how many events it has (used by the venues screen and to explain removal).
create or replace view public.venue_summary with (security_invoker = true) as
select l.location_id,
       l.location_venue_name,
       l.location_street_name,
       l.location_city,
       l.location_postcode,
       l.active,
       coalesce(e.total, 0)    as event_count,
       coalesce(e.upcoming, 0) as upcoming_event_count
from public.location l
left join (select location_id,
                  count(*) as total,
                  count(*) filter (where event_end_datetime >= now()) as upcoming
           from public.events
           group by location_id) e using (location_id);

-- Same rule as the other views: only the API (secret key) may read it.
revoke all on public.venue_summary from anon, authenticated;
