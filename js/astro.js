// Astrology + numerology calculations (no external services).
// Sun: Meeus low-precision (~0.01°). Moon: Meeus ch.47 main terms (~0.3°). Ascendant: exact formula.

export const SIGNS = [
  { he: 'טלה', el: 'fire', q: 'יוזם', royal: 'w14', glyph: '♈' },
  { he: 'שור', el: 'earth', q: 'קבוע', royal: 'p13', glyph: '♉' },
  { he: 'תאומים', el: 'air', q: 'משתנה', royal: 's11', glyph: '♊' },
  { he: 'סרטן', el: 'water', q: 'יוזם', royal: 'c14', glyph: '♋' },
  { he: 'אריה', el: 'fire', q: 'קבוע', royal: 'w13', glyph: '♌' },
  { he: 'בתולה', el: 'earth', q: 'משתנה', royal: 'p11', glyph: '♍' },
  { he: 'מאזניים', el: 'air', q: 'יוזם', royal: 's14', glyph: '♎' },
  { he: 'עקרב', el: 'water', q: 'קבוע', royal: 'c13', glyph: '♏' },
  { he: 'קשת', el: 'fire', q: 'משתנה', royal: 'w11', glyph: '♐' },
  { he: 'גדי', el: 'earth', q: 'יוזם', royal: 'p14', glyph: '♑' },
  { he: 'דלי', el: 'air', q: 'קבוע', royal: 's13', glyph: '♒' },
  { he: 'דגים', el: 'water', q: 'משתנה', royal: 'c11', glyph: '♓' },
];
export const EL_HE = { fire: 'אש', water: 'מים', air: 'אוויר', earth: 'אדמה', spirit: 'רוח' };

export const CITIES = [
  ['ירושלים', 31.778, 35.235, 'Asia/Jerusalem'], ['תל אביב', 32.085, 34.782, 'Asia/Jerusalem'], ['חיפה', 32.794, 34.989, 'Asia/Jerusalem'],
  ['באר שבע', 31.252, 34.791, 'Asia/Jerusalem'], ['חדרה', 32.434, 34.919, 'Asia/Jerusalem'], ['פרדס חנה-כרכור', 32.473, 34.97, 'Asia/Jerusalem'],
  ['נתניה', 32.321, 34.853, 'Asia/Jerusalem'], ['ראשון לציון', 31.973, 34.792, 'Asia/Jerusalem'], ['פתח תקווה', 32.084, 34.887, 'Asia/Jerusalem'],
  ['אשדוד', 31.804, 34.655, 'Asia/Jerusalem'], ['טבריה', 32.794, 35.531, 'Asia/Jerusalem'], ['צפת', 32.965, 35.496, 'Asia/Jerusalem'],
  ['אילת', 29.558, 34.952, 'Asia/Jerusalem'], ['נצרת', 32.699, 35.304, 'Asia/Jerusalem'], ['כפר סבא', 32.178, 34.907, 'Asia/Jerusalem'],
  ['טירת כרמל', 32.761, 34.972, 'Asia/Jerusalem'], ['מוסקבה', 55.756, 37.617, 'Europe/Moscow'], ['ניו יורק', 40.713, -74.006, 'America/New_York'],
  ['לונדון', 51.507, -0.128, 'Europe/London'], ['פריז', 48.857, 2.352, 'Europe/Paris'], ['בואנוס איירס', -34.604, -58.382, 'America/Argentina/Buenos_Aires'],
];

const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, norm = a => ((a % 360) + 360) % 360;

// offset (minutes) of an IANA zone at a given UTC instant
function tzOffsetMin(date, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return (asUTC - date.getTime()) / 60000;
}
export function localToUTC(y, m, d, hh, mm, tz) {
  let guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  for (let i = 0; i < 3; i++) guess = new Date(Date.UTC(y, m - 1, d, hh, mm) - tzOffsetMin(guess, tz) * 60000);
  return guess;
}
const jd = date => date.getTime() / 86400000 + 2440587.5;

