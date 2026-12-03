import { useCallback, useEffect, useRef, useState } from 'react'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'
import Reveal from './Reveal'
import './YouTubeCard.css'

const THUMB_SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']

function ActiveYouTubePlayer({
  id,
  stageClasses,
  isPortrait,
  isFullscreen,
  onFullscreenChange,
  onToggleFullscreen,
  onExitFullscreen,
}) {
  const mountRef = useRef(null)
  const playerRef = useRef(null)
  const progressTrackRef = useRef(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasError, setHasError] = useState(false)

  const watchUrl = `https://www.youtube.com/watch?v=${id}`

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    let cancelled = false
    let localPlayer = null

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return

        const host = document.createElement('div')
        container.replaceChildren(host)

        const configureIframe = (targetPlayer) => {
          const iframe = targetPlayer?.getIframe?.()
          if (iframe) {
            iframe.setAttribute(
              'allow',
              'autoplay; encrypted-media; picture-in-picture; fullscreen',
            )
            iframe.setAttribute('allowfullscreen', '')
            iframe.classList.add('video-iframe')
          }
        }

        localPlayer = new YT.Player(host, {
          host: 'https://www.youtube-nocookie.com',
          videoId: id,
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
              } else if (state === 2 || state === 0) {
                setIsPlaying(false)
                if (state === 0) {
                  const d = Number(event.target.getDuration?.() || 0)
                  if (Number.isFinite(d) && d > 0) setCurrentTime(d)
                }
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
      onExitFullscreen()
    }
  }, [id, onExitFullscreen])

  // Poll playback progress and mute state every 250ms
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

  // Sync native fullscreen changes while this player is mounted
  useEffect(() => {
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('webkitfullscreenchange', onFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
    }
  }, [onFullscreenChange])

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
      // Ignore if player is still initializing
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
      // Ignore if player is still initializing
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
      // Ignore if player is not ready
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
      seekToRatio(currRatio + step)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      seekToRatio(currRatio - step)
    }
  }

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

  if (hasError) {
    return (
      <div className={stageClasses}>
        <div className="video-error">
          <p className="video-error-text">Can&apos;t play here</p>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener"
            className="video-error-btn"
          >
            Watch on YouTube
          </a>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={stageClasses}>
        <div ref={mountRef} className="video-player-mount" />
        <button
          type="button"
          className="video-tap-overlay"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
        />
      </div>
      <div className="video-controls">
        <button
          type="button"
          className="video-ctrl-btn"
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
          className="video-progress-hit"
          role="slider"
          tabIndex={0}
          aria-label={isPortrait ? 'Seek vertical video' : 'Seek video'}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          onClick={handleProgressClick}
          onKeyDown={handleProgressKeyDown}
        >
          <div className="video-progress-track">
            <div
              className="video-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          className="video-ctrl-btn"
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

        <button
          type="button"
          className="video-ctrl-btn"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5" />
            </svg>
          )}
        </button>
      </div>
    </>
  )
}

