import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  CloudSun,
  Download,
  ExternalLink,
  Hotel,
  MapPin,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import type { TravelPlan } from '../../shared/types';
import { DestinationMap } from '../components/DestinationMap';
import { Footer } from '../components/Footer';
import { downloadTravelPlanIcs } from '../utils/icsExport';
import { downloadTravelPlanPdf } from '../utils/pdfExport';

interface TravelResultsPageProps {
  plan: TravelPlan;
  theme: 'light' | 'dark';
  onSelectHotel: (hotelId: string) => void;
  onOpenManage: () => void;
  onStartNewTrip: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function TravelResultsPage({
  plan,
  theme,
  onSelectHotel,
  onOpenManage,
  onStartNewTrip,
  onNavigateSection,
}: TravelResultsPageProps) {
  const [activeDayIndex, setActiveDayIndex] = useState(0);

  const selectedHotel =
    plan.hotels.find((h) => h.selected) ?? plan.hotels[0] ?? null;

  const activeDay =
    plan.itinerary[activeDayIndex] ?? plan.itinerary[0] ?? null;

  const b = plan.budget;
  const totalForBar = Math.max(1, b.totalEstimatedCost);

  const budgetSegments = [
    { label: 'Accommodation', value: b.accommodationBudget, color: 'bg-[#101C2C] dark:bg-[#42D6C3]' },
    { label: 'Transportation', value: b.transportationBudget, color: 'bg-[#42D6C3] dark:bg-[#7CE3D5]' },
    { label: 'Food & Dining', value: b.foodBudget, color: 'bg-[#293E58] dark:bg-[#4E6985]' },
    { label: 'Activities', value: b.activityBudget, color: 'bg-[#5B7088] dark:bg-[#7A8FA6]' },
    { label: 'Misc & Local Transit', value: b.miscellaneousExpenses, color: 'bg-[#84919C] dark:bg-[#9CAAB5]' },
    { label: 'Emergency Reserve', value: b.emergencyReserve, color: 'bg-[#9BE9DF] dark:bg-[#2A998C]' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-[#101C2C] dark:bg-[#0A131F] dark:text-white">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        {/* Back Link + Header Toolbar */}
        <div className="mb-8 border-b border-[#101C2C]/10 pb-6 dark:border-white/10">
          <button
            type="button"
            onClick={() => onNavigateSection('hero')}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5B66] transition-colors hover:text-[#101C2C] dark:text-white/70 dark:hover:text-[#42D6C3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Discover</span>
          </button>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#84919C] dark:text-white/60">
                <span className="text-[#101C2C] dark:text-[#42D6C3]">
                  {plan.isExampleSeed ? 'Curated Reference Plan' : 'Multi-Agent Verified Plan'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {plan.request.startingLocation} → {plan.destinationReport.destinationName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {plan.request.departureDate} to {plan.request.returnDate}
                </span>
                <span aria-hidden="true">·</span>
                <span>{plan.request.travelers} traveler(s)</span>
              </div>
              <h1
                className="mt-2 font-display font-semibold tracking-tight text-[#101C2C] dark:text-white"
                style={{ fontSize: 'clamp(2rem, 3.2vw, 2.85rem)', lineHeight: 1.08 }}
              >
                {plan.destinationReport.destinationName}, {plan.destinationReport.country}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenManage}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#101C2C]/15 bg-white px-4 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:bg-[#162436]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Manage &amp; Edit Trips</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTravelPlanIcs(plan)}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#101C2C]/15 bg-white px-4 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:bg-[#162436]"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Export ICS</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTravelPlanPdf(plan)}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] bg-[#42D6C3] px-4 text-xs font-semibold text-[#101C2C] transition-all hover:brightness-105 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[20px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
            <div className="text-xs font-medium text-[#84919C] dark:text-white/60">
              Total Estimated Expenses
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#101C2C] tabular-nums dark:text-white">
              ${b.totalEstimatedCost.toLocaleString()}
            </div>
            <div className="mt-1.5 text-xs font-medium text-[#4E5B66] dark:text-[#42D6C3]">
              {b.withinBudget
                ? `Within $${b.totalUserBudget.toLocaleString()} budget`
                : `Over $${b.totalUserBudget.toLocaleString()} budget`}
            </div>
          </div>

          <div className="rounded-[20px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
            <div className="text-xs font-medium text-[#84919C] dark:text-white/60">
              Remaining &amp; Reserve
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#101C2C] tabular-nums dark:text-white">
              ${b.remainingBudget.toLocaleString()}
            </div>
            <div className="mt-1.5 font-mono text-xs text-[#4E5B66] tabular-nums dark:text-white/70">
              Includes ${b.emergencyReserve.toLocaleString()} emergency reserve
            </div>
          </div>

          <div className="rounded-[20px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
            <div className="text-xs font-medium text-[#84919C] dark:text-white/60">
              Selected Accommodation
            </div>
            <div className="mt-2 truncate text-base font-semibold text-[#101C2C] dark:text-white">
              {selectedHotel?.name ?? 'Pending'}
            </div>
            <div className="mt-1.5 font-mono text-xs text-[#4E5B66] tabular-nums dark:text-white/70">
              ${selectedHotel?.pricePerNight ?? 0}/night · {selectedHotel?.distanceFromAttractionsKm ?? 0} km to center
            </div>
          </div>

          <div className="rounded-[20px] border border-[#101C2C]/10 bg-[#101C2C] p-6 text-white dark:border-white/15 dark:bg-[#162436]">
            <div className="text-xs font-medium text-white/65">
              Weather &amp; Seasonality
            </div>
            <div className="mt-2 flex items-center gap-2 text-lg font-semibold text-white">
              <CloudSun className="h-4 w-4 text-[#42D6C3]" />
              <span className="font-mono tabular-nums">
                {plan.destinationReport.weatherSummary.avgTempC != null
                  ? `${plan.destinationReport.weatherSummary.avgTempC}°C avg`
                  : 'Seasonal'}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-white/75">
              {plan.destinationReport.weatherSummary.source === 'open_meteo_live'
                ? 'Open-Meteo telemetry'
                : 'Estimated seasonal profile'}
            </div>
          </div>
        </div>

        {/* Coordinator Summary & Budget Ledger */}
        <div className="mb-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-7 lg:col-span-7 dark:border-white/12 dark:bg-[#101C2C]">
            <div className="flex items-center justify-between gap-2 border-b border-[#101C2C]/10 pb-4 dark:border-white/10">
              <h2 className="font-display text-xl font-semibold text-[#101C2C] dark:text-white">
                Coordinator Summary &amp; Recommendations
              </h2>
              <span className="font-mono text-xs text-[#84919C] tabular-nums dark:text-[#42D6C3]">
                {plan.coordinator.revisionsTriggered} revision(s)
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#4E5B66] dark:text-white/80">
              {plan.coordinator.summary}
            </p>

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-[#42D6C3]">
                  Travel Recommendations
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4E5B66] dark:text-white/75">
                  {plan.coordinator.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#101C2C] dark:text-[#42D6C3]" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#101C2C] dark:text-[#42D6C3]">
                  Resolved Notes &amp; Weather
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4E5B66] dark:text-white/75">
                  {plan.coordinator.conflictsResolved.map((c, i) => (
                    <li key={i}>· {c}</li>
                  ))}
                  <li>· {plan.destinationReport.weatherSummary.summary}</li>
                  <li>· Best season: {plan.destinationReport.bestVisitingSeason}</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-7 lg:col-span-5 dark:border-white/12 dark:bg-[#101C2C]">
            <div className="flex items-center justify-between border-b border-[#101C2C]/10 pb-4 dark:border-white/10">
              <h2 className="font-display text-xl font-semibold text-[#101C2C] dark:text-white">
                Budget Breakdown
              </h2>
              <span className="font-mono text-xs font-semibold text-[#101C2C] tabular-nums dark:text-[#42D6C3]">
                ${b.totalEstimatedCost.toLocaleString()} / ${b.totalUserBudget.toLocaleString()}
              </span>
            </div>

            <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-[#F5F7F6] dark:bg-[#0A131F]">
              {budgetSegments.map((seg) => (
                <div
                  key={seg.label}
                  title={`${seg.label}: $${seg.value.toLocaleString()}`}
                  className={seg.color}
                  style={{ width: `${Math.max(2, (seg.value / totalForBar) * 100)}%` }}
                />
              ))}
            </div>

            <dl className="mt-5 divide-y divide-[#101C2C]/10 text-xs dark:divide-white/10">
              {budgetSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between py-2.5">
                  <dt className="flex items-center gap-2.5 text-[#4E5B66] dark:text-white/75">
                    <span className={`h-2.5 w-2.5 rounded-sm ${seg.color}`} />
                    <span>{seg.label}</span>
                  </dt>
                  <dd className="font-mono font-semibold text-[#101C2C] tabular-nums dark:text-white">
                    ${seg.value.toLocaleString()}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between py-3 font-semibold">
                <dt className="text-[#101C2C] dark:text-white">Remaining Unallocated</dt>
                <dd className="font-mono text-[#101C2C] tabular-nums dark:text-[#42D6C3]">
                  ${b.remainingBudget.toLocaleString()}
                </dd>
              </div>
            </dl>

            {b.costSavingAlternatives.length > 0 && (
              <div className="mt-3 border-t border-[#101C2C]/10 pt-3 dark:border-white/10">
                <div className="text-xs font-semibold text-[#101C2C] dark:text-white">
                  Cost-Saving Alternatives
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-[#4E5B66] dark:text-white/70">
                  {b.costSavingAlternatives.slice(0, 3).map((alt, i) => (
                    <li key={i}>· {alt}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Accommodation Options */}
        <section className="mb-8">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#101C2C] dark:text-white">
                Accommodation Options
              </h2>
              <p className="mt-1 text-xs text-[#84919C] dark:text-white/60">
                Select any property to recalculate your total trip budget immediately.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {plan.hotels.map((hotel) => (
              <article
                key={hotel.id}
                className={`flex flex-col justify-between rounded-[20px] border p-6 transition-all ${
                  hotel.selected
                    ? 'border-[#101C2C] bg-[#101C2C] text-white shadow-[0_18px_46px_rgba(16,28,44,0.18)] dark:border-[#42D6C3] dark:bg-[#162436]'
                    : 'border-[#101C2C]/10 bg-white text-[#101C2C] dark:border-white/12 dark:bg-[#101C2C] dark:text-white'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <Hotel
                      className={`h-3.5 w-3.5 ${
                        hotel.selected ? 'text-[#42D6C3]' : 'text-[#84919C] dark:text-[#42D6C3]'
                      }`}
                    />
                    <span
                      className={
                        hotel.selected
                          ? 'text-[#42D6C3]'
                          : 'text-[#84919C] dark:text-white/60'
                      }
                    >
                      {hotel.type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        hotel.selected
                          ? 'text-white/75'
                          : 'text-[#84919C] dark:text-white/60'
                      }
                    >
                      {hotel.source === 'osm_overpass'
                        ? 'OpenStreetMap place'
                        : hotel.source === 'amadeus_live'
                          ? 'Live Amadeus quote'
                          : 'Estimated rate'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold">
                    {hotel.name}
                  </h3>
                  <p
                    className={`mt-1 text-xs ${
                      hotel.selected ? 'text-white/75' : 'text-[#4E5B66] dark:text-white/70'
                    }`}
                  >
                    {hotel.location} · {hotel.distanceFromAttractionsKm} km from center
                  </p>

                  <div
                    className={`mt-4 flex items-baseline gap-2 border-y py-3 ${
                      hotel.selected
                        ? 'border-white/15'
                        : 'border-[#101C2C]/10 dark:border-white/10'
                    }`}
                  >
                    <span className="font-mono text-2xl font-semibold tabular-nums">
                      ${hotel.pricePerNight}
                    </span>
                    <span
                      className={`text-xs ${
                        hotel.selected ? 'text-white/75' : 'text-[#84919C] dark:text-white/60'
                      }`}
                    >
                      / night (${hotel.totalStayCost.toLocaleString()} stay)
                    </span>
                  </div>

                  <div
                    className={`mt-3 text-xs ${
                      hotel.selected ? 'text-white/85' : 'text-[#4E5B66] dark:text-white/75'
                    }`}
                  >
                    <span className="font-semibold">Amenities:</span>{' '}
                    {hotel.amenities.join(' · ')}
                  </div>
                  <div
                    className={`mt-1 text-xs ${
                      hotel.selected ? 'text-white/65' : 'text-[#84919C] dark:text-white/55'
                    }`}
                  >
                    {hotel.ratingVerified && hotel.rating != null
                      ? `Verified rating: ${hotel.rating} / 5`
                      : 'Live booking rating unavailable (estimated)'}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectHotel(hotel.id)}
                    disabled={hotel.selected}
                    className={`flex-1 rounded-[14px] px-4 py-2.5 text-xs font-semibold transition-all ${
                      hotel.selected
                        ? 'bg-[#42D6C3] text-[#101C2C]'
                        : 'border border-[#101C2C]/15 bg-[#F5F7F6] text-[#101C2C] hover:border-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:hover:border-[#42D6C3]'
                    }`}
                  >
                    {hotel.selected ? 'Selected Stay' : 'Select This Stay'}
                  </button>
                  {hotel.bookingLink && (
                    <a
                      href={hotel.bookingLink}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`External site for ${hotel.name}`}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-[14px] border transition-colors ${
                        hotel.selected
                          ? 'border-white/20 text-white hover:border-[#42D6C3] hover:text-[#42D6C3]'
                          : 'border-[#101C2C]/15 text-[#101C2C] hover:bg-[#F5F7F6] dark:border-white/15 dark:text-white dark:hover:bg-white/10'
                      }`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Day-Wise Itinerary */}
        <section className="mb-8 rounded-[22px] border border-[#101C2C]/10 bg-white p-7 dark:border-white/12 dark:bg-[#101C2C]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#101C2C]/10 pb-5 dark:border-white/10">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#101C2C] dark:text-white">
                Day-Wise Itinerary
              </h2>
              <p className="mt-1 text-xs text-[#84919C] dark:text-white/60">
                Attractions clustered geographically to reduce daily transit overhead.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Itinerary days"
              className="flex flex-wrap gap-1.5 rounded-[14px] bg-[#F5F7F6] p-1.5 dark:bg-[#0A131F]"
            >
              {plan.itinerary.map((day, idx) => (
                <button
                  key={day.dayNumber}
                  type="button"
                  role="tab"
                  aria-selected={activeDayIndex === idx}
                  onClick={() => setActiveDayIndex(idx)}
                  className={`rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    activeDayIndex === idx
                      ? 'bg-[#101C2C] text-[#42D6C3] shadow-sm dark:bg-[#42D6C3] dark:text-[#101C2C]'
                      : 'text-[#4E5B66] hover:text-[#101C2C] dark:text-white/70 dark:hover:text-white'
                  }`}
                >
                  Day {day.dayNumber}
                </button>
              ))}
            </div>
          </div>

          {activeDay && (
            <div className="mt-6">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#84919C] tabular-nums dark:text-[#42D6C3]">
                    Day {activeDay.dayNumber} · {activeDay.date}
                  </div>
                  <h3 className="mt-1 font-display text-xl font-semibold text-[#101C2C] dark:text-white">
                    {activeDay.theme}
                  </h3>
                </div>
                <div className="flex items-center gap-4 text-xs text-[#4E5B66] dark:text-white/75">
                  <span>Transit: {activeDay.travelDuration}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#101C2C] tabular-nums dark:text-white">
                    Est. Day Spend: ${activeDay.estimatedDailyExpenses.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-8">
                  {(
                    [
                      { label: 'Morning', items: activeDay.morningActivities },
                      { label: 'Afternoon', items: activeDay.afternoonActivities },
                      { label: 'Evening', items: activeDay.eveningActivities },
                    ] as const
                  ).map((block) => (
                    <div
                      key={block.label}
                      className="border-t border-[#101C2C]/10 pt-4 first:border-t-0 first:pt-0 dark:border-white/10"
                    >
                      <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#84919C] dark:text-[#42D6C3]">
                        {block.label}
                      </div>
                      {block.items.length === 0 ? (
                        <p className="text-xs text-[#84919C] dark:text-white/55">
                          Open relaxation or transit buffer.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {block.items.map((act) => (
                            <div
                              key={act.id}
                              className="flex flex-wrap items-start justify-between gap-3 rounded-[16px] border border-[#101C2C]/10 bg-[#F5F7F6] p-4 dark:border-white/10 dark:bg-[#0A131F]"
                            >
                              <div className="max-w-xl">
                                <div className="text-sm font-semibold text-[#101C2C] dark:text-white">
                                  {act.title}
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-xs text-[#4E5B66] dark:text-white/70">
                                  <MapPin className="h-3 w-3 text-[#84919C] dark:text-[#42D6C3]" />
                                  <span>{act.location}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {act.durationHours}h
                                  </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-[#4E5B66] dark:text-white/75">
                                  {act.notes}
                                </p>
                              </div>
                              <div className="font-mono text-xs font-semibold text-[#101C2C] tabular-nums dark:text-[#42D6C3]">
                                {act.estimatedCost === 0 ? 'Free' : `$${act.estimatedCost}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="rounded-[18px] border border-[#101C2C]/10 bg-[#101C2C] p-5 text-white lg:col-span-4 dark:border-white/12 dark:bg-[#0A131F]">
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                    <Utensils className="h-4 w-4 text-[#42D6C3]" />
                    <span>Food Recommendations</span>
                  </div>
                  <div className="divide-y divide-white/10">
                    {activeDay.foodRecommendations.map((meal, i) => (
                      <div key={i} className="py-3 text-xs">
                        <div className="flex items-center justify-between font-semibold text-white">
                          <span className="text-[#42D6C3]">{meal.meal}</span>
                          <span className="font-mono tabular-nums">
                            ${meal.estimatedCost}
                          </span>
                        </div>
                        <div className="mt-1 font-medium text-white">
                          {meal.venue}
                        </div>
                        <div className="text-white/65">{meal.cuisine}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Interactive Map & Curated Attractions */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DestinationMap
              center={plan.destinationReport.coordinates}
              destinationName={plan.destinationReport.destinationName}
              attractions={plan.destinationReport.attractions}
              hotels={plan.hotels}
              theme={theme}
            />
          </div>

          <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-7 lg:col-span-5 dark:border-white/12 dark:bg-[#101C2C]">
            <h2 className="border-b border-[#101C2C]/10 pb-3 font-display text-base font-semibold text-[#101C2C] dark:border-white/10 dark:text-white">
              Curated Attractions &amp; Rationale
            </h2>
            <div className="mt-3 divide-y divide-[#101C2C]/10 dark:divide-white/10">
              {plan.destinationReport.attractions.map((attr, idx) => (
                <div key={idx} className="py-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#101C2C] dark:text-white">
                      {attr.name}
                    </span>
                    <span className="font-mono font-semibold text-[#101C2C] tabular-nums dark:text-[#42D6C3]">
                      {attr.estimatedCost === 0 ? 'Free' : `~$${attr.estimatedCost}`}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#84919C] dark:text-white/55">
                    {attr.category} ·{' '}
                    {attr.source === 'live_places' ? 'Verified geo-landmark' : 'AI curated'}
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#4E5B66] dark:text-white/75">
                    {attr.reason}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-[#101C2C]/10 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={onStartNewTrip}
                className="text-xs font-semibold text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 transition-opacity hover:opacity-80 dark:text-white"
              >
                Plan another destination →
              </button>
            </div>
          </section>
        </div>
      </div>

      <Footer
        onNavigateSection={onNavigateSection}
        onOpenMyTrips={onOpenManage}
      />
    </div>
  );
}
