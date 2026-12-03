import { useCallback, useEffect, useRef, useState } from 'react'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'
import './VideoLightbox.css'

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

function IconExternalLink() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6" />
      <path d="M10 14L21 3" />
    </svg>
  )
}

function LightboxStagePlayer({ video, onEnded, registerShortcuts }) {
  const isCrop = Boolean(video.crop)
  const mountRef = useRef(null)
  const playerRef = useRef(null)
  const progressTrackRef = useRef(null)
  const isDraggingRef = useRef(false)

  const onEndedRef = useRef(onEnded)
  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  const [thumbIndex, setThumbIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [hasStarted, setHasStarted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isEnded, setIsEnded] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedRatio, setBufferedRatio] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [hasError, setHasError] = useState(false)

  const watchUrl = `https://www.youtube.com/watch?v=${video.id}`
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
        iframe.setAttribute('allowfullscreen', '')
        iframe.classList.add('lightbox-iframe')
      }
    }

    const playerVars = isCrop
      ? {
          autoplay: 1,
          controls: 0,
          fs: 0,
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          iv_load_policy: 3,
          disablekb: 1,
        }
      : {
          autoplay: 1,
          controls: 1,
          fs: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          modestbranding: 1,
          color: 'white',
          disablekb: 0,
          vq: 'hd1080',
        }

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return

        const host = document.createElement('div')
        container.replaceChildren(host)

        localPlayer = new YT.Player(host, {
          host: 'https://www.youtube-nocookie.com',
          videoId: video.id,
          playerVars,
          events: {
            onReady: (event) => {
              if (cancelled) return
              configureIframe(event.target)
              if (isCrop) {
                const d = Number(event.target.getDuration?.() || 0)
                if (Number.isFinite(d) && d > 0) setDuration(d)
                if (typeof event.target.isMuted === 'function') {
                  setIsMuted(Boolean(event.target.isMuted()))
                }
              } else {
                setIsLoading(false)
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
                setIsEnded(false)
                if (isCrop) {
                  const d = Number(event.target.getDuration?.() || 0)
                  if (Number.isFinite(d) && d > 0) setDuration(d)
                }
              } else if (state === 2) {
                setIsLoading(false)
                setIsPlaying(false)
                if (!isCrop) setHasStarted(true)
              } else if (state === 3) {
                if (isCrop) setIsLoading(true)
              } else if (state === 0) {
                setIsPlaying(false)
                setIsEnded(true)
                onEndedRef.current?.()
              } else if (state === 5) {
                setIsLoading(false)
                if (!isCrop) setHasStarted(true)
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
  }, [isCrop, video.id])

  // Poll playback progress, buffered fraction and mute for cropped custom-bar videos
  useEffect(() => {
    if (!isCrop || hasError) return undefined

    const interval = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      try {
        if (!isDraggingRef.current) {
          const t = Number(player.getCurrentTime?.() || 0)
          if (Number.isFinite(t)) setCurrentTime(t)
        }
        const d = Number(player.getDuration?.() || 0)
        if (Number.isFinite(d) && d > 0) setDuration(d)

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
    }, 250)

    return () => window.clearInterval(interval)
  }, [hasError, isCrop])

  const togglePlay = useCallback(() => {
    if (!isCrop) return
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
        setIsEnded(false)
      }
    } catch {
      // Ignore if still initializing
    }
  }, [isCrop])

  const toggleMute = useCallback(() => {
    if (!isCrop) return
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
  }, [isCrop])

  useEffect(() => {
    registerShortcuts?.(isCrop ? { togglePlay, toggleMute } : null)
    return () => registerShortcuts?.(null)
  }, [isCrop, registerShortcuts, toggleMute, togglePlay])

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
    const target = Math.max(0, Math.min(total, ratio * total))
    try {
      player.seekTo?.(target, true)
      setCurrentTime(target)
    } catch {
      // Ignore if not ready
    }
  }

  const handlePointerDown = (event) => {
    event.preventDefault()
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
      const target = Math.min(total, currentTime + 5)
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
  const showCenterOverlay = isCrop && !hasError && (!isPlaying || isEnded || isLoading)
  const showNativePoster = !isCrop && !hasStarted && isLoading

  return (
    <>
      <div className="lightbox-frame">
        {hasError ? (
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
        ) : (
          <div className={isCrop ? 'lightbox-stage lightbox-stage--crop' : 'lightbox-stage'}>
            {/* Thumbnail backdrop + non-blocking spinner until player is ready */}
            {((isCrop && !hasStarted) || showNativePoster) && (
              <div className="lightbox-poster" aria-hidden="true">
                <img
                  className="lightbox-poster-img"
                  src={thumbUrl}
                  alt=""
                  onError={advanceThumbnail}
                  onLoad={(e) => {
                    if (e.currentTarget.naturalWidth <= 120) advanceThumbnail()
                  }}
                />
                {!isCrop && isLoading && (
                  <span className="lightbox-native-loading">
                    <span className="lightbox-spinner" />
                  </span>
                )}
              </div>
            )}

            <div ref={mountRef} className="lightbox-player-mount" />

            {isCrop && (
              <>
                <button
                  type="button"
                  className="lightbox-tap-overlay"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  title={isPlaying ? 'Pause' : 'Play'}
                />

                <button
                  type="button"
                  className={`lightbox-center-btn ${
                    showCenterOverlay ? 'is-visible' : ''
                  }`}
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  title={isPlaying ? 'Pause' : 'Play'}
                  tabIndex={showCenterOverlay ? 0 : -1}
                >
                  {isLoading ? (
                    <span className="lightbox-spinner" aria-hidden="true" />
                  ) : (
                    <IconPlay />
                  )}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {isCrop && (
        <div className="lightbox-bar">
          <button
            type="button"
            className="lightbox-play-btn"
            onClick={togglePlay}
            disabled={hasError}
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

          <a
            href={watchUrl}
            target="_blank"
            rel="noopener"
            className="lightbox-bar-btn"
            aria-label="Open on YouTube"
            title="Watch in full quality on YouTube"
          >
            <IconExternalLink />
          </a>

          <button
            type="button"
            className="lightbox-bar-btn"
            onClick={toggleMute}
            disabled={hasError}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            <IconVolume muted={isMuted} />
          </button>
        </div>
      )}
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
  const touchStartRef = useRef(null)
  const shortcutsRef = useRef(null)
  const returnFocusRef = useRef(returnFocusTo)

  const isDesktop = useIsDesktop()

  useEffect(() => {
    returnFocusRef.current = returnFocusTo
  }, [returnFocusTo])

  const total = playlist.length
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0
  const currentVideo = playlist[safeIndex]
  const hasCustomBar = Boolean(currentVideo?.crop)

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

  // Keep stage container focused when changing slides if focus fell outside dialog
  useEffect(() => {
    if (
      dialogRef.current &&
      (!document.activeElement || !dialogRef.current.contains(document.activeElement))
    ) {
      dialogRef.current.focus({ preventScroll: true })
    }
  }, [safeIndex])

  // Keyboard shortcuts: Left/Right, Esc, Tab focus trap; Space/M only on cropped videos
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
      } else if (hasCustomBar && event.key === ' ') {
        const tag = event.target?.tagName
        if (tag === 'A') return
        event.preventDefault()
        shortcutsRef.current?.togglePlay?.()
      } else if (hasCustomBar && event.key.toLowerCase() === 'm') {
        event.preventDefault()
        shortcutsRef.current?.toggleMute?.()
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
  }, [goNext, goPrev, hasCustomBar, onClose])

  if (!currentVideo) return null

  const isPortrait = currentVideo.orientation === 'portrait'

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleTouchStart = (event) => {
    if (event.target.closest('.lightbox-bar')) {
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

  const stageColClasses = [
    'lightbox-stage-col',
    isPortrait ? 'lightbox-stage-col--portrait' : 'lightbox-stage-col--landscape',
    hasCustomBar ? 'lightbox-stage-col--crop' : 'lightbox-stage-col--native',
  ].join(' ')

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${tierName} video player`}
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className={stageColClasses}>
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
              onClick={onClose}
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
            onEnded={goNext}
            registerShortcuts={handleRegisterShortcuts}
          />
        </div>
      </div>
    </div>
  )
}
