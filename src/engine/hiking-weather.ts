import type { DayForecast, HourlyForecast, Trail } from '../types';

// ─── Open-Meteo variables we need ────────────────────────────────────────────
const HOURLY_VARS = [
  'temperature_2m',
  'precipitation',
  'wind_speed_10m',
  'cloud_cover',
  'visibility',
].join(',');

// Open-Meteo free forecast horizon (days). Beyond this we fall back to climatology.
const FORECAST_HORIZON_DAYS = 15;

function fogRisk(cloudCover: number, visibilityM: number): DayForecast['fogRisk'] {
  if (visibilityM < 500 || cloudCover > 90) return 'high';
  if (visibilityM < 1500 || cloudCover > 70) return 'medium';
  return 'low';
}

function suitability(
  precipMm: number,
  maxWindKph: number,
  fog: DayForecast['fogRisk'],
  difficulty: Trail['difficulty'],
): { suit: DayForecast['suitability']; blockers: string[] } {
  const blockers: string[] = [];

  if (fog === 'high') blockers.push('Nebbia fitta in vetta — whiteout risk');
  if (maxWindKph > 70) blockers.push(`Vento pericoloso (${maxWindKph} km/h)`);
  else if (maxWindKph > 50) blockers.push(`Vento forte (${maxWindKph} km/h)`);
  if (precipMm > 15) blockers.push(`Pioggia intensa (${precipMm.toFixed(1)} mm)`);
  else if (precipMm > 5) blockers.push(`Pioggia moderata (${precipMm.toFixed(1)} mm)`);

  const unsafe = blockers.some(b => b.startsWith('Nebbia') || b.startsWith('Vento pericoloso') || (precipMm > 20));
  if (unsafe) return { suit: 'unsafe', blockers };

  const hard = difficulty === 'hard' || difficulty === 'expert';
  if (blockers.length >= 2) return { suit: 'poor', blockers };
  if (blockers.length === 1 && hard) return { suit: 'poor', blockers };
  if (blockers.length === 1) return { suit: 'good', blockers };
  return { suit: 'great', blockers };
}

function summaryEmoji(suit: DayForecast['suitability']): string {
  return { great: '☀️', good: '⛅', poor: '🌧️', unsafe: '⛔' }[suit];
}

// ─── Date helpers (local, no UTC drift) ──────────────────────────────────────
function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysFromNow(date: string): number {
  const target = new Date(date + 'T12:00:00');
  const now = new Date();
  return Math.round((target.getTime() - now.getTime()) / 86_400_000);
}

// ─── In-memory cache: dedupes concurrent fetches per summit+date ──────────────
// 8 trail cards + the detail sheet would otherwise hammer Open-Meteo → 429.
const cache = new Map<string, Promise<DayForecast>>();
function cacheKey(trail: Trail, date: string): string {
  return `${trail.summitLat},${trail.summitLng},${date}`;
}

// ─── Generic mock (last resort, when even climatology fails) ──────────────────
function mockForecast(date: string, trail: Trail): DayForecast {
  const { suit, blockers } = suitability(3, 20, 'low', trail.difficulty);
  return {
    date,
    summaryEmoji: summaryEmoji(suit),
    maxTempC: 17,
    minTempC: 10,
    precipMm: 3,
    maxWindKph: 20,
    fogRisk: 'low',
    suitability: suit,
    blockers,
    hours: [],
    source: 'mock',
  };
}

