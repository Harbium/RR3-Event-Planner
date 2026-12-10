// All Supabase access for venues (the `location` table). Routes call these; they never build queries themselves.
import { supabase } from '../supabase.js';
import { toVenue } from '../lib/mappers.js';

const COLUMNS =
  'location_id, location_venue_name, location_street_name, location_city, location_postcode, active, event_count, upcoming_event_count';

// status: 'active' | 'retired' | 'all'. Ordered by name.
export async function listVenues({ status }) {
  let q = supabase.from('venue_summary').select(COLUMNS).order('location_venue_name').order('location_id');
  if (status === 'active') q = q.eq('active', true);
  if (status === 'retired') q = q.eq('active', false);
  const { data, error } = await q;
  if (error) throw error;
  return data.map(toVenue);
}
