import { useEffect, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prefersReducedMotion } from './env'
import { stage } from './stage'
import type { Theme } from './theme'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

/** Weighted scrolling, driven by GSAP's ticker so scrubbed animations stay in step. */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return
    const l = new Lenis({ lerp: 0.11, anchors: false })
    lenis = l
    l.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      l.destroy()
      lenis = null
    }
  }, [])
}

export function scrollToTarget(target: HTMLElement | number, immediate = false) {
  if (lenis) {
    // After a route change Lenis still holds the old page height and would stop short
    lenis.resize()
    lenis.scrollTo(target, { immediate, force: true, duration: 1.6 })
  } else if (typeof target === 'number') window.scrollTo(0, target)
  else target.scrollIntoView()
}

/** Freezes the page behind a dialog or menu. */
export function lockScroll(locked: boolean) {
  document.body.style.overflow = locked ? 'hidden' : ''
  if (locked) lenis?.stop()
  else lenis?.start()
}

/**
 * Watches which section crosses the middle of the screen. Its data-tone sets
 * the colour of the whole page ("night" or "ember"; the theme button swaps the
 * two), and its id is returned for the nav.
 */
export function useSectionWatch(theme: Theme, pathname: string) {
  const [active, setActive] = useState('')
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const mid = window.innerHeight * 0.55
      let hit: HTMLElement | null = null
      document.querySelectorAll<HTMLElement>('main [data-tone]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top <= mid && r.bottom > mid) hit = el
      })
      const el = hit as HTMLElement | null
      const ember = (el?.dataset.tone === 'ember') !== (theme === 'light')
      stage.ember = ember
      document.documentElement.dataset.tone = ember ? 'ember' : 'night'
      if (el) setActive(el.id)
    }
    const on = () => (raf ||= requestAnimationFrame(read))
    read()
    // The next route mounts after the exit fade
    const late = window.setTimeout(read, 500)
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(late)
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [theme, pathname])
  return active
}
