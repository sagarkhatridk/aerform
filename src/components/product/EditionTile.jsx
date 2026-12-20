import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { render, renderSet, price } from '../../utils/format.js'
import { COLLECTIONS } from '../../data/products.js'

const COLLECTION = Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.name]))

/**
 * Editorial product plate: the edition's own lit studio (its colourway's sweep and ink), the render,
 * and the details set below. The whole tile is one link. No card chrome, square corners.
 * Hover and keyboard focus share one state: the shoe lifts slightly and "View edition" appears.
 * On touch screens (no hover) the cue is always shown.
 *
 * Two options, both off by default (the homepage and product page use neither):
 * - hoverAngle: a second render (e.g. 'side') that fades in over the first while a mouse hovers the tile.
 *   Only for fine pointers that can hover; pass it only when the device can (Shop does), so touch
 *   devices never download the second image.
 * - detail="full": the longer finish line (product.finishFull), at most two lines.
 */
export default function EditionTile({ product, aspect = 'aspect-[4/5]', angle = 'hero', className = '', large = false, fill = false, sizes = '(min-width: 768px) 40vw, 100vw', hoverAngle = null, detail = 'short' }) {
  const { cw } = product
  const view = (a) => (a === 'hero' ? 'three-quarter view' : `${a} view`)
  // With hoverAngle: the same lift on both images, plus the swap, an opacity fade of 300 ms that only
  // happens where the device can hover with a fine pointer. Class names are written out in full so
  // Tailwind can find them.
  const pair = 'absolute inset-0 h-full w-full object-contain p-[6%] [transition:transform_1100ms_var(--ease-out-expo),opacity_300ms_ease-out] group-hover:-translate-y-[2%] group-hover:scale-[1.025] group-focus-visible:-translate-y-[2%] group-focus-visible:scale-[1.025]'
  return (
    <article data-reveal className={`${fill ? 'flex flex-col' : ''} ${className}`}>
      <Link to={`/product/${product.slug}`} className={`group block outline-offset-4 ${fill ? 'flex flex-1 flex-col' : ''}`}>
        <div
          data-tone={cw.env.tone}
          className={`studio-sweep relative overflow-hidden ${fill ? 'flex-1' : ''} ${aspect}`}
          style={{ '--bg': cw.env.bg, '--sweep': cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '55%' }}
        >
          {hoverAngle ? (
            <>
              <img
                src={render(cw.id, angle, !large)}
                srcSet={renderSet(cw.id, angle)}
                sizes={sizes}
                alt={`${product.title} in ${cw.name}, ${view(angle)}. Render.`}
                width="1600"
                height="1200"
                loading="lazy"
                decoding="async"
                data-view={angle}
                className={`${pair} [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0`}
              />
              <img
                src={render(cw.id, hoverAngle, !large)}
                srcSet={renderSet(cw.id, hoverAngle)}
                sizes={sizes}
                alt=""
                aria-hidden="true"
                width="1600"
                height="1200"
                loading="lazy"
                decoding="async"
                data-view={hoverAngle}
                className={`${pair} opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100`}
              />
            </>
          ) : (
            <img
              src={render(cw.id, angle, !large)}
              srcSet={renderSet(cw.id, angle)}
              sizes={sizes}
              alt={`${product.title} in ${cw.name}, ${angle === 'hero' ? 'three-quarter view' : 'side view'}. Render.`}
              width="1600"
              height="1200"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain p-[6%] transition-transform duration-[1100ms] ease-[var(--ease-out-expo)] group-hover:-translate-y-[2%] group-hover:scale-[1.025] group-focus-visible:-translate-y-[2%] group-focus-visible:scale-[1.025]"
            />
          )}
          <div className="label absolute inset-x-4 top-4 flex justify-between text-[var(--ink)]">
            <span className="label-num opacity-80">{cw.code}</span>
            <span className="opacity-60">{COLLECTION[product.collection]}</span>
          </div>
          <span className="label absolute bottom-4 left-4 inline-flex items-center gap-2 text-[var(--ink)] opacity-0 transition-[opacity,transform] duration-500 [@media(hover:hover)]:translate-y-1.5 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-70">
            View edition <ArrowUpRight size={13} strokeWidth={1.5} />
          </span>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4 border-t border-[var(--rule)] pt-3">
          <div className="min-w-0">
            <p className="label text-[var(--muted)]">{product.name}</p>
            <h3 className={`mt-1.5 ${large ? 'display-s' : 'font-display text-[19px] font-medium leading-tight tracking-[-0.015em]'}`}>
              <span className="link-line-hover">{cw.name}</span>
            </h3>
            {detail === 'full' ? (
              <p data-finish="full" className="mt-1 line-clamp-2 text-[13px] text-[var(--muted)]">{product.finishFull}</p>
            ) : (
              <p className="mt-1 text-[13px] text-[var(--muted)]">{product.finish}</p>
            )}
          </div>
          <p className="label-num shrink-0 pt-5 text-[13px]">{price(product.price)}</p>
        </div>
      </Link>
    </article>
  )
}
