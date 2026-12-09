import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  AgentId,
  AgentMessage,
  AgentStateSnapshot,
  TravelPlan,
  TripRequest,
} from '../../shared/types';
import { AgentCard } from '../components/AgentCard';
import {
  DestinationCard,
  type CuratedDestination,
} from '../components/DestinationCard';
import { Footer } from '../components/Footer';
import { GlassPanel } from '../components/GlassPanel';
import { Hero } from '../components/Hero';
import { TripPlannerForm } from '../components/TripPlannerForm';

interface LandingPageProps {
  draftBrief: Partial<TripRequest> | null;
  defaultHomeCity?: string;
  agentStates: Record<AgentId, AgentStateSnapshot>;
  agentMessages: AgentMessage[];
  workflowPhase: string;
  workflowRunning: boolean;
  workflowError: string | null;
  activePlan: TravelPlan | null;
  onSelectDestinationPrefill: (prefill: Partial<TripRequest>) => void;
  onSubmitBrief: (request: TripRequest) => void;
  onViewResults: () => void;
  onNavigateSection: (sectionId: string) => void;
}

const CURATED_DESTINATIONS: CuratedDestination[] = [
  {
    id: 'bali',
    name: 'Bali',
    country: 'Indonesia',
    region: 'international',
    season: 'Apr – Oct',
    description:
      'Emerald terraced rice paddies in Ubud, quiet cliffside temples, and coastal beach clubs paced smoothly around tropical mornings.',
    suggestedBudget: 2900,
    style: 'Relaxed',
    accommodationType: 'Resort',
    preferredActivities: [
      'Wellness & Spas',
      'Historic Temples & Landmarks',
      'Scenic Walks & Nature',
    ],
    image: '/src/assets/images/dest_bali_indonesia_1796794693131.jpg',
    imageAlt:
      'Lush terraced green rice fields and palm trees in Bali bathed in warm morning mist',
  },
  {
    id: 'switzerland',
    name: 'Switzerland',
    country: 'Swiss Alps',
    region: 'international',
    season: 'Jun – Sep / Dec',
    description:
      'Glacial mountain lakes, panoramic alpine rail routes, and chalet villages linked seamlessly with scenic cable-car passes.',
    suggestedBudget: 4600,
    style: 'Luxury',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Scenic Walks & Nature',
      'Adventure & Day Trips',
      'Photography',
    ],
    image: '/src/assets/images/dest_switzerland_alps_1796794693955.jpg',
    imageAlt:
      'Crystal alpine lake surrounded by snow-dusted Swiss peaks and wooden chalets',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    country: 'Rajasthan, India',
    region: 'india',
    season: 'Oct – Mar',
    description:
      'Sandstone Amber Fort battlements, Hawa Mahal latticework, and restored heritage havelis timed around golden morning courtyards.',
    suggestedBudget: 1450,
    style: 'Cultural',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Historic Temples & Landmarks',
      'Local Cuisine & Markets',
      'Photography',
    ],
    image: '/src/assets/images/dest_jaipur_rajasthan_1796795432103.jpg',
    imageAlt:
      'Sandstone palace arches and Amber Fort reflections in Jaipur Rajasthan India at golden hour',
  },
  {
    id: 'kerala',
    name: 'Kerala Backwaters',
    country: 'Alleppey & Munnar, India',
    region: 'india',
    season: 'Sep – Mar',
    description:
      'Private wooden kettuvallam houseboats gliding along emerald palm lagoons paired with misty tea estate mornings in Munnar.',
    suggestedBudget: 1750,
    style: 'Relaxed',
    accommodationType: 'Resort',
    preferredActivities: [
      'Wellness & Spas',
      'Scenic Walks & Nature',
      'Local Cuisine & Markets',
    ],
    image: '/src/assets/images/dest_kerala_backwaters_1796795432702.jpg',
    imageAlt:
      'Traditional wooden kettuvallam houseboat gliding across calm Kerala backwaters framed by coconut palms',
  },
  {
    id: 'goa',
    name: 'Goa',
    country: 'Konkan Coast, India',
    region: 'india',
    season: 'Nov – Feb',
    description:
      'Golden palm-fringed coves, Portuguese heritage quarters in Fontainhas, and sunset coastal dining curated without tourist crowds.',
    suggestedBudget: 1400,
    style: 'Relaxed',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Local Cuisine & Markets',
      'Historic Temples & Landmarks',
      'Nightlife & Live Music',
    ],
    image: '/src/assets/images/dest_goa_coast_1796794696073.jpg',
    imageAlt:
      'Warm sunset light over palm-lined sandy beaches and gentle turquoise waves in Goa India',
  },
  {
    id: 'udaipur',
    name: 'Udaipur',
    country: 'Rajasthan, India',
    region: 'india',
    season: 'Oct – Mar',
    description:
      'White marble island palaces shimmering over Lake Pichola, quiet Aravalli twilight boat cruises, and candlelit rooftop kitchens.',
    suggestedBudget: 1650,
    style: 'Luxury',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Museums & Architecture',
      'Historic Temples & Landmarks',
      'Photography',
    ],
    image: '/src/assets/images/dest_udaipur_palace_1796795432542.jpg',
    imageAlt:
      'Illuminated white marble palace on Lake Pichola in Udaipur India at twilight',
  },
  {
    id: 'ladakh',
    name: 'Ladakh',
    country: 'Leh & Pangong, India',
    region: 'india',
    season: 'Jun – Sep',
    description:
      'Deep turquoise Pangong Tso waters, high-altitude mountain monasteries, and acclimatization-aware overland expeditions.',
    suggestedBudget: 1900,
    style: 'Adventure',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Adventure & Day Trips',
      'Scenic Walks & Nature',
      'Photography',
    ],
    image: '/src/assets/images/dest_ladakh_pangong_1796795432220.jpg',
    imageAlt:
      'Deep turquoise Pangong Lake surrounded by sunlit Himalayan mountain ridges in Ladakh India',
  },
  {
    id: 'manali',
    name: 'Manali',
    country: 'Himachal Pradesh, India',
    region: 'india',
    season: 'Mar – Jun / Oct',
    description:
      'High-altitude cedar valleys, snowy mountain passes, and riverfront stone retreats organized around crisp alpine weather windows.',
    suggestedBudget: 1350,
    style: 'Adventure',
    accommodationType: 'Boutique',
    preferredActivities: [
      'Adventure & Day Trips',
      'Scenic Walks & Nature',
      'Photography',
    ],
    image: '/src/assets/images/dest_manali_himalayas_1796794694449.jpg',
    imageAlt:
      'Snow-capped Himalayan peaks rising above pine valleys and mountain river in Manali India',
  },
  {
    id: 'japan',
    name: 'Japan',
    country: 'Kyoto & Tokyo',
    region: 'international',
    season: 'Mar – May / Oct – Nov',
    description:
      'Quiet cedar shrines, refined neighborhood dining, and high-speed rail transfers balanced to maximize stillness and discovery.',
    suggestedBudget: 4100,
    style: 'Cultural',
    accommodationType: 'Hotel',
    preferredActivities: [
      'Historic Temples & Landmarks',
      'Local Cuisine & Markets',
      'Museums & Architecture',
    ],
    image: '/src/assets/images/dest_kyoto_japan_1796792304069.jpg',
    imageAlt: 'Traditional wooden temple pagoda and autumn foliage overlooking Kyoto',
  },
  {
    id: 'maldives',
    name: 'Maldives',
    country: 'Indian Ocean Atolls',
    region: 'international',
    season: 'Nov – Apr',
    description:
      'Overwater timber sanctuaries, crystalline coral reefs, and seaplane transfers harmonized around your exact budget ceiling.',
    suggestedBudget: 5400,
    style: 'Luxury',
    accommodationType: 'Resort',
    preferredActivities: [
      'Wellness & Spas',
      'Scenic Walks & Nature',
      'Photography',
    ],
    image: '/src/assets/images/dest_maldives_atoll_1796794694137.jpg',
    imageAlt:
      'Aerial view of Maldives overwater villas stretching across crystal clear turquoise lagoon',
  },
];

