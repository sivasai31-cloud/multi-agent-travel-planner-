import { Type } from '@google/genai';
import type {
  DestinationReport,
  TripRequest,
  WeatherSummary,
} from '../../shared/types';
import { generateStructuredJson } from '../services/geminiClient';
import { fetchNearbyAttractions } from '../tools/destinationTool';
import { geocodeLocation } from '../tools/mapsTool';
import { fetchDestinationWeather } from '../tools/weatherTool';

interface GeminiDestinationPayload {
  destinationName: string;
  country: string;
  attractions: Array<{
    name: string;
    category: string;
    description: string;
    estimatedCost: number;
    latOffset: number;
    lngOffset: number;
    reason: string;
  }>;
  recommendedActivities: Array<{
    name: string;
    type: 'adventure' | 'cultural' | 'historical' | 'recreational';
    durationHours: number;
    estimatedCost: number;
  }>;
  bestVisitingSeason: string;
  estimatedLocalTravelExpenses: number;
  reasons: string[];
}

export async function runDestinationAgent(params: {
  request: TripRequest;
  coordinatorDirective: string;
  revisionFeedback?: string;
}): Promise<DestinationReport> {
  const { request, coordinatorDirective, revisionFeedback } = params;

  const geo = await geocodeLocation(request.destination);
  const [weather, nearbyPlaces] = await Promise.all([
    fetchDestinationWeather({
      lat: geo.lat,
      lng: geo.lng,
      departureDate: request.departureDate,
      returnDate: request.returnDate,
    }),
    fetchNearbyAttractions(geo.lat, geo.lng),
  ]);

  const placeListText =
    nearbyPlaces.length > 0
      ? nearbyPlaces
          .map(
            (p) =>
              `- ${p.title} (lat: ${p.lat.toFixed(4)}, lng: ${p.lng.toFixed(4)}, ~${Math.round(p.distanceMeters)}m from center)`
          )
          .join('\n')
      : 'No GeoSearch results returned; recommend authentic real-world landmarks for this destination.';

  const prompt = `
Evaluate and recommend a destination travel profile for:
- Requested Destination: ${request.destination}
- Starting Location: ${request.startingLocation}
- Travel Dates: ${request.departureDate} to ${request.returnDate}
- Travelers: ${request.travelers}
- Total Budget: $${request.totalBudget} USD
- Style: ${request.travelStyle}
- Preferred Activities: ${request.preferredActivities.join(', ')}

Coordinator Directive: ${coordinatorDirective}
${revisionFeedback ? `Revision Request from Coordinator: ${revisionFeedback}` : ''}

Live Geocoded Center: ${geo.displayName} (${geo.lat}, ${geo.lng})
Live Weather Telemetry: ${weather.summary} | ${weather.precipitationNote}
Verified Nearby Places (Wikipedia GeoSearch):
${placeListText}

Instructions:
1. Provide 5-6 distinct attractions suited to the traveler's style and weather conditions. Use real landmarks from the list above where relevant (keeping latOffset/lngOffset small, within -0.05 to +0.05 of center).
2. Provide 4-6 recommended activities across adventure, cultural, historical, and recreational categories with realistic per-group USD costs.
3. Estimate total local public transit/taxi expenses in USD for the trip duration for ${request.travelers} traveler(s).
4. Explain clear reasons why each attraction and season fits this trip.
`;

  const aiResult = await generateStructuredJson<GeminiDestinationPayload>({
    systemInstruction:
      'You are the Destination Agent in a multi-agent travel team. Provide accurate, practical destination research grounded in the provided geographic and weather data. Never invent unrealistic pricing.',
    prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        destinationName: { type: Type.STRING },
        country: { type: Type.STRING },
        attractions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              estimatedCost: { type: Type.NUMBER },
              latOffset: { type: Type.NUMBER },
              lngOffset: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: [
              'name',
              'category',
              'description',
              'estimatedCost',
              'latOffset',
              'lngOffset',
              'reason',
            ],
          },
        },
        recommendedActivities: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              type: { type: Type.STRING },
              durationHours: { type: Type.NUMBER },
              estimatedCost: { type: Type.NUMBER },
            },
            required: ['name', 'type', 'durationHours', 'estimatedCost'],
          },
        },
        bestVisitingSeason: { type: Type.STRING },
        estimatedLocalTravelExpenses: { type: Type.NUMBER },
        reasons: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'destinationName',
        'country',
        'attractions',
        'recommendedActivities',
        'bestVisitingSeason',
        'estimatedLocalTravelExpenses',
        'reasons',
      ],
    },
  });

  const baseLat = geo.lat || 40.4168;
  const baseLng = geo.lng || -3.7038;

  const attractions = aiResult.attractions.map((attr) => {
    const matched = nearbyPlaces.find(
      (p) =>
        p.title.toLowerCase().includes(attr.name.toLowerCase()) ||
        attr.name.toLowerCase().includes(p.title.toLowerCase())
    );
    return {
      name: attr.name,
      category: attr.category,
      description: attr.description,
      estimatedCost: Math.max(0, Math.round(attr.estimatedCost)),
      lat: matched ? matched.lat : baseLat + Math.max(-0.08, Math.min(0.08, attr.latOffset)),
      lng: matched ? matched.lng : baseLng + Math.max(-0.08, Math.min(0.08, attr.lngOffset)),
      reason: attr.reason,
      source: (matched ? 'live_places' : 'ai_curated') as 'live_places' | 'ai_curated',
    };
  });

  const normalizedWeather: WeatherSummary = weather;

  return {
    destinationName: aiResult.destinationName || geo.name || request.destination,
    country: aiResult.country || geo.country || 'International',
    coordinates: { lat: baseLat, lng: baseLng },
    attractions,
    recommendedActivities: aiResult.recommendedActivities.map((act) => ({
      name: act.name,
      type: (['adventure', 'cultural', 'historical', 'recreational'].includes(act.type)
        ? act.type
        : 'cultural') as 'adventure' | 'cultural' | 'historical' | 'recreational',
      durationHours: Math.max(0.5, Number(act.durationHours) || 2),
      estimatedCost: Math.max(0, Math.round(act.estimatedCost)),
    })),
    bestVisitingSeason: aiResult.bestVisitingSeason,
    weatherSummary: normalizedWeather,
    estimatedLocalTravelExpenses: Math.max(
      15,
      Math.round(aiResult.estimatedLocalTravelExpenses)
    ),
    reasons: aiResult.reasons,
  };
}
