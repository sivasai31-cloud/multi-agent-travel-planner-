import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  DaySchedule,
  ItineraryActivity,
  TravelPlan,
} from '../../shared/types';
import { Footer } from '../components/Footer';
import { downloadTravelPlanIcs } from '../utils/icsExport';
import { downloadTravelPlanPdf } from '../utils/pdfExport';

interface TripManagementPageProps {
  plans: TravelPlan[];
  activePlan: TravelPlan;
  onSelectPlan: (planId: string) => void;
  onSaveEdits: (planId: string, patch: Partial<TravelPlan>) => Promise<void>;
  onRegenerate: (
    planId: string,
    requestPatch: Partial<TravelPlan['request']>,
    hotels: TravelPlan['hotels']
  ) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onBackToResults: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function TripManagementPage({
  plans,
  activePlan,
  onSelectPlan,
  onSaveEdits,
  onRegenerate,
  onDeletePlan,
  onBackToResults,
  onNavigateSection,
}: TripManagementPageProps) {
  const [departureDate, setDepartureDate] = useState(
    activePlan.request.departureDate
  );
  const [returnDate, setReturnDate] = useState(activePlan.request.returnDate);
  const [totalBudget, setTotalBudget] = useState(
    String(activePlan.request.totalBudget)
  );
  const [hotels, setHotels] = useState(activePlan.hotels);
  const [itinerary, setItinerary] = useState<DaySchedule[]>(
    activePlan.itinerary
  );

  const [newActDay, setNewActDay] = useState('1');
  const [newActSlot, setNewActSlot] = useState<'Morning' | 'Afternoon' | 'Evening'>(
    'Afternoon'
  );
  const [newActTitle, setNewActTitle] = useState('');
  const [newActLocation, setNewActLocation] = useState('');
  const [newActCost, setNewActCost] = useState('25');

  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setDepartureDate(activePlan.request.departureDate);
    setReturnDate(activePlan.request.returnDate);
    setTotalBudget(String(activePlan.request.totalBudget));
    setHotels(activePlan.hotels);
    setItinerary(activePlan.itinerary);
    setStatusMessage(null);
    setErrorMessage(null);
  }, [activePlan]);

  const handleSwapHotel = (hotelId: string) => {
    setHotels((prev) =>
      prev.map((h) => ({ ...h, selected: h.id === hotelId }))
    );
    setStatusMessage('Hotel selection staged — click Save Changes or Regenerate.');
  };

  const handleRemoveActivity = (
    dayNumber: number,
    slot: 'Morning' | 'Afternoon' | 'Evening',
    activityId: string
  ) => {
    setItinerary((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        if (slot === 'Morning') {
          return {
            ...day,
            morningActivities: day.morningActivities.filter(
              (a) => a.id !== activityId
            ),
          };
        }
        if (slot === 'Afternoon') {
          return {
            ...day,
            afternoonActivities: day.afternoonActivities.filter(
              (a) => a.id !== activityId
            ),
          };
        }
        return {
          ...day,
          eveningActivities: day.eveningActivities.filter(
            (a) => a.id !== activityId
          ),
        };
      })
    );
    setStatusMessage('Activity removed — click Save Changes to recalculate budget.');
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActTitle.trim()) {
      setErrorMessage('Enter an activity title before adding.');
      return;
    }
    setErrorMessage(null);
    const dayNum = Number(newActDay);
    const added: ItineraryActivity = {
      id: `custom-${Date.now()}`,
      timeSlot: newActSlot,
      title: newActTitle.trim(),
      location: newActLocation.trim() || activePlan.destinationReport.destinationName,
      durationHours: 2,
      estimatedCost: Math.max(0, Number(newActCost) || 0),
      notes: 'Added by traveler in Trip Management.',
    };

    setItinerary((prev) =>
      prev.map((day) => {
        if (day.dayNumber !== dayNum) return day;
        if (newActSlot === 'Morning') {
          return { ...day, morningActivities: [...day.morningActivities, added] };
        }
        if (newActSlot === 'Afternoon') {
          return {
            ...day,
            afternoonActivities: [...day.afternoonActivities, added],
          };
        }
        return { ...day, eveningActivities: [...day.eveningActivities, added] };
      })
    );

    setNewActTitle('');
    setNewActLocation('');
    setStatusMessage(`Added "${added.title}" to Day ${dayNum}. Save Changes to update totals.`);
  };

  const handleSave = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const parsedBudget = Number(totalBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 100) {
      setErrorMessage('Budget must be at least $100 USD.');
      return;
    }
    if (returnDate < departureDate) {
      setErrorMessage('Return date must be on or after departure date.');
      return;
    }

    setSaving(true);
    try {
      await onSaveEdits(activePlan.id, {
        request: {
          ...activePlan.request,
          departureDate,
          returnDate,
          totalBudget: Math.round(parsedBudget),
        },
        hotels,
        itinerary,
      });
      setStatusMessage('Changes saved to SQLite and budget totals recalculated.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save edits.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateClick = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const parsedBudget = Number(totalBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 100) {
      setErrorMessage('Budget must be at least $100 USD.');
      return;
    }
    if (returnDate < departureDate) {
      setErrorMessage('Return date must be on or after departure date.');
      return;
    }

    setRegenerating(true);
    try {
      await onRegenerate(
        activePlan.id,
        {
          departureDate,
          returnDate,
          totalBudget: Math.round(parsedBudget),
        },
        hotels
      );
      setStatusMessage(
        'Itinerary regenerated by Budget, Itinerary, and Coordinator agents.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to regenerate itinerary.'
      );
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-[#101C2C] dark:bg-[#0A131F] dark:text-white">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-[#101C2C]/10 pb-6 dark:border-white/10">
          <button
            type="button"
            onClick={onBackToResults}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5B66] transition-colors hover:text-[#101C2C] dark:text-white/70 dark:hover:text-[#42D6C3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Itinerary Overview</span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#84919C] dark:text-[#42D6C3]">
                Trip Management &amp; Exports
              </p>
              <h1
                className="mt-1 font-display font-semibold tracking-tight text-[#101C2C] dark:text-white"
                style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', lineHeight: 1.1 }}
              >
                Customize {activePlan.destinationReport.destinationName} Plan
              </h1>
              <p className="mt-1 text-sm text-[#4E5B66] dark:text-white/75">
                Modify dates, budget, lodging, or daily activities, then save, regenerate via AI agents, or export to ICS or PDF.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToResults}
                className="h-10 rounded-[14px] border border-[#101C2C]/15 bg-white px-4 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:bg-[#162436]"
              >
                View Results
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTravelPlanIcs({
                    ...activePlan,
                    request: {
                      ...activePlan.request,
                      departureDate,
                      returnDate,
                    },
                    hotels,
                    itinerary,
                  })
                }
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#101C2C]/15 bg-white px-4 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#101C2C] dark:text-white dark:hover:bg-[#162436]"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Export ICS</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTravelPlanPdf(activePlan)}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] bg-[#42D6C3] px-4 text-xs font-semibold text-[#101C2C] transition-all hover:brightness-105 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="mb-6 flex items-center gap-2.5 rounded-[16px] border border-[#42D6C3] bg-[#101C2C] px-5 py-3.5 text-xs font-medium text-white">
            <Check className="h-4 w-4 shrink-0 text-[#42D6C3]" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-[16px] border border-[#101C2C] bg-white px-5 py-3.5 text-xs font-semibold text-[#101C2C] underline decoration-[#42D6C3] decoration-2 underline-offset-4 dark:border-[#42D6C3] dark:bg-[#101C2C] dark:text-white"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Saved Trips + Core Parameters */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
              <h2 className="font-display text-sm font-semibold text-[#101C2C] dark:text-white">
                Saved Trips ({plans.length})
              </h2>
              <div className="mt-3 divide-y divide-[#101C2C]/10 dark:divide-white/10">
                {plans.map((p) => {
                  const isSelected = p.id === activePlan.id;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectPlan(p.id)}
                        className={`flex-1 text-left text-xs ${
                          isSelected
                            ? 'font-semibold text-[#101C2C] dark:text-[#42D6C3]'
                            : 'text-[#4E5B66] hover:text-[#101C2C] dark:text-white/75 dark:hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-full bg-[#42D6C3]"
                            />
                          )}
                          <span>
                            {p.destinationReport.destinationName},{' '}
                            {p.destinationReport.country}
                            {p.isExampleSeed ? ' (Sample)' : ''}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#84919C] tabular-nums dark:text-white/55">
                          {p.request.departureDate} · ${p.request.totalBudget.toLocaleString()}
                        </div>
                      </button>
                      {plans.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Delete ${p.destinationReport.destinationName} trip`}
                          onClick={() => onDeletePlan(p.id)}
                          className="rounded-lg p-2 text-[#84919C] transition-colors hover:bg-[#F5F7F6] hover:text-[#101C2C] dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
              <h2 className="font-display text-sm font-semibold text-[#101C2C] dark:text-white">
                Dates &amp; Budget Ceiling
              </h2>
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="manage-departure"
                      className="mb-1 block text-xs font-medium text-[#4E5B66] dark:text-white/70"
                    >
                      Departure Date
                    </label>
                    <input
                      id="manage-departure"
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 font-mono text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="manage-return"
                      className="mb-1 block text-xs font-medium text-[#4E5B66] dark:text-white/70"
                    >
                      Return Date
                    </label>
                    <input
                      id="manage-return"
                      type="date"
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 font-mono text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="manage-budget"
                    className="mb-1 block text-xs font-medium text-[#4E5B66] dark:text-white/70"
                  >
                    Total Budget (USD)
                  </label>
                  <input
                    id="manage-budget"
                    type="number"
                    min={100}
                    step={50}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 font-mono text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  />
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-[#4E5B66] dark:text-white/70">
                    Selected Accommodation
                  </div>
                  <div className="space-y-2">
                    {hotels.map((hotel) => (
                      <button
                        key={hotel.id}
                        type="button"
                        onClick={() => handleSwapHotel(hotel.id)}
                        className={`flex w-full items-center justify-between rounded-[14px] border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          hotel.selected
                            ? 'border-[#101C2C] bg-[#101C2C] text-white dark:border-[#42D6C3] dark:bg-[#42D6C3]/15'
                            : 'border-[#101C2C]/10 bg-[#F5F7F6] text-[#101C2C] hover:border-[#101C2C]/30 dark:border-white/12 dark:bg-[#0A131F] dark:text-white/80 dark:hover:border-white/30'
                        }`}
                      >
                        <span className="font-medium">{hotel.name}</span>
                        <span
                          className={`font-mono tabular-nums ${
                            hotel.selected
                              ? 'text-[#42D6C3]'
                              : 'text-[#4E5B66] dark:text-white/60'
                          }`}
                        >
                          ${hotel.pricePerNight}/nt
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={saving || regenerating}
                    onClick={handleSave}
                    className="flex-1 rounded-[14px] border border-[#101C2C]/15 bg-white px-4 py-3 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] disabled:opacity-60 dark:border-white/15 dark:bg-[#0A131F] dark:text-white dark:hover:bg-[#162436]"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    disabled={saving || regenerating}
                    onClick={handleRegenerateClick}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-[#42D6C3] px-4 py-3 text-xs font-semibold text-[#101C2C] transition-all hover:brightness-105 disabled:opacity-60"
                  >
                    {regenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    <span>{regenerating ? 'Regenerating...' : 'Regenerate'}</span>
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Add & Remove Activities */}
          <div className="space-y-6 lg:col-span-7">
            <form
              onSubmit={handleAddActivity}
              className="rounded-[22px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]"
            >
              <h2 className="font-display text-sm font-semibold text-[#101C2C] dark:text-white">
                Add Activity to Itinerary
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="add-day"
                    className="mb-1 block text-[11px] font-medium text-[#84919C] dark:text-white/60"
                  >
                    Day
                  </label>
                  <select
                    id="add-day"
                    value={newActDay}
                    onChange={(e) => setNewActDay(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-2.5 py-2.5 text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  >
                    {itinerary.map((d) => (
                      <option key={d.dayNumber} value={d.dayNumber}>
                        Day {d.dayNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="add-slot"
                    className="mb-1 block text-[11px] font-medium text-[#84919C] dark:text-white/60"
                  >
                    Time Slot
                  </label>
                  <select
                    id="add-slot"
                    value={newActSlot}
                    onChange={(e) =>
                      setNewActSlot(
                        e.target.value as 'Morning' | 'Afternoon' | 'Evening'
                      )
                    }
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-2.5 py-2.5 text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="add-title"
                    className="mb-1 block text-[11px] font-medium text-[#84919C] dark:text-white/60"
                  >
                    Activity Title
                  </label>
                  <input
                    id="add-title"
                    type="text"
                    value={newActTitle}
                    onChange={(e) => setNewActTitle(e.target.value)}
                    placeholder="e.g. Sunset Boat Ride"
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="add-cost"
                    className="mb-1 block text-[11px] font-medium text-[#84919C] dark:text-white/60"
                  >
                    Cost (USD)
                  </label>
                  <input
                    id="add-cost"
                    type="number"
                    min={0}
                    value={newActCost}
                    onChange={(e) => setNewActCost(e.target.value)}
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 font-mono text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-8">
                  <input
                    type="text"
                    aria-label="Activity neighborhood or location"
                    value={newActLocation}
                    onChange={(e) => setNewActLocation(e.target.value)}
                    placeholder="Neighborhood or address (optional)"
                    className="w-full rounded-[14px] border border-[#101C2C]/15 bg-[#F5F7F6] px-3 py-2.5 text-xs text-[#101C2C] dark:border-white/15 dark:bg-[#0A131F] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-[14px] bg-[#101C2C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#101C2C]/90 dark:bg-[#42D6C3] dark:text-[#101C2C]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#42D6C3] dark:text-[#101C2C]" />
                    <span>Add Activity</span>
                  </button>
                </div>
              </div>
            </form>

            <section className="rounded-[22px] border border-[#101C2C]/10 bg-white p-6 dark:border-white/12 dark:bg-[#101C2C]">
              <h2 className="mb-4 font-display text-sm font-semibold text-[#101C2C] dark:text-white">
                Scheduled Activities by Day
              </h2>
              <div className="space-y-5">
                {itinerary.map((day) => {
                  const combined = [
                    ...day.morningActivities.map((a) => ({
                      ...a,
                      slot: 'Morning' as const,
                    })),
                    ...day.afternoonActivities.map((a) => ({
                      ...a,
                      slot: 'Afternoon' as const,
                    })),
                    ...day.eveningActivities.map((a) => ({
                      ...a,
                      slot: 'Evening' as const,
                    })),
                  ];

                  return (
                    <div
                      key={day.dayNumber}
                      className="border-t border-[#101C2C]/10 pt-4 first:border-t-0 first:pt-0 dark:border-white/10"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#101C2C] dark:text-white">
                        <span>
                          Day {day.dayNumber} · {day.theme}
                        </span>
                        <span className="font-mono text-[#84919C] tabular-nums dark:text-[#42D6C3]">
                          {day.date}
                        </span>
                      </div>
                      {combined.length === 0 ? (
                        <p className="text-xs text-[#84919C] dark:text-white/55">
                          No scheduled activities on this day.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {combined.map((act) => (
                            <div
                              key={act.id}
                              className="flex items-center justify-between gap-3 rounded-[14px] bg-[#F5F7F6] px-4 py-2.5 text-xs dark:bg-[#0A131F]"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-medium text-[#101C2C] dark:text-white">
                                  {act.title}
                                </span>
                                <span className="ml-2 text-[#84919C] dark:text-white/60">
                                  ({act.slot} · ${act.estimatedCost})
                                </span>
                              </div>
                              <button
                                type="button"
                                aria-label={`Remove ${act.title}`}
                                onClick={() =>
                                  handleRemoveActivity(
                                    day.dayNumber,
                                    act.slot,
                                    act.id
                                  )
                                }
                                className="rounded-lg p-1.5 text-[#84919C] transition-colors hover:bg-white hover:text-[#101C2C] dark:hover:bg-white/10 dark:hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>

      <Footer
        onNavigateSection={onNavigateSection}
        onOpenMyTrips={onBackToResults}
      />
    </div>
  );
}
