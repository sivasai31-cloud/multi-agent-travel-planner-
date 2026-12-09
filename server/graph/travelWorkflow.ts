import crypto from 'node:crypto';
import type {
  AgentId,
  AgentMessage,
  AgentStateSnapshot,
  TravelPlan,
  TripRequest,
  WorkflowStreamEvent,
} from '../../shared/types';
import { runBudgetAgent } from '../agents/budgetAgent';
import {
  createCoordinatorDispatch,
  evaluateMultiAgentOutputs,
} from '../agents/coordinatorAgent';
import { runDestinationAgent } from '../agents/destinationAgent';
import { runHotelAgent } from '../agents/hotelAgent';
import { runItineraryAgent } from '../agents/itineraryAgent';
import {
  recalculatePlanTotals,
  reconcileWithinBudget,
} from '../services/budgetService';
import { calculateTripNights } from '../schemas/tripSchemas';

function createInitialAgentStates(): Record<AgentId, AgentStateSnapshot> {
  return {
    coordinator: {
      id: 'coordinator',
      name: 'Coordinator Agent',
      responsibility: 'Task distribution, cross-agent conflict resolution, and final verification',
      status: 'queued',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    destination: {
      id: 'destination',
      name: 'Destination Agent',
      responsibility: 'Attraction curation, seasonal weather analysis, and local transit research',
      status: 'queued',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    hotel: {
      id: 'hotel',
      name: 'Hotel Agent',
      responsibility: 'Lodging comparison, proximity scoring, and nightly rate matching',
      status: 'queued',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    budget: {
      id: 'budget',
      name: 'Budget Agent',
      responsibility: 'Cost modeling, emergency reserve allocation, and budget enforcement',
      status: 'queued',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
    itinerary: {
      id: 'itinerary',
      name: 'Itinerary Agent',
      responsibility: 'Geographically clustered day-wise scheduling, dining, and transit timing',
      status: 'queued',
      progress: 0,
      findings: [],
      revisionCount: 0,
    },
  };
}

export async function executeMultiAgentWorkflow(params: {
  request: TripRequest;
  onEvent?: (event: WorkflowStreamEvent) => void;
}): Promise<TravelPlan> {
  const { request, onEvent } = params;
  const agentStates = createInitialAgentStates();
  const agentHistory: AgentMessage[] = [];

  const emitPhase = (phase: string) => {
    onEvent?.({ type: 'phase', phase });
  };

  const updateAgent = (
    id: AgentId,
    patch: Partial<AgentStateSnapshot>
  ): void => {
    agentStates[id] = { ...agentStates[id], ...patch };
    onEvent?.({ type: 'agent_state', agentState: agentStates[id] });
  };

  const pushMessage = (
    from: AgentId | 'user',
    to: AgentId | 'all',
    phase: string,
    summary: string
  ): void => {
    const msg: AgentMessage = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      from,
      to,
      phase,
      summary,
    };
    agentHistory.push(msg);
    onEvent?.({ type: 'agent_message', message: msg });
  };

  // STEP 1 & 2: Coordinator receives user input and dispatches tasks
  emitPhase('Coordinator Analyzing Request & Dispatching Tasks');
  updateAgent('coordinator', {
    status: 'running',
    progress: 20,
    startedAt: new Date().toISOString(),
    findings: [`Received brief: ${request.startingLocation} -> ${request.destination} ($${request.totalBudget.toLocaleString()} budget, ${request.travelers} traveler(s)).`],
  });
  pushMessage(
    'user',
    'coordinator',
    'Step 1 · User Input',
    `Submitted trip brief for ${request.destination} (${request.departureDate} to ${request.returnDate}) with $${request.totalBudget.toLocaleString()} budget.`
  );

  const dispatch = createCoordinatorDispatch(request);
  pushMessage(
    'coordinator',
    'all',
    'Step 2 · Task Dispatch',
    `Assigned destination curation, lodging cap (~$${dispatch.initialMaxNightlyHotel}/night), budget modeling, and geographic itinerary design.`
  );
  updateAgent('coordinator', {
    progress: 40,
    findings: [
      ...agentStates.coordinator.findings,
      `Dispatched parallel briefs with target nightly lodging cap ~$${dispatch.initialMaxNightlyHotel}/night.`,
    ],
  });

  // STEP 3: Parallel Execution — Destination Agent & Hotel Agent start concurrently
  emitPhase('Parallel Execution: Destination & Hotel Research');
  updateAgent('destination', {
    status: 'running',
    progress: 30,
    startedAt: new Date().toISOString(),
    findings: [`Geocoding ${request.destination}, fetching weather telemetry, and querying nearby landmarks...`],
  });
  updateAgent('hotel', {
    status: 'running',
    progress: 25,
    startedAt: new Date().toISOString(),
    findings: [`Scanning ${request.accommodationType} options near central ${request.destination} within ~$${dispatch.initialMaxNightlyHotel}/night...`],
  });

  const [destinationReport, initialHotels] = await Promise.all([
    runDestinationAgent({
      request,
      coordinatorDirective: dispatch.destinationDirective,
    }).then((res) => {
      updateAgent('destination', {
        status: 'completed',
        progress: 100,
        completedAt: new Date().toISOString(),
        findings: [
          `Resolved ${res.destinationName}, ${res.country} (${res.coordinates.lat.toFixed(3)}, ${res.coordinates.lng.toFixed(3)}).`,
          `Weather: ${res.weatherSummary.summary}`,
          `Selected ${res.attractions.length} attractions & ${res.recommendedActivities.length} activities; local transit ~$${res.estimatedLocalTravelExpenses}.`,
        ],
      });
      pushMessage(
        'destination',
        'all',
        'Step 3 · Destination Findings',
        `Shared ${res.attractions.length} landmarks, weather baseline (${res.weatherSummary.source}), and ~$${res.estimatedLocalTravelExpenses} local transit estimate.`
      );
      return res;
    }),
    runHotelAgent({
      request,
      maxNightlyBudget: dispatch.initialMaxNightlyHotel,
      coordinatorDirective: dispatch.hotelDirective,
    }).then((res) => {
      const selected = res.find((h) => h.selected) ?? res[0];
      updateAgent('hotel', {
        status: 'completed',
        progress: 100,
        completedAt: new Date().toISOString(),
        findings: [
          `Evaluated ${res.length} accommodations; primary pick: ${selected?.name ?? 'N/A'} ($${selected?.pricePerNight ?? 0}/night, $${selected?.totalStayCost ?? 0} stay).`,
        ],
      });
      pushMessage(
        'hotel',
        'budget',
        'Step 4 · Information Sharing',
        `Shared ${res.length} lodging quotes; primary stay totals $${selected?.totalStayCost ?? 0} (${selected?.distanceFromAttractionsKm ?? 0} km from core attractions).`
      );
      return res;
    }),
  ]);

  let hotels = initialHotels;

  // STEP 4: Budget Agent analyzes combined transport + hotel + destination costs
  emitPhase('Information Sharing: Budget Analysis');
  updateAgent('budget', {
    status: 'running',
    progress: 40,
    startedAt: new Date().toISOString(),
    findings: [`Calculating round-trip transit from ${request.startingLocation}, stay costs, meals, and 7% reserve...`],
  });

  let budgetResult = await runBudgetAgent({
    request,
    destinationReport,
    hotels,
    coordinatorDirective: dispatch.budgetDirective,
  });

  updateAgent('budget', {
    status: 'completed',
    progress: 100,
    completedAt: new Date().toISOString(),
    findings: [
      `Total estimated spend: $${budgetResult.breakdown.totalEstimatedCost.toLocaleString()} vs $${request.totalBudget.toLocaleString()} budget.`,
      `Emergency reserve protected: $${budgetResult.breakdown.emergencyReserve.toLocaleString()}.`,
      budgetResult.breakdown.withinBudget
        ? `Within budget by $${budgetResult.breakdown.remainingBudget.toLocaleString()}.`
        : `Exceeds budget by $${Math.abs(budgetResult.breakdown.remainingBudget).toLocaleString()} — requesting cost revision.`,
    ],
  });
  pushMessage(
    'budget',
    'itinerary',
    'Step 4 · Budget Constraints Shared',
    budgetResult.breakdown.withinBudget
      ? `Approved $${budgetResult.breakdown.activityBudget} activity pool and $${budgetResult.breakdown.foodBudget} dining pool.`
      : `Flagged budget shortfall ($${budgetResult.breakdown.totalEstimatedCost} vs $${request.totalBudget}); target hotel <= $${budgetResult.recommendedMaxNightlyHotel}/night.`
  );

  // Itinerary Agent creates day-wise schedule grounded in Destination + Hotel + Budget
  emitPhase('Generating Geographically Clustered Itinerary');
  updateAgent('itinerary', {
    status: 'running',
    progress: 45,
    startedAt: new Date().toISOString(),
    findings: ['Clustering attractions by neighborhood proximity and weather suitability...'],
  });

  const selectedHotel = hotels.find((h) => h.selected) ?? hotels[0];
  let itinerary = await runItineraryAgent({
    request,
    destinationReport,
    selectedHotel,
    budget: budgetResult.breakdown,
    coordinatorDirective: dispatch.itineraryDirective,
  });

  updateAgent('itinerary', {
    status: 'completed',
    progress: 100,
    completedAt: new Date().toISOString(),
    findings: [
      `Built ${itinerary.length}-day schedule anchored at ${selectedHotel?.name ?? 'city center'}.`,
      `Average daily activity + dining spend: $${Math.round(itinerary.reduce((s, d) => s + d.estimatedDailyExpenses, 0) / Math.max(1, itinerary.length))}/day.`,
    ],
  });
  pushMessage(
    'itinerary',
    'coordinator',
    'Step 4 · Schedule Proposal',
    `Submitted ${itinerary.length}-day clustered itinerary for feasibility and budget verification.`
  );

  // Sync itinerary-derived food & activity sums into budget before Coordinator validation
  const syncBudgetWithItinerary = (
    currentBudget: typeof budgetResult.breakdown,
    currentItinerary: typeof itinerary,
    currentHotels: typeof hotels
  ) => {
    const draftPlan = {
      id: 'sync-draft',
      createdAt: '',
      updatedAt: '',
      request,
      destinationReport,
      hotels: currentHotels,
      budget: currentBudget,
      itinerary: currentItinerary,
      coordinator: {
        budgetFeasible: true,
        destinationSuitable: true,
        accommodationSuitable: true,
        itineraryFeasible: true,
        revisionsTriggered: 0,
        summary: '',
        recommendations: [],
        conflictsResolved: [],
      },
      agentHistory: [],
      agentStates,
    };
    return recalculatePlanTotals(draftPlan).budget;
  };

  // STEP 5 & STEP 6: Validation & Bounded Revision Loop (Max 2 revisions)
  const MAX_REVISIONS = 2;
  let revisionsTriggered = 0;

  let syncedBudget = syncBudgetWithItinerary(budgetResult.breakdown, itinerary, hotels);

  emitPhase('Coordinator Validation & Conflict Reconciliation');
  updateAgent('coordinator', {
    status: 'running',
    progress: 70,
    findings: [
      ...agentStates.coordinator.findings,
      'Running cross-agent feasibility and budget validation...',
    ],
  });

  let validation = await evaluateMultiAgentOutputs({
    request,
    destinationReport,
    hotels,
    budget: syncedBudget,
    itinerary,
    revisionsTriggered,
  });

  while (validation.needsRevision && revisionsTriggered < MAX_REVISIONS) {
    revisionsTriggered += 1;
    emitPhase(`Revision Cycle ${revisionsTriggered}: Reconciling Constraints`);

    pushMessage(
      'coordinator',
      validation.revisionTarget === 'hotel' ? 'hotel' : 'all',
      `Step 6 · Revision ${revisionsTriggered}`,
      validation.revisionInstruction
    );

    if (
      validation.revisionTarget === 'hotel' ||
      validation.revisionTarget === 'both' ||
      budgetResult.requiresHotelRevision
    ) {
      updateAgent('hotel', {
        status: 'revising',
        progress: 50,
        revisionCount: agentStates.hotel.revisionCount + 1,
        findings: [
          ...agentStates.hotel.findings,
          `Revising lodging options under ~$${budgetResult.recommendedMaxNightlyHotel}/night...`,
        ],
      });

      hotels = await runHotelAgent({
        request,
        destinationReport,
        maxNightlyBudget: budgetResult.recommendedMaxNightlyHotel,
        coordinatorDirective: dispatch.hotelDirective,
        revisionFeedback: validation.revisionInstruction,
      });

      const revisedHotel = hotels.find((h) => h.selected) ?? hotels[0];
      updateAgent('hotel', {
        status: 'completed',
        progress: 100,
        findings: [
          ...agentStates.hotel.findings,
          `Revised primary lodging to ${revisedHotel?.name} ($${revisedHotel?.pricePerNight}/night).`,
        ],
      });
    }

    updateAgent('budget', {
      status: 'revising',
      progress: 60,
      revisionCount: agentStates.budget.revisionCount + 1,
    });
    budgetResult = await runBudgetAgent({
      request,
      destinationReport,
      hotels,
      coordinatorDirective: dispatch.budgetDirective,
      revisionMode: true,
    });
    updateAgent('budget', {
      status: 'completed',
      progress: 100,
      findings: [
        ...agentStates.budget.findings,
        `Revised total: $${budgetResult.breakdown.totalEstimatedCost.toLocaleString()} (Remaining: $${budgetResult.breakdown.remainingBudget.toLocaleString()}).`,
      ],
    });

    if (
      validation.revisionTarget === 'itinerary' ||
      validation.revisionTarget === 'both' ||
      budgetResult.requiresItineraryRevision
    ) {
      updateAgent('itinerary', {
        status: 'revising',
        progress: 55,
        revisionCount: agentStates.itinerary.revisionCount + 1,
      });
      const currentHotel = hotels.find((h) => h.selected) ?? hotels[0];
      itinerary = await runItineraryAgent({
        request,
        destinationReport,
        selectedHotel: currentHotel,
        budget: budgetResult.breakdown,
        coordinatorDirective: dispatch.itineraryDirective,
        revisionFeedback: validation.revisionInstruction,
      });
      updateAgent('itinerary', {
        status: 'completed',
        progress: 100,
        findings: [
          ...agentStates.itinerary.findings,
          `Rebalanced ${itinerary.length}-day itinerary to match revised $${budgetResult.breakdown.activityBudget} activity cap.`,
        ],
      });
    }

    syncedBudget = syncBudgetWithItinerary(budgetResult.breakdown, itinerary, hotels);

    validation = await evaluateMultiAgentOutputs({
      request,
      destinationReport,
      hotels,
      budget: syncedBudget,
      itinerary,
      revisionsTriggered,
    });
  }

  // Final safeguard: never allow totalEstimatedCost to silently exceed user budget
  let finalBudget = syncedBudget;
  if (!finalBudget.withinBudget) {
    const nights = calculateTripNights(request.departureDate, request.returnDate);
    finalBudget = reconcileWithinBudget({
      totalUserBudget: request.totalBudget,
      travelers: request.travelers,
      nights,
      transportationBudget: finalBudget.transportationBudget,
      accommodationBudget: finalBudget.accommodationBudget,
      foodBudget: finalBudget.foodBudget,
      activityBudget: finalBudget.activityBudget,
      miscellaneousExpenses: finalBudget.miscellaneousExpenses,
      costSavingAlternatives: finalBudget.costSavingAlternatives,
      reconciliationNotes: [
        ...finalBudget.reconciliationNotes,
        'Applied final Coordinator budget-cap safeguard after maximum revision passes.',
      ],
    });
  }

  // STEP 7: Final Unified Output
  emitPhase('Finalizing Unified Travel Plan');
  updateAgent('coordinator', {
    status: 'completed',
    progress: 100,
    completedAt: new Date().toISOString(),
    revisionCount: revisionsTriggered,
    findings: [
      ...agentStates.coordinator.findings,
      validation.evaluation.summary,
      `Completed with ${revisionsTriggered} revision cycle(s); final budget fit: $${finalBudget.totalEstimatedCost.toLocaleString()} / $${finalBudget.totalUserBudget.toLocaleString()}.`,
    ],
  });
  pushMessage(
    'coordinator',
    'all',
    'Step 7 · Plan Approved',
    `Unified ${itinerary.length}-day itinerary for ${destinationReport.destinationName} verified within $${finalBudget.totalUserBudget.toLocaleString()} budget.`
  );

  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    isExampleSeed: false,
    request,
    destinationReport,
    hotels,
    budget: finalBudget,
    itinerary,
    coordinator: {
      ...validation.evaluation,
      budgetFeasible: finalBudget.withinBudget,
      revisionsTriggered,
    },
    agentHistory,
    agentStates,
  };
}
