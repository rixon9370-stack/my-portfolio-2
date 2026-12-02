import { useCallback, useEffect, useRef, useState } from 'react'
import YouTubeCard from './YouTubeCard'
import './PortraitScroller.css'

export default function PortraitScroller({ videos, tierName }) {
  const trackRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const syncScrollButtons = useCallback(() => {
    const el = trackRef.current
    if (!el) return

    const maxScroll = el.scrollWidth - el.clientWidth
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(maxScroll - el.scrollLeft > 4)
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return undefined

    syncScrollButtons()
    window.addEventListener('resize', syncScrollButtons)

    let resizeObserver
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncScrollButtons)
      resizeObserver.observe(el)
    }

    return () => {
      window.removeEventListener('resize', syncScrollButtons)
      resizeObserver?.disconnect()
    }
  }, [syncScrollButtons, videos.length])

  const scrollByStep = (direction) => {
    const el = trackRef.current
    if (!el) return

    const step = Math.max(el.clientWidth * 0.72, 220)
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <div className="portrait-scroller">
      <div className="portrait-scroller-controls">
        <button
          type="button"
          className="portrait-arrow"
          onClick={() => scrollByStep(-1)}
          disabled={!canScrollLeft}
          aria-label={`Scroll ${tierName} portrait videos left`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          className="portrait-arrow"
          onClick={() => scrollByStep(1)}
          disabled={!canScrollRight}
          aria-label={`Scroll ${tierName} portrait videos right`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      <div
        ref={trackRef}
        className="portrait-track"
        onScroll={syncScrollButtons}
      >
        {videos.map((video, index) => (
          <YouTubeCard
            key={video.id}
            id={video.id}
            orientation="portrait"
            delay={(index % 4) * 45}
          />
        ))}
      </div>
    </div>
  )
}
