// Moon maths (no internet needed). Everything here is computed on the phone.
// Based on the well known SunCalc formulas, simplified.

const RAD = Math.PI / 180;
const DAY_MS = 86400000;
const SYNODIC_MONTH = 29.530588853; // days from one new moon to the next
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // a real new moon, used as the starting point

// Where is the moon in the cycle? 0 = new moon, 0.5 = full moon, back to 1 = new moon
function moonCycle(ms) {
  const days = (ms - KNOWN_NEW_MOON) / DAY_MS;
  return (((days / SYNODIC_MONTH) % 1) + 1) % 1;
}

// How much of the moon is lit, from 0 to 1
function moonLit(cycle) {
  return (1 - Math.cos(2 * Math.PI * cycle)) / 2;
}

function moonPhaseName(cycle) {
  if (cycle < 0.03 || cycle >= 0.97) return "New moon";
  if (cycle < 0.22) return "Waxing crescent";
  if (cycle < 0.28) return "First quarter";
  if (cycle < 0.47) return "Waxing gibbous";
  if (cycle < 0.53) return "Full moon";
  if (cycle < 0.72) return "Waning gibbous";
  if (cycle < 0.78) return "Last quarter";
  return "Waning crescent";
}

// Height of the moon above the horizon (in degrees) at a time and place
function moonAltitude(ms, lat, lon) {
  const d = ms / DAY_MS - 10957.5; // days since the year 2000
  const L = RAD * (218.316 + 13.176396 * d); // average longitude
  const M = RAD * (134.963 + 13.064993 * d); // average anomaly
  const F = RAD * (93.272 + 13.22935 * d); // distance from node
  const lng = L + RAD * 6.289 * Math.sin(M);
  const lat2 = RAD * 5.128 * Math.sin(F);
  const tilt = RAD * 23.4397;
  const ra = Math.atan2(Math.sin(lng) * Math.cos(tilt) - Math.tan(lat2) * Math.sin(tilt), Math.cos(lng));
  const dec = Math.asin(Math.sin(lat2) * Math.cos(tilt) + Math.cos(lat2) * Math.sin(tilt) * Math.sin(lng));
  const hourAngle = RAD * (280.16 + 360.9856235 * d) + RAD * lon - ra;
  const phi = RAD * lat;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle));
  return alt / RAD;
}

// Moonrise and moonset during one local day.
// dayStartMs = the moment (UTC ms) when that day starts in the city's timezone.
// We check the moon's height every 10 minutes and look for the moment it crosses the horizon.
function moonRiseSet(dayStartMs, lat, lon) {
  const HORIZON = 0.133; // degrees, includes the moon's size and air bending the light
  let rise = null;
  let set = null;
  let prev = moonAltitude(dayStartMs, lat, lon) - HORIZON;
  for (let m = 10; m <= 24 * 60; m += 10) {
    const t = dayStartMs + m * 60000;
    const now = moonAltitude(t, lat, lon) - HORIZON;
    if (prev < 0 && now >= 0 && rise === null) rise = t - (now / (now - prev)) * 600000;
    if (prev >= 0 && now < 0 && set === null) set = t - (now / (now - prev)) * 600000;
    prev = now;
  }
  return { rise: rise, set: set };
}
