// City dataset. Offsets are calculated live with Intl, so daylight saving (DST) is handled.
const CITIES = [
  { name: "Coimbatore", tz: "Asia/Kolkata" },
  { name: "Chennai", tz: "Asia/Kolkata" },
  { name: "Mumbai", tz: "Asia/Kolkata" },
  { name: "Delhi", tz: "Asia/Kolkata" },
  { name: "Bengaluru", tz: "Asia/Kolkata" },
  { name: "Colombo", tz: "Asia/Colombo" },
  { name: "Kathmandu", tz: "Asia/Kathmandu" },
  { name: "Dhaka", tz: "Asia/Dhaka" },
  { name: "Karachi", tz: "Asia/Karachi" },
  { name: "Dubai", tz: "Asia/Dubai" },
  { name: "Riyadh", tz: "Asia/Riyadh" },
  { name: "Singapore", tz: "Asia/Singapore" },
  { name: "Kuala Lumpur", tz: "Asia/Kuala_Lumpur" },
  { name: "Bangkok", tz: "Asia/Bangkok" },
  { name: "Jakarta", tz: "Asia/Jakarta" },
  { name: "Hong Kong", tz: "Asia/Hong_Kong" },
  { name: "Beijing", tz: "Asia/Shanghai" },
  { name: "Tokyo", tz: "Asia/Tokyo" },
  { name: "Seoul", tz: "Asia/Seoul" },
  { name: "Sydney", tz: "Australia/Sydney" },
  { name: "Auckland", tz: "Pacific/Auckland" },
  { name: "Moscow", tz: "Europe/Moscow" },
  { name: "Istanbul", tz: "Europe/Istanbul" },
  { name: "Cairo", tz: "Africa/Cairo" },
  { name: "Nairobi", tz: "Africa/Nairobi" },
  { name: "Johannesburg", tz: "Africa/Johannesburg" },
  { name: "London", tz: "Europe/London" },
  { name: "Paris", tz: "Europe/Paris" },
  { name: "Berlin", tz: "Europe/Berlin" },
  { name: "New York", tz: "America/New_York" },
  { name: "Chicago", tz: "America/Chicago" },
  { name: "Denver", tz: "America/Denver" },
  { name: "Los Angeles", tz: "America/Los_Angeles" },
  { name: "Toronto", tz: "America/Toronto" },
  { name: "Sao Paulo", tz: "America/Sao_Paulo" },
  { name: "Mexico City", tz: "America/Mexico_City" },
  { name: "Honolulu", tz: "Pacific/Honolulu" }
];

// Minutes east of UTC for a time zone at a given moment.
const formatters = {};
function offsetMinutes(tz, now = new Date()) {
  if (!formatters[tz]) {
    formatters[tz] = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
  }
  const p = {};
  formatters[tz].formatToParts(now).forEach(part => { p[part.type] = Number(part.value); });
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return Math.round((asUtc - now.getTime()) / 60000);
}

// Returns a Date whose getUTC...() values are the city's wall-clock time.
function cityTime(offset, now = new Date()) {
  return new Date(now.getTime() + offset * 60000);
}
