import { Type } from '@google/genai';
import type {
  BudgetBreakdown,
  DaySchedule,
  DestinationReport,
  HotelOption,
  ItineraryActivity,
  TripRequest,
} from '../../shared/types';
import { calculateTripDays } from '../schemas/tripSchemas';
import { calculateDayEstimatedExpense } from '../services/budgetService';
import { generateStructuredJson } from '../services/geminiClient';

interface GeminiItineraryPayload {
  days: Array<{
    dayNumber: number;
    theme: string;
    morningActivities: Array<{
      title: string;
      location: string;
      durationHours: number;
      estimatedCost: number;
      notes: string;
    }>;
    afternoonActivities: Array<{
      title: string;
      location: string;
      durationHours: number;
      estimatedCost: number;
      notes: string;
    }>;
    eveningActivities: Array<{
      title: string;
      location: string;
      durationHours: number;
      estimatedCost: number;
      notes: string;
    }>;
    foodRecommendations: Array<{
      meal: 'Breakfast' | 'Lunch' | 'Dinner';
      venue: string;
      cuisine: string;
      estimatedCost: number;
    }>;
    travelDuration: string;
  }>;
}

function addDaysIso(dateStr: string, offset: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export async function runItineraryAgent(params: {
  request: TripRequest;
  destinationReport: DestinationReport;
  selectedHotel?: HotelOption;
  budget: BudgetBreakdown;
  coordinatorDirective: string;
  revisionFeedback?: string;
}): Promise<DaySchedule[]> {
  const {
    request,
    destinationReport,
    selectedHotel,
    budget,
    coordinatorDirective,
    revisionFeedback,
  } = params;

  const numDays = calculateTripDays(request.departureDate, request.returnDate);
  const dailySpendCap = Math.max(
    30,
    Math.round((budget.activityBudget + budget.foodBudget) / numDays)
  );

  const attractionsSummary = destinationReport.attractions
    .map(
      (a) =>
        `- ${a.name} (${a.category}, ~$${a.estimatedCost}, lat:${a.lat.toFixed(4)}, lng:${a.lng.toFixed(4)})`
    )
    .join('\n');

  const prompt = `
Build a practical ${numDays}-day travel itinerary for ${destinationReport.destinationName}, ${destinationReport.country}.
- Dates: ${request.departureDate} to ${request.returnDate}
- Travelers: ${request.travelers}
- Base Hotel: ${selectedHotel?.name ?? 'Central district'} (${selectedHotel?.location ?? 'City Center'})
- Weather Forecast: ${destinationReport.weatherSummary.summary} | ${destinationReport.weatherSummary.precipitationNote}
- Preferred Activities: ${request.preferredActivities.join(', ')}
- Daily Combined Food + Activity Target: <= $${dailySpendCap} USD/day (Total Activity Budget: $${budget.activityBudget}, Food Budget: $${budget.foodBudget})

Coordinator Directive: ${coordinatorDirective}
${revisionFeedback ? `Revision Request from Coordinator/Budget Agent: ${revisionFeedback}` : ''}

Available Attractions to cluster geographically by day:
${attractionsSummary}

Instructions:
1. Create exactly ${numDays} day(s) numbered 1 to ${numDays}.
2. Cluster nearby attractions on the same day to minimize transit time.
3. Include realistic morning, afternoon, and evening activities with breaks and relaxation time.
4. Include 3 meals (Breakfast, Lunch, Dinner) per day with realistic local venue types and total group cost in USD.
5. Respect weather guidance and keep daily expenses within the target cap.
`;

  const aiResult = await generateStructuredJson<GeminiItineraryPayload>({
    systemInstruction:
      'You are the Itinerary Agent. Design geographically logical, relaxed, realistic day-wise schedules with meals, breaks, opening-hour awareness, and accurate USD cost estimates.',
    prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        days: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              dayNumber: { type: Type.NUMBER },
              theme: { type: Type.STRING },
              morningActivities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    location: { type: Type.STRING },
                    durationHours: { type: Type.NUMBER },
                    estimatedCost: { type: Type.NUMBER },
                    notes: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'location',
                    'durationHours',
                    'estimatedCost',
                    'notes',
                  ],
                },
              },
              afternoonActivities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    location: { type: Type.STRING },
                    durationHours: { type: Type.NUMBER },
                    estimatedCost: { type: Type.NUMBER },
                    notes: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'location',
                    'durationHours',
                    'estimatedCost',
                    'notes',
                  ],
                },
              },
              eveningActivities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    location: { type: Type.STRING },
                    durationHours: { type: Type.NUMBER },
                    estimatedCost: { type: Type.NUMBER },
                    notes: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'location',
                    'durationHours',
                    'estimatedCost',
                    'notes',
                  ],
                },
              },
              foodRecommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    meal: { type: Type.STRING },
                    venue: { type: Type.STRING },
                    cuisine: { type: Type.STRING },
                    estimatedCost: { type: Type.NUMBER },
                  },
                  required: ['meal', 'venue', 'cuisine', 'estimatedCost'],
                },
              },
              travelDuration: { type: Type.STRING },
            },
            required: [
              'dayNumber',
              'theme',
              'morningActivities',
              'afternoonActivities',
              'eveningActivities',
              'foodRecommendations',
              'travelDuration',
            ],
          },
        },
      },
      required: ['days'],
    },
  });

  const attachCoords = (
    items: GeminiItineraryPayload['days'][number]['morningActivities'],
    slot: 'Morning' | 'Afternoon' | 'Evening',
    dayNumber: number
  ): ItineraryActivity[] =>
    items.map((item, idx) => {
      const matched = destinationReport.attractions.find(
        (a) =>
          item.title.toLowerCase().includes(a.name.toLowerCase()) ||
          item.location.toLowerCase().includes(a.name.toLowerCase())
      );
      return {
        id: `d${dayNumber}-${slot.toLowerCase()}-${idx + 1}`,
        timeSlot: slot,
        title: item.title,
        location: item.location,
        durationHours: Math.max(0.5, Number(item.durationHours) || 1.5),
        estimatedCost: Math.max(0, Math.round(item.estimatedCost)),
        notes: item.notes,
        lat: matched?.lat,
        lng: matched?.lng,
      };
    });

  return aiResult.days.slice(0, numDays).map((day, idx) => {
    const dayNumber = idx + 1;
    const baseDay: DaySchedule = {
      dayNumber,
      date: addDaysIso(request.departureDate, idx),
      theme: day.theme,
      morningActivities: attachCoords(day.morningActivities, 'Morning', dayNumber),
      afternoonActivities: attachCoords(day.afternoonActivities, 'Afternoon', dayNumber),
      eveningActivities: attachCoords(day.eveningActivities, 'Evening', dayNumber),
      foodRecommendations: day.foodRecommendations.map((f) => ({
        meal: (['Breakfast', 'Lunch', 'Dinner'].includes(f.meal)
          ? f.meal
          : 'Lunch') as 'Breakfast' | 'Lunch' | 'Dinner',
        venue: f.venue,
        cuisine: f.cuisine,
        estimatedCost: Math.max(0, Math.round(f.estimatedCost)),
      })),
      travelDuration: day.travelDuration,
      estimatedDailyExpenses: 0,
    };

    return {
      ...baseDay,
      estimatedDailyExpenses: calculateDayEstimatedExpense(baseDay),
    };
  });
}
