import { useCallback, useEffect, useRef, useState } from 'react'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'
import './VideoLightbox.css'

function formatTime(seconds) {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

function LightboxPlayer({ video, onEnded }) {
  const mountRef = useRef(null)
  const playerRef = useRef(null)
  const progressTrackRef = useRef(null)
  const onEndedRef = useRef(onEnded)
  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasError, setHasError] = useState(false)

  const watchUrl = `https://www.youtube.com/watch?v=${video.id}`

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    let cancelled = false
    let localPlayer = null

    const configureIframe = (targetPlayer) => {
      const iframe = targetPlayer?.getIframe?.()
      if (iframe) {
        iframe.setAttribute(
          'allow',
          'autoplay; encrypted-media; picture-in-picture',
        )
        iframe.setAttribute('allowfullscreen', '')
        iframe.classList.add('lightbox-iframe')
      }
    }

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return

        const host = document.createElement('div')
        container.replaceChildren(host)

        localPlayer = new YT.Player(host, {
          host: 'https://www.youtube-nocookie.com',
          videoId: video.id,
          playerVars: {
            autoplay: 1,
            controls: 0,
            fs: 0,
            rel: 0,
            playsinline: 1,
            modestbranding: 1,
            iv_load_policy: 3,
            disablekb: 1,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              configureIframe(event.target)
              const d = Number(event.target.getDuration?.() || 0)
              if (Number.isFinite(d) && d > 0) setDuration(d)
              if (typeof event.target.isMuted === 'function') {
                setIsMuted(Boolean(event.target.isMuted()))
              }
              try {
                event.target.playVideo?.()
              } catch {
                // Autoplay handled by playerVars
              }
            },
            onStateChange: (event) => {
              if (cancelled) return
              const state = event.data
              if (state === 1) {
                setIsPlaying(true)
                const d = Number(event.target.getDuration?.() || 0)
                if (Number.isFinite(d) && d > 0) setDuration(d)
              } else if (state === 2) {
                setIsPlaying(false)
              } else if (state === 0) {
                setIsPlaying(false)
                onEndedRef.current?.()
              }
            },
            onError: () => {
              if (!cancelled) {
                setHasError(true)
                setIsPlaying(false)
              }
            },
          },
        })

        configureIframe(localPlayer)
        playerRef.current = localPlayer
      })
      .catch(() => {
        if (!cancelled) {
          setHasError(true)
          setIsPlaying(false)
        }
      })

    return () => {
      cancelled = true
      if (localPlayer && typeof localPlayer.destroy === 'function') {
        try {
          localPlayer.destroy()
        } catch {
          // Ignore teardown error if iframe already unmounted
        }
      }
      playerRef.current = null
      container.replaceChildren()
    }
  }, [video.id])

  // Poll progress and mute state every 250ms
  useEffect(() => {
    if (hasError) return undefined

    const interval = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      try {
        const t = Number(player.getCurrentTime?.() || 0)
        const d = Number(player.getDuration?.() || 0)
        if (Number.isFinite(t)) setCurrentTime(t)
        if (Number.isFinite(d) && d > 0) setDuration(d)
        if (typeof player.isMuted === 'function') {
          setIsMuted(Boolean(player.isMuted()))
        }
      } catch {
        // Player not ready yet
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [hasError])

  const togglePlay = () => {
    const player = playerRef.current
    if (!player) return
    try {
      const state = player.getPlayerState?.()
      if (state === 1) {
        player.pauseVideo?.()
        setIsPlaying(false)
      } else {
        player.playVideo?.()
        setIsPlaying(true)
      }
    } catch {
      // Ignore if still initializing
    }
  }

  const toggleMute = () => {
    const player = playerRef.current
    if (!player) return
    try {
      if (player.isMuted?.()) {
        player.unMute?.()
        setIsMuted(false)
      } else {
        player.mute?.()
        setIsMuted(true)
      }
    } catch {
      // Ignore if still initializing
    }
  }

  const seekToRatio = (ratio) => {
    const player = playerRef.current
    if (!player) return
    const clamped = Math.max(0, Math.min(1, ratio))
    try {
      const total = Number(player.getDuration?.() || duration || 0)
      if (Number.isFinite(total) && total > 0) {
        const target = clamped * total
        player.seekTo?.(target, true)
        setCurrentTime(target)
      }
    } catch {
      // Ignore if player not ready
    }
  }

  const handleProgressClick = (event) => {
    const track = progressTrackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    if (rect.width <= 0) return
    seekToRatio((event.clientX - rect.left) / rect.width)
  }

  const handleProgressKeyDown = (event) => {
    if (!duration) return
    const step = Math.min(5 / duration, 0.1)
    const currRatio = currentTime / duration
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      seekToRatio(currRatio + step)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      seekToRatio(currRatio - step)
    }
  }

  const hasZoom = !video.crop && Number(video.zoom) > 1
  const stageClasses = [
    'lightbox-stage',
    video.crop ? 'lightbox-stage--crop' : '',
    hasZoom ? 'lightbox-stage--zoom' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

  if (hasError) {
    return (
      <div className="lightbox-stage">
        <div className="lightbox-error">
          <p className="lightbox-error-text">Can&apos;t play here</p>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener"
            className="lightbox-error-btn"
          >
            Watch on YouTube
          </a>
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        className={stageClasses}
        style={hasZoom ? { '--video-zoom': video.zoom } : undefined}
      >
        <div ref={mountRef} className="lightbox-player-mount" />
        <button
          type="button"
          className="lightbox-tap-overlay"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
        />
      </div>

      <div className="lightbox-controls">
        <button
          type="button"
          className="lightbox-ctrl-btn"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l10.5-6.5L8 5.5Z" />
            </svg>
          )}
        </button>

        <div
          ref={progressTrackRef}
          className="lightbox-progress-hit"
          role="slider"
          tabIndex={0}
          aria-label="Seek video"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          onClick={handleProgressClick}
          onKeyDown={handleProgressKeyDown}
        >
          <div className="lightbox-progress-track">
            <div
              className="lightbox-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <span className="lightbox-time" aria-live="off">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <button
          type="button"
          className="lightbox-ctrl-btn"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M11 5L6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none" />
              <path d="M22 9l-6 6M16 9l6 6" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M11 5L6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
            </svg>
          )}
        </button>
      </div>
    </>
  )
}

