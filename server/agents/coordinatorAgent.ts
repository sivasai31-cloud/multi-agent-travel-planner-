import { Type } from '@google/genai';
import type {
  BudgetBreakdown,
  CoordinatorEvaluation,
  DaySchedule,
  DestinationReport,
  HotelOption,
  TripRequest,
} from '../../shared/types';
import { calculateTripNights } from '../schemas/tripSchemas';
import { generateStructuredJson } from '../services/geminiClient';

export interface CoordinatorDispatchPlan {
  destinationDirective: string;
  hotelDirective: string;
  budgetDirective: string;
  itineraryDirective: string;
  initialMaxNightlyHotel: number;
}

interface GeminiCoordinatorEvalPayload {
  destinationSuitable: boolean;
  accommodationSuitable: boolean;
  itineraryFeasible: boolean;
  summary: string;
  recommendations: string[];
  conflictsResolved: string[];
  needsRevision: boolean;
  revisionTarget: 'none' | 'hotel' | 'itinerary' | 'both';
  revisionInstruction: string;
}

export function createCoordinatorDispatch(
  request: TripRequest
): CoordinatorDispatchPlan {
  const nights = calculateTripNights(request.departureDate, request.returnDate);
  const perNightGuide = Math.max(35, Math.floor((request.totalBudget * 0.35) / nights));

  return {
    destinationDirective: `Curate attractions in ${request.destination} tailored to ${request.travelStyle} pace and interests (${request.preferredActivities.join(', ')}) for ${request.travelers} traveler(s).`,
    hotelDirective: `Identify ${request.accommodationType} options near central attractions under ~$${perNightGuide}/night (${nights} nights).`,
    budgetDirective: `Audit transport from ${request.startingLocation}, lodging, meals, activities, and protect a 7% emergency reserve within $${request.totalBudget}.`,
    itineraryDirective: `Sequence attractions geographically across ${nights + 1} days, balancing travel time, meals, and weather conditions.`,
    initialMaxNightlyHotel: perNightGuide,
  };
}

export async function evaluateMultiAgentOutputs(params: {
  request: TripRequest;
  destinationReport: DestinationReport;
  hotels: HotelOption[];
  budget: BudgetBreakdown;
  itinerary: DaySchedule[];
  revisionsTriggered: number;
}): Promise<{
  evaluation: CoordinatorEvaluation;
  needsRevision: boolean;
  revisionTarget: 'none' | 'hotel' | 'itinerary' | 'both';
  revisionInstruction: string;
}> {
  const {
    request,
    destinationReport,
    hotels,
    budget,
    itinerary,
    revisionsTriggered,
  } = params;

  const selectedHotel = hotels.find((h) => h.selected) ?? hotels[0];
  const prompt = `
Review and reconcile the combined outputs from the 4 specialist agents:

User Request:
- From ${request.startingLocation} to ${request.destination} (${request.departureDate} to ${request.returnDate})
- Travelers: ${request.travelers}, Budget: $${request.totalBudget} USD, Style: ${request.travelStyle}, Lodging: ${request.accommodationType}

1. Destination Agent: ${destinationReport.destinationName} (${destinationReport.attractions.length} attractions, weather: ${destinationReport.weatherSummary.summary})
2. Hotel Agent: Selected "${selectedHotel?.name}" at $${selectedHotel?.pricePerNight}/night ($${selectedHotel?.totalStayCost} total), ${selectedHotel?.distanceFromAttractionsKm} km from center.
3. Budget Agent: Total Estimated Cost = $${budget.totalEstimatedCost} vs User Budget = $${budget.totalUserBudget} (Remaining: $${budget.remainingBudget}, Within Budget: ${budget.withinBudget}).
4. Itinerary Agent: ${itinerary.length} scheduled days, average daily spend ~$${Math.round(itinerary.reduce((s, d) => s + d.estimatedDailyExpenses, 0) / Math.max(1, itinerary.length))}.

Current revision cycle: ${revisionsTriggered} (Max allowed: 2).

Tasks:
- Check budget feasibility, destination suitability, accommodation suitability, and itinerary pacing.
- Note any conflicts (e.g., over-budget accommodation, weather mismatch, overly packed day) and state how they were resolved or if a revision is needed (only request revision if withinBudget is false or there is a clear conflict and revisionsTriggered < 2).
- Provide a crisp executive coordinator summary and 3 actionable traveler recommendations.
`;

  const aiEval = await generateStructuredJson<GeminiCoordinatorEvalPayload>({
    systemInstruction:
      'You are the Coordinator Agent. Critically audit and reconcile the outputs of Destination, Hotel, Budget, and Itinerary agents so the final travel plan is cohesive, realistic, and budget-compliant.',
    prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        destinationSuitable: { type: Type.BOOLEAN },
        accommodationSuitable: { type: Type.BOOLEAN },
        itineraryFeasible: { type: Type.BOOLEAN },
        summary: { type: Type.STRING },
        recommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        conflictsResolved: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        needsRevision: { type: Type.BOOLEAN },
        revisionTarget: { type: Type.STRING },
        revisionInstruction: { type: Type.STRING },
      },
      required: [
        'destinationSuitable',
        'accommodationSuitable',
        'itineraryFeasible',
        'summary',
        'recommendations',
        'conflictsResolved',
        'needsRevision',
        'revisionTarget',
        'revisionInstruction',
      ],
    },
  });

  const forceRevisionForBudget = !budget.withinBudget && revisionsTriggered < 2;
  const needsRevision =
    (aiEval.needsRevision || forceRevisionForBudget) && revisionsTriggered < 2;

  const target: 'none' | 'hotel' | 'itinerary' | 'both' = !needsRevision
    ? 'none'
    : ['hotel', 'itinerary', 'both'].includes(aiEval.revisionTarget)
      ? (aiEval.revisionTarget as 'hotel' | 'itinerary' | 'both')
      : 'both';

  return {
    evaluation: {
      budgetFeasible: budget.withinBudget,
      destinationSuitable: aiEval.destinationSuitable,
      accommodationSuitable: aiEval.accommodationSuitable,
      itineraryFeasible: aiEval.itineraryFeasible,
      revisionsTriggered,
      summary: aiEval.summary,
      recommendations: aiEval.recommendations,
      conflictsResolved: aiEval.conflictsResolved,
    },
    needsRevision,
    revisionTarget: target,
    revisionInstruction:
      aiEval.revisionInstruction ||
      `Adjust costs to ensure total stays under $${request.totalBudget} USD.`,
  };
}
