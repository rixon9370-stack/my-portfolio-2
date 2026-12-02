import { useEffect, useRef, useState } from 'react'

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function Reveal({
  as = 'div',
  className = '',
  delay = 0,
  style,
  children,
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(
    () =>
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      prefersReducedMotion(),
  )

  useEffect(() => {
    if (visible) return undefined

    const node = ref.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 180px -30px 0px' },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  const Tag = as
  const classes = ['reveal', visible ? 'is-visible' : '', className]
    .filter(Boolean)
    .join(' ')

  const mergedStyle =
    delay > 0 && !visible
      ? { ...style, transitionDelay: `${delay}ms` }
      : style

  return (
    <Tag ref={ref} className={classes} style={mergedStyle}>
      {children}
    </Tag>
  )
}
