import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateTransitMode, haversineDistanceKm } from './mapsTool';

test('haversineDistanceKm computes realistic city-to-city distance', () => {
  // London (51.5074, -0.1278) to Paris (48.8566, 2.3522) ~ 344 km
  const km = haversineDistanceKm(51.5074, -0.1278, 48.8566, 2.3522);
  assert.ok(km > 330 && km < 360);
});

test('estimateTransitMode differentiates drive, rail, and flight distances', () => {
  assert.equal(estimateTransitMode(120).mode, 'Regional Drive');
  assert.equal(estimateTransitMode(350).mode, 'Rail or Regional Coach');
  assert.equal(estimateTransitMode(2400).mode, 'Flight');
});
