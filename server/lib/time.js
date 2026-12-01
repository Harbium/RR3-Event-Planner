// UK time for events. The database stores exact moments, but people type and read UK clock time, which is
// an hour different in summer. Intl does the hard part, so no date library is needed.

const TZ = 'Europe/London';
const clockParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

// How many minutes London is ahead of UTC at a given moment: 0 in winter, 60 in summer.
function londonOffsetMinutes(utcMs) {
  const p = Object.fromEntries(clockParts.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const clockAsUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((clockAsUtc - utcMs) / 60000);
}

// UK clock time -> the exact moment (ms since 1970), or null if that time never happens
// (the hour the clocks go forward). A time that happens twice (clocks go back) gets the first one.
export function londonToUtcMs(y, mo, d, h, mi, s = 0) {
  const clockAsUtc = Date.UTC(y, mo - 1, d, h, mi, s);
  const ifSummer = clockAsUtc - 60 * 60000; // the moment it would be if London were an hour ahead
  const ifWinter = clockAsUtc;              // ...or level with UTC
  if (londonOffsetMinutes(ifSummer) === 60) return ifSummer;
  if (londonOffsetMinutes(ifWinter) === 0) return ifWinter;
  return null;
}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

// Takes '2026-12-10 12:30' or '2026-12-10T12:30' (UK time), or the same with an offset ('+01:00', 'Z').
// Returns an ISO string in UTC. Throws an Error with a plain message if it is not a real time.
export function parseUkDateTime(value) {
  const m = PATTERN.exec(String(value ?? '').trim());
  if (!m) throw new Error('not a date and time');
  const [year, month, day, hour, minute] = m.slice(1, 6).map(Number);
  const second = Number(m[6] ?? 0);
  const zone = m[7];

  // Date.UTC quietly turns 31 Feb into 3 March, so check the date survived
  const asUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const sameDate = asUtc.getUTCFullYear() === year && asUtc.getUTCMonth() === month - 1 && asUtc.getUTCDate() === day;
  if (!sameDate || hour > 23 || minute > 59 || second > 59) throw new Error('not a real date and time');

  if (zone) {
    // they gave their own offset, so just apply it ('Z' has no digits, which comes out as 0)
    const digits = zone.replace(/\D/g, '');
    const offsetMinutes = Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4));
    const direction = zone[0] === '-' ? -1 : 1;
    return new Date(asUtc.getTime() - direction * offsetMinutes * 60000).toISOString();
  }

  const ms = londonToUtcMs(year, month, day, hour, minute, second);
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
