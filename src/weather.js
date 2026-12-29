// Weather for a resort's base area, from Open-Meteo's forecast models.
// This is model weather, not the resort's own snow report.
(function (root) {
  const API = 'https://api.open-meteo.com/v1/forecast';
  const PAST_DAYS = 3, FORECAST_DAYS = 7;

  function buildUrl(resort) {
    const q = {
      latitude: resort.lat.toFixed(4), longitude: resort.lon.toFixed(4),
      current: 'temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,snowfall,snow_depth,weather_code',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max,precipitation_probability_max',
      past_days: PAST_DAYS, forecast_days: FORECAST_DAYS,
      temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch', timezone: 'auto'
    };
    return API + '?' + Object.keys(q).map((k) => k + '=' + encodeURIComponent(q[k])).join('&');
  }

  // Standard weather codes (WMO) in plain words.
  function sky(code) {
    if (code === 0) return 'Clear';
    if (code === 1) return 'Mostly clear';
    if (code === 2) return 'Partly cloudy';
    if (code === 3) return 'Cloudy';
    if (code === 45 || code === 48) return 'Fog';
    if (code >= 51 && code <= 57) return 'Drizzle';
    if (code >= 61 && code <= 67) return 'Rain';
    if ((code >= 71 && code <= 75) || code === 77) return code === 75 ? 'Heavy snow' : 'Snow';
    if (code >= 80 && code <= 82) return 'Rain showers';
    if (code === 85 || code === 86) return 'Snow showers';
    if (code >= 95) return 'Thunderstorm';
    return 'Not reported';
  }

  // The service says which unit each number is in. Convert whatever it sends to inches.
  function toInches(value, unit) {
    if (typeof value !== 'number' || Number.isNaN(value)) return null;
    const u = String(unit || '').toLowerCase();
    if (u === 'inch' || u === 'in') return value;
    if (u === 'cm') return value / 2.54;
    if (u === 'mm') return value / 25.4;
    if (u === 'm') return value * 39.3701;
    if (u === 'ft') return value * 12;
    return null;
  }

  const num = (v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null);

  function parse(json) {
    const c = json.current || {}, cu = json.current_units || {};
    const d = json.daily || {}, du = json.daily_units || {};
    const today = String(c.time || '').slice(0, 10);
    const days = (d.time || []).map((date, i) => ({
      date,
      sky: sky((d.weather_code || [])[i]),
      high: num((d.temperature_2m_max || [])[i]), low: num((d.temperature_2m_min || [])[i]),
      snowIn: toInches((d.snowfall_sum || [])[i], du.snowfall_sum),
      wind: num((d.wind_speed_10m_max || [])[i]), gusts: num((d.wind_gusts_10m_max || [])[i]),
      wetChance: num((d.precipitation_probability_max || [])[i])
    }));
    const past = today ? days.filter((x) => x.date < today) : [];
    const ahead = today ? days.filter((x) => x.date >= today) : days;
    // A total is only given when every day in it has a number.
    const total = (list) => (list.length && list.every((x) => x.snowIn != null) ? list.reduce((n, x) => n + x.snowIn, 0) : null);
    return {
      time: c.time || '',
      elevationFt: num(json.elevation) == null ? null : Math.round(json.elevation * 3.28084),
      now: {
        temp: num(c.temperature_2m), feels: num(c.apparent_temperature), wind: num(c.wind_speed_10m), gusts: num(c.wind_gusts_10m),
        sky: sky(c.weather_code), snowDepthIn: toInches(c.snow_depth, cu.snow_depth)
      },
      pastDays: past.length, pastSnowIn: total(past),
      nextSnowIn: total(ahead.slice(0, 3)),
      days: ahead
    };
  }

  function dayLabel(date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return date;
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  const api = { PAST_DAYS, FORECAST_DAYS, buildUrl, sky, toInches, parse, dayLabel };
  root.AIQ = Object.assign(root.AIQ || {}, { weather: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
