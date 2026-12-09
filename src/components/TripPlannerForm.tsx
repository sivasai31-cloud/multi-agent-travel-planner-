import {
  ArrowRight,
  Calendar,
  Compass,
  DollarSign,
  Hotel,
  MapPin,
  Users,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AccommodationType,
  TravelStyle,
  TripRequest,
} from '../../shared/types';
import { GlassPanel } from './GlassPanel';

interface TripPlannerFormProps {
  initialDraft?: Partial<TripRequest> | null;
  defaultHomeCity?: string;
  isSubmitting: boolean;
  onSubmitBrief: (request: TripRequest) => void;
}

const TRAVEL_STYLES: TravelStyle[] = [
  'Balanced',
  'Budget',
  'Cultural',
  'Adventure',
  'Relaxed',
  'Luxury',
];

const ACCOMMODATION_TYPES: AccommodationType[] = [
  'Hotel',
  'Boutique',
  'Resort',
  'Hostel',
  'Apartment',
];

const ACTIVITY_OPTIONS = [
  'Historic Temples & Landmarks',
  'Local Cuisine & Markets',
  'Museums & Architecture',
  'Scenic Walks & Nature',
  'Adventure & Day Trips',
  'Nightlife & Live Music',
  'Wellness & Spas',
  'Photography',
];

function getDefaultDates(): { departureDate: string; returnDate: string } {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 3);
  return {
    departureDate: start.toISOString().slice(0, 10),
    returnDate: end.toISOString().slice(0, 10),
  };
}

function calculateNights(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  const diff = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(0, diff);
}

