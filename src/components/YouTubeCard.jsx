import { useCallback, useRef, useState } from 'react'
import { preloadYouTubeIframeAPI } from '../utils/youtubeApi'
import Reveal from './Reveal'
import './YouTubeCard.css'

const THUMB_SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']

export default function YouTubeCard({
  id,
  orientation = 'landscape',
  crop = false,
  zoom = 1,
  featured = false,
  eager = false,
  delay = 0,
  forceVisible = false,
  onSelect,
}) {
  const triggerRef = useRef(null)
  const [thumbIndex, setThumbIndex] = useState(0)

  const isPortrait = orientation === 'portrait'
  const hasZoom = !crop && zoom > 1
  const thumbVariant = THUMB_SIZES[thumbIndex]
  const thumbUrl = `https://i.ytimg.com/vi/${id}/${thumbVariant}.jpg`
  const webpSrcSet = `https://i.ytimg.com/vi_webp/${id}/mqdefault.webp 320w, https://i.ytimg.com/vi_webp/${id}/maxresdefault.webp 1280w`
  const sizes = isPortrait
    ? '(max-width: 767px) 150vw, 85vw'
    : featured
      ? '(max-width: 767px) 94vw, 96vw'
      : '(max-width: 767px) 94vw, 48vw'

  const advanceThumbnail = useCallback(() => {
    setThumbIndex((prev) =>
      prev + 1 < THUMB_SIZES.length ? prev + 1 : prev,
    )
  }, [])

  const handleImageLoad = (event) => {
    // YouTube returns a 120x90 gray placeholder (HTTP 200) when a size is missing
    if (event.currentTarget.naturalWidth <= 120) {
      advanceThumbnail()
    }
  }

  const cardClasses = [
    'video-card',
    isPortrait ? 'video-card--portrait' : 'video-card--landscape',
    crop ? 'video-card--crop' : '',
    hasZoom ? 'video-card--zoom' : '',
    featured ? 'video-card--featured' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Reveal
      as="div"
      scale={true}
      forceVisible={forceVisible}
      className={cardClasses}
      delay={delay}
      style={hasZoom ? { '--video-zoom': zoom } : undefined}
    >
      <button
        ref={triggerRef}
        type="button"
        className="video-trigger"
        onPointerEnter={preloadYouTubeIframeAPI}
        onTouchStart={preloadYouTubeIframeAPI}
        onClick={() => onSelect?.(id, triggerRef.current)}
        aria-label="Play video"
      >
        <picture className="video-picture">
          {thumbIndex === 0 && (
            <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
          )}
          <img
            className="video-thumb"
            src={thumbUrl}
            alt=""
            width={1280}
            height={720}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={eager ? 'high' : undefined}
            onError={advanceThumbnail}
            onLoad={handleImageLoad}
          />
        </picture>
        <span className="video-scrim" aria-hidden="true" />
        <span className="video-play" aria-hidden="true">
          <svg
            className="video-play-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8.5 6.4v11.2c0 .65.71 1.05 1.27.71l9.02-5.6a.83.83 0 0 0 0-1.42l-9.02-5.6A.83.83 0 0 0 8.5 6.4Z" />
          </svg>
        </span>
      </button>
    </Reveal>
  )
}
