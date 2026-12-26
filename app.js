const API = "https://api.open-meteo.com/v1/forecast";
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const $ = (id) => document.getElementById(id);

const state = {
  unit: localStorage.getItem("atmos-unit") || "c",
  place: null,
  forecast: null
};

const weatherDescriptions = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Depositing rime fog",
  51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
  56: "Freezing drizzle", 57: "Dense freezing drizzle",
  61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
  66: "Freezing rain", 67: "Heavy freezing rain",
  71: "Slight snowfall", 73: "Moderate snowfall", 75: "Heavy snowfall", 77: "Snow grains",
  80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
  85: "Slight snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail"
};

const icons = {
  sun: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="6"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6.1 6.1l3.5 3.5m12.8 12.8 3.5 3.5M25.9 6.1l-3.5 3.5M9.6 22.4l-3.5 3.5"/></svg>',
  cloud: '<svg viewBox="0 0 32 32"><path d="M8 25h16a6 6 0 0 0 .3-12A9 9 0 0 0 7 15a5 5 0 0 0 1 10Z"/></svg>',
  rain: '<svg viewBox="0 0 32 32"><path d="M8 19h16a6 6 0 0 0 .3-12A9 9 0 0 0 7 9a5 5 0 0 0 1 10Z"/><path d="m11 23-2 5m9-5-2 5m9-5-2 5"/></svg>',
  storm: '<svg viewBox="0 0 32 32"><path d="M8 18h16a6 6 0 0 0 .3-12A9 9 0 0 0 7 8a5 5 0 0 0 1 10Z"/><path d="m17 19-5 7h5l-2 5 7-9h-5l2-3"/></svg>',
  snow: '<svg viewBox="0 0 32 32"><path d="M8 17h16a6 6 0 0 0 .3-12A9 9 0 0 0 7 7a5 5 0 0 0 1 10Z"/><path d="M11 22v7m-3-2 6-3m0 3-6-3m13-2v7m-3-2 6-3m0 3-6-3"/></svg>',
  fog: '<svg viewBox="0 0 32 32"><path d="M7 12a8 8 0 0 1 15-3 5 5 0 0 1 2 9H8a5 5 0 0 1-1-6Z"/><path d="M4 23h20M8 28h17"/></svg>'
};

function weatherIcon(code, isDay = true) {
  if ([0, 1].includes(code) && isDay) return icons.sun;
  if ([45, 48].includes(code)) return icons.fog;
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return icons.rain;
  if ([71,73,75,77,85,86].includes(code)) return icons.snow;
  if ([95,96,99].includes(code)) return icons.storm;
  return icons.cloud;
}

