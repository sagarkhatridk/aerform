// CSS side of the studio: the sweep colours for a blend between two colourway environments.
// Deliberately free of three.js, so the page shell can use it without loading the 3D chunk.
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const mix = (a, b, t) => {
  const A = rgb(a)
  const B = rgb(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

/** { bg, sweep, tone } for the blend between envA and envB at t (tone switches halfway). */
export function blendSweep(envA, envB, t) {
  return { bg: mix(envA.bg, envB.bg, t), sweep: mix(envA.sweep, envB.sweep, t), tone: t < 0.5 ? envA.tone : envB.tone }
}
