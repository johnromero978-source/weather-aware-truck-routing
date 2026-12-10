import { useCallback, useEffect, useState } from 'react'

const FRAME_MS = 250 // about 4 frames per second

/**
 * Selected forecast hour plus an optional looping animation through all hours.
 * A new `resetKey` (a new plan) sends the slider back to hour 0 and stops playback.
 */
export function useHourPlayback(hourCount: number, resetKey: unknown) {
  const [hour, setHour] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [lastResetKey, setLastResetKey] = useState(resetKey)

  // Reset during render (React's pattern for "state that depends on a prop") so no frame shows a stale hour.
  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey)
    setHour(0)
    setPlaying(false)
  }

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setHour((h) => (h + 1) % hourCount), FRAME_MS)
    return () => clearInterval(timer)
  }, [playing, hourCount])

  const togglePlaying = useCallback(() => setPlaying((p) => !p), [])
  const selectHour = useCallback((next: number) => {
    setPlaying(false) // dragging the slider takes over from the animation
    setHour(next)
  }, [])

  return { hour, playing, togglePlaying, selectHour }
}
