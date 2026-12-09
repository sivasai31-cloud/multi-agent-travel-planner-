import type {
  AccommodationType,
  TravelStyle,
  TripRequest,
} from '../../shared/types';

const VALID_STYLES: TravelStyle[] = [
  'Balanced',
  'Budget',
  'Luxury',
  'Adventure',
  'Cultural',
  'Relaxed',
];

const VALID_ACCOMMODATIONS: AccommodationType[] = [
  'Hotel',
  'Resort',
  'Hostel',
  'Boutique',
  'Apartment',
];

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized?: TripRequest;
}

export function calculateTripNights(departureDate: string, returnDate: string): number {
  const start = new Date(`${departureDate}T00:00:00Z`);
  const end = new Date(`${returnDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 1;
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export function calculateTripDays(departureDate: string, returnDate: string): number {
  return Math.min(14, calculateTripNights(departureDate, returnDate) + 1);
}

export function validateTripRequest(input: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { form: 'Trip request payload must be a JSON object.' } };
  }

  const raw = input as Record<string, unknown>;
  const startingLocation = String(raw.startingLocation ?? '').trim();
  const destination = String(raw.destination ?? '').trim();
  const departureDate = String(raw.departureDate ?? '').trim();
  const returnDate = String(raw.returnDate ?? '').trim();
  const travelers = Number(raw.travelers);
  const totalBudget = Number(raw.totalBudget);
  const travelStyle = String(raw.travelStyle ?? 'Balanced') as TravelStyle;
  const accommodationType = String(raw.accommodationType ?? 'Hotel') as AccommodationType;
  const preferredActivities = Array.isArray(raw.preferredActivities)
    ? raw.preferredActivities.map((a) => String(a).trim()).filter(Boolean)
    : [];

  if (startingLocation.length < 2) {
    errors.startingLocation = 'Enter a valid starting city or airport.';
  }
  if (destination.length < 2) {
    errors.destination = 'Enter a preferred destination city or region.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
    errors.departureDate = 'Select a valid departure date.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(returnDate)) {
    errors.returnDate = 'Select a valid return date.';
  }
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(departureDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(returnDate) &&
    returnDate < departureDate
  ) {
    errors.returnDate = 'Return date must be on or after the departure date.';
  }
  if (!Number.isFinite(travelers) || travelers < 1 || travelers > 20) {
    errors.travelers = 'Travelers must be between 1 and 20.';
  }
  if (!Number.isFinite(totalBudget) || totalBudget < 100 || totalBudget > 250000) {
    errors.totalBudget = 'Total budget must be between $100 and $250,000.';
  }
  if (!VALID_STYLES.includes(travelStyle)) {
    errors.travelStyle = 'Select a valid travel style.';
  }
  if (!VALID_ACCOMMODATIONS.includes(accommodationType)) {
    errors.accommodationType = 'Select a valid accommodation type.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      startingLocation,
      destination,
      departureDate,
      returnDate,
      travelers: Math.round(travelers),
      totalBudget: Math.round(totalBudget),
      travelStyle,
      accommodationType,
      preferredActivities:
        preferredActivities.length > 0
          ? preferredActivities
          : ['Sightseeing', 'Local Cuisine'],
    },
  };
}
