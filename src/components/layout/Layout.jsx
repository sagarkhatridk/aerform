import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { drawer } from '../../state/bag.js'
import Header from '../navigation/Header.jsx'
import Footer from './Footer.jsx'
import { useShowcase } from '../../hooks/useShowcase.js'

const MiniBag = lazy(() => import('../bag/MiniBag.jsx'))

export default function Layout() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const showcase = useShowcase()
  // Mounted on first open, then kept (so it can animate closed).
  const bagOpen = useSyncExternalStore(drawer.subscribe, () => drawer.get().open, () => false)
  const [bagMounted, setBagMounted] = useState(false)
  if (bagOpen && !bagMounted) setBagMounted(true)
  useEffect(() => {
    // Switching edition on the product page changes the URL but is not a new page: keep the scroll.
    if (!state?.keepScroll) window.scrollTo(0, 0)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // /cart has no page of its own: it redirects here with openBag, and the bag opens as a drawer.
    // The flag is cleared at once, or a refresh of this page would open the bag again.
    if (state?.openBag) {
      drawer.open()
      navigate(pathname + search, { replace: true, state: null })
    } else if (!state?.keepScroll) drawer.close()
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {!showcase && (
        <a href="#main" className="skip-link label">
          Skip to content
        </a>
      )}
      {!showcase && <Header />}
      <main id="main">
        <Outlet />
      </main>
      {!showcase && <Footer />}
      {bagMounted && (
        <Suspense fallback={null}>
          <MiniBag />
        </Suspense>
      )}
    </>
  )
}
