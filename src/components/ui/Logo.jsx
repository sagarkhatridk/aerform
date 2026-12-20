import { BRAND } from '../../config/brand.js'

/** Wordmark: wide-tracked Space Grotesk with a precise "A" mark (two strokes and a crossbar). */
// `size` (any CSS length) scales the whole mark, e.g. for the showcase frames; default is the site header size.
export default function Logo({ className = '', size }) {
  return (
    <span className={`inline-flex items-center ${size ? 'gap-[0.65em]' : 'gap-2.5'} ${className}`} style={size ? { fontSize: size } : undefined}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0" style={size ? { width: '1.2em', height: '1.2em' } : undefined}>
        <path d="M2 16.5 L9 1.5 L16 16.5 M5.6 10.5 H12.4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="miter" />
      </svg>
      <span className={`font-display font-semibold tracking-[0.32em] ${size ? 'text-[1em]' : 'text-[15px]'}`}>{BRAND.name}</span>
    </span>
  )
}
