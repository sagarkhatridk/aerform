import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Logo from '../ui/Logo.jsx'
import { BRAND } from '../../config/brand.js'
import { MODELS, DEFAULT_MODEL } from '../../config/models.js'
import { drawer } from '../../state/bag.js'

// Only destinations that exist. There are no shipping, returns, size or care policies and no contact
// channel for a concept brand, so the footer does not point at them. "Your bag" opens the bag drawer.
const COLS = [
  { title: 'Shop', links: [['All editions', '/shop'], ['Men', '/shop?for=men'], ['Women', '/shop?for=women'], ['Your bag', 'bag']] },
  { title: 'Collections', links: [['All collections', '/collections'], ['Studio', '/collections/studio'], ['Night', '/collections/night'], ['Terrain', '/collections/terrain']] },
  { title: 'AERFORM 01', links: [['The shoe', '/product/aerform-01-chalk'], ['Design studio', '/studio/aerform-01-chalk'], ['Innovation', '/innovation'], ['Our story', '/our-story']] },
]
const LINK = 'inline-block py-1 text-left text-[14px] text-chalk/75 underline-offset-4 transition-colors hover:text-chalk hover:underline'

// Deliberately simple: the browser's own validation is stricter in places, but this is only a front-end check.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Newsletter: front-end only. Nothing is sent or stored, and the form says so before and after submit.
 * Validation runs on submit, then live once the field has been marked invalid.
 */
function Newsletter() {
  const [value, setValue] = useState('')
  const [state, setState] = useState({ kind: 'idle', msg: '' })
  const check = (v) => (!v.trim() ? 'Enter your email address.' : !EMAIL.test(v.trim()) ? 'That doesn’t look like an email address. Check it, for example name@example.com.' : '')
  const submit = (e) => {
    e.preventDefault()
    const err = check(value)
    setState(err ? { kind: 'error', msg: err } : { kind: 'done', msg: 'Thank you. Subscriptions aren’t connected yet, so this address was not sent or stored.' })
  }
  const invalid = state.kind === 'error'
  return (
    <form className="mt-8 max-w-md" onSubmit={submit} noValidate>
      <div className={`flex items-center border-b transition-colors duration-300 focus-within:border-chalk ${invalid ? 'border-champagne' : 'border-chalk/25'}`}>
        <label htmlFor="nl" className="sr-only">Email address</label>
        <input
          id="nl"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            if (invalid) setState(check(e.target.value) ? { kind: 'error', msg: check(e.target.value) } : { kind: 'idle', msg: '' })
            else if (state.kind === 'done') setState({ kind: 'idle', msg: '' })
          }}
          aria-invalid={invalid}
          aria-describedby="nl-note nl-msg"
          placeholder="Email address"
          className="min-w-0 flex-1 bg-transparent py-3 text-[15px] placeholder:text-chalk/45 focus:outline-none"
        />
        <button type="submit" className="label group inline-flex min-h-11 items-center gap-2 pl-4 transition-colors hover:text-champagne">
          Subscribe <ArrowRight size={14} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
        </button>
      </div>
      <p id="nl-msg" role="status" aria-live="polite" className={`mt-3 min-h-[1.5em] text-[13px] ${invalid ? 'text-champagne' : 'text-sage'}`}>
        {state.msg}
      </p>
      <p id="nl-note" className="mt-1 text-[12px] text-chalk/50">Not connected yet: this concept site collects no email addresses.</p>
    </form>
  )
}

export default function Footer() {
  const credit = MODELS[DEFAULT_MODEL].credit
  return (
    <footer data-tone="dark" className="bg-graphite text-chalk">
      <div className="frame pb-10 pt-20">
        <div className="grid-12 gap-y-14">
          <div className="col-span-12 lg:col-span-5">
            <p className="label flex items-center gap-3 text-silver">
              Newsletter <span className="border border-chalk/20 px-1.5 py-0.5 text-[9.5px] text-chalk/55">Not connected</span>
            </p>
            <h2 className="display-m mt-5">
              Notes from the studio,
              <br />
              rarely.
            </h2>
            <Newsletter />
          </div>
          <nav aria-label="Footer" className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
            {COLS.map((c) => (
              <div key={c.title}>
                <h3 className="label text-silver">{c.title}</h3>
                <ul className="mt-5 space-y-1">
                  {c.links.map(([l, to]) => (
                    <li key={l}>
                      {to === 'bag' ? (
                        <button type="button" aria-haspopup="dialog" onClick={() => drawer.open()} className={LINK} data-footer-bag>
                          {l}
                        </button>
                      ) : (
                        <Link to={to} className={LINK}>
                          {l}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-24 grid gap-8 border-t border-chalk/10 pt-8 lg:grid-cols-[1fr_auto_auto] lg:items-end lg:gap-14">
          <Logo />
          <ul className="flex gap-6" aria-label="Social channels (not yet live)">
            {BRAND.social.map((s) => (
              <li key={s.label} className="label text-chalk/50">{s.label}</li>
            ))}
          </ul>
          {/* Privacy, Terms and Cookies return only with real policy pages to link to. */}
          <p className="label text-chalk/50">
            © {new Date().getFullYear()} {BRAND.name}
          </p>
        </div>
        <div className="mt-8 space-y-1.5 text-[11.5px] leading-relaxed text-chalk/45">
          <p>{BRAND.conceptNotice}</p>
          <p>
            {credit.text} (
            <a className="underline hover:text-chalk/75" href={credit.licence} target="_blank" rel="noreferrer">licence</a>,{' '}
            <a className="underline hover:text-chalk/75" href={credit.source} target="_blank" rel="noreferrer">source</a>
            ). Segmented, recoloured and cleaned for AERFORM. Photography and visual references from Unsplash, credited on each image.
          </p>
        </div>
      </div>
    </footer>
  )
}
