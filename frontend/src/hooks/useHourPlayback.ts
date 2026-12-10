import { useCallback, useEffect, useState } from 'react'

const FRAME_MS = 250 // about 4 frames per second

/** Selected forecast hour plus an optional looping animation through all hours. */
export function useHourPlayback(hourCount: number) {
  const [hour, setHour] = useState(0)
  const [playing, setPlaying] = useState(false)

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
