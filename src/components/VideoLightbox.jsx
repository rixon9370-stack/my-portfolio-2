import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeVideoId, openAsLandscape } from '../data/videos'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'
import './VideoLightbox.css'

const OPEN_AS_LANDSCAPE_IDS = new Set(
  openAsLandscape.map((entry) => normalizeVideoId(entry)).filter(Boolean),
)

const THUMB_SIZES = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']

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

function LightboxStagePlayer({ videoId, onEnded }) {
  const mountRef = useRef(null)
  const onEndedRef = useRef(onEnded)
  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  const [thumbIndex, setThumbIndex] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const [hasError, setHasError] = useState(false)

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/${THUMB_SIZES[thumbIndex]}.jpg`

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

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return

        const host = document.createElement('div')
        container.replaceChildren(host)

        localPlayer = new YT.Player(host, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            fs: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            modestbranding: 1,
            color: 'white',
            disablekb: 0,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              configureIframe(event.target)
              setIsReady(true)
              try {
                event.target.playVideo?.()
              } catch {
                // Handled by autoplay
              }
            },
            onStateChange: (event) => {
              if (cancelled) return
              const state = event.data
              if (state === 1 || state === 2 || state === 5) {
                setIsReady(true)
              } else if (state === 0) {
                onEndedRef.current?.()
              }
            },
            onError: () => {
              if (!cancelled) {
                setIsReady(true)
                setHasError(true)
              }
            },
          },
        })

        configureIframe(localPlayer)
      })
      .catch(() => {
        if (!cancelled) {
          setIsReady(true)
          setHasError(true)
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
      container.replaceChildren()
    }
  }, [videoId])

  return (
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
        <div className="lightbox-stage">
          {!isReady && (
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
              <span className="lightbox-loading">
                <span className="lightbox-spinner" />
              </span>
            </div>
          )}

          <div ref={mountRef} className="lightbox-player-mount" />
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
  const returnFocusRef = useRef(returnFocusTo)

  const isDesktop = useIsDesktop()

  useEffect(() => {
    returnFocusRef.current = returnFocusTo
  }, [returnFocusTo])

  const total = playlist.length
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0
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

  // Keep stage container focused across slide transitions so Esc keeps working
  useEffect(() => {
    if (
      dialogRef.current &&
      (!document.activeElement || !dialogRef.current.contains(document.activeElement))
    ) {
      dialogRef.current.focus({ preventScroll: true })
    }
  }, [safeIndex])

  // Keyboard navigation: Esc closes, Left/Right switches video, Tab stays inside dialog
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

  const isPortraitFrame =
    currentVideo.orientation === 'portrait' &&
    !OPEN_AS_LANDSCAPE_IDS.has(currentVideo.id)

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleTouchStart = (event) => {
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
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${tierName} video player`}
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
            videoId={currentVideo.id}
            onEnded={goNext}
          />
        </div>
      </div>
    </div>
  )
}