export function TripPlannerForm({
  initialDraft,
  defaultHomeCity,
  isSubmitting,
  onSubmitBrief,
}: TripPlannerFormProps) {
  const prefersReducedMotion = useReducedMotion();
  const defaults = useMemo(() => getDefaultDates(), []);

  const [startingLocation, setStartingLocation] = useState(
    initialDraft?.startingLocation ?? defaultHomeCity ?? ''
  );
  const [destination, setDestination] = useState(
    initialDraft?.destination ?? ''
  );
  const [departureDate, setDepartureDate] = useState(
    initialDraft?.departureDate ?? defaults.departureDate
  );
  const [returnDate, setReturnDate] = useState(
    initialDraft?.returnDate ?? defaults.returnDate
  );
  const [travelers, setTravelers] = useState(
    String(initialDraft?.travelers ?? 2)
  );
  const [totalBudget, setTotalBudget] = useState(
    String(initialDraft?.totalBudget ?? 3200)
  );
  const [travelStyle, setTravelStyle] = useState<TravelStyle>(
    initialDraft?.travelStyle ?? 'Balanced'
  );
  const [accommodationType, setAccommodationType] =
    useState<AccommodationType>(initialDraft?.accommodationType ?? 'Boutique');
  const [preferredActivities, setPreferredActivities] = useState<string[]>(
    initialDraft?.preferredActivities ?? [
      'Historic Temples & Landmarks',
      'Local Cuisine & Markets',
    ]
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (defaultHomeCity && !startingLocation.trim()) {
      setStartingLocation(defaultHomeCity);
    }
  }, [defaultHomeCity, startingLocation]);

  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.destination) setDestination(initialDraft.destination);
    if (initialDraft.startingLocation)
      setStartingLocation(initialDraft.startingLocation);
    if (initialDraft.departureDate)
      setDepartureDate(initialDraft.departureDate);
    if (initialDraft.returnDate) setReturnDate(initialDraft.returnDate);
    if (initialDraft.travelers) setTravelers(String(initialDraft.travelers));
    if (initialDraft.totalBudget)
      setTotalBudget(String(initialDraft.totalBudget));
    if (initialDraft.travelStyle) setTravelStyle(initialDraft.travelStyle);
    if (initialDraft.accommodationType)
      setAccommodationType(initialDraft.accommodationType);
    if (initialDraft.preferredActivities?.length) {
      setPreferredActivities(initialDraft.preferredActivities);
    }
    setErrors({});
  }, [initialDraft]);

  const toggleActivity = (activity: string) => {
    setPreferredActivities((prev) =>
      prev.includes(activity)
        ? prev.filter((item) => item !== activity)
        : [...prev, activity]
    );
  };

  const applySampleBrief = (
    preset: 'jaipur' | 'kerala' | 'goa' | 'bali' | 'switzerland'
  ) => {
    setErrors({});
    if (preset === 'jaipur') {
      setStartingLocation(defaultHomeCity || 'New Delhi, India');
      setDestination('Jaipur, Rajasthan, India');
      setTravelers('2');
      setTotalBudget('1450');
      setTravelStyle('Cultural');
      setAccommodationType('Boutique');
      setPreferredActivities([
        'Historic Temples & Landmarks',
        'Local Cuisine & Markets',
        'Photography',
      ]);
    } else if (preset === 'kerala') {
      setStartingLocation(defaultHomeCity || 'Mumbai, India');
      setDestination('Alleppey & Munnar, Kerala, India');
      setTravelers('2');
      setTotalBudget('1750');
      setTravelStyle('Relaxed');
      setAccommodationType('Resort');
      setPreferredActivities([
        'Wellness & Spas',
        'Scenic Walks & Nature',
        'Local Cuisine & Markets',
      ]);
    } else if (preset === 'goa') {
      setStartingLocation(defaultHomeCity || 'Bengaluru, India');
      setDestination('Goa, India');
      setTravelers('2');
      setTotalBudget('1400');
      setTravelStyle('Relaxed');
      setAccommodationType('Boutique');
      setPreferredActivities([
        'Local Cuisine & Markets',
        'Nightlife & Live Music',
        'Scenic Walks & Nature',
      ]);
    } else if (preset === 'bali') {
      setStartingLocation(defaultHomeCity || 'San Francisco, CA');
      setDestination('Bali, Indonesia');
      setTravelers('2');
      setTotalBudget('2900');
      setTravelStyle('Relaxed');
      setAccommodationType('Resort');
      setPreferredActivities([
        'Wellness & Spas',
        'Historic Temples & Landmarks',
        'Local Cuisine & Markets',
      ]);
    } else {
      setStartingLocation(defaultHomeCity || 'London, UK');
      setDestination('Interlaken & Zermatt, Switzerland');
      setTravelers('2');
      setTotalBudget('4600');
      setTravelStyle('Luxury');
      setAccommodationType('Boutique');
      setPreferredActivities([
        'Scenic Walks & Nature',
        'Adventure & Day Trips',
        'Photography',
      ]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (startingLocation.trim().length < 2) {
      nextErrors.startingLocation = 'Enter a starting city or airport.';
    }
    if (destination.trim().length < 2) {
      nextErrors.destination = 'Enter a preferred destination.';
    }
    if (!departureDate) {
      nextErrors.departureDate = 'Select a departure date.';
    }
    if (!returnDate) {
      nextErrors.returnDate = 'Select a return date.';
    } else if (departureDate && returnDate < departureDate) {
      nextErrors.returnDate = 'Return date must be on or after departure date.';
    }

    const numTravelers = Number(travelers);
    if (!Number.isFinite(numTravelers) || numTravelers < 1 || numTravelers > 20) {
      nextErrors.travelers = 'Travelers must be between 1 and 20.';
    }

    const numBudget = Number(totalBudget);
    if (!Number.isFinite(numBudget) || numBudget < 100 || numBudget > 250000) {
      nextErrors.totalBudget = 'Budget must be between $100 and $250,000 USD.';
    }

    if (preferredActivities.length === 0) {
      nextErrors.preferredActivities = 'Select at least one activity interest.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmitBrief({
      startingLocation: startingLocation.trim(),
      destination: destination.trim(),
      departureDate,
      returnDate,
      travelers: Math.round(numTravelers),
      totalBudget: Math.round(numBudget),
      travelStyle,
      accommodationType,
      preferredActivities,
    });
  };

  const nights = calculateNights(departureDate, returnDate);
  const parsedTravelers = Math.max(1, Number(travelers) || 1);
  const parsedBudget = Math.max(0, Number(totalBudget) || 0);
  const budgetPerPerson = Math.round(parsedBudget / parsedTravelers);

  return (
    <section
      id="planner"
      className="border-t border-[#101C2C]/10 bg-[#F5F7F6] py-24 dark:border-white/10 dark:bg-[#0D1827]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#84919C] dark:text-[#42D6C3]">
              Interactive Trip Studio
            </p>
            <h2
              className="mt-2 font-display font-semibold tracking-[-0.025em] text-[#101C2C] dark:text-white"
              style={{
                fontSize: 'clamp(2.2rem, 3.6vw, 3.25rem)',
                lineHeight: 1.08,
              }}
            >
              Let&apos;s Design Your Next Journey.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#84919C] dark:text-white/60">
              Quick Briefs:
            </span>
            <button
              type="button"
              onClick={() => applySampleBrief('jaipur')}
              className="rounded-[14px] border border-[#101C2C]/10 bg-white px-3.5 py-2 font-medium text-[#101C2C] transition-colors hover:border-[#42D6C3] hover:bg-[#42D6C3]/10 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:border-[#42D6C3]"
            >
              Jaipur ($1,450)
            </button>
            <button
              type="button"
              onClick={() => applySampleBrief('kerala')}
              className="rounded-[14px] border border-[#101C2C]/10 bg-white px-3.5 py-2 font-medium text-[#101C2C] transition-colors hover:border-[#42D6C3] hover:bg-[#42D6C3]/10 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:border-[#42D6C3]"
            >
              Kerala ($1,750)
            </button>
            <button
              type="button"
              onClick={() => applySampleBrief('goa')}
              className="rounded-[14px] border border-[#101C2C]/10 bg-white px-3.5 py-2 font-medium text-[#101C2C] transition-colors hover:border-[#42D6C3] hover:bg-[#42D6C3]/10 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:border-[#42D6C3]"
            >
              Goa ($1,400)
            </button>
            <button
              type="button"
              onClick={() => applySampleBrief('bali')}
              className="rounded-[14px] border border-[#101C2C]/10 bg-white px-3.5 py-2 font-medium text-[#101C2C] transition-colors hover:border-[#42D6C3] hover:bg-[#42D6C3]/10 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:border-[#42D6C3]"
            >
              Bali ($2,900)
            </button>
            <button
              type="button"
              onClick={() => applySampleBrief('switzerland')}
              className="rounded-[14px] border border-[#101C2C]/10 bg-white px-3.5 py-2 font-medium text-[#101C2C] transition-colors hover:border-[#42D6C3] hover:bg-[#42D6C3]/10 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:border-[#42D6C3]"
            >
              Switzerland ($4,600)
            </button>
          </div>
        </motion.div>

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Guided Multi-Step Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-8 rounded-[24px] border border-[#101C2C]/10 bg-white p-6 shadow-[0_18px_50px_rgba(16,28,44,0.06)] sm:p-9 lg:col-span-8 dark:border-white/12 dark:bg-[#101C2C] dark:shadow-[0_20px_54px_rgba(0,0,0,0.35)]"
          >
            {/* Step 01: Route & Dates */}
            <div>
              <div className="mb-5 flex items-center justify-between border-b border-[#101C2C]/10 pb-3 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#101C2C] font-mono text-xs font-semibold text-[#42D6C3] dark:bg-[#0A131F] dark:border dark:border-[#42D6C3]/40">
                    01
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#101C2C] dark:text-white">
                    Route &amp; Travel Dates
                  </h3>
                </div>
                <span className="text-xs text-[#84919C] dark:text-white/55">
                  Origin &amp; Destination
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="startingLocation"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Starting Location</span>
                  </label>
                  <input
                    id="startingLocation"
                    type="text"
                    value={startingLocation}
                    onChange={(e) => setStartingLocation(e.target.value)}
                    placeholder="e.g. Mumbai, India or San Francisco"
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm text-[#101C2C] placeholder:text-[#84919C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:placeholder:text-white/40 dark:focus:border-[#42D6C3]"
                  />
                  {errors.startingLocation && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.startingLocation}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="destination"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#101C2C] dark:text-[#42D6C3]" />
                    <span>Destination</span>
                  </label>
                  <input
                    id="destination"
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Jaipur, Rajasthan or Bali"
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm text-[#101C2C] placeholder:text-[#84919C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:placeholder:text-white/40 dark:focus:border-[#42D6C3]"
                  />
                  {errors.destination && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.destination}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="departureDate"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Departure Date</span>
                  </label>
                  <input
                    id="departureDate"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 font-mono text-sm text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  />
                  {errors.departureDate && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.departureDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="returnDate"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Return Date</span>
                  </label>
                  <input
                    id="returnDate"
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 font-mono text-sm text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  />
                  {errors.returnDate && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.returnDate}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Step 02: Travelers & Budget */}
            <div>
              <div className="mb-5 flex items-center justify-between border-b border-[#101C2C]/10 pb-3 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#101C2C] font-mono text-xs font-semibold text-[#42D6C3] dark:bg-[#0A131F] dark:border dark:border-[#42D6C3]/40">
                    02
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#101C2C] dark:text-white">
                    Party Size &amp; Budget Ceiling
                  </h3>
                </div>
                <span className="text-xs text-[#84919C] dark:text-white/55">
                  Protected by Budget Agent
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="travelers"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <Users className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Travelers</span>
                  </label>
                  <input
                    id="travelers"
                    type="number"
                    min={1}
                    max={20}
                    value={travelers}
                    onChange={(e) => setTravelers(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 font-mono text-sm text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  />
                  {errors.travelers && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.travelers}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="totalBudget"
                    className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <DollarSign className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Total Budget (USD)</span>
                  </label>
                  <input
                    id="totalBudget"
                    type="number"
                    min={100}
                    max={250000}
                    step={50}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 font-mono text-sm text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  />
                  {errors.totalBudget && (
                    <p className="mt-1.5 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                      {errors.totalBudget}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Step 03: Travel Style, Accommodation & Activities */}
            <div>
              <div className="mb-5 flex items-center justify-between border-b border-[#101C2C]/10 pb-3 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#101C2C] font-mono text-xs font-semibold text-[#42D6C3] dark:bg-[#0A131F] dark:border dark:border-[#42D6C3]/40">
                    03
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#101C2C] dark:text-white">
                    Style, Stay &amp; Curated Interests
                  </h3>
                </div>
                <span className="text-xs text-[#84919C] dark:text-white/55">
                  Custom Curation
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="travelStyle"
                    className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    Travel Style
                  </label>
                  <select
                    id="travelStyle"
                    value={travelStyle}
                    onChange={(e) => setTravelStyle(e.target.value as TravelStyle)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm font-medium text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  >
                    {TRAVEL_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="accommodationType"
                    className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white"
                  >
                    <Hotel className="h-3.5 w-3.5 text-[#84919C] dark:text-[#42D6C3]" />
                    <span>Accommodation Type</span>
                  </label>
                  <select
                    id="accommodationType"
                    value={accommodationType}
                    onChange={(e) =>
                      setAccommodationType(e.target.value as AccommodationType)
                    }
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-4 py-3 text-sm font-medium text-[#101C2C] transition-colors focus:border-[#101C2C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:focus:border-[#42D6C3]"
                  >
                    {ACCOMMODATION_TYPES.map((acc) => (
                      <option key={acc} value={acc}>
                        {acc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-2.5 flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-white">
                    Preferred Activities
                  </span>
                  <span className="text-xs text-[#84919C] dark:text-white/55">
                    Select one or more
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {ACTIVITY_OPTIONS.map((activity) => {
                    const active = preferredActivities.includes(activity);
                    return (
                      <button
                        key={activity}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleActivity(activity)}
                        className={`flex items-center justify-between rounded-[14px] border px-4 py-3 text-left text-xs font-medium transition-all ${
                          active
                            ? 'border-[#101C2C] bg-[#101C2C] text-white shadow-sm dark:border-[#42D6C3] dark:bg-[#42D6C3]/15 dark:text-white'
                            : 'border-[#101C2C]/10 bg-[#F5F7F6] text-[#101C2C] hover:border-[#101C2C]/30 dark:border-white/12 dark:bg-[#0A131F] dark:text-white/80 dark:hover:border-white/30'
                        }`}
                      >
                        <span>{activity}</span>
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            active
                              ? 'bg-[#42D6C3]'
                              : 'bg-[#101C2C]/15 dark:bg-white/20'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                {errors.preferredActivities && (
                  <p className="mt-2 text-xs font-medium text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:text-white">
                    {errors.preferredActivities}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#101C2C]/10 pt-6 dark:border-white/10">
              <p className="text-xs text-[#4E5B66] dark:text-white/70">
                All 5 agents negotiate and verify your itinerary before finalizing.
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="group inline-flex items-center gap-2.5 rounded-[16px] bg-[#42D6C3] px-7 py-4 text-sm font-semibold text-[#101C2C] shadow-[0_12px_30px_rgba(66,214,195,0.28)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>
                  {isSubmitting
                    ? 'Dispatching Agents...'
                    : 'Generate My Travel Plan'}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </form>

          {/* Live Trip Summary Panel */}
          <div className="lg:sticky lg:top-24 lg:col-span-4">
            <GlassPanel
              variant="navy"
              className="overflow-hidden border-[#101C2C] bg-[#101C2C] p-7 text-white dark:border-white/15 dark:bg-[#162436]"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#42D6C3]">
                  Live Trip Summary
                </span>
                <span className="font-mono text-xs text-white/75 tabular-nums">
                  {nights > 0 ? `${nights} nights` : 'Flexible'}
                </span>
              </div>

              <div className="mt-6">
                <div className="text-xs text-white/60">Destination Brief</div>
                <div
                  data-testid="summary-route"
                  className="mt-1 font-display text-2xl font-semibold tracking-tight text-white"
                >
                  {destination.trim() || 'Choose a destination'}
                </div>
                <div className="mt-1 text-sm text-white/75">
                  From {startingLocation.trim() || 'your departure city'}
                </div>
              </div>

              <dl className="mt-6 divide-y divide-white/10 text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-white/65">Dates</dt>
                  <dd className="font-mono text-xs text-white tabular-nums">
                    {departureDate} → {returnDate}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-white/65">Travelers</dt>
                  <dd
                    data-testid="summary-travelers"
                    className="font-mono text-xs font-semibold text-white tabular-nums"
                  >
                    {parsedTravelers}{' '}
                    {parsedTravelers === 1 ? 'Traveler' : 'Travelers'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-white/65">Total Budget Ceiling</dt>
                  <dd
                    data-testid="summary-budget"
                    className="font-mono text-base font-semibold text-[#42D6C3] tabular-nums"
                  >
                    ${parsedBudget.toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-white/65">Per Traveler</dt>
                  <dd className="font-mono text-xs text-white/90 tabular-nums">
                    ~${budgetPerPerson.toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-white/65">Style &amp; Stay</dt>
                  <dd
                    data-testid="summary-style"
                    className="text-xs font-medium text-white"
                  >
                    {travelStyle} · {accommodationType}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="text-xs text-white/65">Selected Focus</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preferredActivities.length === 0 ? (
                    <span className="text-xs text-white/50">
                      No activity focus chosen yet
                    </span>
                  ) : (
                    preferredActivities.slice(0, 4).map((act) => (
                      <span
                        key={act}
                        className="rounded-[10px] border border-[#42D6C3]/35 bg-[#42D6C3]/10 px-2.5 py-1 text-[11px] font-medium text-[#42D6C3]"
                      >
                        {act}
                      </span>
                    ))
                  )}
                  {preferredActivities.length > 4 && (
                    <span className="px-1.5 py-1 text-[11px] text-white/65">
                      +{preferredActivities.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            </GlassPanel>
          </div>
        </div>
      </div>
    </section>
  );
}