function describe(code) {
  return weatherDescriptions[code] || "Conditions unavailable";
}
function celsius(value) {
  return state.unit === "c" ? Math.round(value) : Math.round((value * 9 / 5) + 32);
}
function temp(value) {
  return `${celsius(value)}°`;
}
function timeLabel(iso, options = { hour: "numeric" }) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(iso));
}
function dateLabel(iso, options = { weekday: "short", month: "short", day: "numeric" }) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(`${iso}T12:00:00`));
}
function setStatus(message, isError = false) {
  $("status-message").textContent = message;
  $("status-message").classList.toggle("error", isError);
}
function setUpdated(timezone) {
  const now = new Date();
  $("updated-label").textContent = `Updated ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: timezone }).format(now)}`;
}
function safeText(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

async function findCity(name) {
  const url = new URL(GEO);
  url.search = new URLSearchParams({ name, count: "1", language: "en", format: "json" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Location search is unavailable. Please try again.");
  const data = await response.json();
  if (!data.results || !data.results.length) throw new Error("No matching location found. Check the spelling and try again.");
  return data.results[0];
}

async function loadWeather(place) {
  setStatus("Loading current conditions and forecast…");
  const url = new URL(API);
  url.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m,visibility",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
    forecast_days: "7",
    forecast_hours: "24",
    timezone: "auto",
    wind_speed_unit: "kmh"
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Weather data could not be loaded. Please try again shortly.");
  const data = await response.json();
  if (!data.current || !data.daily || !data.hourly) throw new Error("The weather service returned incomplete data.");
  state.place = place;
  state.forecast = data;
  render();
  setStatus("Weather data loaded. Forecasts can change as conditions update.");
}

function render() {
  const { place, forecast: data } = state;
  const current = data.current;
  const daily = data.daily;
  const hourly = data.hourly;
  const city = [place.name, place.admin1, place.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  $("place-name").textContent = city;
  $("local-date").textContent = timeLabel(current.time, { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: data.timezone });
  $("current-temp").innerHTML = `${celsius(current.temperature_2m)}<span>°${state.unit.toUpperCase()}</span>`;
  $("current-condition").textContent = describe(current.weather_code);
  $("feels-like").textContent = `Feels like ${temp(current.apparent_temperature)}${state.unit.toUpperCase()}`;
  $("current-symbol").innerHTML = weatherIcon(current.weather_code, current.is_day === 1);
  $("day-summary").textContent = `Today: ${describe(daily.weather_code[0])}`;
  $("sun-times").textContent = `Sunrise ${timeLabel(daily.sunrise[0], { hour: "numeric", minute: "2-digit", timeZone: data.timezone })} · Sunset ${timeLabel(daily.sunset[0], { hour: "numeric", minute: "2-digit", timeZone: data.timezone })}`;
  $("wind-value").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  $("humidity-value").textContent = `${current.relative_humidity_2m}%`;
  $("precip-value").textContent = `${current.precipitation} mm`;
  $("uv-value").textContent = Number(daily.uv_index_max[0]).toFixed(1);
  $("pressure-value").textContent = `${Math.round(current.pressure_msl)} hPa`;
  $("visibility-value").textContent = `${(current.visibility / 1000).toFixed(1)} km`;
  $("coordinates-label").textContent = `Coordinates: ${Number(place.latitude).toFixed(2)}, ${Number(place.longitude).toFixed(2)}`;
  $("hourly-forecast").innerHTML = hourly.time.slice(0, 24).map((time, index) => `
    <article class="hour-card">
      <span class="hour-time">${index === 0 ? "Now" : safeText(timeLabel(time))}</span>
      <span class="mini-weather" aria-hidden="true">${weatherIcon(hourly.weather_code[index])}</span>
      <strong class="hour-temp">${temp(hourly.temperature_2m[index])}</strong>
      <span class="hour-rain">${hourly.precipitation_probability[index] ?? 0}% rain</span>
    </article>`).join("");
  $("weekly-forecast").innerHTML = daily.time.map((date, index) => `
    <article class="week-row">
      <span class="week-day">${index === 0 ? "Today" : safeText(dateLabel(date))}</span>
      <span class="week-condition"><span class="mini-weather" aria-hidden="true">${weatherIcon(daily.weather_code[index])}</span>${safeText(describe(daily.weather_code[index]))}</span>
      <span class="week-rain">${daily.precipitation_probability_max[index] ?? 0}% rain</span>
      <span class="week-temps"><strong>${temp(daily.temperature_2m_max[index])}</strong><span>${temp(daily.temperature_2m_min[index])}</span></span>
    </article>`).join("");
  document.querySelectorAll(".unit-button").forEach((button) => {
    const active = button.dataset.unit === state.unit;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setUpdated(data.timezone);
}

async function chooseDefault() {
  const saved = localStorage.getItem("atmos-place");
  if (saved) {
    try {
      const place = JSON.parse(saved);
      await loadWeather(place);
      return;
    } catch (_) {
      localStorage.removeItem("atmos-place");
    }
  }
  const fallback = { name: "Mumbai", admin1: "Maharashtra", country: "India", latitude: 19.076, longitude: 72.8777 };
  await loadWeather(fallback);
}

$("search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = $("city-input").value.trim();
  if (!query) return;
  const button = $("search-form").querySelector("button");
  button.disabled = true;
  try {
    const place = await findCity(query);
    await loadWeather(place);
    localStorage.setItem("atmos-place", JSON.stringify(place));
  } catch (error) {
    setStatus(error.message || "Something went wrong. Please try again.", true);
  } finally {
    button.disabled = false;
  }
});

$("location-button").addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Location access is not supported by this browser. Search for a city instead.", true);
    return;
  }
  setStatus("Requesting your location. Allow access in your browser if prompted.");
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const place = {
        name: "Your location",
        admin1: "",
        country: "",
        latitude: coords.latitude,
        longitude: coords.longitude
      };
      await loadWeather(place);
      localStorage.setItem("atmos-place", JSON.stringify(place));
    } catch (error) {
      setStatus(error.message, true);
    }
  }, (error) => {
    const messages = {
      1: "Location permission was denied. You can search for a city instead.",
      2: "Your location could not be determined. Try again or search for a city.",
      3: "Location request timed out. Please try again."
    };
    setStatus(messages[error.code] || "Unable to access your location.", true);
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
});

document.querySelectorAll(".unit-button").forEach((button) => {
  button.addEventListener("click", () => {
    state.unit = button.dataset.unit;
    localStorage.setItem("atmos-unit", state.unit);
    if (state.forecast) render();
  });
});

$("year").textContent = new Date().getFullYear();
chooseDefault().catch((error) => setStatus(error.message || "Weather could not be loaded.", true));
