import type { DayForecast, HourlyForecast, Trail } from '../types';

// ─── Open-Meteo variables we need ────────────────────────────────────────────
const HOURLY_VARS = [
  'temperature_2m',
  'precipitation',
  'wind_speed_10m',
  'cloud_cover',
  'visibility',
].join(',');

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

// ─── Mock fallback (used in dev or when API fails) ───────────────────────────
function mockForecast(date: string, trail: Trail): DayForecast {
  const { suit: s, blockers } = suitability(3, 20, 'low', trail.difficulty);
  return {
    date,
    summaryEmoji: '⛅',
    maxTempC: 17,
    minTempC: 10,
    precipMm: 3,
    maxWindKph: 20,
    fogRisk: 'low',
    suitability: s,
    blockers,
    hours: [],
    source: 'mock',
  };
}

// ─── Real fetch from Open-Meteo ───────────────────────────────────────────────
export async function fetchSummitForecast(trail: Trail, date: string): Promise<DayForecast> {
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(trail.summitLat));
    url.searchParams.set('longitude', String(trail.summitLng));
    url.searchParams.set('elevation', String(trail.summitElevationM));
    url.searchParams.set('hourly', HOURLY_VARS);
    url.searchParams.set('timezone', 'Atlantic/Madeira');
    url.searchParams.set('forecast_days', '15');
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

    // Filter hours belonging to the requested date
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

    if (dayHours.length === 0) return mockForecast(date, trail);

    const maxTemp = Math.max(...dayHours.map(h => h.tempC));
    const minTemp = Math.min(...dayHours.map(h => h.tempC));
    const totalPrecip = dayHours.reduce((s, h) => s + h.precipMm, 0);
    const maxWind = Math.max(...dayHours.map(h => h.windKph));

    // Fog risk during hiking hours (7:00–16:00)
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
    return mockForecast(date, trail);
  }
}
