import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTripDays,
  calculateTripNights,
  validateTripRequest,
} from './tripSchemas';

test('validateTripRequest rejects invalid dates and empty destinations', () => {
  const res = validateTripRequest({
    startingLocation: '',
    destination: 'A',
    departureDate: '2026-11-15',
    returnDate: '2026-11-10',
    travelers: 0,
    totalBudget: 50,
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors.startingLocation);
  assert.ok(res.errors.destination);
  assert.ok(res.errors.returnDate);
  assert.ok(res.errors.travelers);
  assert.ok(res.errors.totalBudget);
});

test('validateTripRequest accepts valid travel request and sanitizes defaults', () => {
  const res = validateTripRequest({
    startingLocation: 'Boston, MA',
    destination: 'Lisbon, Portugal',
    departureDate: '2026-11-10',
    returnDate: '2026-11-14',
    travelers: 2,
    totalBudget: 3200,
    travelStyle: 'Cultural',
    accommodationType: 'Boutique',
    preferredActivities: ['Museums', 'Local Cuisine'],
  });

  assert.equal(res.valid, true);
  assert.equal(res.sanitized?.destination, 'Lisbon, Portugal');
  assert.equal(res.sanitized?.travelers, 2);
});

test('calculateTripNights and calculateTripDays compute exact duration', () => {
  assert.equal(calculateTripNights('2026-11-10', '2026-11-13'), 3);
  assert.equal(calculateTripDays('2026-11-10', '2026-11-13'), 4);
});
