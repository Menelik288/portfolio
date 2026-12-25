import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Assistant from './components/chat/Assistant'
import Footer from './components/Footer'
import Nav from './components/Nav'
import { track } from './lib/analytics'
import { hasWebGL, prefersReducedMotion } from './lib/env'
import { scrollToTarget, useSectionWatch, useSmoothScroll } from './lib/scroll'
import { watchPointer } from './lib/stage'
import { useTheme } from './lib/theme'
import CaseStudy from './pages/CaseStudy'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

ScrollTrigger.clearScrollMemory('manual')

// All of three.js lives in this chunk and loads after first paint.
const Stage = lazy(() => import('./three/stage/Stage'))
const Ufo = lazy(() => import('./three/Ufo'))

export default function App() {
  const location = useLocation()
  const { theme, toggle } = useTheme()
  const webgl = useMemo(hasWebGL, [])
  useSmoothScroll()
  const active = useSectionWatch(theme, location.pathname)

  useEffect(() => (webgl ? watchPointer() : undefined), [webgl])
  useEffect(() => {
    track('pageview', { path: location.pathname })
  }, [location.pathname])

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[90] -translate-y-20 rounded-full bg-accent px-5 py-3 font-semibold text-bg focus:translate-y-0"
      >
        Skip to content
      </a>
      {webgl && (
        <Suspense fallback={null}>
          <Stage />
          {!prefersReducedMotion() && <Ufo />}
        </Suspense>
      )}
      <Nav theme={theme} onToggleTheme={toggle} active={active} />
      {/* Opacity only: a transform here would break the sticky sections inside */}
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          if (!window.location.hash) scrollToTarget(0, true)
          ScrollTrigger.refresh()
        }}
      >
        <motion.main
          id="main"
          tabIndex={-1}
          key={location.pathname}
          className="relative z-10 outline-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/work/:slug" element={<CaseStudy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <Assistant section={location.pathname === '/' ? active : ''} />
    </>
  )
}