const WORKFLOW_STEPS: Array<{
  stepNumber: string;
  agentId: AgentId;
  title: string;
  subtitle: string;
  description: string;
}> = [
  {
    stepNumber: '01',
    agentId: 'destination',
    title: 'Destination',
    subtitle: 'Climate & Landmarks',
    description:
      'Evaluates seasonal weather, coordinates, and curated attractions tailored to your travel style.',
  },
  {
    stepNumber: '02',
    agentId: 'budget',
    title: 'Budget',
    subtitle: 'Allocation & Reserve',
    description:
      'Distributes transport, stay, food, and emergency reserve—preventing quiet overruns.',
  },
  {
    stepNumber: '03',
    agentId: 'hotel',
    title: 'Hotel',
    subtitle: 'Proximity & Rates',
    description:
      'Selects well-located stays matching your tier and scores distance to daily attractions.',
  },
  {
    stepNumber: '04',
    agentId: 'itinerary',
    title: 'Itinerary',
    subtitle: 'Day-by-Day Pacing',
    description:
      'Clusters sights geographically across morning, afternoon, and evening with local dining.',
  },
  {
    stepNumber: '05',
    agentId: 'coordinator',
    title: 'Coordinator',
    subtitle: 'Reconciliation & Sync',
    description:
      'Reviews every trade-off across specialists and approves one cohesive, verified plan.',
  },
];

