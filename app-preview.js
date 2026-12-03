// ---- settings & translation ----
const AR = {"Clear sky": "سما صافية", "Partly cloudy": "غيم متفرق", "Fog": "شبورة", "Rain": "مطر", "Snow": "ثلج", "Rain showers": "زخات مطر", "Thunderstorm": "عواصف رعدية", "Good": "جيدة", "Moderate": "متوسطة", "Unhealthy for sensitive groups": "ضارة للحساسين", "Unhealthy": "ضارة", "Very unhealthy": "ضارة جدا", "Air quality is considered satisfactory, and air pollution poses little or no risk.": "جودة الهواء مرضية والتلوث شبه معدوم.", "Air quality is acceptable. Very sensitive people should limit long outdoor activity.": "جودة الهواء مقبولة. الحساسون يقللوا الوقت برة.", "Sensitive groups may feel effects. Everyone else is likely fine.": "ممكن الحساسين يحسوا بتأثير. باقي الناس غالبا تمام.", "Everyone may begin to feel health effects.": "ممكن أي حد يبدأ يحس بتأثير صحي.", "Health warning: avoid outdoor activity.": "تحذير صحي: تجنب الخروج.", "Air quality": "جودة الهواء", "Now": "دلوقتي", "Today": "النهاردة", "Tomorrow": "بكرة", "Multi-day forecast": "توقعات الأيام الجاية", "UV": "الأشعة فوق البنفسجية", "Feels like": "الإحساس", "Humidity": "الرطوبة", "wind": "رياح", "Air pressure": "الضغط", "Visibility": "الرؤية", "Very weak": "ضعيفة جدا", "Weak": "ضعيفة", "Strong": "قوية", "Very strong": "قوية جدا", "Extreme": "شديدة", "Sunrise": "الشروق", "Sunset": "الغروب", "Moonrise": "شروق القمر", "Moonset": "غروب القمر", "lit": "مضيء", "New moon": "محاق", "Waxing crescent": "هلال متزايد", "First quarter": "تربيع أول", "Waxing gibbous": "أحدب متزايد", "Full moon": "بدر", "Waning gibbous": "أحدب متناقص", "Last quarter": "تربيع أخير", "Waning crescent": "هلال متناقص", "Type a city name first": "اكتب اسم مدينة الأول", "Loading...": "جاري التحميل...", "City not found": "المدينة مش موجودة", "Something went wrong, check your internet": "حصلت مشكلة، اتأكد من الإنترنت", "Finding your exact location...": "بحدد مكانك...", "Location is not supported in this browser": "المتصفح مش بيدعم تحديد الموقع", "Location permission was denied. Search for a city instead.": "إذن الموقع مرفوض. دوّر على مدينة.", "Your location": "مكانك", "Weather": "الطقس", "City name": "اسم المدينة", "Search": "بحث"};
const settings = Object.assign({ lang: "en", temp: "C", speed: "kmh" }, JSON.parse(localStorage.getItem("settings") || "{}"));
const isAr = () => settings.lang === "ar";
function tr(s) { return isAr() && AR[s] ? AR[s] : s; }
function saveSettings() { localStorage.setItem("settings", JSON.stringify(settings)); }
// numbers: temperature and speed in the chosen units
function T(c) { return Math.round(settings.temp === "F" ? c * 9 / 5 + 32 : c); }
function TU() { return settings.temp === "F" ? "°F" : "°C"; }
function W(kmh) { return Math.round(settings.speed === "mph" ? kmh * 0.621371 : kmh); }
function WU() { return settings.speed === "mph" ? " mph" : (isAr() ? " كم/س" : " km/h"); }
function D(km) { return Math.round(settings.speed === "mph" ? km * 0.621371 : km); }
function DU() { return settings.speed === "mph" ? " mi" : (isAr() ? " كم" : " km"); }

