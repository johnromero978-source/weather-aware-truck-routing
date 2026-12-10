import { useCallback, useRef, useState } from 'react'
import { fetchPlan } from '../api'
import type { PlanRequest, PlanResponse } from '../types'

export type PlanState =
  | { status: 'idle' }
  | { status: 'loading'; previous: PlanResponse | null }
  | { status: 'error'; message: string; previous: PlanResponse | null }
  | { status: 'success'; plan: PlanResponse; requestId: number }

/** Requests plans from the API; a newer request cancels the one still in flight. */
export function usePlan() {
  const [state, setState] = useState<PlanState>({ status: 'idle' })
  const controllerRef = useRef<AbortController | null>(null)
  const requestCount = useRef(0)
  const lastPlan = useRef<PlanResponse | null>(null)

  const submit = useCallback(async (request: PlanRequest) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const requestId = ++requestCount.current

    setState({ status: 'loading', previous: lastPlan.current })
    try {
      const plan = await fetchPlan(request, controller.signal)
      lastPlan.current = plan
      setState({ status: 'success', plan, requestId })
    } catch (error) {
      if (controller.signal.aborted) return
      const message = error instanceof Error ? error.message : 'Something went wrong.'
      setState({ status: 'error', message, previous: lastPlan.current })
    }
  }, [])

  return { state, submit }
}
