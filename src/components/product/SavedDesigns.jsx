// Saved designs: the custom designs kept in this browser (state/design.js, separate from the bag).
// View, restore into the Customisation Studio, delete (with undo). No accounts, nothing leaves the browser.
import { useEffect, useRef, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { savedStore, savedDropped, design as actions, MAX_SAVED } from '../../state/design.js'
import { describe } from '../../data/describe.js'
import { Swatch } from './Studio.jsx'

const date = new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function SavedDesigns({ currentKey, open, setOpen, onRestore }) {
  const saved = savedStore.use()
  const [msg, setMsg] = useState(null) // { text, undo? }
  const [dropped] = useState(() => savedDropped())
  const list = useRef(null)
  const heading = useRef(null)
  const focusAfter = useRef(null)

  // After a delete, focus the next design's Restore (or the previous one, or the panel itself).
  useEffect(() => {
    if (focusAfter.current === null) return
    const i = focusAfter.current
    focusAfter.current = null
    const btns = list.current?.querySelectorAll('[data-restore]') ?? []
    ;(btns[Math.min(i, btns.length - 1)] ?? heading.current)?.focus()
  }, [saved])

  const remove = (s, i, code) => {
    const undo = actions.removeSaved(s.key)
    focusAfter.current = i
    setMsg({ text: `Deleted ${code}.`, undo })
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="saved-designs"
        className="label flex h-12 w-full items-center justify-between border border-[var(--rule)] px-4 transition-[border-color] hover:border-[var(--ink)]"
        data-saved-toggle
      >
        <span className="flex items-center gap-3">
          <Bookmark size={15} strokeWidth={1.5} />
          Saved designs <span className="label-num">({saved.length})</span>
        </span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>

      <div id="saved-designs" hidden={!open} className="border-x border-b border-[var(--rule)] px-4 pb-4 pt-3" data-saved-panel>
        <p ref={heading} tabIndex={-1} className="text-[12px] text-[var(--muted)] outline-none">
          Kept in this browser only, separately from your bag. Up to {MAX_SAVED}; saving another replaces the oldest.
        </p>
        {dropped > 0 && (
          <p className="mt-2 text-[12px] text-[#b3412e]" data-saved-dropped>
            {dropped === 1 ? 'One saved design' : `${dropped} saved designs`} could not be read and {dropped === 1 ? 'was' : 'were'} removed.
          </p>
        )}

        {saved.length === 0 ? (
          <p className="mt-4 text-[13px]" data-saved-empty>
            No saved designs yet. Change a part in the Customisation Studio, then choose Save design.
          </p>
        ) : (
          <ul ref={list} className="mt-3 divide-y divide-[var(--rule)] border-y border-[var(--rule)]" aria-label="Saved designs" data-saved>
            {saved.map((s, i) => {
              const d = describe({ base: s.base, overrides: s.overrides })
              const current = s.key === currentKey
              return (
                <li key={s.key} className="py-3" data-saved-item={s.key}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                        <span className="label-num">{d.code}</span>
                        {current && <span className="label text-[var(--muted)]">Showing now</span>}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                        {d.changes.length} {d.changes.length === 1 ? 'change' : 'changes'} on {d.cw.code} {d.edition}
                        {s.savedAt ? ` · saved ${date.format(s.savedAt)}` : ''}
                      </p>
                      <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px]" aria-label={`Changes in ${d.code}`}>
                        {d.changes.map(({ region, option }) => (
                          <li key={region.id} className="flex items-center gap-1.5">
                            <Swatch option={option} size={10} />
                            {region.label}: {option.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      data-restore
                      disabled={current}
                      onClick={() => {
                        const r = onRestore(s)
                        setMsg({ text: r ? `Restored ${d.code} in the Customisation Studio.${r.savedPrevious ? ' Your previous design was saved first.' : ''}` : `${d.code} could not be restored.` })
                      }}
                      aria-label={current ? `${d.code} is showing now` : `Restore ${d.code}`}
                      className="label inline-flex h-11 items-center border border-[var(--ink)] px-4 transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:cursor-default disabled:border-[var(--rule)] disabled:text-[var(--muted)] disabled:hover:bg-transparent"
                    >
                      {current ? 'Showing' : 'Restore'}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s, i, d.code)}
                      aria-label={`Delete ${d.code}`}
                      className="label inline-flex h-11 items-center px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                      data-delete
                    >
                      Delete
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <div role="status" className="mt-2 flex min-h-[1.3em] flex-wrap items-center gap-x-3 text-[12px] text-[var(--muted)]" data-saved-status>
          {msg?.text}
          {msg?.undo && (
            <button
              type="button"
              className="label link-line text-[var(--ink)]"
              onClick={() => {
                actions.undoRemove(msg.undo)
                setMsg({ text: 'Restored to your saved designs.' })
              }}
              data-undo
            >
              Undo
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
