import { useEffect, useState } from 'react'

let webglCache
/** True if the browser can create a WebGL 2 (or 1) context. Tested once. */
export function hasWebGL() {
  if (webglCache !== undefined) return webglCache
  try {
    const c = document.createElement('canvas')
    webglCache = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webglCache = false
  }
  return webglCache
}

function media(q) {
  return typeof window !== 'undefined' && window.matchMedia(q).matches
}

/**
 * What the 3D layer may do on this device.
 *  - `webgl`: false -> still-image fallback only.
 *  - `eager`: large screen with a fine pointer -> start loading 3D straight away.
 *    Otherwise (phones, tablets) 3D loads on the first interaction, or after the page has been idle.
 *  - `?3d=0` forces the fallback, `?3d=1` forces eager loading (testing).
 */
export function getCapabilities() {
  const q = new URLSearchParams(location.search)
  const force = q.get('3d')
  const saveData = !!navigator.connection?.saveData
  return {
    webgl: force !== '0' && !saveData && hasWebGL(),
    eager: force === '1' || (media('(pointer: fine)') && media('(min-width: 1024px)')),
    reducedMotion: media('(prefers-reduced-motion: reduce)'),
    coarse: media('(pointer: coarse)'),
  }
}

export function useReducedMotion() {
  const [r, setR] = useState(() => media('(prefers-reduced-motion: reduce)'))
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}
