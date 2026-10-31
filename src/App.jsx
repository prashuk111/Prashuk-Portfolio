import { useState, useEffect, lazy, Suspense } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'

// Lazy load below-the-fold sections to free up main thread and eliminate unused initial JS
const WorkWorld = lazy(() => import('./components/WorkWorld'))
const Capabilities = lazy(() => import('./components/Capabilities'))
const Architecture = lazy(() => import('./components/Architecture'))
const Process = lazy(() => import('./components/Process'))
const Contact = lazy(() => import('./components/Contact'))
const NotFound = lazy(() => import('./components/NotFound'))

// Prefetch below-the-fold bundles during idle time so there is zero scroll delay
const prefetchDeferredSections = () => {
  import('./components/WorkWorld')
  import('./components/Capabilities')
  import('./components/Architecture')
  import('./components/Process')
  import('./components/Contact')
}

function App() {
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.documentElement.style.colorScheme = 'dark'
    try {
      localStorage.removeItem('portfolio-theme')
    } catch {
      // ignore
    }

    // Prefetch below-the-fold bundles during browser idle time so there is zero delay when scrolling
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(prefetchDeferredSections, { timeout: 1500 })
      } else {
        setTimeout(prefetchDeferredSections, 300)
      }
    }
  }, [])

  useEffect(() => {
    const checkRoute = () => {
      const path = window.location.pathname
      // If path is anything other than root or empty, render 404 page
      if (path && path !== '/' && path !== '/index.html') {
        setIsNotFound(true)
      } else {
        setIsNotFound(false)
      }
    }

    checkRoute()
    window.addEventListener('popstate', checkRoute)
    return () => window.removeEventListener('popstate', checkRoute)
  }, [])

  const handleGoHome = () => {
    window.history.pushState({}, '', '/')
    setIsNotFound(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <ErrorBoundary>
      <div className="portfolio-app" data-theme="dark">
        <Suspense fallback={<div className="section-loading-skeleton" aria-hidden="true" style={{ minHeight: '60vh' }} />}>
          {isNotFound ? (
            <NotFound onGoHome={handleGoHome} />
          ) : (
            <>
              <Navbar />
              <main>
                <Hero />
                <About />
                <WorkWorld />
                <Capabilities />
                <Architecture />
                <Process />
                <Contact />
              </main>
            </>
          )}
        </Suspense>
      </div>
    </ErrorBoundary>
  )
}

export default App
