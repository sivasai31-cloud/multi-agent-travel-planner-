import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type { TravelPlan, WorkflowStreamEvent } from './shared/types';
import { runBudgetAgent } from './server/agents/budgetAgent';
import { evaluateMultiAgentOutputs } from './server/agents/coordinatorAgent';
import { runItineraryAgent } from './server/agents/itineraryAgent';
import { executeMultiAgentWorkflow } from './server/graph/travelWorkflow';
import { validateTripRequest } from './server/schemas/tripSchemas';
import { recalculatePlanTotals } from './server/services/budgetService';
import {
  deletePlan,
  ensureSeedPlan,
  getPlanById,
  listPlans,
  savePlan,
} from './server/services/travelService';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  ensureSeedPlan();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/plans', (_req, res) => {
    try {
      res.json({ plans: listPlans() });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to list travel plans',
      });
    }
  });

  app.get('/api/plans/:id', (req, res) => {
    const plan = getPlanById(req.params.id);
    if (!plan) {
      res.status(404).json({ error: 'Travel plan not found.' });
      return;
    }
    res.json({ plan });
  });

  // Real-time SSE endpoint streaming actual multi-agent graph transitions
  app.post('/api/plans/stream', async (req, res) => {
    const validation = validateTripRequest(req.body);
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({ error: 'Invalid trip request.', errors: validation.errors });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: WorkflowStreamEvent) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    };

    try {
      const plan = await executeMultiAgentWorkflow({
        request: validation.sanitized,
        onEvent: sendEvent,
      });
      const persisted = savePlan(plan);
      sendEvent({ type: 'complete', plan: persisted });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Multi-agent workflow execution failed.';
      sendEvent({ type: 'error', error: message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Update trip details (dates, budget, selected hotel, or edited activities) and save
  app.put('/api/plans/:id', (req, res) => {
    const existing = getPlanById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Travel plan not found.' });
      return;
    }

    const incoming = req.body as Partial<TravelPlan>;
    const mergedRequest = {
      ...existing.request,
      ...(incoming.request ?? {}),
    };

    const validation = validateTripRequest(mergedRequest);
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({ error: 'Invalid trip update.', errors: validation.errors });
      return;
    }

    const updated: TravelPlan = {
      ...existing,
      request: validation.sanitized,
      hotels: incoming.hotels ?? existing.hotels,
      itinerary: incoming.itinerary ?? existing.itinerary,
      budget: incoming.budget ?? existing.budget,
      updatedAt: new Date().toISOString(),
    };

    const persisted = savePlan(recalculatePlanTotals(updated));
    res.json({ plan: persisted });
  });

  // Regenerate itinerary & reconcile budget/coordinator for a modified plan
  app.post('/api/plans/:id/regenerate', async (req, res) => {
    const existing = getPlanById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Travel plan not found.' });
      return;
    }

    const incomingRequest = {
      ...existing.request,
      ...((req.body?.request as Partial<TravelPlan['request']>) ?? {}),
    };

    const validation = validateTripRequest(incomingRequest);
    if (!validation.valid || !validation.sanitized) {
      res.status(400).json({ error: 'Invalid trip parameters.', errors: validation.errors });
      return;
    }

    try {
      const updatedHotels =
        (req.body?.hotels as TravelPlan['hotels'] | undefined) ?? existing.hotels;
      const selectedHotel =
        updatedHotels.find((h) => h.selected) ?? updatedHotels[0];

      const budgetResult = await runBudgetAgent({
        request: validation.sanitized,
        destinationReport: existing.destinationReport,
        hotels: updatedHotels,
        coordinatorDirective: `Re-evaluate budget after user modifications ($${validation.sanitized.totalBudget} cap).`,
        revisionMode: true,
      });

      const newItinerary = await runItineraryAgent({
        request: validation.sanitized,
        destinationReport: existing.destinationReport,
        selectedHotel,
        budget: budgetResult.breakdown,
        coordinatorDirective:
          'Regenerate day-wise schedule reflecting updated dates, lodging, and budget.',
      });

      const evalResult = await evaluateMultiAgentOutputs({
        request: validation.sanitized,
        destinationReport: existing.destinationReport,
        hotels: updatedHotels,
        budget: budgetResult.breakdown,
        itinerary: newItinerary,
        revisionsTriggered: existing.coordinator.revisionsTriggered + 1,
      });

      const regenerated: TravelPlan = {
        ...existing,
        isExampleSeed: false,
        request: validation.sanitized,
        hotels: updatedHotels,
        budget: budgetResult.breakdown,
        itinerary: newItinerary,
        coordinator: evalResult.evaluation,
        updatedAt: new Date().toISOString(),
      };

      const persisted = savePlan(regenerated);
      res.json({ plan: persisted });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Failed to regenerate itinerary via AI agents.',
      });
    }
  });

  app.delete('/api/plans/:id', (req, res) => {
    const removed = deletePlan(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Travel plan not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Wayfarer Multi-Agent Travel Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
