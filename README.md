# Wayfarer — Intelligent Multi-Agent Travel Planner

A full-stack multi-agent travel planning application where five specialized AI agents collaborate through a Coordinator Agent to produce budget-verified, geographically clustered itineraries.

## Multi-Agent Architecture

- **Coordinator Agent** (`server/agents/coordinatorAgent.ts`): Dispatches briefs, reconciles conflicts across specialists, triggers bounded revision loops (up to 2 passes), and validates feasibility.
- **Destination Agent** (`server/agents/destinationAgent.ts`): Uses Nominatim geocoding, Open-Meteo weather telemetry, and Wikipedia GeoSearch landmarks to curate seasonal attractions.
- **Hotel Agent** (`server/agents/hotelAgent.ts`): Queries OpenStreetMap Overpass lodging data, computes distances to core attractions, and respects nightly budget caps.
- **Budget Agent** (`server/agents/budgetAgent.ts` + `server/services/budgetService.ts`): Models round-trip transport, lodging, dining, activities, and a protected emergency reserve—never silently exceeding the user's budget ceiling.
- **Itinerary Agent** (`server/agents/itineraryAgent.ts`): Produces geographically clustered day-wise morning/afternoon/evening schedules with meals and transit estimates.
- **Workflow Engine** (`server/graph/travelWorkflow.ts`): Orchestrates parallel execution, inter-agent information sharing, validation, and Server-Sent Events (SSE) progress streaming.

## Setup & Running Locally

1. Configure environment variables (copy `.env.example` to `.env` and ensure `GEMINI_API_KEY` is set):
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and start the full-stack server on port `3000`:
   ```bash
   npm install
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Testing

Run unit tests for budget reconciliation, schema validation, and geographic math:
```bash
npx --yes tsx --test server/services/budgetService.test.ts
npx --yes tsx --test server/schemas/tripSchemas.test.ts
npx --yes tsx --test server/tools/mapsTool.test.ts
```
