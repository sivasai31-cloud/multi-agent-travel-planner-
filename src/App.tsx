import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AgentId,
  AgentMessage,
  AgentStateSnapshot,
  TravelPlan,
  TripRequest,
} from '../shared/types';
import { Navbar, type ActiveView } from './components/Navbar';
import { SignInModal, type TravelerProfile } from './components/SignInModal';
import { LandingPage } from './pages/LandingPage';
import { TravelResultsPage } from './pages/TravelResultsPage';
import { TripManagementPage } from './pages/TripManagementPage';
import {
  deletePlanById,
  fetchPlans,
  regeneratePlan,
  streamMultiAgentPlan,
  updatePlan,
} from './services/travelApi';

function createIdleAgentStates(): Record<AgentId, AgentStateSnapshot> {
  return {
    destination: {
      id: 'destination',
      name: 'Destination Agent',
      responsibility:
        'Attraction curation, seasonal weather analysis, and local transit research',
      status: 'idle',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    budget: {
      id: 'budget',
      name: 'Budget Agent',
      responsibility:
        'Cost modeling, emergency reserve allocation, and budget enforcement',
      status: 'idle',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    hotel: {
      id: 'hotel',
      name: 'Hotel Agent',
      responsibility:
        'Lodging comparison, proximity scoring, and nightly rate matching',
      status: 'idle',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    itinerary: {
      id: 'itinerary',
      name: 'Itinerary Agent',
      responsibility:
        'Geographically clustered day-wise scheduling, dining, and transit timing',
      status: 'idle',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    coordinator: {
      id: 'coordinator',
      name: 'Coordinator Agent',
      responsibility:
        'Task distribution, cross-agent conflict resolution, and final verification',
      status: 'idle',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('intellitrip-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [activeView, setActiveView] = useState<ActiveView>('discover');
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [draftBrief, setDraftBrief] = useState<Partial<TripRequest> | null>(
    null
  );

  // Traveler Sign In profile stored locally
  const [profile, setProfile] = useState<TravelerProfile | null>(() => {
    try {
      const raw = localStorage.getItem('intellitrip-profile');
      return raw ? (JSON.parse(raw) as TravelerProfile) : null;
    } catch {
      return null;
    }
  });
  const [signInOpen, setSignInOpen] = useState(false);

  // Live Multi-Agent Execution state
  const [agentStates, setAgentStates] = useState<
    Record<AgentId, AgentStateSnapshot>
  >(createIdleAgentStates);
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [workflowPhase, setWorkflowPhase] = useState('');
  const [workflowRunning, setWorkflowRunning] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('intellitrip-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Honor ?autostart=1 by scrolling straight into #planner
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      requestAnimationFrame(() => {
        document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, []);

  // Load saved trips from SQLite backend on mount
  useEffect(() => {
    fetchPlans()
      .then((loaded) => {
        setPlans(loaded);
        if (loaded.length > 0) {
          setActivePlanId((prev) => prev ?? loaded[0].id);
          setAgentStates((prev) => {
            const allIdle = Object.values(prev).every(
              (a) => a.status === 'idle'
            );
            return allIdle ? loaded[0].agentStates : prev;
          });
          setAgentMessages((prev) =>
            prev.length === 0 ? loaded[0].agentHistory : prev
          );
        }
      })
      .catch((err) => {
        console.error('Failed to load initial plans:', err);
      });
  }, []);

  const activePlan =
    plans.find((p) => p.id === activePlanId) ?? plans[0] ?? null;

  const handleSaveProfile = (next: TravelerProfile | null) => {
    setProfile(next);
    if (next) {
      localStorage.setItem('intellitrip-profile', JSON.stringify(next));
    } else {
      localStorage.removeItem('intellitrip-profile');
    }
  };

  const navigateHomeSection = useCallback(
    (sectionId: string) => {
      if (activeView !== 'discover') {
        setActiveView('discover');
        setTimeout(() => {
          document
            .getElementById(sectionId)
            ?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [activeView]
  );

  const handleOpenMyTrips = () => {
    if (activePlan) {
      setActiveView('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigateHomeSection('planner');
    }
  };

  const handleSubmitBrief = async (request: TripRequest) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAgentStates(createIdleAgentStates());
    setAgentMessages([]);
    setWorkflowPhase('Initializing Coordinator Agent...');
    setWorkflowError(null);
    setWorkflowRunning(true);

    navigateHomeSection('agent-activity');

    try {
      const generatedPlan = await streamMultiAgentPlan(
        request,
        (event) => {
          if (event.type === 'phase' && event.phase) {
            setWorkflowPhase(event.phase);
          } else if (event.type === 'agent_state' && event.agentState) {
            const updated = event.agentState;
            setAgentStates((prev) => ({ ...prev, [updated.id]: updated }));
          } else if (event.type === 'agent_message' && event.message) {
            const msg = event.message;
            setAgentMessages((prev) => [...prev, msg]);
          }
        },
        controller.signal
      );

      setPlans((prev) => [generatedPlan, ...prev]);
      setActivePlanId(generatedPlan.id);
      setWorkflowPhase(
        `All 5 agents completed and verified your ${generatedPlan.destinationReport.destinationName} itinerary.`
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Multi-agent execution encountered an error.';
      setWorkflowError(msg);
      setWorkflowPhase('Workflow halted due to an execution error.');
    } finally {
      setWorkflowRunning(false);
    }
  };

  const handleSelectHotelOnResults = async (hotelId: string) => {
    if (!activePlan) return;
    const updatedHotels = activePlan.hotels.map((h) => ({
      ...h,
      selected: h.id === hotelId,
    }));
    const saved = await updatePlan(activePlan.id, { hotels: updatedHotels });
    setPlans((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
  };

  const handleSaveEdits = async (
    planId: string,
    patch: Partial<TravelPlan>
  ) => {
    const saved = await updatePlan(planId, patch);
    setPlans((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
    setActivePlanId(saved.id);
  };

  const handleRegenerate = async (
    planId: string,
    requestPatch: Partial<TripRequest>,
    hotels: TravelPlan['hotels']
  ) => {
    const regenerated = await regeneratePlan(planId, requestPatch, hotels);
    setPlans((prev) =>
      prev.map((p) => (p.id === regenerated.id ? regenerated : p))
    );
    setActivePlanId(regenerated.id);
  };

  const handleDeletePlan = async (planId: string) => {
    await deletePlanById(planId);
    setPlans((prev) => {
      const remaining = prev.filter((p) => p.id !== planId);
      if (activePlanId === planId) {
        setActivePlanId(remaining[0]?.id ?? null);
      }
      if (remaining.length === 0) {
        setActiveView('discover');
      }
      return remaining;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F5F7F6] text-[#101C2C] dark:bg-[#0A131F] dark:text-[#F5F7F6]">
        {mapsQuotaExceeded && (
          <div className="sticky top-0 z-50 border-b border-[#42D6C3]/40 bg-[#101C2C] px-4 py-2.5 text-center text-xs text-white shadow-sm sm:text-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#42D6C3] underline"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar
          activeView={activeView}
          savedTripsCount={plans.length}
          profile={profile}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigateHomeSection={navigateHomeSection}
          onOpenMyTrips={handleOpenMyTrips}
          onOpenSignIn={() => setSignInOpen(true)}
          onStartPlanning={() => navigateHomeSection('planner')}
        />

        <SignInModal
          isOpen={signInOpen}
          profile={profile}
          onClose={() => setSignInOpen(false)}
          onSaveProfile={handleSaveProfile}
        />

        <main>
          {activeView === 'discover' && (
            <LandingPage
              draftBrief={draftBrief}
              defaultHomeCity={profile?.homeCity}
              agentStates={agentStates}
              agentMessages={agentMessages}
              workflowPhase={workflowPhase}
              workflowRunning={workflowRunning}
              workflowError={workflowError}
              activePlan={activePlan}
              onSelectDestinationPrefill={(prefill) =>
                setDraftBrief({ ...prefill })
              }
              onSubmitBrief={handleSubmitBrief}
              onViewResults={() => {
                if (activePlan) {
                  setActiveView('results');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onNavigateSection={navigateHomeSection}
            />
          )}

          {activeView === 'results' && activePlan && (
            <TravelResultsPage
              plan={activePlan}
              theme={theme}
              onSelectHotel={handleSelectHotelOnResults}
              onOpenManage={() => {
                setActiveView('manage');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onStartNewTrip={() => navigateHomeSection('planner')}
              onNavigateSection={navigateHomeSection}
            />
          )}

          {activeView === 'manage' && activePlan && (
            <TripManagementPage
              plans={plans}
              activePlan={activePlan}
              onSelectPlan={(id) => setActivePlanId(id)}
              onSaveEdits={handleSaveEdits}
              onRegenerate={handleRegenerate}
              onDeletePlan={handleDeletePlan}
              onBackToResults={() => {
                setActiveView('results');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigateSection={navigateHomeSection}
            />
          )}
        </main>
      </div>
    </MotionConfig>
  );
}
