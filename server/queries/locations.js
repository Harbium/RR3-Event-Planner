// All Supabase access for venues (the `location` table). Routes call these; they never build queries themselves.
import { supabase } from '../supabase.js';
import { toVenue } from '../lib/mappers.js';
import { HttpError } from '../lib/http.js';

const COLUMNS =
  'location_id, location_venue_name, location_street_name, location_city, location_postcode, active, event_count, upcoming_event_count';

// Escape characters that mean something in a LIKE pattern so a name is matched literally.
const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// status: 'active' | 'retired' | 'all'. Ordered by name.
export async function listVenues({ status }) {
  let q = supabase.from('venue_summary').select(COLUMNS).order('location_venue_name').order('location_id');
  if (status === 'active') q = q.eq('active', true);
  if (status === 'retired') q = q.eq('active', false);
  const { data, error } = await q;
  if (error) throw error;
  return data.map(toVenue);
}

// One venue, or null if it does not exist.
export async function getVenue(id) {
  const { data, error } = await supabase.from('venue_summary').select(COLUMNS).eq('location_id', id).maybeSingle();
  if (error) throw error;
  return data ? toVenue(data) : null;
}

// Two venues with the same name and postcode are almost certainly a mistake.
async function assertNotDuplicate(name, postcode, exceptId = null) {
  let q = supabase
    .from('location')
    .select('location_id')
    .ilike('location_venue_name', escapeLike(name))
    .eq('location_postcode', postcode);
  if (exceptId) q = q.neq('location_id', exceptId);
  const { data, error } = await q;
  if (error) throw error;
  if (data.length > 0) throw new HttpError(409, 'A venue with that name and postcode already exists');
}

export async function createVenue({ name, street, city, postcode }) {
  await assertNotDuplicate(name, postcode);
  const { data, error } = await supabase
    .from('location')
    .insert({ location_venue_name: name, location_street_name: street, location_city: city, location_postcode: postcode })
    .select('location_id')
    .single();
  if (error) throw error;
  return getVenue(data.location_id);
}

// Change any of name, street, city, postcode, active. Returns the venue, or null if it does not exist.
export async function updateVenue(id, fields) {
  const current = await getVenue(id);
  if (!current) return null;

  if (fields.name !== undefined || fields.postcode !== undefined) {
    await assertNotDuplicate(fields.name ?? current.name, fields.postcode ?? current.postcode, id);
  }
  const changes = {};
  if (fields.name !== undefined) changes.location_venue_name = fields.name;
  if (fields.street !== undefined) changes.location_street_name = fields.street;
  if (fields.city !== undefined) changes.location_city = fields.city;
  if (fields.postcode !== undefined) changes.location_postcode = fields.postcode;
  if (fields.active !== undefined) changes.active = fields.active;

  const { error } = await supabase.from('location').update(changes).eq('location_id', id);
  if (error) throw error;
  return getVenue(id);
}

// Remove a venue. A venue that nothing refers to is deleted; one that has events is retired instead (kept on
// its old events and in the reports, hidden from new choices). Returns { outcome, venue } or null if not found.
export async function removeVenue(id) {
  const current = await getVenue(id);
  if (!current) return null;

  // Try the delete and let the database's foreign key decide: that stays correct even if an event is
  // added at the same moment.
  const { error } = await supabase.from('location').delete().eq('location_id', id);
  if (!error) return { outcome: 'deleted', venue: null };
  if (error.code !== '23503') throw error; // 23503 = still referenced by events

  const { error: retireError } = await supabase.from('location').update({ active: false }).eq('location_id', id);
  if (retireError) throw retireError;
  return { outcome: 'retired', venue: await getVenue(id) };
}
