import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion } from './env'

gsap.registerPlugin(ScrollTrigger, SplitText)

/**
 * Entrance animations for everything inside the returned ref:
 *   [data-split]   headings: words rise line by line out of a mask
 *   [data-reveal]  everything else: a short rise, staggered per batch
 *   [data-lit]     long text: words light up as they scroll past
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-split]', root).forEach((el) =>
        SplitText.create(el, {
          type: 'lines,words',
          mask: 'lines',
          autoSplit: true,
          onSplit: (s) =>
            gsap.from(s.words, {
              yPercent: 115,
              rotate: 5,
              transformOrigin: '0 100%',
              duration: 1.1,
              ease: 'expo.out',
              stagger: 0.07,
              scrollTrigger: { trigger: el, start: 'top 86%', once: true },
            }),
        }),
      )
      gsap.utils.toArray<HTMLElement>('[data-lit]', root).forEach((el) =>
        gsap.fromTo(
          el.querySelectorAll('span'),
          { opacity: 0.18 },
          { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: 0.4 } },
        ),
      )
      const items = gsap.utils.toArray<HTMLElement>('[data-reveal]', root)
      if (!items.length) return
      gsap.set(items, { opacity: 0, y: 36 })
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, overwrite: true }),
      })
    }, root)
    return () => ctx.revert()
  }, [])
  return ref
}
