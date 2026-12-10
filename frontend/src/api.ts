import type { ApiErrorBody, PlanRequest, PlanResponse } from './types'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {}

/** Development-only switch: open the app with `?mock=1` to use the bundled sample plan. */
export function isMockEnabled(): boolean {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).get('mock') === '1'
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ApiErrorBody>
    if (typeof body.error === 'string' && body.error) return body.error
  } catch {
    // The body was not JSON; fall through to the generic message.
  }
  return `The server answered with an unexpected error (${response.status}).`
}

export async function fetchPlan(request: PlanRequest, signal?: AbortSignal): Promise<PlanResponse> {
  if (isMockEnabled()) {
    const { default: sample } = await import('./mock/samplePlan.json')
    await new Promise((resolve) => setTimeout(resolve, 600)) // feel like a real request
    return sample as unknown as PlanResponse
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}/api/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the planning server. Check that the backend is running.')
  }

  if (!response.ok) throw new ApiError(await readErrorMessage(response))
  return (await response.json()) as PlanResponse
}
