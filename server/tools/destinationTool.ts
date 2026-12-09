export interface LiveAttractionSeed {
  title: string;
  lat: number;
  lng: number;
  distanceMeters: number;
}

export async function fetchNearbyAttractions(
  lat: number,
  lng: number
): Promise<LiveAttractionSeed[]> {
  if (lat === 0 && lng === 0) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('list', 'geosearch');
    url.searchParams.set('gscoord', `${lat}|${lng}`);
    url.searchParams.set('gsradius', '10000');
    url.searchParams.set('gslimit', '14');
    url.searchParams.set('format', 'json');

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WayfarerTravelPlanner/1.0',
      },
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: {
        geosearch?: Array<{
          title: string;
          lat: number;
          lon: number;
          dist: number;
        }>;
      };
    };

    return (data.query?.geosearch ?? []).map((item) => ({
      title: item.title,
      lat: item.lat,
      lng: item.lon,
      distanceMeters: item.dist,
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
