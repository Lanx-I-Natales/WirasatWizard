import { useEffect, useRef } from 'react'

// One observer for the whole page: cheaper than one per element.
let observer = null
function getObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer
  document.documentElement.classList.add('reveal-ready')
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        observer.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  )
  return observer
}

/**
 * Rises into place the first time it scrolls into view.
 * as: element to render; index: position in a staggered group; variant: 'rise' | 'fade' | 'scale'
 */
export function Reveal({ as: Tag = 'div', index = 0, variant = 'rise', style, children, ...rest }) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    const io = getObserver()
    if (!node) return undefined
    if (!io) {
      node.setAttribute('data-revealed', '')
      return undefined
    }
    io.observe(node)
    return () => io.unobserve(node)
  }, [])
  return (
    <Tag ref={ref} data-reveal={variant} style={{ ...style, '--i': index }} {...rest}>
      {children}
    </Tag>
  )
}
