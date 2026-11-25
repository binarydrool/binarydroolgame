import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import Portal from './portal/Portal.jsx'
import FpsMeter from './FpsMeter.jsx'
import config from './portal/portal.config.js'

// The store's code, styles and pictures are a separate download, so the
// portal starts first. It's fetched quietly once the portal has settled in
// (or at once when the orb is clicked), so it's ready by the end of the dive.
const loadStore = () => import('./store/Store.jsx')
const Store = lazy(loadStore)

// The page address decides what shows: nothing → the portal, #store → the store.
// Using the "#" part keeps it working when home.html is opened as a file,
// and the browser's Back button returns to the portal.
const routeFromHash = () => (window.location.hash.replace('#', '').startsWith('store') ? 'store' : 'portal')

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [arrivedThroughGate, setArrived] = useState(false)
  const [backFromStore, setBack] = useState(false) // Back from the store skips the portal's opening

  useEffect(() => {
    const onHash = () => {
      const next = routeFromHash()
      setRoute(next)
      if (next === 'portal') {
        setArrived(false)
        setBack(true)
      }
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // fetch the store while the portal idles (after its opening has got going)
  useEffect(() => {
    if (route !== 'portal') return
    let idle = 0
    const t = setTimeout(() => {
      const ric = window.requestIdleCallback
      if (ric) idle = ric(() => loadStore().catch(() => {}), { timeout: 4000 })
      else loadStore().catch(() => {})
    }, 5000)
    return () => {
      clearTimeout(t)
      if (idle) window.cancelIdleCallback?.(idle)
    }
  }, [route])

  const enterStore = useCallback(() => {
    setArrived(true)
    window.location.hash = 'store' // adds a history step, so Back works
  }, [])
  // the orb was clicked: the dive takes ~1.6s, plenty of time to fetch the store
  const startEnter = useCallback(() => void loadStore().catch(() => {}), [])

  // Only one of the two is ever mounted: while the store shows, the portal's
  // 3D canvas is gone completely (nothing draws), and it starts fresh on Back.
  // If the store's code is still on its way, the gold-white flash holds
  // (after the gate) instead of a black screen.
  return (
    <>
      {route === 'store' ? (
        <Suspense fallback={arrivedThroughGate ? <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: config.transition.flashColor }} /> : null}>
          <Store arrivedThroughGate={arrivedThroughGate} />
        </Suspense>
      ) : (
        <Portal onEnter={enterStore} onEntering={startEnter} skipIntro={backFromStore} />
      )}
      <FpsMeter />
    </>
  )
}
