import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeVideoId, openAsLandscape } from '../data/videos'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'
import './VideoLightbox.css'

const OPEN_AS_LANDSCAPE_IDS = new Set(
  openAsLandscape.map((entry) => normalizeVideoId(entry)).filter(Boolean),
)

const THUMB_SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']

function formatTime(seconds) {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = () => setIsDesktop(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    window.addEventListener('resize', sync)
    return () => {
      mq.removeEventListener('change', sync)
      window.removeEventListener('resize', sync)
    }
  }, [])

  return isDesktop
}

function IconPrev() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function IconNext() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}

function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" />
    </svg>
  )
}

function IconPause() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="8.5" y1="5.5" x2="8.5" y2="18.5" />
      <line x1="15.5" y1="5.5" x2="15.5" y2="18.5" />
    </svg>
  )
}

function IconVolume({ muted }) {
  if (muted) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5L6 9H3v6h3l5 4V5z" />
        <path d="M22 9l-6 6M16 9l6 6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

function LightboxStagePlayer({ video, onNext, registerShortcuts }) {
  const mountRef = useRef(null)
  const playerRef = useRef(null)
  const progressTrackRef = useRef(null)
  const isDraggingRef = useRef(false)

  const [thumbIndex, setThumbIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [hasStarted, setHasStarted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedRatio, setBufferedRatio] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [hasError, setHasError] = useState(false)

  const thumbUrl = `https://i.ytimg.com/vi/${video.id}/${THUMB_SIZES[thumbIndex]}.jpg`

  const advanceThumbnail = useCallback(() => {
    setThumbIndex((prev) =>
      prev + 1 < THUMB_SIZES.length ? prev + 1 : prev,
    )
  }, [])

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
        iframe.setAttribute('tabindex', '-1')
        iframe.style.pointerEvents = 'none'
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
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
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
                // Handled by autoplay
              }
            },
            onStateChange: (event) => {
              if (cancelled) return
              const state = event.data
              if (state === 1) {
                setIsLoading(false)
                setHasStarted(true)
                setIsPlaying(true)
                const d = Number(event.target.getDuration?.() || 0)
                if (Number.isFinite(d) && d > 0) setDuration(d)
              } else if (state === 2) {
                setIsLoading(false)
                setIsPlaying(false)
              } else if (state === 3) {
                setIsLoading(true)
              } else if (state === 0) {
                // Immediately rewind and loop before YouTube can display its end screen
                try {
                  event.target.seekTo?.(0, true)
                  event.target.playVideo?.()
                  setCurrentTime(0)
                  setIsPlaying(true)
                } catch {
                  setIsPlaying(false)
                }
              } else if (state === 5) {
                setIsLoading(false)
              }
            },
            onError: () => {
              if (!cancelled) {
                setIsLoading(false)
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
          setIsLoading(false)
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
          // Ignore teardown errors
        }
      }
      playerRef.current = null
      container.replaceChildren()
    }
  }, [video.id])

  // Poll progress every 120ms; seamlessly loop just before the end so no YouTube end screen ever shows
  useEffect(() => {
    if (hasError) return undefined

    const interval = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      try {
        const d = Number(player.getDuration?.() || 0)
        if (Number.isFinite(d) && d > 0) setDuration(d)

        const t = Number(player.getCurrentTime?.() || 0)
        if (
          !isDraggingRef.current &&
          d > 1.5 &&
          t >= d - 0.35 &&
          player.getPlayerState?.() === 1
        ) {
          player.seekTo?.(0, true)
          setCurrentTime(0)
        } else if (!isDraggingRef.current && Number.isFinite(t)) {
          setCurrentTime(t)
        }

        const loaded = Number(player.getVideoLoadedFraction?.() || 0)
        if (Number.isFinite(loaded)) {
          setBufferedRatio(Math.min(1, Math.max(0, loaded)))
        }

        if (typeof player.isMuted === 'function') {
          setIsMuted(Boolean(player.isMuted()))
        }
      } catch {
        // Player initializing
      }
    }, 120)

    return () => window.clearInterval(interval)
  }, [hasError])

  const togglePlay = useCallback(() => {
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
      // Ignore while initializing
    }
  }, [])

  const toggleMute = useCallback(() => {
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
      // Ignore while initializing
    }
  }, [])

  useEffect(() => {
    registerShortcuts?.({ togglePlay, toggleMute })
    return () => registerShortcuts?.(null)
  }, [registerShortcuts, toggleMute, togglePlay])

  const getRatioFromPointer = (clientX) => {
    const track = progressTrackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    if (rect.width <= 0) return 0
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const commitSeekRatio = (ratio) => {
    const player = playerRef.current
    if (!player) return
    const total = Number(player.getDuration?.() || duration || 0)
    if (!Number.isFinite(total) || total <= 0) return
    const maxSafe = Math.max(0, total - 0.5)
    const target = Math.max(0, Math.min(maxSafe, ratio * total))
    try {
      player.seekTo?.(target, true)
      setCurrentTime(target)
    } catch {
      // Ignore while initializing
    }
  }

  const handlePointerDown = (event) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    isDraggingRef.current = true
    setIsDragging(true)
    const ratio = getRatioFromPointer(event.clientX)
    const total = Number(playerRef.current?.getDuration?.() || duration || 0)
    if (total > 0) setCurrentTime(ratio * total)
    commitSeekRatio(ratio)
  }

  const handlePointerMove = (event) => {
    if (!isDraggingRef.current) return
    const ratio = getRatioFromPointer(event.clientX)
    const total = Number(playerRef.current?.getDuration?.() || duration || 0)
    if (total > 0) setCurrentTime(ratio * total)
  }

  const handlePointerUp = (event) => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    }
    const ratio = getRatioFromPointer(event.clientX)
    commitSeekRatio(ratio)
  }

  const handleProgressKeyDown = (event) => {
    const player = playerRef.current
    const total = Number(player?.getDuration?.() || duration || 0)
    if (!total) return

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      const target = Math.min(Math.max(0, total - 0.5), currentTime + 5)
      player?.seekTo?.(target, true)
      setCurrentTime(target)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      const target = Math.max(0, currentTime - 5)
      player?.seekTo?.(target, true)
      setCurrentTime(target)
    }
  }

  const playedPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
  const bufferedPercent = Math.min(100, Math.max(playedPercent, bufferedRatio * 100))

  // Oversize the iframe cleanly so YouTube title headers and bottom branding strip sit outside overflow: hidden
  const scaleFactor = Number(video.playerScale) > 1 ? Number(video.playerScale) : 1.28
  const showCenterPlay = !hasError && (!isPlaying || isLoading)
  const posterZoom = Number(video.zoom) > 1 ? Number(video.zoom) : 1

  return (
    <div
      className="lightbox-frame"
      onContextMenu={(event) => event.preventDefault()}
    >
      {hasError ? (
        <div className="lightbox-error">
          <p className="lightbox-error-text">Unable to load this film</p>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onNext}
          >
            Next video
          </button>
        </div>
      ) : (
        <div className="lightbox-stage">
          <div
            ref={mountRef}
            className="lightbox-player-mount"
            style={{
              width: `${scaleFactor * 100}%`,
              height: `${scaleFactor * 100}%`,
            }}
          />

          {/* Matching edge masks hide residual top/bottom corner watermarks */}
          <div className="lightbox-edge-mask lightbox-edge-mask--top" aria-hidden="true" />
          <div className="lightbox-edge-mask lightbox-edge-mask--bottom" aria-hidden="true" />

          {/* Thumbnail poster hides embed initialization chrome cleanly until playback starts */}
          {!hasStarted && (
            <div className="lightbox-poster" aria-hidden="true">
              <img
                className="lightbox-poster-img"
                src={thumbUrl}
                alt=""
                style={posterZoom > 1 ? { transform: `scale(${posterZoom})` } : undefined}
                onError={advanceThumbnail}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth <= 120) advanceThumbnail()
                }}
              />
            </div>
          )}

          {/* Scrim masks paused YouTube suggestions cleanly while centered icon signals resume */}
          {hasStarted && !isPlaying && (
            <div className="lightbox-pause-veil" aria-hidden="true" />
          )}

          {/* Full-frame non-YouTube tap target blocking clicks and right-click menu on the iframe */}
          <button
            type="button"
            className="lightbox-tap-overlay"
            onClick={togglePlay}
            onContextMenu={(event) => event.preventDefault()}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            title={isPlaying ? 'Pause' : 'Play'}
          />

          <button
            type="button"
            className={`lightbox-center-btn ${showCenterPlay ? 'is-visible' : ''}`}
            onClick={togglePlay}
            onContextMenu={(event) => event.preventDefault()}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            title={isPlaying ? 'Pause' : 'Play'}
            tabIndex={showCenterPlay ? 0 : -1}
          >
            {isLoading ? (
              <span className="lightbox-spinner" aria-hidden="true" />
            ) : (
              <IconPlay />
            )}
          </button>

          {/* Minimal monochrome studio controls overlaid cleanly at the bottom */}
          <div
            className="lightbox-controls"
            onContextMenu={(event) => event.preventDefault()}
          >
            <button
              type="button"
              className="lightbox-ctrl-play"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <IconPause /> : <IconPlay />}
            </button>

            <span className="lightbox-time lightbox-time--current" aria-live="off">
              {formatTime(currentTime)}
            </span>

            <div
              ref={progressTrackRef}
              className={`lightbox-progress-hit ${isDragging ? 'is-dragging' : ''}`}
              role="slider"
              tabIndex={0}
              aria-label="Seek video"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleProgressKeyDown}
            >
              <div className="lightbox-progress-track">
                <div
                  className="lightbox-progress-buffered"
                  style={{ width: `${bufferedPercent}%` }}
                />
                <div
                  className="lightbox-progress-fill"
                  style={{ width: `${playedPercent}%` }}
                />
              </div>
              <span
                className="lightbox-progress-thumb"
                style={{ left: `${playedPercent}%` }}
                aria-hidden="true"
              />
            </div>

            <span className="lightbox-time lightbox-time--total" aria-live="off">
              {formatTime(duration)}
            </span>

            <button
              type="button"
              className="lightbox-ctrl-btn"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              <IconVolume muted={isMuted} />
            </button>
          </div>
        </div>
      )}
    </div>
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
  const touchStartRef = useRef(null)
  const shortcutsRef = useRef(null)
  const closeTimerRef = useRef(null)
  const returnFocusRef = useRef(returnFocusTo)

  const [isClosing, setIsClosing] = useState(false)
  const isDesktop = useIsDesktop()

  useEffect(() => {
    returnFocusRef.current = returnFocusTo
  }, [returnFocusTo])

  const total = playlist.length
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0
  const currentVideo = playlist[safeIndex]

  const requestClose = useCallback(() => {
    if (isClosing) return
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced) {
      onClose()
      return
    }

    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      onClose()
    }, 380)
  }, [isClosing, onClose])

  useEffect(() => {
    return () => window.clearTimeout(closeTimerRef.current)
  }, [])

  const goPrev = useCallback(() => {
    if (total <= 1) return
    onChangeIndex((safeIndex - 1 + total) % total)
  }, [onChangeIndex, safeIndex, total])

  const goNext = useCallback(() => {
    if (total <= 1) return
    onChangeIndex((safeIndex + 1) % total)
  }, [onChangeIndex, safeIndex, total])

  const handleRegisterShortcuts = useCallback((api) => {
    shortcutsRef.current = api
  }, [])

  // Lock page scroll while preserving scroll position, move focus into dialog, restore on close
  useEffect(() => {
    const savedScrollY = window.scrollY
    const prevHtmlOverflow = document.documentElement.style.overflow
    const prevBodyOverflow = document.body.style.overflow

    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus({ preventScroll: true })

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

  // Keep container focus across video changes so keyboard shortcuts continue working
  useEffect(() => {
    if (
      dialogRef.current &&
      (!document.activeElement || !dialogRef.current.contains(document.activeElement))
    ) {
      dialogRef.current.focus({ preventScroll: true })
    }
  }, [safeIndex])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      } else if (event.key === ' ') {
        const tag = event.target?.tagName
        if (tag === 'BUTTON' || tag === 'A') return
        event.preventDefault()
        shortcutsRef.current?.togglePlay?.()
      } else if (event.key.toLowerCase() === 'm') {
        event.preventDefault()
        shortcutsRef.current?.toggleMute?.()
      } else if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button:not([disabled]), [tabindex="0"]',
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
  }, [goNext, goPrev, requestClose])

  if (!currentVideo) return null

  const isPortraitFrame =
    currentVideo.orientation === 'portrait' &&
    !OPEN_AS_LANDSCAPE_IDS.has(currentVideo.id)

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      requestClose()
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
      tabIndex={-1}
      className={`lightbox ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${tierName} video showcase`}
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`lightbox-stage-col ${
          isPortraitFrame ? 'lightbox-stage-col--portrait' : 'lightbox-stage-col--landscape'
        }`}
      >
        <div className="lightbox-header">
          <div className="lightbox-counter" aria-live="polite">
            {tierName.toUpperCase()}  {safeIndex + 1} / {total}
          </div>

          <div className="lightbox-header-actions">
            {!isDesktop && (
              <>
                <button
                  type="button"
                  className="lightbox-round-btn lightbox-round-btn--sm"
                  onClick={goPrev}
                  aria-label="Previous video"
                  title="Previous video"
                >
                  <IconPrev />
                </button>
                <button
                  type="button"
                  className="lightbox-round-btn lightbox-round-btn--sm"
                  onClick={goNext}
                  aria-label="Next video"
                  title="Next video"
                >
                  <IconNext />
                </button>
              </>
            )}

            <button
              type="button"
              className="lightbox-round-btn lightbox-round-btn--sm"
              onClick={requestClose}
              aria-label="Close"
              title="Close"
            >
              <IconClose />
            </button>
          </div>
        </div>

        <div className="lightbox-player-wrap">
          {isDesktop && (
            <>
              <button
                type="button"
                className="lightbox-round-btn lightbox-round-btn--lg lightbox-side-nav lightbox-side-nav--prev"
                onClick={goPrev}
                aria-label="Previous video"
                title="Previous video"
              >
                <IconPrev />
              </button>
              <button
                type="button"
                className="lightbox-round-btn lightbox-round-btn--lg lightbox-side-nav lightbox-side-nav--next"
                onClick={goNext}
                aria-label="Next video"
                title="Next video"
              >
                <IconNext />
              </button>
            </>
          )}

          <LightboxStagePlayer
            key={currentVideo.id}
            video={currentVideo}
            onNext={goNext}
            registerShortcuts={handleRegisterShortcuts}
          />
        </div>
      </div>
    </div>
  )
}
