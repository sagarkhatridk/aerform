// Product summary and purchase controls: edition, size, quantity, Add to Bag, wishlist.
// Nothing is sold: the bag is a frontend prototype and prices are illustrative.
import { useRef, useState } from 'react'
import { Heart, Minus, Plus, SlidersHorizontal } from 'lucide-react'
import { COLOURWAYS } from '../../data/colourways.js'
import { COLLECTIONS } from '../../data/products.js'
import { price } from '../../utils/format.js'
import { QTY_MAX, design as designActions } from '../../state/design.js'
import { wishlist, wishlistStore } from '../../state/wishlist.js'
import { designKey } from '../../data/customise.js'

export function EditionPicker({ base, custom, onPick }) {
  const refs = useRef([])
  const i = COLOURWAYS.findIndex((c) => c.id === base)
  const move = (e) => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    let n = null
    if (k) n = (i + k + COLOURWAYS.length) % COLOURWAYS.length
    if (e.key === 'Home') n = 0
    if (e.key === 'End') n = COLOURWAYS.length - 1
    if (n === null) return
    e.preventDefault()
    onPick(COLOURWAYS[n].id)
    refs.current[n]?.focus()
  }
  return (
    <div>
      <p className="label flex items-baseline justify-between" id="edition-label">
        <span>Edition</span>
        <span className="label-num text-[var(--muted)]">
          {COLOURWAYS[i].code} {COLOURWAYS[i].name}
        </span>
      </p>
      <div role="radiogroup" aria-labelledby="edition-label" className="mt-3 grid grid-cols-6 gap-2" onKeyDown={move}>
        {COLOURWAYS.map((c, k) => {
          const on = c.id === base
          return (
            <button
              key={c.id}
              ref={(el) => (refs.current[k] = el)}
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              aria-label={`${c.code} ${c.name}${on && custom ? ', base of your custom design' : ''}`}
              onClick={() => onPick(c.id)}
              className={`group relative aspect-square border transition-[border-color] duration-300 ${on ? 'border-[var(--ink)]' : 'border-[var(--rule)] hover:border-[color-mix(in_oklab,var(--ink)_45%,transparent)]'}`}
            >
              {/* Two-tone chip: the edition's upper with its overlay colour. */}
              <span className="absolute inset-[5px]" style={{ background: c.parts.upper.color }} />
              <span className="absolute bottom-[5px] right-[5px] h-[42%] w-[42%]" style={{ background: c.parts.accents.color, boxShadow: 'inset 0 0 0 1px rgba(17,19,21,0.12)' }} />
              {on && <span className="absolute -bottom-[7px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 bg-[var(--ink)]" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function BuyPanel({ product, info, design, onPickEdition, studioOpen, onToggleStudio, onAdd, addRef, sizeError, setSizeError }) {
  const wished = wishlistStore.use()
  const key = designKey(design)
  const isWished = wished.includes(key)
  const [wishMsg, setWishMsg] = useState('')
  const collection = COLLECTIONS.find((c) => c.slug === product.collection)
  const sizesRef = useRef(null)

  const pickSize = (s) => {
    designActions.setSize(s)
    setSizeError(false)
  }
  const sizeKeys = (e) => {
    const list = product.sizes
    const radios = [...sizesRef.current.querySelectorAll('[role=radio]')]
    // Move from the focused size (with nothing chosen yet, focus sits on the first one).
    const i = Math.max(0, radios.indexOf(document.activeElement))
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!k) return
    e.preventDefault()
    const n = (i + k + list.length) % list.length
    pickSize(list[n])
    sizesRef.current?.querySelectorAll('[role=radio]')[n]?.focus()
  }

  return (
    <div>
      <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--muted)]">
        <span className="label-num text-[var(--ink)]" data-design-code>
          {info.code}
        </span>
        <span>{info.custom ? 'Custom design' : `${collection?.name} collection`}</span>
      </p>
      <h1 className="display-m mt-4">
        AERFORM 01
        <span key={info.custom ? 'custom' : product.slug} className="fade-in block text-[0.62em] leading-[1.15] text-[var(--muted)]">
          {info.custom ? 'Custom design' : info.edition}
        </span>
      </h1>
      {info.custom && <p className="mt-3 text-[13px] text-[var(--muted)]">{info.basis}. Not an official edition.</p>}
      <p className="mt-5 flex items-baseline gap-3">
        <span className="label-num text-[19px]">{price(info.price)}</span>
        <span className="label text-[var(--muted)]">Illustrative price</span>
      </p>
      <p className="mt-5 max-w-[34em] text-[14px] leading-relaxed text-[var(--muted)]">
        A low-top lace-up sneaker: a knit-textured upper with a separate tongue, two overlay panels on each side, a heel patch and pull loop, and one continuous sole.
      </p>

      <div className="mt-9">
        <EditionPicker base={design.base} custom={info.custom} onPick={onPickEdition} />
      </div>

      <button
        type="button"
        onClick={onToggleStudio}
        aria-expanded={studioOpen}
        aria-controls="studio"
        className="label mt-6 flex h-12 w-full items-center justify-between border border-[var(--rule)] px-4 transition-[border-color] hover:border-[var(--ink)]"
      >
        <span className="flex items-center gap-3">
          <SlidersHorizontal size={15} strokeWidth={1.5} />
          {studioOpen ? 'Close Customisation Studio' : info.custom ? `Edit your design (${info.changes.length} ${info.changes.length === 1 ? 'change' : 'changes'})` : 'Customise this design'}
        </span>
        <span aria-hidden="true">{studioOpen ? '−' : '+'}</span>
      </button>

      {/* Size */}
      <div className="mt-9">
        <p className="label flex items-baseline justify-between" id="size-label">
          <span>Size, EU</span>
          <span className="text-[var(--muted)]">{design.size ? `EU ${design.size} selected` : "Men's and women's"}</span>
        </p>
        <div
          ref={sizesRef}
          role="radiogroup"
          aria-labelledby="size-label"
          aria-describedby={sizeError ? 'size-error' : undefined}
          aria-invalid={sizeError || undefined}
          className={`mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-11 lg:grid-cols-6 xl:grid-cols-6 ${sizeError ? 'outline outline-1 outline-offset-4 outline-[#b3412e]' : ''}`}
          onKeyDown={sizeKeys}
          data-sizes
        >
          {product.sizes.map((s, k) => {
            const on = design.size === s
            return (
              <button
                key={s}
                role="radio"
                aria-checked={on}
                tabIndex={on || (!design.size && k === 0) ? 0 : -1}
                onClick={() => pickSize(s)}
                className={`label-num h-11 border text-[13px] transition-[background-color,border-color,color] duration-200 ${on ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]' : 'border-[var(--rule)] hover:border-[var(--ink)]'}`}
              >
                {s}
              </button>
            )
          })}
        </div>
        <p id="size-error" role="alert" className="mt-2 min-h-[1.3em] text-[13px] text-[#b3412e]">
          {sizeError ? 'Choose a size to add this design to your bag.' : ''}
        </p>
      </div>

      {/* Quantity + add */}
      <div className="mt-3 flex items-stretch gap-2">
        <div className="flex items-center border border-[var(--rule)]" role="group" aria-label="Quantity">
          <button type="button" className="inline-flex h-12 w-11 items-center justify-center disabled:opacity-30" aria-label="Decrease quantity" disabled={design.qty <= 1} onClick={() => designActions.setQty(design.qty - 1)}>
            <Minus size={14} strokeWidth={1.5} />
          </button>
          <span className="label-num w-6 text-center text-[14px]" aria-live="polite" aria-label={`Quantity ${design.qty}`} data-qty>
            {design.qty}
          </span>
          <button type="button" className="inline-flex h-12 w-11 items-center justify-center disabled:opacity-30" aria-label="Increase quantity" disabled={design.qty >= QTY_MAX} onClick={() => designActions.setQty(design.qty + 1)}>
            <Plus size={14} strokeWidth={1.5} />
          </button>
        </div>
        <button ref={addRef} type="button" onClick={onAdd} className="label flex h-12 flex-1 items-center justify-center bg-[var(--ink)] text-[var(--paper)] transition-opacity hover:opacity-90" data-add>
          Add to Bag · {price(info.price * design.qty)}
        </button>
        <button
          type="button"
          aria-pressed={isWished}
          aria-label={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
          title={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={() => setWishMsg(wishlist.toggle(key) ? 'Saved to your wishlist.' : 'Removed from your wishlist.')}
          className="inline-flex h-12 w-12 items-center justify-center border border-[var(--rule)] hover:border-[var(--ink)]"
        >
          <Heart size={16} strokeWidth={1.5} fill={isWished ? 'currentColor' : 'none'} />
        </button>
      </div>
      <p role="status" className="mt-2 min-h-[1.3em] text-[12px] text-[var(--muted)]">
        {wishMsg}
      </p>
      <p className="text-[12px] leading-snug text-[var(--muted)]">Concept product: nothing is sold or shipped. The bag and wishlist are kept in this browser only.</p>
    </div>
  )
}