// ─── Seasonal climatology (real historical data for far-out dates) ───────────
// For a hike date >15 days away we can't forecast it. Instead we pull the same
// calendar window from the previous year's archive and average it → "media
// storica di agosto", which is honest and far better than a hardcoded mock.
async function seasonalForecast(trail: Trail, date: string): Promise<DayForecast> {
  try {
    const d = new Date(date + 'T12:00:00');
    const prevYear = d.getFullYear() - 1;
    const start = ymd(new Date(prevYear, d.getMonth(), d.getDate() - 3));
    const end   = ymd(new Date(prevYear, d.getMonth(), d.getDate() + 3));

    const url = new URL('https://archive-api.open-meteo.com/v1/archive');
    url.searchParams.set('latitude', String(trail.summitLat));
    url.searchParams.set('longitude', String(trail.summitLng));
    url.searchParams.set('elevation', String(trail.summitElevationM));
    url.searchParams.set('start_date', start);
    url.searchParams.set('end_date', end);
    url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,cloud_cover_mean');
    url.searchParams.set('timezone', 'Atlantic/Madeira');
    url.searchParams.set('wind_speed_unit', 'kmh');

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Archive ${res.status}`);
    const json = await res.json() as {
      daily: {
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        wind_speed_10m_max: number[];
        cloud_cover_mean: number[];
      };
    };

    const { temperature_2m_max, temperature_2m_min, precipitation_sum, wind_speed_10m_max, cloud_cover_mean } = json.daily;
    const avg = (a: number[]) => a.filter(n => n != null).reduce((s, n) => s + n, 0) / Math.max(1, a.filter(n => n != null).length);

    const maxTemp = avg(temperature_2m_max);
    const minTemp = avg(temperature_2m_min);
    const precip  = avg(precipitation_sum);
    const wind    = avg(wind_speed_10m_max);
    const cloud   = avg(cloud_cover_mean);

    // No hourly visibility in the archive daily set → infer fog from cloud + rain.
    const fog = fogRisk(cloud, precip > 8 ? 1000 : 5000);
    const { suit, blockers } = suitability(precip, Math.round(wind), fog, trail.difficulty);

    return {
      date,
      summaryEmoji: summaryEmoji(suit),
      maxTempC: Math.round(maxTemp * 10) / 10,
      minTempC: Math.round(minTemp * 10) / 10,
      precipMm: Math.round(precip * 10) / 10,
      maxWindKph: Math.round(wind),
      fogRisk: fog,
      suitability: suit,
      blockers,
      hours: [],
      source: 'seasonal',
    };
  } catch {
    return mockForecast(date, trail);
  }
}

// ─── Live forecast from Open-Meteo (≤15 days ahead) ───────────────────────────
async function liveForecast(trail: Trail, date: string): Promise<DayForecast> {
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(trail.summitLat));
    url.searchParams.set('longitude', String(trail.summitLng));
    url.searchParams.set('elevation', String(trail.summitElevationM));
    url.searchParams.set('hourly', HOURLY_VARS);
    url.searchParams.set('timezone', 'Atlantic/Madeira');
    url.searchParams.set('forecast_days', '16');
    url.searchParams.set('wind_speed_unit', 'kmh');

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const json = await res.json() as {
      hourly: {
        time: string[];
        temperature_2m: number[];
        precipitation: number[];
        wind_speed_10m: number[];
        cloud_cover: number[];
        visibility: number[];
      };
    };

    const { time, temperature_2m, precipitation, wind_speed_10m, cloud_cover, visibility } = json.hourly;

    const dayHours: HourlyForecast[] = time
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.startsWith(date))
      .map(({ t, i }) => ({
        time: t,
        tempC: temperature_2m[i],
        precipMm: precipitation[i],
        windKph: wind_speed_10m[i],
        cloudCover: cloud_cover[i],
        visibility: visibility[i],
      }));

    if (dayHours.length === 0) return seasonalForecast(trail, date);

    const maxTemp = Math.max(...dayHours.map(h => h.tempC));
    const minTemp = Math.min(...dayHours.map(h => h.tempC));
    const totalPrecip = dayHours.reduce((s, h) => s + h.precipMm, 0);
    const maxWind = Math.max(...dayHours.map(h => h.windKph));

    const hikingHours = dayHours.filter(h => {
      const hr = new Date(h.time).getHours();
      return hr >= 7 && hr <= 16;
    });
    const worstVis = hikingHours.length ? Math.min(...hikingHours.map(h => h.visibility)) : 9999;
    const maxCloud = hikingHours.length ? Math.max(...hikingHours.map(h => h.cloudCover)) : 0;
    const fog = fogRisk(maxCloud, worstVis);

    const { suit, blockers } = suitability(totalPrecip, maxWind, fog, trail.difficulty);

    return {
      date,
      summaryEmoji: summaryEmoji(suit),
      maxTempC: Math.round(maxTemp * 10) / 10,
      minTempC: Math.round(minTemp * 10) / 10,
      precipMm: Math.round(totalPrecip * 10) / 10,
      maxWindKph: Math.round(maxWind),
      fogRisk: fog,
      suitability: suit,
      blockers,
      hours: dayHours,
      source: 'open-meteo',
    };
  } catch {
    return seasonalForecast(trail, date);
  }
}

// ─── Public entry: routes to live vs seasonal, with dedup cache ──────────────
export async function fetchSummitForecast(trail: Trail, date: string): Promise<DayForecast> {
  const key = cacheKey(trail, date);
  const hit = cache.get(key);
  if (hit) return hit;

  const ahead = daysFromNow(date);
  const promise = ahead > FORECAST_HORIZON_DAYS
    ? seasonalForecast(trail, date)
    : liveForecast(trail, date);

  cache.set(key, promise);
  // On rejection, drop from cache so a later retry can succeed.
  promise.catch(() => cache.delete(key));
  return promise;
}