const cityInput = document.getElementById("city");
const result = document.getElementById("result");
const forecast = document.getElementById("forecast");
const hourly = document.getElementById("hourly");
const aqiBox = document.getElementById("aqi");
const placeTitle = document.getElementById("place");
const cityList = document.getElementById("cities");
const tilesBox = document.getElementById("tiles");
const sunBox = document.getElementById("sun-card");
const moonBox = document.getElementById("moon-card");
const savedBox = document.getElementById("saved");
const alertsBox = document.getElementById("alerts");
const wearBox = document.getElementById("wear");
let currentPlace = null;
let lastDust = null;

function describe(code) {
  let s;
  if (code === 0) s = "Clear sky";
  else if (code <= 3) s = "Partly cloudy";
  else if (code <= 48) s = "Fog";
  else if (code <= 67) s = "Rain";
  else if (code <= 77) s = "Snow";
  else if (code <= 82) s = "Rain showers";
  else s = "Thunderstorm";
  return tr(s);
}

function icon(code, isDay) {
  if (code === 0) return isDay === 0 ? "🌙" : "☀️";
  if (code <= 3) return isDay === 0 ? "☁️" : "⛅";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  return "⛈️";
}

function variants(text) {
  const starts = [text];
  if ("اأإآ".includes(text[0])) {
    const rest = text.slice(1);
    ["ا", "أ", "إ", "آ"].forEach((a) => starts.push(a + rest));
  }
  const all = new Set();
  starts.forEach((s) => {
    all.add(s);
    const last = s[s.length - 1];
    const base = s.slice(0, -1);
    if (last === "ه") all.add(base + "ة");
    if (last === "ة") all.add(base + "ه");
    if (last === "ي") all.add(base + "ى");
    if (last === "ى") all.add(base + "ي");
  });
  return Array.from(all);
}

async function searchCities(text, count) {
  const found = [];
  const seen = new Set();
  const lists = await Promise.all(
    variants(text).map(async (v) => {
      try {
        const url = "https://geocoding-api.open-meteo.com/v1/search?count=10&language=ar&name=" + encodeURIComponent(v);
        const res = await fetch(url);
        const data = await res.json();
        return data.results ? data.results : [];
      } catch (e) {
        return [];
      }
    })
  );
  lists.flat().forEach((p) => {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      found.push(p);
    }
  });
  found.sort((a, b) => (b.population ? b.population : 0) - (a.population ? a.population : 0));
  return found.slice(0, count);
}
// Air quality (US AQI) -> label, color and message
function aqiInfo(v) {
  if (v <= 50) return { label: tr("Good"), color: "#3ecf5a", text: tr("Air quality is considered satisfactory, and air pollution poses little or no risk.") };
  if (v <= 100) return { label: tr("Moderate"), color: "#f5d90a", text: tr("Air quality is acceptable. Very sensitive people should limit long outdoor activity.") };
  if (v <= 150) return { label: tr("Unhealthy for sensitive groups"), color: "#ff9f1a", text: tr("Sensitive groups may feel effects. Everyone else is likely fine.") };
  if (v <= 200) return { label: tr("Unhealthy"), color: "#ff4d4d", text: tr("Everyone may begin to feel health effects.") };
  return { label: tr("Very unhealthy"), color: "#a64dff", text: tr("Health warning: avoid outdoor activity.") };
}

async function loadAirQuality(lat, lon) {
  aqiBox.hidden = true;
  lastDust = null;
  try {
    const url = "https://air-quality-api.open-meteo.com/v1/air-quality?current=us_aqi,dust&timezone=auto&latitude=" + lat + "&longitude=" + lon;
    const res = await fetch(url);
    const data = await res.json();
    const v = Math.round(data.current.us_aqi);
    lastDust = data.current.dust === undefined ? null : data.current.dust;
    const info = aqiInfo(v);
    aqiBox.innerHTML =
      '<div class="aqi-row">' +
      '<div class="aqi-text"><b>' + info.label + "</b>" + info.text + "</div>" +
      '<div class="aqi-ring" style="--pct:' + Math.min(100, v / 3) + "; --color:" + info.color + '">' + v + "</div>" +
      "</div>";
    aqiBox.hidden = false;
    return v;
  } catch (e) {
    return null; // air quality is optional, hide the card if it fails
  }
}