const LIVE_AGENT_ORDER: AgentId[] = [
  'destination',
  'budget',
  'hotel',
  'itinerary',
  'coordinator',
];

type RegionFilter = 'all' | 'india' | 'international';

export function LandingPage({
  draftBrief,
  defaultHomeCity,
  agentStates,
  agentMessages,
  workflowPhase,
  workflowRunning,
  workflowError,
  activePlan,
  onSelectDestinationPrefill,
  onSubmitBrief,
  onViewResults,
  onNavigateSection,
}: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [showHandoffLog, setShowHandoffLog] = useState(false);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');

  const visibleDestinations = useMemo(() => {
    if (regionFilter === 'all') return CURATED_DESTINATIONS;
    return CURATED_DESTINATIONS.filter((d) => d.region === regionFilter);
  }, [regionFilter]);

  const getGridSpec = (
    index: number,
    total: number
  ): { spanClass: string; cardLayout: 'featured' | 'standard' | 'wide' } => {
    if (regionFilter === 'all' && total === 10) {
      if (index === 0) return { spanClass: 'lg:col-span-7', cardLayout: 'featured' };
      if (index === 1) return { spanClass: 'lg:col-span-5', cardLayout: 'featured' };
      if (index >= 2 && index <= 7)
        return { spanClass: 'lg:col-span-4', cardLayout: 'standard' };
      if (index === 8) return { spanClass: 'lg:col-span-5', cardLayout: 'featured' };
      return { spanClass: 'lg:col-span-7', cardLayout: 'featured' };
    }
    if (regionFilter === 'india') {
      if (index === 0) return { spanClass: 'lg:col-span-7', cardLayout: 'featured' };
      if (index === 1) return { spanClass: 'lg:col-span-5', cardLayout: 'featured' };
      if (index >= 2 && index <= 4)
        return { spanClass: 'lg:col-span-4', cardLayout: 'standard' };
      return { spanClass: 'lg:col-span-12', cardLayout: 'wide' };
    }
    if (index === 0) return { spanClass: 'lg:col-span-7', cardLayout: 'featured' };
    if (index === 1) return { spanClass: 'lg:col-span-5', cardLayout: 'featured' };
    return { spanClass: 'lg:col-span-6', cardLayout: 'featured' };
  };

  const handleExploreDestination = (dest: CuratedDestination) => {
    onSelectDestinationPrefill({
      destination: `${dest.name}, ${dest.country}`,
      totalBudget: dest.suggestedBudget,
      travelStyle: dest.style,
      accommodationType: dest.accommodationType,
      preferredActivities: dest.preferredActivities,
    });
    onNavigateSection('planner');
  };

  return (
    <div className="bg-[#F5F7F6] text-[#101C2C] dark:bg-[#0A131F] dark:text-[#F5F7F6]">
      {/* 1. Full-Screen Cinematic Hero */}
      <Hero
        onPlanJourney={() => onNavigateSection('planner')}
        onExploreDestinations={() => onNavigateSection('destinations')}
      />

      {/* 2. Destination Discovery Section */}
      <section
        id="destinations"
        className="bg-[#F5F7F6] py-24 dark:bg-[#0A131F]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="mb-12 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#84919C] dark:text-[#42D6C3]">
                Editorial Curations · India &amp; Worldwide
              </p>
              <h2
                className="mt-2 font-display font-semibold tracking-[-0.025em] text-[#101C2C] dark:text-white"
                style={{
                  fontSize: 'clamp(2.2rem, 3.6vw, 3.25rem)',
                  lineHeight: 1.08,
                }}
              >
                Somewhere Worth Going.
              </h2>
            </div>

            <div className="flex flex-col items-start gap-4 sm:items-end">
              <p className="max-w-md text-base leading-relaxed text-[#4E5B66] sm:text-right dark:text-white/75">
                Discover places that match your travel style. Select any curated destination to pre-fill the planner below.
              </p>

              {/* Editorial Region Filter */}
              <div
                role="tablist"
                aria-label="Filter destinations by region"
                className="inline-flex rounded-[14px] border border-[#101C2C]/10 bg-white p-1 dark:border-white/12 dark:bg-[#101C2C]"
              >
                {(
                  [
                    { id: 'all', label: 'All Curations (10)' },
                    { id: 'india', label: 'India (6)' },
                    { id: 'international', label: 'International (4)' },
                  ] as const
                ).map((tab) => {
                  const active = regionFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRegionFilter(tab.id)}
                      className={`rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#101C2C] text-[#42D6C3] dark:bg-[#42D6C3] dark:text-[#101C2C]'
                          : 'text-[#4E5B66] hover:text-[#101C2C] dark:text-white/70 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Balanced 12-Col Asymmetric Editorial Grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {visibleDestinations.map((dest, idx) => {
              const { spanClass, cardLayout } = getGridSpec(
                idx,
                visibleDestinations.length
              );
              return (
                <div key={dest.id} className={spanClass}>
                  <DestinationCard
                    destination={dest}
                    layout={cardLayout}
                    index={idx}
                    onExplore={handleExploreDestination}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. How IntelliTrip Works */}
      <section
        id="how-it-works"
        className="border-t border-[#101C2C]/10 bg-white py-24 dark:border-white/10 dark:bg-[#101C2C]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="mb-14 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#84919C] dark:text-[#42D6C3]">
                Multi-Agent Architecture
              </p>
              <h2
                className="mt-2 font-display font-semibold tracking-[-0.025em] text-[#101C2C] dark:text-white"
                style={{
                  fontSize: 'clamp(2.2rem, 3.6vw, 3.25rem)',
                  lineHeight: 1.08,
                }}
              >
                Travel Planning, Reimagined.
              </h2>
            </div>
            <p className="max-w-lg text-base leading-relaxed text-[#4E5B66] dark:text-white/75">
              Instead of a single prompt guessing your schedule, five focused AI agents exchange constraints and revise options until every hour and dollar aligns.
            </p>
          </motion.div>

          {/* 5 Numbered Glass Cards with Fine Connecting Lines */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {WORKFLOW_STEPS.map((step, index) => (
              <AgentCard
                key={step.agentId}
                mode="architecture"
                stepNumber={step.stepNumber}
                agentId={step.agentId}
                title={step.title}
                subtitle={step.subtitle}
                description={step.description}
                index={index}
                showConnector={index < WORKFLOW_STEPS.length - 1}
              />
            ))}
          </div>

          {/* Subtle Collaborative Flow Indicator */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-10 rounded-[18px] border border-[#101C2C]/10 bg-[#101C2C] px-6 py-4 text-white dark:border-white/15 dark:bg-[#0A131F]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-xs sm:text-sm">
                <span className="font-mono text-[#42D6C3]">01 → 04</span>
                <span className="text-white/85">
                  Specialists run in parallel and share structured cost, proximity, and weather findings
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-[#42D6C3]">
                <span>Reconciled by 05 Coordinator</span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-16 overflow-hidden rounded-full bg-white/15"
                >
                  <motion.span
                    className="block h-full w-1/2 rounded-full bg-[#42D6C3]"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { x: ['-100%', '200%'] }
                    }
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. Interactive Trip Planner Section */}
      <TripPlannerForm
        initialDraft={draftBrief}
        defaultHomeCity={defaultHomeCity}
        isSubmitting={workflowRunning}
        onSubmitBrief={onSubmitBrief}
      />

      {/* 5. AI Agent Activity Section */}
      <section
        id="agent-activity"
        className="border-t border-[#101C2C]/10 bg-white py-24 dark:border-white/10 dark:bg-[#0A131F]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#84919C] dark:text-[#42D6C3]">
                Live Coordination Telemetry
              </p>
              <h2
                className="mt-2 font-display font-semibold tracking-[-0.025em] text-[#101C2C] dark:text-white"
                style={{
                  fontSize: 'clamp(2.2rem, 3.6vw, 3.25rem)',
                  lineHeight: 1.08,
                }}
              >
                A Team Working Behind Your Journey.
              </h2>
              <p className="mt-3 text-base text-[#4E5B66] dark:text-white/75">
                {workflowPhase ||
                  (activePlan
                    ? `Showing verified team telemetry for ${activePlan.destinationReport.destinationName}, ${activePlan.destinationReport.country}.`
                    : 'Submit your trip brief above to watch the five specialists collaborate in real time.')}
              </p>
            </div>

            {activePlan && !workflowRunning && (
              <button
                type="button"
                onClick={onViewResults}
                className="group inline-flex items-center gap-2.5 rounded-[16px] bg-[#101C2C] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#101C2C]/90 dark:bg-[#42D6C3] dark:text-[#101C2C] dark:hover:brightness-105"
              >
                <span>Open Full Itinerary &amp; Map</span>
                <ArrowRight className="h-4 w-4 text-[#42D6C3] transition-transform group-hover:translate-x-1 dark:text-[#101C2C]" />
              </button>
            )}
          </div>

          {workflowError && (
            <div
              role="alert"
              className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-[#101C2C]/20 bg-[#101C2C] p-5 text-white dark:border-white/15"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#42D6C3]" />
                <div>
                  <h3 className="text-sm font-semibold">
                    Multi-Agent Execution Interrupted
                  </h3>
                  <p className="mt-1 text-xs text-white/80">{workflowError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('planner')}
                className="rounded-[14px] bg-[#42D6C3] px-4 py-2 text-xs font-semibold text-[#101C2C]"
              >
                Adjust Brief
              </button>
            </div>
          )}

          {/* 5 Compact Glassmorphism Agent Cards */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {LIVE_AGENT_ORDER.map((id, idx) => (
              <AgentCard
                key={id}
                mode="live"
                agent={agentStates[id]}
                index={idx}
              />
            ))}
          </div>

          {/* Real Inter-Agent Communication Log */}
          {agentMessages.length > 0 && (
            <GlassPanel variant="light" className="mt-8 overflow-hidden p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#101C2C] dark:text-white">
                    Inter-Agent Handoff Ledger
                  </h3>
                  <p className="text-xs text-[#84919C] dark:text-white/60">
                    {agentMessages.length} real coordinator &amp; specialist messages exchanged
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHandoffLog((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#101C2C]/15 px-3.5 py-2 text-xs font-semibold text-[#101C2C] transition-colors hover:bg-[#F5F7F6] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                >
                  <span>{showHandoffLog ? 'Hide Log' : 'Inspect Handoffs'}</span>
                  {showHandoffLog ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {showHandoffLog && (
                <div className="mt-5 divide-y divide-[#101C2C]/10 border-t border-[#101C2C]/10 dark:divide-white/10 dark:border-white/10">
                  {agentMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="grid gap-2 py-3 text-xs sm:grid-cols-12 sm:items-baseline"
                    >
                      <div className="font-mono text-[#84919C] sm:col-span-2 tabular-nums dark:text-white/55">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                      <div className="font-semibold text-[#101C2C] sm:col-span-3 dark:text-white">
                        {msg.from} → {msg.to}
                      </div>
                      <div className="font-medium text-[#4E5B66] sm:col-span-2 dark:text-[#42D6C3]">
                        {msg.phase}
                      </div>
                      <div className="text-[#4E5B66] sm:col-span-5 dark:text-white/75">
                        {msg.summary}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassPanel>
          )}
        </div>
      </section>

      {/* 6. Deep Midnight Navy Footer */}
      <Footer
        onNavigateSection={onNavigateSection}
        onOpenMyTrips={onViewResults}
      />
    </div>
  );
}
