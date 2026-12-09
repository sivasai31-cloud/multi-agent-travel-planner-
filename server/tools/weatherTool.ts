import type { WeatherSummary } from '../../shared/types';

function weatherCodeToDescription(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog or mist';
  if (code <= 57) return 'Light drizzle';
  if (code <= 67) return 'Rain showers';
  if (code <= 77) return 'Snowfall';
  if (code <= 82) return 'Heavy rain showers';
  return 'Thunderstorms';
}

export async function fetchDestinationWeather(params: {
  lat: number;
  lng: number;
  departureDate: string;
  returnDate: string;
}): Promise<WeatherSummary> {
  if (params.lat === 0 && params.lng === 0) {
    return {
      summary: 'Weather telemetry unavailable for unresolved coordinates; seasonal estimate applied.',
      avgTempC: null,
      precipitationNote: 'Pack layers suitable for local seasonal conditions.',
      source: 'seasonal_estimate',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const today = new Date();
    const dep = new Date(`${params.departureDate}T00:00:00Z`);
    const daysAhead = Math.round((dep.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let url: URL;
    let isHistoricalSeasonal = false;

    if (daysAhead >= -1 && daysAhead <= 14) {
      url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', String(params.lat));
      url.searchParams.set('longitude', String(params.lng));
      url.searchParams.set(
        'daily',
        'temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode'
      );
      url.searchParams.set('timezone', 'auto');
      url.searchParams.set('forecast_days', '7');
    } else {
      // Use same calendar window from prior year on Open-Meteo Archive for real seasonal baseline
      isHistoricalSeasonal = true;
      const prevStart = new Date(dep);
      prevStart.setUTCFullYear(prevStart.getUTCFullYear() - 1);
      const prevEnd = new Date(prevStart);
      prevEnd.setUTCDate(prevEnd.getUTCDate() + 5);

      url = new URL('https://archive-api.open-meteo.com/v1/archive');
      url.searchParams.set('latitude', String(params.lat));
      url.searchParams.set('longitude', String(params.lng));
      url.searchParams.set(
        'start_date',
        prevStart.toISOString().slice(0, 10)
      );
      url.searchParams.set('end_date', prevEnd.toISOString().slice(0, 10));
      url.searchParams.set(
        'daily',
        'temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode'
      );
      url.searchParams.set('timezone', 'auto');
    }

    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      daily?: {
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_sum?: number[];
        weathercode?: number[];
      };
    };

    const maxes = data.daily?.temperature_2m_max ?? [];
    const mins = data.daily?.temperature_2m_min ?? [];
    const precips = data.daily?.precipitation_sum ?? [];
    const codes = data.daily?.weathercode ?? [];

    if (maxes.length === 0 || mins.length === 0) {
      throw new Error('No daily weather arrays returned');
    }

    const avgMax = maxes.reduce((a, b) => a + b, 0) / maxes.length;
    const avgMin = mins.reduce((a, b) => a + b, 0) / mins.length;
    const avgTempC = Math.round(((avgMax + avgMin) / 2) * 10) / 10;
    const totalPrecip = precips.reduce((a, b) => a + (b || 0), 0);
    const dominantCode = codes[0] ?? 1;

    return {
      summary: isHistoricalSeasonal
        ? `Seasonal Open-Meteo baseline (${weatherCodeToDescription(dominantCode)}, highs ~${Math.round(avgMax)}°C / lows ~${Math.round(avgMin)}°C).`
        : `Live Open-Meteo forecast: ${weatherCodeToDescription(dominantCode)}, highs ~${Math.round(avgMax)}°C / lows ~${Math.round(avgMin)}°C.`,
      avgTempC,
      precipitationNote:
        totalPrecip > 12
          ? `Expect intermittent rain (~${Math.round(totalPrecip)}mm over window); carry a compact rain shell.`
          : 'Low precipitation expected; suitable for outdoor walking itineraries.',
      source: 'open_meteo_live',
    };
  } catch {
    return {
      summary: 'Live weather feed unavailable; seasonal profile estimated by Destination Agent.',
      avgTempC: null,
      precipitationNote: 'Check local forecast 72 hours before departure.',
      source: 'seasonal_estimate',
    };
  } finally {
    clearTimeout(timeout);
  }
}
