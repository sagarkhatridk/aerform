import EditionTile from '../product/EditionTile.jsx'

const COLS = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
}
const SIZES = {
  2: '(min-width: 640px) 46vw, 100vw',
  3: '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw',
}

// Editorial layout: tiles go in pairs that alternate large + small, then small + large. From 1024 px the
// row has three columns and the large tile takes two; from 640 px two equal columns; below, one.
// Tiles in a row share its height (fill): the small tile's 4:5 image sets it, the large one fills it.
const EDITORIAL = {
  large: { className: 'lg:col-span-2', aspect: 'aspect-[4/5] lg:aspect-auto', sizes: '(min-width: 1024px) 62vw, (min-width: 640px) 46vw, 100vw' },
  small: { className: 'lg:col-span-1', aspect: 'aspect-[4/5]', sizes: '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw' },
}
/** Large or small for the tile at `i` of `n`: [L S] [S L] [L S] …; a tile left alone on its row is large. */
export const editorialSize = (i, n) => {
  const pair = Math.floor(i / 2)
  if (i === n - 1 && n % 2 === 1) return 'large'
  return (pair % 2 === 0) === (i % 2 === 0) ? 'large' : 'small'
}

/**
 * Edition tiles for listings (shop, a collection). The homepage keeps its own arrangement of the same tiles.
 * - layout "regular": a plain grid of `columns` (2 or 3).
 * - layout "editorial": alternating large and small tiles (see EDITORIAL). `children` are extra items
 *   (the shop's "Design your own" tile) placed after the editions, each across the full row.
 * `hoverAngle` and `detail` pass through to EditionTile (both off by default).
 * Tiles carry data-reveal for sections that call useScrollMotion; a listing that re-filters should not.
 * `label` names the list for screen readers ("Studio editions", say).
 */
export default function EditionGrid({ products, columns = 3, angle = 'hero', label, layout = 'regular', hoverAngle = null, detail = 'short', className = '', children }) {
  if (layout === 'editorial') {
    return (
      <ul aria-label={label} data-layout="editorial" className={`grid grid-cols-1 gap-x-[clamp(12px,1.6vw,28px)] gap-y-14 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
        {products.map((p, i) => {
          const size = editorialSize(i, products.length)
          const t = EDITORIAL[size]
          return (
            <li key={p.slug} data-size={size} className={`flex ${t.className}`}>
              <EditionTile product={p} angle={angle} large={size === 'large'} fill aspect={t.aspect} sizes={t.sizes} hoverAngle={hoverAngle} detail={detail} className="w-full" />
            </li>
          )
        })}
        {children && <li className="sm:col-span-2 lg:col-span-3">{children}</li>}
      </ul>
    )
  }
  return (
    <ul aria-label={label} className={`grid grid-cols-1 gap-x-[clamp(12px,1.6vw,28px)] gap-y-14 ${COLS[columns] ?? COLS[3]} ${className}`}>
      {products.map((p) => (
        <li key={p.slug} className="flex">
          <EditionTile product={p} angle={angle} sizes={SIZES[columns] ?? SIZES[3]} hoverAngle={hoverAngle} detail={detail} className="w-full" />
        </li>
      ))}
    </ul>
  )
}
