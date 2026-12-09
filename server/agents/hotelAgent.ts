import { Type } from '@google/genai';
import type {
  DestinationReport,
  HotelOption,
  TripRequest,
} from '../../shared/types';
import { calculateTripNights } from '../schemas/tripSchemas';
import { generateStructuredJson } from '../services/geminiClient';
import { fetchNearbyLodging } from '../tools/hotelTool';
import { geocodeLocation, haversineDistanceKm } from '../tools/mapsTool';

interface GeminiHotelPayload {
  options: Array<{
    name: string;
    type: string;
    location: string;
    estimatedPricePerNight: number;
    amenities: string[];
    latOffset: number;
    lngOffset: number;
    rationale: string;
  }>;
}

export async function runHotelAgent(params: {
  request: TripRequest;
  destinationReport?: DestinationReport;
  maxNightlyBudget?: number;
  coordinatorDirective: string;
  revisionFeedback?: string;
}): Promise<HotelOption[]> {
  const {
    request,
    destinationReport,
    maxNightlyBudget,
    coordinatorDirective,
    revisionFeedback,
  } = params;

  const nights = calculateTripNights(request.departureDate, request.returnDate);
  let centerLat = destinationReport?.coordinates.lat ?? 0;
  let centerLng = destinationReport?.coordinates.lng ?? 0;

  if (centerLat === 0 && centerLng === 0) {
    const geo = await geocodeLocation(request.destination);
    centerLat = geo.lat;
    centerLng = geo.lng;
  }

  const osmHotels = await fetchNearbyLodging({
    lat: centerLat,
    lng: centerLng,
    accommodationType: request.accommodationType,
  });

  const effectiveNightlyCap =
    maxNightlyBudget ??
    Math.max(45, Math.floor((request.totalBudget * 0.36) / nights));

  const osmText =
    osmHotels.length > 0
      ? osmHotels
          .map(
            (h) =>
              `- ${h.name} (type: ${h.type}, lat: ${h.lat.toFixed(4)}, lng: ${h.lng.toFixed(4)}${h.website ? `, website: ${h.website}` : ''})`
          )
          .join('\n')
      : 'No OSM Overpass properties returned; recommend realistic neighborhood lodging options for this destination.';

  const prompt = `
Recommend 3 distinct accommodation options in ${request.destination} for ${request.travelers} traveler(s) staying ${nights} night(s) (${request.departureDate} to ${request.returnDate}).

Preferences:
- Requested Accommodation Type: ${request.accommodationType}
- Travel Style: ${request.travelStyle}
- Total Trip Budget: $${request.totalBudget} USD
- Target Max Nightly Budget: $${effectiveNightlyCap} USD/night (total stay <= $${effectiveNightlyCap * nights} USD)

Coordinator Directive: ${coordinatorDirective}
${revisionFeedback ? `Revision Request (CRITICAL — reduce accommodation spend or adjust proximity): ${revisionFeedback}` : ''}

Real Nearby Lodging from OpenStreetMap Overpass:
${osmText}

Instructions:
1. Return 3 realistic options (e.g., 1 best-value central match, 1 budget-saver option well under $${effectiveNightlyCap}/night, and 1 comfort upgrade within or near target cap).
2. Prefer real property names from the OpenStreetMap list above whenever available.
3. Ensure at least 2 options have estimatedPricePerNight <= $${effectiveNightlyCap}.
4. Do NOT fabricate star ratings or booking links; provide honest estimatedPricePerNight in USD for ${request.travelers} guest(s) per night.
`;

  const aiResult = await generateStructuredJson<GeminiHotelPayload>({
    systemInstruction:
      'You are the Hotel Agent in a multi-agent travel planning team. Compare realistic accommodations, balance location proximity with nightly budget limits, and never exceed the target nightly cap on your primary recommendation.',
    prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        options: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              type: { type: Type.STRING },
              location: { type: Type.STRING },
              estimatedPricePerNight: { type: Type.NUMBER },
              amenities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              latOffset: { type: Type.NUMBER },
              lngOffset: { type: Type.NUMBER },
              rationale: { type: Type.STRING },
            },
            required: [
              'name',
              'type',
              'location',
              'estimatedPricePerNight',
              'amenities',
              'latOffset',
              'lngOffset',
              'rationale',
            ],
          },
        },
      },
      required: ['options'],
    },
  });

  const baseLat = centerLat || 40.4168;
  const baseLng = centerLng || -3.7038;
  const primaryAttraction = destinationReport?.attractions?.[0];

  const mapped: HotelOption[] = aiResult.options.slice(0, 4).map((opt, idx) => {
    const matched = osmHotels.find(
      (h) =>
        h.name.toLowerCase().includes(opt.name.toLowerCase()) ||
        opt.name.toLowerCase().includes(h.name.toLowerCase())
    );
    const lat = matched
      ? matched.lat
      : baseLat + Math.max(-0.04, Math.min(0.04, opt.latOffset));
    const lng = matched
      ? matched.lng
      : baseLng + Math.max(-0.04, Math.min(0.04, opt.lngOffset));

    const refLat = primaryAttraction?.lat ?? baseLat;
    const refLng = primaryAttraction?.lng ?? baseLng;
    const distanceKm = haversineDistanceKm(lat, lng, refLat, refLng);

    const pricePerNight = Math.max(22, Math.round(opt.estimatedPricePerNight));

    return {
      id: `hotel-${idx + 1}`,
      name: opt.name,
      type: opt.type || request.accommodationType,
      location: opt.location,
      pricePerNight,
      totalStayCost: pricePerNight * nights,
      rating: null,
      ratingVerified: false,
      amenities: opt.amenities.slice(0, 5),
      distanceFromAttractionsKm: distanceKm,
      bookingLink: matched?.website ?? null,
      lat,
      lng,
      source: (matched ? 'osm_overpass' : 'ai_estimated') as
        | 'osm_overpass'
        | 'ai_estimated',
      selected: false,
    };
  });

  // Select the best option that fits within effectiveNightlyCap (or cheapest if all exceed)
  const affordable = mapped
    .filter((h) => h.pricePerNight <= effectiveNightlyCap)
    .sort((a, b) => a.distanceFromAttractionsKm - b.distanceFromAttractionsKm);

  const chosen =
    affordable[0] ??
    [...mapped].sort((a, b) => a.pricePerNight - b.pricePerNight)[0];

  return mapped.map((h) => ({
    ...h,
    selected: chosen ? h.id === chosen.id : false,
  }));
}
