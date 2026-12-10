// UK time for events. The database stores exact moments, but people type and read UK clock time,
// which is an hour different in summer. Luxon (a standard date library) handles the clock changes.
import { DateTime } from 'luxon';

const TZ = 'Europe/London';

// '2026-12-10 12:30' or '2026-12-10T12:30' is read as UK time; a value with its own offset ('Z', '+01:00') keeps it.
// Returns an ISO string in UTC. Throws an Error with a plain message if it is not a real date and time.
export function parseUkDateTime(value) {
  const time = DateTime.fromISO(String(value ?? '').trim().replace(' ', 'T'), { zone: TZ });
  if (!time.isValid) throw new Error('not a real date and time');
  return time.toUTC().toISO();
}

// For messages: '2026-11-29T12:30:00Z' -> 'Sun 29 Nov 12:30' (UK time)
export const formatUk = (iso) => DateTime.fromISO(iso, { zone: TZ }).toFormat('ccc d LLL HH:mm');

export const formatUkTime = (iso) => DateTime.fromISO(iso, { zone: TZ }).toFormat('HH:mm');
