import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { PropsWithChildren } from 'react'
import { useEffect } from 'react'

gsap.registerPlugin(ScrollTrigger)

export function LenisProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointerQuery = window.matchMedia('(pointer: coarse)')
    let lenis: Lenis | undefined
    let update: ((time: number) => void) | undefined
    let removeScrollListener: (() => void) | undefined
    let refreshFrame: number | undefined
    let mounted = true

    const scheduleRefresh = () => {
      if (!mounted || refreshFrame !== undefined) return
      refreshFrame = window.requestAnimationFrame(() => {
        refreshFrame = undefined
        ScrollTrigger.refresh()
      })
    }

    const onImageLoad = (event: Event) => {
      if (event.target instanceof HTMLImageElement) scheduleRefresh()
    }

    const stop = () => {
      if (!lenis) return
      removeScrollListener?.()
      if (update) gsap.ticker.remove(update)
      lenis.destroy()
      lenis = undefined
      update = undefined
      removeScrollListener = undefined
      gsap.ticker.lagSmoothing(500, 33)
    }

    const configure = () => {
      const shouldRunLenis =
        !mediaQuery.matches &&
        !pointerQuery.matches &&
        document.body.dataset.smoothScroll !== 'false'
      if (Boolean(lenis) === shouldRunLenis) return
      stop()
      if (!shouldRunLenis) return

      lenis = new Lenis({
        anchors: true,
        lerp: 0.1,
        smoothWheel: true,
        stopInertiaOnNavigate: true,
        syncTouch: false,
        wheelMultiplier: 0.95,
      })
      removeScrollListener = lenis.on('scroll', ScrollTrigger.update)
      update = (time: number) => lenis?.raf(time * 1000)
      gsap.ticker.add(update)
      gsap.ticker.lagSmoothing(0)
      scheduleRefresh()
    }

    configure()
    window.addEventListener('portfolio-theme-change', configure)
    mediaQuery.addEventListener('change', configure)
    pointerQuery.addEventListener('change', configure)
    window.addEventListener('load', scheduleRefresh)
    document.addEventListener('load', onImageLoad, true)
    document.fonts?.ready.then(scheduleRefresh)
    if (document.readyState === 'complete') scheduleRefresh()

    return () => {
      mounted = false
      if (refreshFrame !== undefined) window.cancelAnimationFrame(refreshFrame)
      window.removeEventListener('portfolio-theme-change', configure)
      mediaQuery.removeEventListener('change', configure)
      pointerQuery.removeEventListener('change', configure)
      window.removeEventListener('load', scheduleRefresh)
      document.removeEventListener('load', onImageLoad, true)
      stop()
    }
  }, [])

  return children
}
