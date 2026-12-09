import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBudgetBreakdown,
  computeMaxNightlyAccommodation,
  reconcileWithinBudget,
} from './budgetService';

test('computeBudgetBreakdown maintains emergency reserve and calculates remaining budget', () => {
  const result = computeBudgetBreakdown({
    totalUserBudget: 3000,
    travelers: 2,
    nights: 3,
    transportationBudget: 900,
    accommodationBudget: 600,
    foodBudget: 450,
    activityBudget: 250,
    miscellaneousExpenses: 100,
  });

  assert.equal(result.withinBudget, true);
  assert.ok(result.emergencyReserve >= 40);
  assert.equal(
    result.totalEstimatedCost,
    900 + 600 + 450 + 250 + 100 + result.emergencyReserve
  );
  assert.equal(result.remainingBudget, 3000 - result.totalEstimatedCost);
});

test('reconcileWithinBudget scales over-budget estimates strictly within totalUserBudget', () => {
  const reconciled = reconcileWithinBudget({
    totalUserBudget: 1500,
    travelers: 2,
    nights: 3,
    transportationBudget: 1100,
    accommodationBudget: 900,
    foodBudget: 450,
    activityBudget: 300,
    miscellaneousExpenses: 150,
  });

  assert.equal(reconciled.withinBudget, true);
  assert.ok(reconciled.totalEstimatedCost <= 1500);
  assert.ok(reconciled.remainingBudget >= 0);
  assert.ok(reconciled.reconciliationNotes.length > 0);
});

test('computeMaxNightlyAccommodation respects fixed transport and reserve floor', () => {
  const maxNightly = computeMaxNightlyAccommodation({
    totalUserBudget: 2000,
    nights: 4,
    transportationBudget: 600,
    foodBudget: 400,
    activityBudget: 200,
    miscellaneousExpenses: 100,
  });

  // Available ~ 2000 - 600 - 400 - 200 - 100 - 140 = 560 => 140/night
  assert.equal(maxNightly, 140);
});
