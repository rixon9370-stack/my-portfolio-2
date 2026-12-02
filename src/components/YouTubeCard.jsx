import { useState } from 'react'
import Reveal from './Reveal'
import './YouTubeCard.css'

export default function YouTubeCard({
  id,
  orientation = 'landscape',
  crop = false,
  zoom = 1,
  featured = false,
  eager = false,
  delay = 0,
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [thumbVariant, setThumbVariant] = useState('maxresdefault')

  const isPortrait = orientation === 'portrait'
  const hasZoom = !crop && zoom > 1
  const thumbUrl = `https://i.ytimg.com/vi/${id}/${thumbVariant}.jpg`
  const embedUrl = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`

  const fallbackToMq = () => {
    if (thumbVariant !== 'mqdefault') {
      setThumbVariant('mqdefault')
    }
  }

  const handleImageLoad = (event) => {
    // YouTube returns a 120x90 gray placeholder when maxresdefault is missing
    if (thumbVariant === 'maxresdefault' && event.currentTarget.naturalWidth <= 120) {
      setThumbVariant('mqdefault')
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
      className={cardClasses}
      delay={delay}
      style={hasZoom ? { '--video-zoom': zoom } : undefined}
    >
      {import.meta.env.DEV && (
        <span className="video-dev-id" aria-hidden="true">
          {id}
        </span>
      )}

      {isPlaying ? (
        <iframe
          className="video-iframe"
          src={embedUrl}
          title={isPortrait ? `Portrait film ${id}` : `Landscape film ${id}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="video-trigger"
          onClick={() => setIsPlaying(true)}
          aria-label={isPortrait ? 'Play vertical video' : 'Play film'}
        >
          <img
            className="video-thumb"
            src={thumbUrl}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={fallbackToMq}
            onLoad={handleImageLoad}
          />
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
      )}
    </Reveal>
  )
}
