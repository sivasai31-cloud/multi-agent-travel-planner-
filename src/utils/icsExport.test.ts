import assert from 'node:assert/strict';
import test from 'node:test';
import type { TravelPlan } from '../../shared/types';
import {
  escapeIcsText,
  foldIcsLine,
  generateTravelPlanIcs,
  getIcsFilename,
} from './icsExport';

const samplePlan: TravelPlan = {
  id: 'plan-kyoto-test',
  createdAt: '2026-04-01T10:00:00.000Z',
  updatedAt: '2026-04-01T10:00:00.000Z',
  request: {
    startingLocation: 'San Francisco',
    destination: 'Kyoto',
    departureDate: '2026-10-12',
    returnDate: '2026-10-14',
    travelers: 2,
    totalBudget: 3500,
    travelStyle: 'Cultural',
    accommodationType: 'Boutique',
    preferredActivities: ['Temples', 'Food'],
  },
  destinationReport: {
    destinationName: 'Kyoto',
    country: 'Japan',
    coordinates: { lat: 35.0116, lng: 135.7681 },
    attractions: [],
    recommendedActivities: [],
    bestVisitingSeason: 'Autumn',
    weatherSummary: {
      summary: 'Crisp autumn weather',
      avgTempC: 18,
      precipitationNote: 'Low rain',
      source: 'seasonal_estimate',
    },
    estimatedLocalTravelExpenses: 80,
    reasons: ['Historic temples'],
  },
  hotels: [
    {
      id: 'h1',
      name: 'Hotel Kanra, Kyoto',
      type: 'Boutique',
      location: 'Shimogyo Ward',
      pricePerNight: 210,
      totalStayCost: 420,
      rating: 4.7,
      ratingVerified: true,
      amenities: ['Wi-Fi', 'Breakfast'],
      distanceFromAttractionsKm: 1.4,
      bookingLink: null,
      lat: 34.992,
      lng: 135.759,
      source: 'osm_overpass',
      selected: true,
    },
  ],
  budget: {
    totalUserBudget: 3500,
    totalEstimatedCost: 2800,
    transportationBudget: 1200,
    accommodationBudget: 420,
    foodBudget: 480,
    activityBudget: 300,
    miscellaneousExpenses: 180,
    emergencyReserve: 220,
    remainingBudget: 700,
    withinBudget: true,
    costSavingAlternatives: [],
    reconciliationNotes: [],
  },
  itinerary: [
    {
      dayNumber: 1,
      date: '2026-10-12',
      theme: 'Higashiyama Heritage; Tea & Shrines',
      morningActivities: [
        {
          id: 'act-1',
          timeSlot: 'Morning',
          title: 'Kiyomizu-dera Temple',
          location: 'Higashiyama',
          durationHours: 2,
          estimatedCost: 12,
          notes: 'Arrive early; bring cash for entry.',
        },
      ],
      afternoonActivities: [
        {
          id: 'act-2',
          timeSlot: 'Afternoon',
          title: 'Nishiki Market Walk',
          location: 'Nakagyo Ward',
          durationHours: 1.5,
          estimatedCost: 0,
          notes: 'Sample local sweets and matcha.',
        },
      ],
      eveningActivities: [
        {
          id: 'act-3',
          timeSlot: 'Evening',
          title: 'Gion Lantern Stroll',
          location: 'Gion',
          durationHours: 2,
          estimatedCost: 0,
          notes: 'Evening walk along Hanamikoji.',
        },
      ],
      foodRecommendations: [],
      travelDuration: '45 mins transit',
      estimatedDailyExpenses: 85,
    },
  ],
  coordinator: {
    budgetFeasible: true,
    destinationSuitable: true,
    accommodationSuitable: true,
    itineraryFeasible: true,
    revisionsTriggered: 0,
    summary: 'All balanced.',
    recommendations: [],
    conflictsResolved: [],
  },
  agentHistory: [],
  agentStates: {} as TravelPlan['agentStates'],
};

test('escapeIcsText escapes commas, semicolons, backslashes, and newlines', () => {
  assert.equal(
    escapeIcsText('Tea; Matcha, Garden\\Path\nLine 2'),
    'Tea\\; Matcha\\, Garden\\\\Path\\nLine 2'
  );
});

test('foldIcsLine folds lines exceeding 75 characters with CRLF + leading space', () => {
  const longLine = 'DESCRIPTION:' + 'A'.repeat(120);
  const folded = foldIcsLine(longLine);
  const segments = folded.split('\r\n');
  assert.ok(segments.length >= 2);
  assert.equal(segments[0].length, 75);
  assert.ok(segments[1].startsWith(' '));
});

test('generateTravelPlanIcs emits valid RFC 5545 VCALENDAR with CRLF and activity/stay events', () => {
  const ics = generateTravelPlanIcs(samplePlan, new Date('2026-04-01T12:00:00Z'));

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.includes('VERSION:2.0\r\n'));
  assert.ok(ics.includes('DTSTAMP:20260401T120000Z\r\n'));

  // Stay event (DATE values)
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261012\r\n'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20261014\r\n'));
  assert.ok(ics.includes('SUMMARY:Stay: Hotel Kanra\\, Kyoto\r\n'));

  // Morning 09:00-11:00
  assert.ok(ics.includes('DTSTART:20261012T090000\r\n'));
  assert.ok(ics.includes('DTEND:20261012T110000\r\n'));
  assert.ok(ics.includes('SUMMARY:Kiyomizu-dera Temple (Day 1 · Morning)\r\n'));

  // Afternoon 13:30-15:00
  assert.ok(ics.includes('DTSTART:20261012T133000\r\n'));
  assert.ok(ics.includes('DTEND:20261012T150000\r\n'));

  // Evening 18:30-20:30
  assert.ok(ics.includes('DTSTART:20261012T183000\r\n'));
  assert.ok(ics.includes('DTEND:20261012T203000\r\n'));
});

test('getIcsFilename generates clean destination slug', () => {
  assert.equal(getIcsFilename(samplePlan), 'wayfarer-kyoto-itinerary.ics');
});
