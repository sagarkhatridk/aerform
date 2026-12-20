import { Eyebrow } from '../ui/primitives.jsx'

/**
 * Section heading: numbered eyebrow and display title on the left, optional actions on the right
 * (stacked on small screens). Extracted unchanged from the homepage's editions section (05), which
 * now uses it; the pages in Phase 6 use it for their sections.
 * Scroll motion: the parent section calls useScrollMotion; the eyebrow, title and aside reveal in turn.
 */
export default function SectionHeader({ n, eyebrow, title, id, aside, as: Heading = 'h2', className = '' }) {
  return (
    <div className={`flex flex-col justify-between gap-8 md:flex-row md:items-end ${className}`} data-stagger>
      <div>
        <div data-reveal>
          <Eyebrow n={n}>{eyebrow}</Eyebrow>
        </div>
        <Heading id={id} data-reveal className="display-l mt-8">
          {title}
        </Heading>
      </div>
      {aside && (
        <div data-reveal className="flex flex-col items-start gap-3 md:items-end">
          {aside}
        </div>
      )}
    </div>
  )
}
