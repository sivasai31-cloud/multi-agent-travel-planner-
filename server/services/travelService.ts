import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { TravelPlan } from '../../shared/types';
import { recalculatePlanTotals } from './budgetService';

const dbPath =
  process.env.SQLITE_DB_PATH || path.resolve(process.cwd(), 'data', 'wayfarer.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS travel_plans (
    id TEXT PRIMARY KEY,
    destination TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    is_example_seed INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT NOT NULL
  );
`);

const SEED_SAMPLE_ID = 'sample-kyoto-reference';

function buildSampleReferencePlan(): TravelPlan {
  const basePlan: TravelPlan = {
    id: SEED_SAMPLE_ID,
    createdAt: '2026-10-01T09:00:00.000Z',
    updatedAt: '2026-10-01T09:02:15.000Z',
    isExampleSeed: true,
    request: {
      startingLocation: 'San Francisco, CA',
      destination: 'Kyoto, Japan',
      departureDate: '2026-11-10',
      returnDate: '2026-11-13',
      travelers: 2,
      totalBudget: 3800,
      travelStyle: 'Cultural',
      accommodationType: 'Boutique',
      preferredActivities: ['Historic Temples', 'Local Cuisine', 'Scenic Walks'],
    },
    destinationReport: {
      destinationName: 'Kyoto',
      country: 'Japan',
      coordinates: { lat: 35.0116, lng: 135.7681 },
      attractions: [
        {
          name: 'Kiyomizu-dera Temple',
          category: 'Historic Landmark',
          description: 'Hilltop wooden temple overlooking eastern Kyoto and maple valleys.',
          estimatedCost: 12,
          lat: 34.9949,
          lng: 135.785,
          reason: 'Peak autumn foliage views and walkable access from Higashiyama.',
          source: 'live_places',
        },
        {
          name: 'Fushimi Inari Taisha',
          category: 'Cultural Shrine',
          description: 'Iconic mountain shrine network lined with vermilion torii gates.',
          estimatedCost: 0,
          lat: 34.9671,
          lng: 135.7727,
          reason: 'Open 24 hours; ideal for early-morning photography without entry fees.',
          source: 'live_places',
        },
        {
          name: 'Nishiki Market',
          category: 'Culinary',
          description: 'Historic five-block covered street offering Kyoto pickles, matcha, and street bites.',
          estimatedCost: 45,
          lat: 35.005,
          lng: 135.7649,
          reason: 'Matches culinary preference while staying affordable.',
          source: 'live_places',
        },
        {
          name: 'Arashiyama Bamboo Grove & Tenryu-ji',
          category: 'Scenic Nature',
          description: 'Peaceful western district blending bamboo paths, river views, and Zen gardens.',
          estimatedCost: 16,
          lat: 35.0168,
          lng: 135.6713,
          reason: 'Geographically clustered western half-day excursion.',
          source: 'live_places',
        },
      ],
      recommendedActivities: [
        {
          name: 'Higashiyama Dawn Heritage Walk',
          type: 'historical',
          durationHours: 2.5,
          estimatedCost: 0,
        },
        {
          name: 'Traditional Matcha Tea Ceremony',
          type: 'cultural',
          durationHours: 1.5,
          estimatedCost: 70,
        },
        {
          name: 'Kamo River Evening Stroll',
          type: 'recreational',
          durationHours: 1.5,
          estimatedCost: 0,
        },
      ],
      bestVisitingSeason: 'Autumn (late October – late November) for mild temperatures and foliage.',
      weatherSummary: {
        summary: 'Sample reference seasonal profile: crisp autumn days, highs ~17°C / lows ~8°C.',
        avgTempC: 12.5,
        precipitationNote: 'Generally dry; bring a light windproof jacket for evenings.',
        source: 'seasonal_estimate',
      },
      estimatedLocalTravelExpenses: 95,
      reasons: [
        'Dense rail and bus network keeps local transit expenses predictable.',
        'Abundant free shrine grounds balance higher-end culinary experiences.',
      ],
    },
    hotels: [
      {
        id: 'hotel-1',
        name: 'Hotel Kanra Kyoto',
        type: 'Boutique',
        location: 'Shimogyo Ward, near Gojo Station',
        pricePerNight: 215,
        totalStayCost: 645,
        rating: null,
        ratingVerified: false,
        amenities: ['Tatami seating', 'Wi-Fi', 'Breakfast option', 'Subway access'],
        distanceFromAttractionsKm: 2.1,
        bookingLink: null,
        lat: 34.9922,
        lng: 135.7595,
        source: 'ai_estimated',
        selected: true,
      },
      {
        id: 'hotel-2',
        name: 'Piece Hostel Sanjo',
        type: 'Hostel',
        location: 'Nakagyo Ward, Central Kyoto',
        pricePerNight: 118,
        totalStayCost: 354,
        rating: null,
        ratingVerified: false,
        amenities: ['Private double rooms', 'Shared lounge', 'Bicycle rental', 'Wi-Fi'],
        distanceFromAttractionsKm: 0.7,
        bookingLink: null,
        lat: 35.0074,
        lng: 135.7646,
        source: 'ai_estimated',
        selected: false,
      },
      {
        id: 'hotel-3',
        name: 'The Thousand Kyoto',
        type: 'Hotel',
        location: 'Kyoto Station North',
        pricePerNight: 290,
        totalStayCost: 870,
        rating: null,
        ratingVerified: false,
        amenities: ['Spa', 'Concierge', 'Tea bar', 'Direct airport rail link'],
        distanceFromAttractionsKm: 2.6,
        bookingLink: null,
        lat: 34.9866,
        lng: 135.7606,
        source: 'ai_estimated',
        selected: false,
      },
    ],
    budget: {
      totalUserBudget: 3800,
      totalEstimatedCost: 3476,
      transportationBudget: 1980,
      accommodationBudget: 645,
      foodBudget: 420,
      activityBudget: 138,
      miscellaneousExpenses: 95,
      emergencyReserve: 198,
      remainingBudget: 324,
      withinBudget: true,
      costSavingAlternatives: [
        'Use a 2-day Kyoto Subway & Bus Pass instead of point-to-point taxis.',
        'Visit Fushimi Inari before 07:30 for zero-cost crowd-free entry.',
        'Enjoy set-lunch menus (teishoku) at neighborhood spots instead of formal kaiseki dinners.',
      ],
      reconciliationNotes: [
        'Sample Reference Plan preloaded for immediate inspection; generate a live AI trip to run Gemini 4 multi-agent collaboration.',
      ],
    },
    itinerary: [
      {
        dayNumber: 1,
        date: '2026-11-10',
        theme: 'Arrival & Central Markets',
        morningActivities: [
          {
            id: 'd1-morning-1',
            timeSlot: 'Morning',
            title: 'Arrive & Drop Luggage at Hotel Kanra Kyoto',
            location: 'Shimogyo Ward',
            durationHours: 1.5,
            estimatedCost: 0,
            notes: 'Check in or store bags via express rail transfer.',
            lat: 34.9922,
            lng: 135.7595,
          },
        ],
        afternoonActivities: [
          {
            id: 'd1-afternoon-1',
            timeSlot: 'Afternoon',
            title: 'Nishiki Market Tasting Walk',
            location: 'Nakagyo Ward',
            durationHours: 2.5,
            estimatedCost: 45,
            notes: 'Sample yuba, sesame pastries, and roasted green tea.',
            lat: 35.005,
            lng: 135.7649,
          },
        ],
        eveningActivities: [
          {
            id: 'd1-evening-1',
            timeSlot: 'Evening',
            title: 'Pontocho Alley & Kamo River Stroll',
            location: 'Pontocho',
            durationHours: 2,
            estimatedCost: 0,
            notes: 'Relaxed orientation walk along the lantern-lit riverfront.',
          },
        ],
        foodRecommendations: [
          { meal: 'Breakfast', venue: 'In-transit bakery', cuisine: 'Japanese Bakery', estimatedCost: 22 },
          { meal: 'Lunch', venue: 'Nishiki Market Stalls', cuisine: 'Kyoto Street Food', estimatedCost: 40 },
          { meal: 'Dinner', venue: 'Obanzai Izakaya in Pontocho', cuisine: 'Home-style Kyoto', estimatedCost: 68 },
        ],
        travelDuration: '35 min local transit',
        estimatedDailyExpenses: 175,
      },
      {
        dayNumber: 2,
        date: '2026-11-11',
        theme: 'Eastern Temples & Tea Heritage',
        morningActivities: [
          {
            id: 'd2-morning-1',
            timeSlot: 'Morning',
            title: 'Fushimi Inari Taisha Early Ascent',
            location: 'Fushimi Ward',
            durationHours: 2.5,
            estimatedCost: 0,
            notes: 'Start by 07:30 to walk the torii trails in quiet morning light.',
            lat: 34.9671,
            lng: 135.7727,
          },
        ],
        afternoonActivities: [
          {
            id: 'd2-afternoon-1',
            timeSlot: 'Afternoon',
            title: 'Kiyomizu-dera & Ninenzaka Lanes',
            location: 'Higashiyama',
            durationHours: 3,
            estimatedCost: 12,
            notes: 'Clustered downhill walk through preserved wooden streets.',
            lat: 34.9949,
            lng: 135.785,
          },
          {
            id: 'd2-afternoon-2',
            timeSlot: 'Afternoon',
            title: 'Guided Matcha Tea Ceremony',
            location: 'Gion',
            durationHours: 1.5,
            estimatedCost: 70,
            notes: 'Seated break with traditional seasonal wagashi sweets.',
          },
        ],
        eveningActivities: [
          {
            id: 'd2-evening-1',
            timeSlot: 'Evening',
            title: 'Gion Corner Evening Architecture Walk',
            location: 'Gion',
            durationHours: 1.5,
            estimatedCost: 0,
            notes: 'Quiet walk through Hanamikoji before dinner.',
          },
        ],
        foodRecommendations: [
          { meal: 'Breakfast', venue: 'Hotel Breakfast Room', cuisine: 'Japanese Set', estimatedCost: 30 },
          { meal: 'Lunch', venue: 'Higashiyama Soba House', cuisine: 'Handmade Soba', estimatedCost: 36 },
          { meal: 'Dinner', venue: 'Gion Tofu & Ramen Bistro', cuisine: 'Kyoto Comfort', estimatedCost: 62 },
        ],
        travelDuration: '45 min local rail & walking',
        estimatedDailyExpenses: 210,
      },
      {
        dayNumber: 3,
        date: '2026-11-12',
        theme: 'Arashiyama Bamboo & River Valley',
        morningActivities: [
          {
            id: 'd3-morning-1',
            timeSlot: 'Morning',
            title: 'Arashiyama Bamboo Grove & Tenryu-ji Garden',
            location: 'Arashiyama',
            durationHours: 3,
            estimatedCost: 16,
            notes: 'Direct JR Sagano line from Kyoto Station; arrive before 08:30.',
            lat: 35.0168,
            lng: 135.6713,
          },
        ],
        afternoonActivities: [
          {
            id: 'd3-afternoon-1',
            timeSlot: 'Afternoon',
            title: 'Togetsukyo Bridge & Katsura River Promenade',
            location: 'Arashiyama',
            durationHours: 2,
            estimatedCost: 0,
            notes: 'Unscheduled riverside break and local craft browsing.',
          },
        ],
        eveningActivities: [
          {
            id: 'd3-evening-1',
            timeSlot: 'Evening',
            title: 'Kyoto Station Skyway & Farewell Dinner',
            location: 'Shimogyo Ward',
            durationHours: 2,
            estimatedCost: 0,
            notes: 'Convenient close to hotel for packing.',
          },
        ],
        foodRecommendations: [
          { meal: 'Breakfast', venue: 'Sagano Coffee Roaster', cuisine: 'Cafe & Pastry', estimatedCost: 24 },
          { meal: 'Lunch', venue: 'Arashiyama Yuba Dining', cuisine: 'Kyoto Vegetarian', estimatedCost: 48 },
          { meal: 'Dinner', venue: 'Kyoto Ramen Street', cuisine: 'Regional Ramen', estimatedCost: 44 },
        ],
        travelDuration: '50 min round-trip rail',
        estimatedDailyExpenses: 132,
      },
      {
        dayNumber: 4,
        date: '2026-11-13',
        theme: 'Morning Temple & Departure',
        morningActivities: [
          {
            id: 'd4-morning-1',
            timeSlot: 'Morning',
            title: 'Higashi Hongan-ji Courtyard Walk & Airport Transfer',
            location: 'Shimogyo Ward',
            durationHours: 1.5,
            estimatedCost: 0,
            notes: 'Five-minute walk from hotel before Haruka Express airport train.',
          },
        ],
        afternoonActivities: [],
        eveningActivities: [],
        foodRecommendations: [
          { meal: 'Breakfast', venue: 'Gojo Morning Cafe', cuisine: 'Japanese & Coffee', estimatedCost: 24 },
          { meal: 'Lunch', venue: 'Kansai Airport Dining Hall', cuisine: 'Casual Japanese', estimatedCost: 42 },
          { meal: 'Dinner', venue: 'In-flight / Return Transit', cuisine: 'Travel Meal', estimatedCost: 0 },
        ],
        travelDuration: '75 min Haruka Express to KIX',
        estimatedDailyExpenses: 66,
      },
    ],
    coordinator: {
      budgetFeasible: true,
      destinationSuitable: true,
      accommodationSuitable: true,
      itineraryFeasible: true,
      revisionsTriggered: 0,
      summary:
        'Sample reference itinerary balancing San Francisco round-trip transit, central boutique lodging near Gojo Station, and geographically clustered eastern and western Kyoto days with $266 remaining after reserve.',
      recommendations: [
        'Book JR Haruka airport transfer tickets ahead of arrival.',
        'Carry an ICOCA transit card for rapid bus and subway transfers.',
        'Start Fushimi Inari and Arashiyama before 08:30 to avoid midday tour groups.',
      ],
      conflictsResolved: [
        'Kept boutique lodging at $215/night instead of $290/night luxury option to preserve the $231 emergency reserve.',
      ],
    },
    agentHistory: [
      {
        id: 'seed-msg-1',
        timestamp: '2026-10-01T09:00:05.000Z',
        from: 'coordinator',
        to: 'all',
        phase: 'Step 2 · Task Dispatch',
        summary: 'Sample Reference Plan preloaded in workspace. Submit a new trip brief to run all 5 live Gemini agents.',
      },
    ],
    agentStates: {
      coordinator: {
        id: 'coordinator',
        name: 'Coordinator Agent',
        responsibility: 'Task distribution, cross-agent conflict resolution, and final verification',
        status: 'completed',
        progress: 100,
        findings: ['Preloaded reference sample verified within $3,800 budget.'],
        revisionCount: 0,
      },
      destination: {
        id: 'destination',
        name: 'Destination Agent',
        responsibility: 'Attraction curation, seasonal weather analysis, and local transit research',
        status: 'completed',
        progress: 100,
        findings: ['Curated 4 Kyoto districts aligned with autumn cultural preferences.'],
        revisionCount: 0,
      },
      hotel: {
        id: 'hotel',
        name: 'Hotel Agent',
        responsibility: 'Lodging comparison, proximity scoring, and nightly rate matching',
        status: 'completed',
        progress: 100,
        findings: ['Matched 3 Kyoto accommodations ($118–$290/night); selected Hotel Kanra Kyoto.'],
        revisionCount: 0,
      },
      budget: {
        id: 'budget',
        name: 'Budget Agent',
        responsibility: 'Cost modeling, emergency reserve allocation, and budget enforcement',
        status: 'completed',
        progress: 100,
        findings: ['Total estimated spend $3,476 with $198 reserve and $324 remaining.'],
        revisionCount: 0,
      },
      itinerary: {
        id: 'itinerary',
        name: 'Itinerary Agent',
        responsibility: 'Geographically clustered day-wise scheduling, dining, and transit timing',
        status: 'completed',
        progress: 100,
        findings: ['Clustered 4 days across Nakagyo, Higashiyama, and Arashiyama.'],
        revisionCount: 0,
      },
    },
  };

  return recalculatePlanTotals(basePlan);
}

export function ensureSeedPlan(): void {
  const row = db
    .prepare('SELECT COUNT(*) as cnt FROM travel_plans')
    .get() as { cnt: number };
  if (row.cnt === 0) {
    const sample = buildSampleReferencePlan();
    savePlan(sample);
  }
}

export function listPlans(): TravelPlan[] {
  ensureSeedPlan();
  const rows = db
    .prepare('SELECT payload_json FROM travel_plans ORDER BY updated_at DESC')
    .all() as Array<{ payload_json: string }>;
  return rows.map((r) => JSON.parse(r.payload_json) as TravelPlan);
}

export function getPlanById(id: string): TravelPlan | null {
  const row = db
    .prepare('SELECT payload_json FROM travel_plans WHERE id = ?')
    .get(id) as { payload_json: string } | undefined;
  return row ? (JSON.parse(row.payload_json) as TravelPlan) : null;
}

export function savePlan(plan: TravelPlan): TravelPlan {
  const normalized = recalculatePlanTotals(plan);
  db.prepare(
    `INSERT INTO travel_plans (id, destination, created_at, updated_at, is_example_seed, payload_json)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       destination = excluded.destination,
       updated_at = excluded.updated_at,
       is_example_seed = excluded.is_example_seed,
       payload_json = excluded.payload_json`
  ).run(
    normalized.id,
    normalized.destinationReport.destinationName,
    normalized.createdAt,
    normalized.updatedAt,
    normalized.isExampleSeed ? 1 : 0,
    JSON.stringify(normalized)
  );
  return normalized;
}

export function deletePlan(id: string): boolean {
  const result = db.prepare('DELETE FROM travel_plans WHERE id = ?').run(id);
  return result.changes > 0;
}
