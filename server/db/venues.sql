-- Venues: let a venue be retired instead of deleted.
-- Run once in the Supabase SQL editor (safe to re-run).
--
-- Why "retire": events point at their venue, so a venue that has events cannot simply be deleted without
-- changing the past. A retired venue stays on its old events and in the reports, but the API no longer offers
-- it when creating events.

alter table public.location
  add column if not exists active boolean not null default true;
