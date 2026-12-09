import type {
  TravelPlan,
  TripRequest,
  WorkflowStreamEvent,
} from '../../shared/types';

export async function fetchPlans(): Promise<TravelPlan[]> {
  const res = await fetch('/api/plans');
  if (!res.ok) {
    throw new Error(`Failed to fetch saved trips (${res.status})`);
  }
  const data = (await res.json()) as { plans: TravelPlan[] };
  return data.plans;
}

export async function fetchPlanById(id: string): Promise<TravelPlan> {
  const res = await fetch(`/api/plans/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error(`Failed to load trip (${res.status})`);
  }
  const data = (await res.json()) as { plan: TravelPlan };
  return data.plan;
}

export async function updatePlan(
  id: string,
  patch: Partial<TravelPlan>
): Promise<TravelPlan> {
  const res = await fetch(`/api/plans/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = (await res.json()) as { plan?: TravelPlan; error?: string };
  if (!res.ok || !data.plan) {
    throw new Error(data.error || 'Failed to update travel plan.');
  }
  return data.plan;
}

export async function regeneratePlan(
  id: string,
  requestPatch: Partial<TripRequest>,
  hotels?: TravelPlan['hotels']
): Promise<TravelPlan> {
  const res = await fetch(`/api/plans/${encodeURIComponent(id)}/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: requestPatch, hotels }),
  });
  const data = (await res.json()) as { plan?: TravelPlan; error?: string };
  if (!res.ok || !data.plan) {
    throw new Error(data.error || 'Failed to regenerate travel itinerary.');
  }
  return data.plan;
}

export async function deletePlanById(id: string): Promise<void> {
  const res = await fetch(`/api/plans/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error('Failed to delete travel plan.');
  }
}

export async function streamMultiAgentPlan(
  request: TripRequest,
  onEvent: (event: WorkflowStreamEvent) => void,
  signal?: AbortSignal
): Promise<TravelPlan> {
  const res = await fetch('/api/plans/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as {
      error?: string;
      errors?: Record<string, string>;
    };
    const detail = errBody.errors
      ? Object.values(errBody.errors).join(' ')
      : errBody.error;
    throw new Error(detail || `Workflow request failed (${res.status})`);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let completedPlan: TravelPlan | null = null;
  let streamError: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';

    for (const chunk of parts) {
      const line = chunk
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;

      const jsonStr = line.slice(6).trim();
      if (!jsonStr) continue;

      const event = JSON.parse(jsonStr) as WorkflowStreamEvent;
      onEvent(event);

      if (event.type === 'complete' && event.plan) {
        completedPlan = event.plan;
      }
      if (event.type === 'error' && event.error) {
        streamError = event.error;
      }
    }
  }

  if (streamError) {
    throw new Error(streamError);
  }
  if (!completedPlan) {
    throw new Error('Workflow ended before returning a finalized travel plan.');
  }
  return completedPlan;
}
