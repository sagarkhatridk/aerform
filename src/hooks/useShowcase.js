import { useSearchParams } from 'react-router-dom'

/**
 * Showcase / capture mode for the Instagram reel: `?showcase=1` hides navigation and chrome.
 * The full controller (camera presets, colourway cues, deterministic clock) lands with the 3D scene
 * in Phase 3–4; it is opt-in only and never active for normal visitors.
 */
export function useShowcase() {
  const [params] = useSearchParams()
  return params.get('showcase') === '1'
}
