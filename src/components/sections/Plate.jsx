import { render, renderSet, photo, photoSet } from '../../utils/format.js'
import { COLOURWAY_BY_ID } from '../../data/colourways.js'
import { PHOTOS } from '../../data/photos.js'

/** How each render angle is described in alt text. */
export const VIEW_WORDS = {
  hero: 'three-quarter view',
  float: 'floating, three-quarter view',
  side: 'side view',
  medial: 'inner side',
  heel: 'from behind',
  top: 'seen from above',
  sole: 'underside',
  heelMacro: 'heel, close up',
  laceMacro: 'laces and eyelets, close up',
  soleMacro: 'sole edge, close up',
  knit: 'knit-textured surface, close up',
}

/**
 * One framed image on the Phase 6 pages: a render of the shoe or a mood photograph, never both in one
 * frame. The caption always says which it is ("Render", or "Photo" with the photographer), as on the
 * homepage Lookbook. Colours follow the section's tone (var(--ink)), so it works on light and dark grounds.
 * (The homepage Lookbook has its own frame, written for its dark section; it is left as it is.)
 *
 *   <Plate photo="night-tunnel" n="02" />
 *   <Plate cw="electric" angle="heelMacro" caption="Electric, heel" n="03" />
 *
 * - aspect: a fixed frame (e.g. "aspect-[4/3]"); without it the image keeps its own proportions, so
 *   nothing is cropped.
 * - Renders sit in their edition's studio colour (or `bg`), contained; photographs fill their frame.
 */
export default function Plate({ photo: name, cw, angle, caption, alt: altText, n, aspect, sizes = '(min-width: 1024px) 40vw, 100vw', reveal = 'mask', bg, className = '', imgClass = '', children }) {
  const isPhoto = !!name
  const p = isPhoto ? PHOTOS[name] : null
  const c = !isPhoto ? COLOURWAY_BY_ID[cw] : null
  const src = isPhoto ? photo(name) : render(cw, angle)
  const srcSet = isPhoto ? photoSet(name) : renderSet(cw, angle)
  const w = isPhoto ? p.w : 1600
  const h = isPhoto ? p.h : 1200
  const alt = altText ?? (isPhoto ? `${p.alt}. Photograph by ${p.by}.` : `AERFORM 01 in ${c.name}, ${VIEW_WORDS[angle] ?? angle}. Render.`)
  const fixed = !!aspect
  return (
    <figure className={className} data-plate={isPhoto ? 'photo' : 'render'}>
      <div
        data-reveal={reveal}
        className={`relative overflow-hidden ${fixed ? aspect : ''}`}
        style={{ background: bg ?? (isPhoto ? 'var(--color-graphite)' : c.env.bg) }}
      >
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={w}
          height={h}
          loading="lazy"
          decoding="async"
          className={`${fixed ? 'absolute inset-0 h-full w-full' : 'block h-auto w-full'} ${isPhoto ? 'object-cover' : 'object-contain'} ${imgClass}`}
        />
        {children}
      </div>
      <figcaption className="label mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-[var(--muted)]">
        {n && <span className="label-num shrink-0 text-[var(--ink)] opacity-80">{n}</span>}
        <span className="min-w-0">{caption ?? p?.caption}</span>
        <span className="ml-auto opacity-75">{isPhoto ? `Photo, ${p.by}` : 'Render'}</span>
      </figcaption>
    </figure>
  )
}
