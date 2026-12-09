export interface LiveLodgingSeed {
  name: string;
  type: string;
  lat: number;
  lng: number;
  website: string | null;
  source: 'amadeus_live' | 'osm_overpass';
}

export async function fetchNearbyLodging(params: {
  lat: number;
  lng: number;
  accommodationType: string;
}): Promise<LiveLodgingSeed[]> {
  if (params.lat === 0 && params.lng === 0) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const query = `[out:json][timeout:4];(node["tourism"~"hotel|hostel|guest_house|apartment|resort"](around:5000,${params.lat},${params.lng}););out 10;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'WayfarerTravelPlanner/1.0',
      },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!res.ok) return [];
    const data = (await res.json()) as {
      elements?: Array<{
        lat?: number;
        lon?: number;
        tags?: {
          name?: string;
          tourism?: string;
          website?: string;
        };
      }>;
    };

    const seeds: LiveLodgingSeed[] = [];
    for (const el of data.elements ?? []) {
      const name = el.tags?.name;
      if (!name || el.lat == null || el.lon == null) continue;
      seeds.push({
        name,
        type: el.tags?.tourism ?? params.accommodationType,
        lat: el.lat,
        lng: el.lon,
        website: el.tags?.website ?? null,
        source: 'osm_overpass',
      });
    }
    return seeds.slice(0, 8);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