// "2026-12-02T19:00" -> "7 PM"
function hourLabel(timeText) {
  const h = Number(timeText.slice(11, 13));
  return (h % 12 === 0 ? 12 : h % 12) + (isAr() ? (h < 12 ? " ص" : " م") : (h < 12 ? " AM" : " PM"));
}

// Save the user's place as OneSignal tags so the scheduled push can use their own forecast
function saveLocationTag(name, lat, lon) {
  try {
    localStorage.setItem("pushLoc", JSON.stringify({ name: String(name), lat: Number(lat), lon: Number(lon) }));
    window.applyPushTags();
  } catch (e) {}
}

window.applyPushTags = function () {
  try {
    const loc = JSON.parse(localStorage.getItem("pushLoc") || "null");
    if (!loc) return;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    OneSignalDeferred.push(function (OneSignal) {
      OneSignal.User.addTags({
        city: loc.name.slice(0, 60),
        lat: loc.lat.toFixed(2),
        lon: loc.lon.toFixed(2),
      });
    });
  } catch (e) {}
};

async function loadWeather(name, lat, lon) {
  saveLocationTag(name, lat, lon);
  currentPlace = { name: String(name), lat: Number(lat), lon: Number(lon) };
  renderSaved();
  const url =
    "https://api.open-meteo.com/v1/forecast?current_weather=true&timezone=auto" +
    "&hourly=temperature_2m,weathercode,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,pressure_msl,visibility,uv_index" +
    "&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_gusts_10m_max,uv_index_max" +
    "&latitude=" + lat + "&longitude=" + lon;
  const [res, aqi] = await Promise.all([fetch(url), loadAirQuality(lat, lon)]);
  const data = await res.json();
  const w = data.current_weather;
  const d = data.daily;
  document.body.classList.toggle("night", w.is_day === 0);

  placeTitle.textContent = name;
  result.innerHTML =
    '<div class="temp">' + T(w.temperature) + "<sup>" + TU() + "</sup></div>" +
    '<div class="desc">' + describe(w.weathercode) + " &nbsp;" +
    T(d.temperature_2m_min[0]) + "° / " + T(d.temperature_2m_max[0]) + "°" +
    (aqi !== null ? " &nbsp;" + tr("Air quality") + ": " + aqi + " - " + aqiInfo(aqi).label : "") + "</div>";

  // Hourly strip: start from the current hour (times are in the city's own timezone)
  hourly.innerHTML = "";
  const h = data.hourly;
  const start = Math.max(0, h.time.findIndex((t) => t >= w.time.slice(0, 13) + ":00"));
  for (let i = start; i < start + 24 && i < h.time.length; i++) {
    const box = document.createElement("div");
    box.className = "hour";
    box.innerHTML =
      '<div class="t">' + (i === start ? tr("Now") : hourLabel(h.time[i])) + "</div>" +
      '<div class="ic">' + icon(h.weathercode[i], h.is_day[i]) + "</div>" +
      '<div class="deg">' + T(h.temperature_2m[i]) + "°</div>";
    hourly.appendChild(box);
  }

  // Multi-day forecast
  forecast.innerHTML = "";
  for (let i = 0; i < d.time.length; i++) {
    const date = new Date(d.time[i] + "T00:00:00");
    const dayName = i === 0 ? tr("Today") : i === 1 ? tr("Tomorrow") : date.toLocaleDateString(isAr() ? "ar-EG" : "en-US", { weekday: "short" });
    const dateText = date.toLocaleDateString(isAr() ? "ar-EG" : "en-US", { month: "short", day: "numeric" });
    const row = document.createElement("div");
    row.className = "day";
    row.innerHTML =
      '<span>' + dayName + '<span class="small">' + dateText + " · " + describe(d.weathercode[i]) + "</span></span>" +
      '<span class="ic">' + icon(d.weathercode[i], 1) + "</span>" +
      '<span class="range">' + T(d.temperature_2m_max[i]) + "° <i>" + T(d.temperature_2m_min[i]) + "°</i></span>";
    forecast.appendChild(row);
  }

  // The new cards at the bottom
  showTiles(h, start);
  showSun(d, w.time);
  showMoon(lat, lon, data.utc_offset_seconds, w.time);
  showWear(d);
  showAlerts(d);
  setSkyForWeather(w.weathercode);
}