export default function YouTubeCard({
  id,
  orientation = 'landscape',
  crop = false,
  zoom = 1,
  featured = false,
  eager = false,
  delay = 0,
  isActive = false,
  onActivate,
}) {
  const wrapperRef = useRef(null)
  const fsTimerRef = useRef(null)

  const [thumbIndex, setThumbIndex] = useState(0)
  const [isNativeFs, setIsNativeFs] = useState(false)
  const [isFallbackFs, setIsFallbackFs] = useState(false)

  const isPortrait = orientation === 'portrait'
  const hasZoom = !crop && zoom > 1
  const isFullscreen = isNativeFs || isFallbackFs
  const thumbVariant = THUMB_SIZES[thumbIndex]
  const thumbUrl = `https://i.ytimg.com/vi/${id}/${thumbVariant}.jpg`

  const advanceThumbnail = useCallback(() => {
    setThumbIndex((prev) =>
      prev + 1 < THUMB_SIZES.length ? prev + 1 : prev,
    )
  }, [])

  const handleImageLoad = (event) => {
    if (event.currentTarget.naturalWidth <= 120) {
      advanceThumbnail()
    }
  }

  const syncNativeFs = useCallback(() => {
    const fsEl =
      document.fullscreenElement || document.webkitFullscreenElement
    const active = fsEl === wrapperRef.current
    setIsNativeFs(active)
    if (active) {
      window.clearTimeout(fsTimerRef.current)
      setIsFallbackFs(false)
    }
  }, [])

  const exitFullscreen = useCallback(() => {
    window.clearTimeout(fsTimerRef.current)
    setIsFallbackFs(false)
    const fsEl =
      document.fullscreenElement || document.webkitFullscreenElement
    if (fsEl && fsEl === wrapperRef.current) {
      if (typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {})
      } else if (typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen()
      }
    }
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen()
      return
    }

    const el = wrapperRef.current
    if (!el) return

    const canUseNativeFs = Boolean(
      document.fullscreenEnabled || document.webkitFullscreenEnabled,
    )
    if (!canUseNativeFs) {
      setIsFallbackFs(true)
      return
    }

    const fallbackIfInactive = () => {
      window.clearTimeout(fsTimerRef.current)
      const active =
        document.fullscreenElement || document.webkitFullscreenElement
      if (active !== el) {
        setIsFallbackFs(true)
      }
    }

    window.clearTimeout(fsTimerRef.current)
    fsTimerRef.current = window.setTimeout(fallbackIfInactive, 150)

    if (typeof el.requestFullscreen === 'function') {
      try {
        const res = el.requestFullscreen()
        if (res && typeof res.then === 'function') {
          res.then(fallbackIfInactive, () => {
            window.clearTimeout(fsTimerRef.current)
            setIsFallbackFs(true)
          })
        }
        return
      } catch {
        window.clearTimeout(fsTimerRef.current)
        setIsFallbackFs(true)
        return
      }
    }

    if (typeof el.webkitRequestFullscreen === 'function') {
      try {
        el.webkitRequestFullscreen()
        return
      } catch {
        window.clearTimeout(fsTimerRef.current)
        setIsFallbackFs(true)
        return
      }
    }

    window.clearTimeout(fsTimerRef.current)
    setIsFallbackFs(true)
  }, [exitFullscreen, isFullscreen])

  useEffect(() => {
    if (!isFallbackFs) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsFallbackFs(false)
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFallbackFs])

  const cardClasses = [
    'video-card',
    isPortrait ? 'video-card--portrait' : 'video-card--landscape',
    featured ? 'video-card--featured' : '',
    isFullscreen ? 'video-card--fs' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const wrapperClasses = [
    'video-wrapper',
    isPortrait ? 'video-wrapper--portrait' : 'video-wrapper--landscape',
    isFallbackFs ? 'video-wrapper--fs-fallback' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const stageClasses = [
    'video-stage',
    crop ? 'video-stage--crop' : '',
    hasZoom ? 'video-stage--zoom' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Reveal as="div" className={cardClasses} delay={delay}>
      <div ref={wrapperRef} className={wrapperClasses}>
        {import.meta.env.DEV && !isFullscreen && (
          <span className="video-dev-id" aria-hidden="true">
            {id}
          </span>
        )}

        {isFallbackFs && (
          <button
            type="button"
            className="video-fs-close"
            onClick={exitFullscreen}
            aria-label="Exit fullscreen"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}

        <div
          className="video-frame"
          style={hasZoom ? { '--video-zoom': zoom } : undefined}
        >
          {!isActive ? (
            <div className={stageClasses}>
              <button
                type="button"
                className="video-trigger"
                onClick={onActivate}
                aria-label={isPortrait ? 'Play vertical video' : 'Play film'}
              >
                <img
                  className="video-thumb"
                  src={thumbUrl}
                  alt=""
                  loading={eager ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={advanceThumbnail}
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
            </div>
          ) : (
            <ActiveYouTubePlayer
              id={id}
              stageClasses={stageClasses}
              isPortrait={isPortrait}
              isFullscreen={isFullscreen}
              onFullscreenChange={syncNativeFs}
              onToggleFullscreen={toggleFullscreen}
              onExitFullscreen={exitFullscreen}
            />
          )}
        </div>
      </div>
    </Reveal>
  )
}
