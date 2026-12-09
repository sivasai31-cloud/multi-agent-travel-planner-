export interface GeocodedPlace {
  name: string;
  displayName: string;
  country: string;
  lat: number;
  lng: number;
  source: 'nominatim_live' | 'fallback_unresolved';
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function estimateTransitMode(distanceKm: number): {
  mode: 'Flight' | 'Rail or Regional Coach' | 'Regional Drive';
  estimatedHours: number;
} {
  if (distanceKm > 750) {
    return {
      mode: 'Flight',
      estimatedHours: Math.max(1.5, Math.round((distanceKm / 780 + 1.5) * 10) / 10),
    };
  }
  if (distanceKm > 220) {
    return {
      mode: 'Rail or Regional Coach',
      estimatedHours: Math.max(1.5, Math.round((distanceKm / 110) * 10) / 10),
    };
  }
  return {
    mode: 'Regional Drive',
    estimatedHours: Math.max(0.5, Math.round((distanceKm / 70) * 10) / 10),
  };
}

const geocodeCache = new Map<string, Promise<GeocodedPlace>>();

export async function geocodeLocation(query: string): Promise<GeocodedPlace> {
  const key = query.trim().toLowerCase();
  const cached = geocodeCache.get(key);
  if (cached) return cached;

  const promise = (async (): Promise<GeocodedPlace> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '1');

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WayfarerTravelPlanner/1.0',
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`);
    }

    const data = (await res.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
      name?: string;
      address?: { country?: string };
    }>;

    const first = data[0];
    if (!first || !first.lat || !first.lon) {
      return {
        name: query,
        displayName: query,
        country: '',
        lat: 0,
        lng: 0,
        source: 'fallback_unresolved',
      };
    }

    return {
      name: first.name || query,
      displayName: first.display_name || query,
      country: first.address?.country || '',
      lat: Number(first.lat),
      lng: Number(first.lon),
      source: 'nominatim_live',
    };
  } catch {
    return {
      name: query,
      displayName: query,
      country: '',
      lat: 0,
      lng: 0,
      source: 'fallback_unresolved',
    };
    } finally {
      clearTimeout(timeout);
    }
  })();

  geocodeCache.set(key, promise);
  const result = await promise;
  if (result.source === 'fallback_unresolved') {
    geocodeCache.delete(key);
  }
  return result;
}