// ---------- Saved cities (kept on this device) ----------
function getSaved() {
  try { return JSON.parse(localStorage.getItem("savedCities") || "[]"); } catch (e) { return []; }
}
function setSaved(list) {
  localStorage.setItem("savedCities", JSON.stringify(list));
  renderSaved();
}
function sameCity(a, b) {
  return Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;
}
function renderSaved() {
  const list = getSaved();
  const saveBtn = document.getElementById("save-city");
  const isSaved = currentPlace && list.some((c) => sameCity(c, currentPlace));
  if (saveBtn) saveBtn.textContent = isSaved ? "★" : "⭐";
  savedBox.innerHTML = "";
  list.forEach((c) => {
    const chip = document.createElement("span");
    chip.className = "chip" + (currentPlace && sameCity(c, currentPlace) ? " on" : "");
    const go = document.createElement("button");
    go.textContent = c.name;
    go.onclick = () => {
      result.textContent = tr("Loading...");
      loadWeather(c.name, c.lat, c.lon).catch(() => { result.textContent = tr("Something went wrong, check your internet"); });
    };
    const del = document.createElement("button");
    del.className = "chip-x";
    del.textContent = "×";
    del.title = "Remove";
    del.onclick = () => setSaved(getSaved().filter((x) => !sameCity(x, c)));
    chip.appendChild(go);
    chip.appendChild(del);
    savedBox.appendChild(chip);
  });
}
function toggleSaveCity() {
  if (!currentPlace) return;
  const list = getSaved();
  if (list.some((c) => sameCity(c, currentPlace))) {
    setSaved(list.filter((c) => !sameCity(c, currentPlace)));
  } else {
    list.push(currentPlace);
    setSaved(list);
  }
}

// ---------- Detail tiles (UV, feels like, humidity, wind, pressure, visibility) ----------
function uvLabel(uv) {
  if (uv < 1) return tr("Very weak");
  if (uv < 3) return tr("Weak");
  if (uv < 6) return tr("Moderate");
  if (uv < 8) return tr("Strong");
  if (uv < 11) return tr("Very strong");
  return tr("Extreme");
}

// 0-360 degrees -> N, NNE, NE ... (the direction the wind comes FROM)
function windDirection(deg) {
  const names = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return names[Math.round(deg / 22.5) % 16];
}

