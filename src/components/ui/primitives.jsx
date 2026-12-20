import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/** Primary: solid rectangle. Secondary: text with a drawn underline. No rounded pills. */
export function Button({ to, children, variant = 'primary', className = '', ...rest }) {
  const Comp = to ? Link : 'button'
  if (variant === 'line') {
    return (
      <Comp to={to} className={`label group inline-flex items-center gap-2.5 ${className}`} {...rest}>
        <span className="link-line">{children}</span>
        <ArrowRight size={14} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
      </Comp>
    )
  }
  return (
    <Comp
      to={to}
      className={`label group inline-flex h-12 items-center gap-4 bg-[var(--ink)] px-6 text-[var(--paper)] transition-[gap,background-color] duration-500 hover:gap-6 ${className}`}
      {...rest}
    >
      {children}
      <ArrowRight size={14} strokeWidth={1.5} />
    </Comp>
  )
}

/** Section eyebrow: index number, hairline, title. The brand's technical caption voice. */
export function Eyebrow({ n, children, className = '' }) {
  return (
    <p className={`flex items-center gap-3 ${className}`}>
      {n && <span className="label-num">{n}</span>}
      {n && <span className="h-px w-8 bg-[var(--ink)] opacity-40" />}
      <span className="label">{children}</span>
    </p>
  )
}

/** A product figure: image inside studio crop marks, with a "FIG." caption. */
export function Figure({ src, alt, caption, fig, className = '', imgClass = '', children }) {
  return (
    <figure className={`relative ${className}`}>
      <div className="relative h-full w-full">
        <img src={src} alt={alt} className={`h-full w-full object-contain ${imgClass}`} loading="lazy" decoding="async" />
        <span className="crop-marks" />
        {children}
      </div>
      {caption && (
        <figcaption className="label mt-3 flex gap-3 text-[var(--muted)]">
          {fig && <span className="label-num">FIG. {fig}</span>}
          <span>{caption}</span>
        </figcaption>
      )}
    </figure>
  )
}
