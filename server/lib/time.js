// UK time handling for events. The database stores real moments in time; people type (and read) UK wall-clock time,
// which is an hour different in summer. These helpers convert between the two without any extra library.

const TZ = 'Europe/London';
const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

// How far London is ahead of UTC at a given moment, in minutes (0 in winter, 60 in summer).
function londonOffsetMinutes(utcMs) {
  const p = Object.fromEntries(parts.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - utcMs) / 60000);
}

// A London wall-clock time -> the real moment (ms since 1970), or null if that time does not exist
// (the hour the clocks skip forward). On the hour that happens twice, the earlier moment is used.
export function londonToUtcMs(y, mo, d, h, mi, s = 0) {
  const asIfUtc = Date.UTC(y, mo - 1, d, h, mi, s);
  const valid = [60, 0]
    .map((offset) => asIfUtc - offset * 60000)
    .filter((ms) => londonOffsetMinutes(ms) * 60000 === asIfUtc - ms);
  return valid.length === 0 ? null : Math.min(...valid);
}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

// Accepts '2026-12-10 12:30' or '2026-12-10T12:30' (UK time) and the same with an offset ('...+01:00' or 'Z').
// Returns an ISO string in UTC, or throws Error with a plain message.
export function parseUkDateTime(value) {
  const m = PATTERN.exec(String(value ?? '').trim());
  if (!m) throw new Error('not a date and time');
  const [y, mo, d, h, mi, s = '0', zone] = [m[1], m[2], m[3], m[4], m[5], m[6], m[7]];
  const [Y, MO, D, H, MI, S] = [+y, +mo, +d, +h, +mi, +s];
  const check = new Date(Date.UTC(Y, MO - 1, D, H, MI, S));
  if (check.getUTCFullYear() !== Y || check.getUTCMonth() !== MO - 1 || check.getUTCDate() !== D || H > 23 || MI > 59 || S > 59) {
    throw new Error('not a real date and time');
  }
  if (zone) {
    const sign = zone.toUpperCase() === 'Z' ? 0 : zone[0] === '-' ? -1 : 1;
    const digits = zone.replace(/\D/g, '');
    const offsetMin = sign * (+digits.slice(0, 2) * 60 + +digits.slice(2, 4));
    return new Date(Date.UTC(Y, MO - 1, D, H, MI, S) - offsetMin * 60000).toISOString();
  }
  const ms = londonToUtcMs(Y, MO, D, H, MI, S);
  if (ms === null) throw new Error('that time does not exist in the UK because the clocks go forward then');
  return new Date(ms).toISOString();
}

// For messages: '2026-11-29T12:30:00Z' -> 'Sun 29 Nov, 12:30' (UK time)
export function formatUk(iso) {
  return new Date(iso)
    .toLocaleString('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    .replace(',', '');
}

export const formatUkTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