// Small line icons (SVG), so they look the same on every phone
function svgIcon(shapes) {
  return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + shapes + "</svg>";
}
const ICONS = {
  uv: svgIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>'),
  feels: svgIcon('<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>'),
  humidity: svgIcon('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  wind: svgIcon('<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>'),
  pressure: svgIcon('<path d="M12 3v7m0 0l-3-3m3 3l3-3M12 21v-7m0 0l-3 3m3-3l3 3M4 12h3M17 12h3"/>'),
  visibility: svgIcon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  sunrise: svgIcon('<path d="M2 20h20" /><path d="M6.5 16a5.5 5.5 0 0 1 11 0z" fill="currentColor"/><path d="M12 3v6m0-6l-2.2 2.2M12 3l2.2 2.2M3.5 16H2m20 0h-1.5M5.6 11.1l-1-1M18.4 11.1l1-1"/>'),
  sunset: svgIcon('<path d="M2 20h20" /><path d="M6.5 16a5.5 5.5 0 0 1 11 0z" fill="currentColor"/><path d="M12 9V3m0 6l-2.2-2.2M12 9l2.2-2.2M3.5 16H2m20 0h-1.5M5.6 11.1l-1-1M18.4 11.1l1-1"/>')
};

function tile(icon, label, value, unit, extra) {
  return (
    '<div class="tile glass">' +
    '<div class="tile-icon">' + icon + "</div>" +
    '<div class="tile-label">' + label + "</div>" +
    '<div class="tile-value">' + value + "<small>" + unit + "</small>" +
    (extra ? '<span class="tile-extra">' + extra + "</span>" : "") +
    "</div></div>"
  );
}

function showTiles(h, i) {
  const uv = Math.round(h.uv_index[i]);
  tilesBox.innerHTML =
    tile(ICONS.uv, tr("UV"), uv, "", uvLabel(h.uv_index[i])) +
    tile(ICONS.feels, tr("Feels like"), T(h.apparent_temperature[i]), "°", "") +
    tile(ICONS.humidity, tr("Humidity"), Math.round(h.relative_humidity_2m[i]), "%", "") +
    tile(ICONS.wind, windDirection(h.wind_direction_10m[i]) + " " + tr("wind"), W(h.wind_speed_10m[i]), WU(), "") +
    tile(ICONS.pressure, tr("Air pressure"), Math.round(h.pressure_msl[i]), " hPa", "") +
    tile(ICONS.visibility, tr("Visibility"), D(h.visibility[i] / 1000), DU(), "");
}

// ---------- Sunrise / sunset card ----------
// Times from Open-Meteo look like "2026-12-02T16:55" (the city's own clock).
// We read all of them the same way, so they can be compared and subtracted.
function toMs(text) {
  return Date.parse(text + ":00Z");
}

// "2026-12-02T16:55" -> "4:55 PM"
function clockLabel(ms) {
  if (ms === null) return "--";
  const dt = new Date(ms);
  const hh = dt.getUTCHours();
  const mm = String(dt.getUTCMinutes()).padStart(2, "0");
  return (hh % 12 === 0 ? 12 : hh % 12) + ":" + mm + (isAr() ? (hh < 12 ? " ص" : " م") : (hh < 12 ? " AM" : " PM"));
}

const SUN_MARKER = '<svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="14" cy="14" r="5.5" fill="#ffd84a" stroke="#ffd84a"/><path d="M14 2v3M14 23v3M2 14h3M23 14h3M5.5 5.5l2 2M20.5 20.5l2 2M22.5 5.5l-2 2M7.5 20.5l-2 2"/></svg>';

const MOON_MARKER = '<svg viewBox="0 0 28 28" width="28" height="28"><path d="M18.5 4A10.5 10.5 0 1 0 24 19.5 8.6 8.6 0 0 1 18.5 4z" fill="#f4f1ff"/></svg>';

// The marker (30px wide) stays fully inside the track: its center moves between 15px and (width - 15px).
function markPos(p) { return "calc(15px + (100% - 30px) * " + (p / 100) + ")"; }
function beforeW(p) { return "max(0px, calc((100% - 30px) * " + (p / 100) + " - 2px))"; }
function afterW(p) { return "max(0px, calc((100% - 30px) * " + (1 - p / 100) + " - 2px))"; }

function showSun(d, nowText) {
  const now = toMs(nowText);
  const sunrise = toMs(d.sunrise[0]);
  const sunset = toMs(d.sunset[0]);
  // Sky phase: the page colors follow the time of day (dawn, day, sunset pink, night)
  const MIN = 60000;
  document.body.classList.remove("phase-dawn", "phase-sunset");
  if (now >= sunrise - 50 * MIN && now <= sunrise + 70 * MIN) document.body.classList.add("phase-dawn");
  else if (now >= sunset - 70 * MIN && now <= sunset + 40 * MIN) document.body.classList.add("phase-sunset");
  // Always sunrise on the left, sunset on the right, like a phone widget.
  let pct, marker;
  if (now < sunrise) { pct = 0; marker = "moon-dot"; }
  else if (now >= sunset) { pct = 100; marker = "moon-dot"; }
  else { pct = ((now - sunrise) / (sunset - sunrise)) * 100; marker = "sun-dot"; }
  const rtl = isAr();
  const side = rtl ? "right" : "left";
  const markerHtml = marker === "sun-dot"
    ? '<div class="sun-marker sun-dot" style="' + side + ':' + markPos(pct) + '">' + SUN_MARKER + "</div>"
    : '<div class="sun-marker moon-dot" style="' + side + ':' + markPos(pct) + '">' + MOON_MARKER + "</div>";
  sunBox.style.direction = rtl ? "rtl" : "ltr";
  sunBox.innerHTML =
    '<div class="sun-labels"><span>' + ICONS.sunrise + "<br>" + tr("Sunrise") + "</span>" +
    "<span>" + ICONS.sunset + "<br>" + tr("Sunset") + "</span></div>" +
    '<div class="sun-track' + (rtl ? " rtl" : "") + (now >= sunset ? " done" : "") + '"><div class="sun-before" style="width:' + beforeW(pct) + '"></div>' +
    '<div class="sun-after" style="width:' + afterW(pct) + '"></div>' + markerHtml + "</div>" +
    '<div class="sun-times"><span>' + clockLabel(sunrise) + "</span><span>" + clockLabel(sunset) + "</span></div>";
  // Animate: line fills from the start to the current position in ~2 seconds, sun moves with it
  const bef = sunBox.querySelector(".sun-before"), aft = sunBox.querySelector(".sun-after"), mk = sunBox.querySelector(".sun-marker");
  const place = (p) => {
    bef.style.width = beforeW(p);
    aft.style.width = afterW(p);
    mk.style[side] = markPos(p);
  };
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  place(0);
  const t0 = performance.now(), DUR = 2000;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / DUR);
    place(pct * (1 - Math.pow(1 - k, 2)));
    if (k < 1) requestAnimationFrame(step); else place(pct);
  };
  requestAnimationFrame(step);
}