export function sunLongitude(date) {
  const T = (jd(date) - 2451545) / 36525;
  const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = rad(norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T));
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const om = rad(125.04 - 1934.136 * T);
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(om));
}
export function moonLongitude(date) {
  const T = (jd(date) - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T, D = rad(297.8501921 + 445267.1114034 * T),
    M = rad(357.5291092 + 35999.0502909 * T), Mp = rad(134.9633964 + 477198.8675055 * T), F = rad(93.272095 + 483202.0175233 * T);
  const terms = [[6288774, 0, 0, 1, 0], [1274027, 2, 0, -1, 0], [658314, 2, 0, 0, 0], [213618, 0, 0, 2, 0], [-185116, 0, 1, 0, 0], [-114332, 0, 0, 0, 2],
    [58793, 2, 0, -2, 0], [57066, 2, -1, -1, 0], [53322, 2, 0, 1, 0], [45758, 2, -1, 0, 0], [-40923, 0, 1, -1, 0], [-34720, 1, 0, 0, 0], [-30383, 0, 1, 1, 0],
    [15327, 2, 0, 0, -2], [-12528, 0, 0, 1, 2], [10980, 0, 0, 1, -2], [10675, 4, 0, -1, 0], [10034, 0, 0, 3, 0], [8548, 4, 0, -2, 0], [-7888, 2, 1, -1, 0]];
  let s = 0; for (const [c, d, m, mp, f] of terms) s += c * Math.sin(d * D + m * M + mp * Mp + f * F);
  return norm(Lp + s / 1e6);
}
export function ascendant(date, lat, lon) {
  const J = jd(date), T = (J - 2451545) / 36525;
  const gmst = norm(280.46061837 + 360.98564736629 * (J - 2451545) + 0.000387933 * T * T);
  const ramc = norm(gmst + lon), eps = 23.4392911 - 0.0130042 * T;
  return norm(deg(Math.atan2(Math.cos(rad(ramc)), -(Math.sin(rad(ramc)) * Math.cos(rad(eps)) + Math.tan(rad(lat)) * Math.sin(rad(eps))))));
}
export const signOf = lon => SIGNS[Math.floor(norm(lon) / 30)];
export const degIn = lon => Math.floor(norm(lon) % 30);

// ---------- numerology (course: מספר הגורל = sum of birth date) ----------
const digitsSum = n => String(n).split('').reduce((a, b) => a + (+b || 0), 0);
export function reduce(n, keepMaster = true) {
  while (n > 9) { if (keepMaster && (n === 11 || n === 22)) return n; n = digitsSum(n); }
  return n;
}
export const lifePath = (y, m, d) => reduce(digitsSum(`${y}${m}${d}`));
export function personalYear(m, d, year = new Date().getFullYear()) { return reduce(digitsSum(`${m}${d}${year}`), false); }
export function birthCard(y, m, d) { // tarot birth card: sum date as numbers, reduce to <=21 (22 -> 0)
  let n = y + m + d; while (n > 22) n = digitsSum(n); return n === 22 ? 0 : n;
}
const GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
export function gematria(name) { return [...(name || '')].reduce((a, c) => a + (GEM[c] || 0), 0); }
export const nameNumber = name => reduce(gematria(name), false);

export function profile({ name, date, time, city, lat, lon, tz }) {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  const out = { name, y, m, d, lifePath: lifePath(y, m, d), personalYear: personalYear(m, d), birthCard: birthCard(y, m, d) };
  if (name) { out.gematria = gematria(name); out.nameNumber = nameNumber(name); }
  const c = CITIES.find(c => c[0] === city);
  const LAT = c ? c[1] : lat, LON = c ? c[2] : lon, TZ = c ? c[3] : (tz || 'Asia/Jerusalem');
  const [hh, mm] = (time || '12:00').split(':').map(Number);
  const utc = localToUTC(y, m, d, hh, mm, TZ);
  out.sun = sunLongitude(utc); out.moon = moonLongitude(utc);
  out.sunSign = signOf(out.sun); out.moonSign = signOf(out.moon);
  for (const p of ['mercury', 'venus', 'mars']) { out[p] = planetLongitude(p, utc); out[p + 'Sign'] = signOf(out[p]); }
  if (time && LAT != null && LON != null) { out.asc = ascendant(utc, LAT, LON); out.ascSign = signOf(out.asc); }
  out.hasTime = !!time;
  return out;
}

// ---------- planets (JPL "Approximate Positions of the Planets", table 1, valid 1800–2050) ----------
const EL = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
};
function helio(p, T) {
  const [e0, r] = EL[p], [a, e, I, L, wb, O] = e0.map((v, i) => v + r[i] * T);
  const w = rad(wb - O), Om = rad(O), i = rad(I);
  let M = rad(norm(L - wb)); if (M > Math.PI) M -= 2 * Math.PI;
  let E = M + e * Math.sin(M); for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return [
    (Math.cos(w) * Math.cos(Om) - Math.sin(w) * Math.sin(Om) * Math.cos(i)) * xp + (-Math.sin(w) * Math.cos(Om) - Math.cos(w) * Math.sin(Om) * Math.cos(i)) * yp,
    (Math.cos(w) * Math.sin(Om) + Math.sin(w) * Math.cos(Om) * Math.cos(i)) * xp + (-Math.sin(w) * Math.sin(Om) + Math.cos(w) * Math.cos(Om) * Math.cos(i)) * yp,
  ];
}
// geocentric ecliptic longitude (of date, precession added)
export function planetLongitude(p, date) {
  const T = (jd(date) - 2451545) / 36525;
  const [ex, ey] = helio('earth', T);
  const [x, y] = p === 'sun' ? [0, 0] : helio(p, T);
  return norm(deg(Math.atan2(y - ey, x - ex)) + 1.3969713 * T);
}
