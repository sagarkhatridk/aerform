import { Eyebrow } from '../ui/primitives.jsx'

/**
 * The opening of an inner page (Shop, Collections, Innovation, Our story): eyebrow, the page's h1,
 * an optional lede and optional actions. Same type scale and studio sweep as the rest of the site.
 * The header overlays the page, so the top padding clears it.
 * `ghost`: optional faint outlined word or number behind the title (decorative, hidden from assistive tech).
 * Without it the markup is exactly as before.
 */
export default function PageIntro({ n, eyebrow = 'AERFORM', title, lede, tone = 'light', id = 'page-title', ghost, className = '', children }) {
  const dark = tone === 'dark'
  return (
    <section
      data-tone={tone}
      aria-labelledby={id}
      className={`${dark ? 'bg-graphite text-chalk' : 'studio-sweep'} pb-[10vh] pt-[calc(var(--header-h)+12vh)] ${ghost ? 'relative overflow-hidden' : ''} ${className}`}
    >
      {ghost && (
        <p aria-hidden="true" className="ghost pointer-events-none absolute -bottom-[0.12em] right-[var(--gutter)] select-none font-display text-[34vw] font-medium leading-none tracking-[-0.06em] lg:text-[24vw]">
          {ghost}
        </p>
      )}
      <div className={ghost ? 'frame relative' : 'frame'}>
        <Eyebrow n={n}>{eyebrow}</Eyebrow>
        <h1 id={id} className="display-l mt-8">
          {title}
        </h1>
        {lede && <p className="lede mt-6">{lede}</p>}
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  )
}