// ---------- Moon card (all computed in moon.js) ----------
// Draws the moon as a small SVG: a dark circle with the lit part on top.
function moonSvg(cycle) {
  const r = 50;
  const lit = moonLit(cycle);
  // width of the curved edge between light and dark (0 at half moon, full width at new/full)
  const edge = Math.abs(1 - 2 * lit) * r;
  const crescent = lit < 0.5;
  // lit shape: the outer edge of the moon, then back along the light/dark edge
  const path =
    "M 50 0 A " + r + " " + r + " 0 0 1 50 100 A " + edge + " " + r + " 0 0 " + (crescent ? 0 : 1) + " 50 0 Z";
  // after full moon the lit side is on the left, so flip the picture
  const flip = cycle > 0.5 ? ' transform="translate(100 0) scale(-1 1)"' : "";
  return (
    '<svg viewBox="0 0 100 100" class="moon-pic">' +
    '<circle cx="50" cy="50" r="50" fill="#1a2350"/>' +
    '<g' + flip + '><path d="' + path + '" fill="#e9e8ee"/></g>' +
    '<circle cx="36" cy="34" r="7" fill="#9aa0b8" opacity="0.35"/>' +
    '<circle cx="62" cy="48" r="10" fill="#9aa0b8" opacity="0.3"/>' +
    '<circle cx="44" cy="70" r="8" fill="#9aa0b8" opacity="0.3"/>' +
    "</svg>"
  );
}

function showMoon(lat, lon, offsetSeconds, nowText) {
  const now = toMs(nowText);
  const dayStart = Math.floor(now / 86400000) * 86400000; // midnight of the city's day
  const times = moonRiseSet(dayStart - offsetSeconds * 1000, lat, lon);
  // moon times are real moments; add the offset so clockLabel shows the city's clock
  const show = (t) => clockLabel(t === null ? null : t + offsetSeconds * 1000);
  const cycle = moonCycle(now - offsetSeconds * 1000);
  moonBox.innerHTML =
    '<div class="moon-info">' +
    '<div class="moon-name">' + tr(moonPhaseName(cycle)) + " · " + Math.round(moonLit(cycle) * 100) + "% " + tr("lit") + "</div>" +
    '<div class="moon-line"><span>' + tr("Moonrise") + '</span><b>' + show(times.rise) + "</b></div>" +
    '<div class="moon-line"><span>' + tr("Moonset") + '</span><b>' + show(times.set) + "</b></div>" +
    "</div>" + moonSvg(cycle);
}

// ---------- What to wear today ----------
function bi(ar, en) { return isAr() ? ar : en; }

