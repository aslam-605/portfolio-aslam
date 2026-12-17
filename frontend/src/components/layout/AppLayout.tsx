import { lazy, Suspense, useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'

import { Navigation } from './Navigation'
import { Footer } from './Footer'

const LenisProvider = lazy(() =>
  import('../motion/LenisProvider').then((module) => ({
    default: module.LenisProvider,
  })),
)

const ScrollProgress = lazy(() =>
  import('../motion/ScrollProgress').then((module) => ({
    default: module.ScrollProgress,
  })),
)

export function AppLayout() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return
    const dot = document.querySelector<HTMLElement>('.cursor-dot')
    const ring = document.querySelector<HTMLElement>('.cursor-ring')
    if (!dot || !ring) return

    let x = -100
    let y = -100
    let ringX = -100
    let ringY = -100
    let frame = 0

    const move = (event: MouseEvent) => {
      x = event.clientX
      y = event.clientY
      dot.style.transform = `translate(${x - 2.5}px, ${y - 2.5}px)`
    }

    const animate = () => {
      ringX += (x - ringX) * 0.14
      ringY += (y - ringY) * 0.14
      ring.style.transform = `translate(${ringX - 17}px, ${ringY - 17}px)`
      frame = requestAnimationFrame(animate)
    }

    const onOver = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      ring.dataset.active = target.closest('a, button, [data-cursor="active"]') ? 'true' : 'false'
    }

    const onMagneticMove = (event: PointerEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('.magnetic')
      if (!target || event.pointerType === 'touch') return
      const bounds = target.getBoundingClientRect()
      const dx = (event.clientX - (bounds.left + bounds.width / 2)) * 0.12
      const dy = (event.clientY - (bounds.top + bounds.height / 2)) * 0.12
      target.style.translate = `${dx}px ${dy}px`
    }
    const onMagneticLeave = (event: PointerEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('.magnetic')
      if (target) target.style.translate = ''
    }

    window.addEventListener('mousemove', move)
    document.addEventListener('mouseover', onOver)
    document.addEventListener('pointermove', onMagneticMove)
    document.addEventListener('pointerout', onMagneticLeave)
    frame = requestAnimationFrame(animate)
    return () => {
      window.removeEventListener('mousemove', move)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('pointermove', onMagneticMove)
      document.removeEventListener('pointerout', onMagneticLeave)
      cancelAnimationFrame(frame)
    }
  }, [reduceMotion])

  return (
    <>
      <div className="noise" />
      <div className="cursor-dot" />
      <div className="cursor-ring" />
      <Suspense fallback={null}>
        <LenisProvider>
          <Suspense fallback={null}><ScrollProgress /></Suspense>
          <a href="#main-content" className="fixed left-4 top-4 z-[60] -translate-y-20 bg-paper px-4 py-2 text-sm text-ink transition-transform focus:translate-y-0">
            Skip to content
          </a>
          <Navigation />
          <main id="main-content">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
                transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
          <Footer />
        </LenisProvider>
      </Suspense>
    </>
  )
}
