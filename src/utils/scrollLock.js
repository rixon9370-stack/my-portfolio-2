let lockCount = 0
let savedScrollY = 0
let prevHtmlScrollBehavior = ''
let prevBodyStyle = null

/**
 * Locks page scrolling across desktop, Android, and iOS Safari / in-app WebViews
 * by fixing body position and restoring exact scroll offset without jump.
 */
export function lockPageScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  if (lockCount === 0) {
    const html = document.documentElement
    const body = document.body
    savedScrollY = window.scrollY || window.pageYOffset || 0
    prevHtmlScrollBehavior = html.style.scrollBehavior
    prevBodyStyle = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    }

    body.style.position = 'fixed'
    body.style.top = `-${savedScrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    body.style.overflow = 'hidden'
  }

  lockCount += 1
  let released = false

  return () => {
    if (released) return
    released = true
    lockCount = Math.max(0, lockCount - 1)

    if (lockCount === 0 && prevBodyStyle) {
      const html = document.documentElement
      const body = document.body
      html.style.scrollBehavior = 'auto'

      body.style.position = prevBodyStyle.position
      body.style.top = prevBodyStyle.top
      body.style.left = prevBodyStyle.left
      body.style.right = prevBodyStyle.right
      body.style.width = prevBodyStyle.width
      body.style.overflow = prevBodyStyle.overflow

      window.scrollTo(0, savedScrollY)
      window.requestAnimationFrame(() => {
        html.style.scrollBehavior = prevHtmlScrollBehavior
      })
      prevBodyStyle = null
    }
  }
}