function wearAdvice(max, min, feelMax, rain, gust, uv) {
  const t = Math.max(max, feelMax);
  let main;
  if (t >= 35) main = bi("حر جدا: هدوم قطن خفيفة وفاتحة، واشرب مية كتير 🥵", "Very hot: light, light-coloured cotton, and drink lots of water 🥵");
  else if (t >= 28) main = bi("تيشيرت خفيف وبنطلون أو شورت خفيف 👕", "A light T-shirt and light pants or shorts 👕");
  else if (t >= 22) main = bi("تيشيرت أو قميص خفيف، لبس صيفي مريح 🙂", "A T-shirt or light shirt, easy summer clothes 🙂");
  else if (t >= 16) main = bi("قميص أو سويت شيرت وجاكت خفيف 🧥", "A shirt or sweatshirt and a light jacket 🧥");
  else if (t >= 10) main = bi("جاكت تقيل أو بلوفر 🧣", "A warm jacket or sweater 🧣");
  else main = bi("بالطو تقيل وكوفية وجوانتي 🥶", "A heavy coat, scarf and gloves 🥶");
  const extra = [];
  if (max - min >= 10 && min <= 14 && max >= 20) extra.push(bi("الصبح والليل أبرد، خد جاكت معاك", "Mornings and nights are colder, bring a jacket"));
  if (rain >= 50) extra.push(bi("خد شمسية ☔", "Take an umbrella ☔"));
  if (gust >= 40) extra.push(bi("الجو رياح، لبس مش هيطير 💨", "Windy, avoid loose clothes 💨"));
  if (uv >= 6) extra.push(bi("نضارة شمس وواقي شمس 🕶️", "Sunglasses and sunscreen 🕶️"));
  return { main, extra };
}

function showWear(d) {
  const a = wearAdvice(
    d.temperature_2m_max[0], d.temperature_2m_min[0], d.apparent_temperature_max[0],
    d.precipitation_probability_max[0], d.wind_gusts_10m_max[0], d.uv_index_max[0]
  );
  wearBox.dir = isAr() ? "rtl" : "ltr";
  wearBox.innerHTML = "<h3>" + bi("إيه ألبس النهاردة؟", "What to wear today") + "</h3><div class='wear-main'>" + a.main + "</div>" +
    a.extra.map((x) => "<div class='wear-extra'>• " + x + "</div>").join("");
  wearBox.hidden = false;
}

// ---------- Heat / strong wind / dust alerts ----------
function weatherAlerts(d) {
  const out = [];
  const mx = d.temperature_2m_max[0];
  if (mx >= 38) out.push(bi("🔥 موجة حر: العظمى النهاردة " + T(mx) + TU() + ". اشرب مية وتجنب الشمس من 12 لـ 4", "🔥 Heat wave: today's high is " + T(mx) + TU() + ". Drink water and avoid the sun 12-4"));
  else if (Math.max(mx, d.apparent_temperature_max[0] - 2) >= 36) out.push(bi("🌡️ الجو حر جدا النهاردة، العظمى " + T(mx) + TU(), "🌡️ Very hot today, high of " + T(mx) + TU()));
  const g = d.wind_gusts_10m_max[0];
  if (g >= 60) out.push(bi("💨 رياح قوية النهاردة، هبّات لحد " + W(g) + WU(), "💨 Strong wind today, gusts up to " + W(g) + WU()));
  if (lastDust !== null && lastDust >= 100) out.push(bi("🌫️ تراب عالي في الجو. الأفضل تقلل الخروج، ولو عندك حساسية صدر خد بالك", "🌫️ High dust in the air. Limit time outside, especially with asthma or allergies"));
  return out;
}

function showAlerts(d) {
  const list = weatherAlerts(d);
  alertsBox.innerHTML = list.map((x) => "<div class='alert-card' dir='" + (isAr() ? "rtl" : "ltr") + "'>" + x + "</div>").join("");
  alertsBox.hidden = list.length === 0;
}

