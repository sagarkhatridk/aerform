import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import Layout from './components/layout/Layout.jsx'
import Home from './pages/Home.jsx'
import Pending from './pages/Pending.jsx'
import NotFound from './pages/NotFound.jsx'
import { lazyPage, preloadPages } from './utils/lazyPage.jsx'

// Capture stage for the reel: outside the site layout, loaded only when visited.
const Showcase = lazy(() => import('./pages/Showcase.jsx'))
// Product page (Phase 5): its own chunk; the 3D viewer inside it is another (not preloaded).
const Product = lazyPage(() => import('./pages/Product.jsx'), 'Product')
// Phase 6 pages, each its own chunk.
const Shop = lazyPage(() => import('./pages/Shop.jsx'), 'Shop')
const Collections = lazyPage(() => import('./pages/Collections.jsx'), 'Collections')
const Innovation = lazyPage(() => import('./pages/Innovation.jsx'), 'Innovation')
const OurStory = lazyPage(() => import('./pages/OurStory.jsx'), 'OurStory')
// Fetched when the first page is idle, or earlier on link hover, touch or focus, so a navigation to
// them never shows the blank fallback (utils/lazyPage.jsx). Idle preloading follows this order: the
// homepage's likeliest exits first. Innovation is fetched on intent only (hover, touch or focus on a link).
preloadPages([
  ['/shop', Shop.preload],
  ['/product', Product.preload],
  ['/studio', Product.preload],
  ['/collections', Collections.preload],
  ['/innovation', Innovation.preload, { idle: false }],
  ['/our-story', OurStory.preload],
])
// Development-only preview of the Phase 6 shared components; the production build drops it.
const Foundation = import.meta.env.DEV ? lazy(() => import('./pages/dev/Foundation.jsx')) : null

// A lazily loaded page inside the layout: holds the space in the site's chalk while its chunk loads.
const page = (el) => <Suspense fallback={<div className="min-h-[100svh] bg-chalk" />}>{el}</Suspense>

// /studio/:slug is the product page with the Customisation Studio open.
function StudioRedirect() {
  const { slug } = useParams()
  return <Navigate to={`/product/${slug}?studio=1`} replace />
}

// The bag is a drawer, not a page: /cart goes home and opens it there (Layout reads openBag).
const CartRedirect = () => <Navigate to="/" replace state={{ openBag: true }} />

// Home and the product page are built; the Phase 6 routes show holding versions until their subphase.
export default function App() {
  return (
    <Routes>
      <Route
        path="showcase"
        element={
          <Suspense fallback={null}>
            <Showcase />
          </Suspense>
        }
      />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={page(<Shop />)} />
        <Route path="collections" element={page(<Collections />)} />
        <Route path="collections/:slug" element={page(<Collections />)} />
        <Route path="product/:slug" element={page(<Product />)} />
        <Route path="studio/:slug" element={<StudioRedirect />} />
        <Route path="innovation" element={page(<Innovation />)} />
        <Route path="our-story" element={page(<OurStory />)} />
        {/* Unlinked since Phase 6.0 (no lookbook page or contact channel exists); kept so old links still land somewhere. */}
        <Route path="lookbook" element={<Pending title="Lookbook" />} />
        <Route path="contact" element={<Pending title="Contact" />} />
        <Route path="cart" element={<CartRedirect />} />
        {Foundation && <Route path="dev/foundation" element={page(<Foundation />)} />}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
