import { useEffect, useRef, useState } from 'react'

function prefersReducedMotion() {
  if (typeof window === 'undefined') return true
  if (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('is-low-end')
  ) {
    return true
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function Reveal({
  as = 'div',
  className = '',
  delay = 0,
  scale = false,
  forceVisible = false,
  style,
  children,
  ...rest
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(
    () =>
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      prefersReducedMotion(),
  )

  useEffect(() => {
    if (visible || forceVisible) return undefined

    const node = ref.current
    if (!node) return undefined

    const revealIfInOrAboveView = () => {
      const rect = node.getBoundingClientRect()
      // Only reveal once the element is laid out (non-zero height) and inside or above viewport
      if (rect.height > 0 && rect.top <= window.innerHeight + 60) {
        setVisible(true)
        return true
      }
      return false
    }

    if (revealIfInOrAboveView()) {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.isIntersecting ||
            (entry.boundingClientRect.height > 0 &&
              entry.boundingClientRect.top <= window.innerHeight + 60)
          ) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.01, rootMargin: '60px 180px 60px 0px' },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [forceVisible, visible])

  const shown = visible || forceVisible
  const Tag = as
  const classes = [
    'reveal',
    scale ? 'reveal--scale' : '',
    shown ? 'is-visible' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const mergedStyle =
    delay > 0 ? { ...style, transitionDelay: `${delay}ms` } : style

  return (
    <Tag ref={ref} className={classes} style={mergedStyle} {...rest}>
      {children}
    </Tag>
  )
}