// ---------- Background that matches the weather ----------
function setSkyForWeather(code) {
  const cls = ["wx-clear", "wx-cloudy", "wx-fog", "wx-rain", "wx-snow", "wx-storm"];
  document.body.classList.remove(...cls);
  let c = "wx-clear";
  if (code >= 95) c = "wx-storm";
  else if (code >= 71 && code <= 77 || code === 85 || code === 86) c = "wx-snow";
  else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 84)) c = "wx-rain";
  else if (code === 45 || code === 48) c = "wx-fog";
  else if (code >= 2) c = "wx-cloudy";
  document.body.classList.add(c);
}

// ---------- Settings: language, units ----------
function applyStaticText() {
  document.documentElement.lang = settings.lang;
  document.body.dir = isAr() ? "rtl" : "ltr";
  cityInput.placeholder = tr("City name");
  document.getElementById("search").textContent = tr("Search");
  document.querySelector("#forecast-title").textContent = tr("Multi-day forecast");
  const seg = (a, b, firstOn) => "<span" + (firstOn ? ' class="on"' : "") + ">" + a + "</span><span" + (firstOn ? "" : ' class="on"') + ">" + b + "</span>";
  document.getElementById("opt-lang").innerHTML = seg("EN", "عربي", !isAr());
  document.getElementById("opt-temp").innerHTML = seg("°C", "°F", settings.temp === "C");
  document.getElementById("opt-speed").innerHTML = seg("km/h", "mph", settings.speed === "kmh");
}
function reloadCurrent() {
  applyStaticText();
  if (currentPlace) loadWeather(currentPlace.name, currentPlace.lat, currentPlace.lon).catch(() => {});
}
document.getElementById("opt-lang").onclick = () => { settings.lang = isAr() ? "en" : "ar"; saveSettings(); reloadCurrent(); };
document.getElementById("opt-temp").onclick = () => { settings.temp = settings.temp === "C" ? "F" : "C"; saveSettings(); reloadCurrent(); };
document.getElementById("opt-speed").onclick = () => { settings.speed = settings.speed === "kmh" ? "mph" : "kmh"; saveSettings(); reloadCurrent(); };

async function getWeather() {
  const city = cityInput.value.trim();
  if (!city) {
    result.textContent = tr("Type a city name first");
    return;
  }
  result.textContent = tr("Loading...");
  try {
    const places = await searchCities(city, 1);
    if (places.length === 0) {
      result.textContent = tr("City not found");
      return;
    }
    localStorage.setItem("lastCity", city);
    const place = places[0];
    await loadWeather(place.name, place.latitude, place.longitude);
  } catch (err) {
    result.textContent = tr("Something went wrong, check your internet");
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    result.textContent = tr("Location is not supported in this browser");
    return;
  }
  result.textContent = tr("Finding your exact location...");
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      let name = tr("Your location");
      try {
        const r = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=ar&latitude=" + lat + "&longitude=" + lon);
        const g = await r.json();
        name = [g.city, g.locality, g.principalSubdivision, name].find(Boolean);
      } catch (e) {}
      try {
        await loadWeather(name, lat, lon);
      } catch (err) {
        result.textContent = tr("Something went wrong, check your internet");
      }
    },
    () => {
      // Permission denied or failed: fall back to the last searched city if there is one
      const saved = localStorage.getItem("lastCity");
      if (saved) {
        cityInput.value = saved;
        getWeather();
      } else {
        result.textContent = tr("Location permission was denied. Search for a city instead.");
      }
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

let typingTimer;
cityInput.addEventListener("input", () => {
  clearTimeout(typingTimer);
  const text = cityInput.value.trim();
  if (text.length < 2) return;
  typingTimer = setTimeout(async () => {
    const places = await searchCities(text, 6);
    cityList.innerHTML = "";
    places.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.name;
      opt.label = p.name + (p.admin1 ? "، " + p.admin1 : "") + (p.country ? "، " + p.country : "");
      cityList.appendChild(opt);
    });
  }, 300);
});

document.getElementById("search").onclick = getWeather;
document.getElementById("locate").onclick = useMyLocation;
document.getElementById("save-city").onclick = toggleSaveCity;
renderSaved();
applyStaticText();
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") getWeather();
});

// When the app opens, find the location automatically
useMyLocation();
