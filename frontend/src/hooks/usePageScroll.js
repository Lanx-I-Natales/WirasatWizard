import { useEffect, useState } from 'react'

/**
 * Page scroll state for the navigation: whether the page has left the top,
 * and which section (by id) is currently in view. One passive listener, rAF-throttled.
 */
export function usePageScroll(sectionIds) {
  const [state, setState] = useState({ scrolled: false, active: null })
  const key = sectionIds.join(',')

  useEffect(() => {
    const ids = key.split(',')
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * 0.35
      let active = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) active = id
      }
      const scrolled = window.scrollY > 12
      setState((s) => (s.scrolled === scrolled && s.active === active ? s : { scrolled, active }))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [key])

  return state
}
