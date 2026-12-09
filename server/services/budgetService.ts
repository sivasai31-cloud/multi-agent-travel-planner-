import type {
  BudgetBreakdown,
  DaySchedule,
  HotelOption,
  TravelPlan,
} from '../../shared/types';
import { calculateTripNights } from '../schemas/tripSchemas';

export interface BudgetComputationInput {
  totalUserBudget: number;
  travelers: number;
  nights: number;
  transportationBudget: number;
  accommodationBudget: number;
  foodBudget: number;
  activityBudget: number;
  miscellaneousExpenses: number;
  costSavingAlternatives?: string[];
  reconciliationNotes?: string[];
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

/**
 * Pure deterministic budget reconciliation that maintains an emergency reserve
 * and checks whether total estimated costs stay strictly within totalUserBudget.
 */
export function computeBudgetBreakdown(input: BudgetComputationInput): BudgetBreakdown {
  const totalUserBudget = roundCurrency(input.totalUserBudget);
  const transportationBudget = roundCurrency(input.transportationBudget);
  const accommodationBudget = roundCurrency(input.accommodationBudget);
  const foodBudget = roundCurrency(input.foodBudget);
  const activityBudget = roundCurrency(input.activityBudget);
  const miscellaneousExpenses = roundCurrency(input.miscellaneousExpenses);

  const subtotal =
    transportationBudget +
    accommodationBudget +
    foodBudget +
    activityBudget +
    miscellaneousExpenses;

  // Target ~7% emergency reserve of subtotal, capped cleanly so tight budgets remain feasible
  const emergencyReserve = roundCurrency(
    Math.min(Math.max(40, subtotal * 0.07), totalUserBudget * 0.1)
  );

  const totalEstimatedCost = subtotal + emergencyReserve;
  const remainingBudget = totalUserBudget - totalEstimatedCost;

  return {
    totalUserBudget,
    totalEstimatedCost,
    transportationBudget,
    accommodationBudget,
    foodBudget,
    activityBudget,
    miscellaneousExpenses,
    emergencyReserve,
    remainingBudget,
    withinBudget: totalEstimatedCost <= totalUserBudget,
    costSavingAlternatives: input.costSavingAlternatives ?? [],
    reconciliationNotes: input.reconciliationNotes ?? [],
  };
}

/**
 * Determines the maximum allowable nightly accommodation spend given fixed transport
 * and minimum daily living allowances so Hotel Agent can revise downward when needed.
 */
export function computeMaxNightlyAccommodation(params: {
  totalUserBudget: number;
  nights: number;
  transportationBudget: number;
  foodBudget: number;
  activityBudget: number;
  miscellaneousExpenses: number;
}): number {
  const nights = Math.max(1, params.nights);
  const reserveTarget = Math.max(40, params.totalUserBudget * 0.07);
  const availableForStay =
    params.totalUserBudget -
    params.transportationBudget -
    params.foodBudget -
    params.activityBudget -
    params.miscellaneousExpenses -
    reserveTarget;

  return Math.max(25, Math.floor(availableForStay / nights));
}

/**
 * Reconciles a potentially over-budget estimate by scaling discretionary categories
 * (activities, food, miscellaneous, and optionally accommodation) when explicit
 * alternatives are applied, ensuring consistent totals.
 */
export function reconcileWithinBudget(
  input: BudgetComputationInput
): BudgetBreakdown {
  const initial = computeBudgetBreakdown(input);
  if (initial.withinBudget) {
    return initial;
  }

  const maxAllowedSubtotal = Math.max(
    0,
    roundCurrency(input.totalUserBudget * 0.93)
  );
  const currentSubtotal =
    input.transportationBudget +
    input.accommodationBudget +
    input.foodBudget +
    input.activityBudget +
    input.miscellaneousExpenses;

  if (currentSubtotal <= 0) {
    return initial;
  }

  const ratio = maxAllowedSubtotal / currentSubtotal;
  const notes = [...(input.reconciliationNotes ?? [])];
  notes.push(
    `Reconciled discretionary allocations (${Math.round(ratio * 100)}% scale) to stay within $${input.totalUserBudget.toLocaleString()} budget while preserving emergency reserve.`
  );

  return computeBudgetBreakdown({
    ...input,
    transportationBudget: roundCurrency(input.transportationBudget * ratio),
    accommodationBudget: roundCurrency(input.accommodationBudget * ratio),
    foodBudget: roundCurrency(input.foodBudget * ratio),
    activityBudget: roundCurrency(input.activityBudget * ratio),
    miscellaneousExpenses: roundCurrency(input.miscellaneousExpenses * ratio),
    reconciliationNotes: notes,
  });
}

export function calculateDayEstimatedExpense(day: DaySchedule): number {
  const activitySum = [
    ...day.morningActivities,
    ...day.afternoonActivities,
    ...day.eveningActivities,
  ].reduce((sum, act) => sum + roundCurrency(act.estimatedCost), 0);

  const foodSum = day.foodRecommendations.reduce(
    (sum, item) => sum + roundCurrency(item.estimatedCost),
    0
  );

  return activitySum + foodSum;
}

export function recalculatePlanTotals(plan: TravelPlan): TravelPlan {
  const nights = calculateTripNights(
    plan.request.departureDate,
    plan.request.returnDate
  );

  const selectedHotel: HotelOption | undefined =
    plan.hotels.find((h) => h.selected) ?? plan.hotels[0];

  const hotels = plan.hotels.map((h) => ({
    ...h,
    totalStayCost: roundCurrency(h.pricePerNight * nights),
    selected: selectedHotel ? h.id === selectedHotel.id : false,
  }));

  const itinerary = plan.itinerary.map((day) => ({
    ...day,
    estimatedDailyExpenses: calculateDayEstimatedExpense(day),
  }));

  const activitySum = itinerary.reduce(
    (acc, day) =>
      acc +
      [
        ...day.morningActivities,
        ...day.afternoonActivities,
        ...day.eveningActivities,
      ].reduce((s, a) => s + roundCurrency(a.estimatedCost), 0),
    0
  );

  const foodSum = itinerary.reduce(
    (acc, day) =>
      acc +
      day.foodRecommendations.reduce(
        (s, f) => s + roundCurrency(f.estimatedCost),
        0
      ),
    0
  );

  const accommodationBudget = selectedHotel
    ? roundCurrency(selectedHotel.pricePerNight * nights)
    : plan.budget.accommodationBudget;

  const budget = computeBudgetBreakdown({
    totalUserBudget: plan.request.totalBudget,
    travelers: plan.request.travelers,
    nights,
    transportationBudget: plan.budget.transportationBudget,
    accommodationBudget,
    foodBudget: foodSum > 0 ? foodSum : plan.budget.foodBudget,
    activityBudget: activitySum,
    miscellaneousExpenses: plan.budget.miscellaneousExpenses,
    costSavingAlternatives: plan.budget.costSavingAlternatives,
    reconciliationNotes: plan.budget.reconciliationNotes,
  });

  return {
    ...plan,
    updatedAt: new Date().toISOString(),
    hotels,
    itinerary,
    budget,
    coordinator: {
      ...plan.coordinator,
      budgetFeasible: budget.withinBudget,
    },
  };
}