export default function VideoLightbox({
  tierName,
  playlist,
  currentIndex,
  onChangeIndex,
  onClose,
  returnFocusTo,
}) {
  const dialogRef = useRef(null)
  const closeBtnRef = useRef(null)
  const touchStartRef = useRef(null)
  const returnFocusRef = useRef(returnFocusTo)

  useEffect(() => {
    returnFocusRef.current = returnFocusTo
  }, [returnFocusTo])

  const total = playlist.length
  const safeIndex =
    total > 0 ? ((currentIndex % total) + total) % total : 0
  const currentVideo = playlist[safeIndex]

  const goPrev = useCallback(() => {
    if (total <= 1) return
    onChangeIndex((safeIndex - 1 + total) % total)
  }, [onChangeIndex, safeIndex, total])

  const goNext = useCallback(() => {
    if (total <= 1) return
    onChangeIndex((safeIndex + 1) % total)
  }, [onChangeIndex, safeIndex, total])

  // Lock page scroll while preserving scroll position, move focus into dialog, restore on close
  useEffect(() => {
    const savedScrollY = window.scrollY
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyOverflow = document.body.style.overflow

    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus({ preventScroll: true })

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow
      document.body.style.overflow = prevBodyOverflow
      window.scrollTo({ top: savedScrollY, behavior: 'instant' })
      if (
        returnFocusRef.current &&
        typeof returnFocusRef.current.focus === 'function'
      ) {
        returnFocusRef.current.focus({ preventScroll: true })
      }
    }
  }, [])

  // Keyboard navigation: Esc, Left, Right, and Tab focus trap
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      } else if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button:not([disabled]), a[href], [tabindex="0"]',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goNext, goPrev, onClose])

  if (!currentVideo) return null

  const isPortrait = currentVideo.orientation === 'portrait'

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleTouchStart = (event) => {
    if (event.target.closest('.lightbox-controls')) {
      touchStartRef.current = null
      return
    }
    const touch = event.touches?.[0]
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY }
    }
  }

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const touch = event.changedTouches?.[0]
    if (!touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) {
        goNext()
      } else {
        goPrev()
      }
    }
  }

  return (
    <div
      ref={dialogRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${tierName} video player`}
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        ref={closeBtnRef}
        type="button"
        className="lightbox-circle-btn lightbox-close"
        onClick={onClose}
        aria-label="Close video player"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      <div className="lightbox-nav-bar">
        <button
          type="button"
          className="lightbox-circle-btn lightbox-nav lightbox-nav--prev"
          onClick={goPrev}
          aria-label="Previous video"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="lightbox-counter" aria-live="polite">
          {tierName.toUpperCase()}  {safeIndex + 1} / {total}
        </div>

        <button
          type="button"
          className="lightbox-circle-btn lightbox-nav lightbox-nav--next"
          onClick={goNext}
          aria-label="Next video"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      <div
        className={`lightbox-box ${
          isPortrait ? 'lightbox-box--portrait' : 'lightbox-box--landscape'
        }`}
      >
        <LightboxPlayer
          key={currentVideo.id}
          video={currentVideo}
          onEnded={goNext}
        />
      </div>
    </div>
  )
}
