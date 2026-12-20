import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { AUDIENCES, shopHref } from '../navigation/active.js'
import { pad } from '../../utils/format.js'

export const SORTS = [
  { id: 'edition', label: 'Edition order' },
  { id: 'price-asc', label: 'Price, low to high' },
  { id: 'price-desc', label: 'Price, high to low' },
]

/** Sorted copy of a product list. Edition order keeps the catalogue order (CW 01–06); equal prices keep it too. */
export function sortEditions(products, sort) {
  if (sort === 'price-asc') return [...products].sort((a, b) => a.price - b.price)
  if (sort === 'price-desc') return [...products].sort((a, b) => b.price - a.price)
  return products
}

/**
 * The shop's control row: who the listing is for (All, Men, Women), which collection it shows,
 * how many editions it holds, and the sort order.
 * - The audience is part of the URL (/shop?for=men), so that switch is a set of links. The current one
 *   carries aria-current="page" and is marked by an underline, not by colour alone.
 * - The collection filter (optional: pass `collections` and `onCollection`) is a group of toggle
 *   buttons with aria-pressed; `collection` null means all. On phones the group scrolls sideways
 *   rather than wrapping.
 * - The count is shown as a padded label ("02 editions") and announced in words by a polite live region.
 * - The sort is a native select (keyboard and screen-reader behaviour for free), controlled by the page.
 */
export default function FilterSortBar({ audience = 'all', count, sort = 'edition', onSort, collections, collection = null, onCollection, className = '' }) {
  const collectionName = collections?.find((c) => c.slug === collection)?.name
  return (
    <div className={`border-b border-[var(--rule)] pb-4 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <nav aria-label="Shop for">
          <ul className="flex items-center gap-1">
            {AUDIENCES.map((a) => {
              const current = a.id === audience
              return (
                <li key={a.id}>
                  <Link
                    to={shopHref(a.id)}
                    aria-current={current ? 'page' : undefined}
                    data-audience={a.id}
                    className={`label inline-flex min-h-11 items-center px-3 transition-opacity first:pl-0 hover:opacity-100 ${current ? 'underline decoration-1 underline-offset-[7px] opacity-100' : 'opacity-60'}`}
                  >
                    {a.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-6">
          {count != null && (
            <>
              <p className="label text-[var(--muted)]" aria-hidden="true" data-count>
                <span className="label-num">{pad(count)}</span> {count === 1 ? 'edition' : 'editions'}
              </p>
              <p className="sr-only" role="status" aria-live="polite" data-count-status>
                {count} {count === 1 ? 'edition' : 'editions'}
                {collectionName ? ` in ${collectionName}` : ''}
              </p>
            </>
          )}
          {onSort && (
            <label className="label relative inline-flex min-h-11 items-center gap-2">
              <span className="text-[var(--muted)]">Sort</span>
              <select
                value={sort}
                onChange={(e) => onSort(e.target.value)}
                data-sort
                className="label min-h-11 cursor-pointer appearance-none bg-transparent py-2 pr-6 focus:outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id} className="bg-chalk text-graphite">
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute right-0" />
            </label>
          )}
        </div>
      </div>
      {collections && onCollection && (
        <div className="mt-3 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-4">
          <span id="filter-collection" className="label shrink-0 text-[var(--muted)]">
            Collection
          </span>
          <div role="group" aria-labelledby="filter-collection" className="-my-1 flex min-w-0 items-center gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
            {[{ slug: null, name: 'All' }, ...collections].map((c) => {
              const on = c.slug === collection
              return (
                <button
                  key={c.slug ?? 'all'}
                  type="button"
                  aria-pressed={on}
                  data-collection-filter={c.slug ?? 'all'}
                  onClick={() => onCollection(c.slug)}
                  className={`label inline-flex min-h-11 shrink-0 items-center whitespace-nowrap px-3 transition-opacity first:pl-0 hover:opacity-100 ${on ? 'underline decoration-1 underline-offset-[7px] opacity-100' : 'opacity-60'}`}
                >
                  {c.name}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
