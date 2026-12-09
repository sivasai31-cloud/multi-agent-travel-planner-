import { Type } from '@google/genai';
import type {
  BudgetBreakdown,
  DestinationReport,
  HotelOption,
  TripRequest,
} from '../../shared/types';
import { calculateTripNights } from '../schemas/tripSchemas';
import {
  computeBudgetBreakdown,
  computeMaxNightlyAccommodation,
  reconcileWithinBudget,
} from '../services/budgetService';
import { generateStructuredJson } from '../services/geminiClient';
import {
  estimateTransitMode,
  geocodeLocation,
  haversineDistanceKm,
} from '../tools/mapsTool';

interface GeminiBudgetPayload {
  roundTripTransportEstimate: number;
  dailyFoodPerPerson: number;
  activitiesTotalEstimate: number;
  miscellaneousEstimate: number;
  costSavingAlternatives: string[];
  notes: string[];
}

export interface BudgetAgentResult {
  breakdown: BudgetBreakdown;
  requiresHotelRevision: boolean;
  requiresItineraryRevision: boolean;
  recommendedMaxNightlyHotel: number;
  recommendedActivityCap: number;
}

export async function runBudgetAgent(params: {
  request: TripRequest;
  destinationReport: DestinationReport;
  hotels: HotelOption[];
  coordinatorDirective: string;
  revisionMode?: boolean;
}): Promise<BudgetAgentResult> {
  const {
    request,
    destinationReport,
    hotels,
    coordinatorDirective,
    revisionMode,
  } = params;

  const nights = calculateTripNights(request.departureDate, request.returnDate);
  const days = nights + 1;
  const originGeo = await geocodeLocation(request.startingLocation);
  const distanceKm =
    originGeo.lat !== 0 && destinationReport.coordinates.lat !== 0
      ? haversineDistanceKm(
          originGeo.lat,
          originGeo.lng,
          destinationReport.coordinates.lat,
          destinationReport.coordinates.lng
        )
      : 1200;

  const transit = estimateTransitMode(distanceKm);
  const selectedHotel = hotels.find((h) => h.selected) ?? hotels[0];
  const hotelTotal = selectedHotel ? selectedHotel.totalStayCost : Math.round(request.totalBudget * 0.35);

  const attractionsCostSum = destinationReport.attractions.reduce(
    (sum, a) => sum + a.estimatedCost,
    0
  );

  const prompt = `
Analyze the travel budget and estimate realistic costs for:
- Route: ${request.startingLocation} to ${destinationReport.destinationName}, ${destinationReport.country} (~${distanceKm} km, primary mode: ${transit.mode})
- Duration: ${days} days / ${nights} nights
- Travelers: ${request.travelers}
- Total User Budget: $${request.totalBudget} USD
- Travel Style: ${request.travelStyle}
- Selected Accommodation: ${selectedHotel?.name ?? request.accommodationType} at $${selectedHotel?.pricePerNight ?? 0}/night ($${hotelTotal} total)
- Local Transit Estimate from Destination Agent: $${destinationReport.estimatedLocalTravelExpenses}
- Sum of Recommended Attractions: $${attractionsCostSum}

Coordinator Directive: ${coordinatorDirective}
${revisionMode ? 'REVISION PASS: User budget is tight. Prioritize realistic budget-friendly transit, local eateries, and free/low-cost attractions so the total stays strictly within budget.' : ''}

Provide realistic USD estimates for:
1. roundTripTransportEstimate (for all ${request.travelers} travelers combined)
2. dailyFoodPerPerson (USD per person per day)
3. activitiesTotalEstimate (for all ${request.travelers} travelers)
4. miscellaneousEstimate (local transit + SIM + tips + contingency fees)
5. 3 concrete cost-saving alternatives tailored to ${destinationReport.destinationName}.
`;

  const aiResult = await generateStructuredJson<GeminiBudgetPayload>({
    systemInstruction:
      'You are the Budget Agent. Estimate all travel costs accurately in USD, protect an emergency reserve, and never allow total costs to silently exceed the user budget.',
    prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        roundTripTransportEstimate: { type: Type.NUMBER },
        dailyFoodPerPerson: { type: Type.NUMBER },
        activitiesTotalEstimate: { type: Type.NUMBER },
        miscellaneousEstimate: { type: Type.NUMBER },
        costSavingAlternatives: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        notes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'roundTripTransportEstimate',
        'dailyFoodPerPerson',
        'activitiesTotalEstimate',
        'miscellaneousEstimate',
        'costSavingAlternatives',
        'notes',
      ],
    },
  });

  const transportationBudget = Math.max(
    40,
    Math.round(aiResult.roundTripTransportEstimate)
  );
  const foodBudget = Math.max(
    25 * request.travelers * days,
    Math.round(aiResult.dailyFoodPerPerson * request.travelers * days)
  );
  const activityBudget = Math.max(0, Math.round(aiResult.activitiesTotalEstimate));
  const miscellaneousExpenses = Math.max(
    destinationReport.estimatedLocalTravelExpenses,
    Math.round(aiResult.miscellaneousEstimate)
  );

  const rawBreakdown = computeBudgetBreakdown({
    totalUserBudget: request.totalBudget,
    travelers: request.travelers,
    nights,
    transportationBudget,
    accommodationBudget: hotelTotal,
    foodBudget,
    activityBudget,
    miscellaneousExpenses,
    costSavingAlternatives: aiResult.costSavingAlternatives,
    reconciliationNotes: [
      `Transit model: ${transit.mode} (~${distanceKm} km from ${request.startingLocation}).`,
      ...aiResult.notes,
    ],
  });

  const recommendedMaxNightlyHotel = computeMaxNightlyAccommodation({
    totalUserBudget: request.totalBudget,
    nights,
    transportationBudget,
    foodBudget: Math.min(foodBudget, Math.round(request.totalBudget * 0.25)),
    activityBudget: Math.min(activityBudget, Math.round(request.totalBudget * 0.15)),
    miscellaneousExpenses: Math.min(
      miscellaneousExpenses,
      Math.round(request.totalBudget * 0.1)
    ),
  });

  const requiresHotelRevision =
    !rawBreakdown.withinBudget &&
    selectedHotel != null &&
    selectedHotel.pricePerNight > recommendedMaxNightlyHotel;

  const requiresItineraryRevision = !rawBreakdown.withinBudget;

  // If this is already the final reconciliation pass, ensure final output never silently exceeds budget
  const finalBreakdown = revisionMode
    ? reconcileWithinBudget({
        totalUserBudget: request.totalBudget,
        travelers: request.travelers,
        nights,
        transportationBudget,
        accommodationBudget: hotelTotal,
        foodBudget,
        activityBudget,
        miscellaneousExpenses,
        costSavingAlternatives: aiResult.costSavingAlternatives,
        reconciliationNotes: rawBreakdown.reconciliationNotes,
      })
    : rawBreakdown;

  const recommendedActivityCap = Math.max(
    0,
    Math.round(finalBreakdown.activityBudget)
  );

  return {
    breakdown: finalBreakdown,
    requiresHotelRevision,
    requiresItineraryRevision,
    recommendedMaxNightlyHotel,
    recommendedActivityCap,
  };
}
