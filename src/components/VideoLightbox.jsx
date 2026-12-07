import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { normalizeVideoId, openAsLandscape } from '../data/videos'
import { lockPageScroll } from '../utils/scrollLock'
import { getReadyYouTubeAPI, loadYouTubeIframeAPI } from '../utils/youtubeApi'
import './VideoLightbox.css'

const OPEN_AS_LANDSCAPE_IDS = new Set(
  openAsLandscape.map((entry) => normalizeVideoId(entry)).filter(Boolean),
)

// Pure 16:9 thumbnail variants first (avoids 4:3 letterbox bars on sd/hq)
const WEBP_POSTER_VARIANTS = ['maxresdefault', 'mqdefault']
const JPG_FALLBACK_VARIANTS = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']
const LOAD_TIMEOUT_MS = 8500
const HUD_HIDE_DELAY_MS = 3000
const QUALITY_STORAGE_KEY = 'avs_session_quality'

const QUALITY_ORDER = [
  'highres',
  'hd2160',
  'hd1440',
  'hd1080',
  'hd720',
  'large',
  'medium',
  'small',
  'tiny',
]

const QUALITY_LABELS = {
  auto: 'Auto',
  highres: '4K+',
  hd2160: '2160p',
  hd1440: '1440p',
  hd1080: '1080p',
  hd720: '720p',
  large: '480p',
  medium: '360p',
  small: '240p',
  tiny: '144p',
}

function readSessionQuality() {
  try {
    const val = window.sessionStorage?.getItem(QUALITY_STORAGE_KEY)
    if (val && (val === 'auto' || QUALITY_ORDER.includes(val))) {
      return val
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto'
}

function writeSessionQuality(quality) {
  try {
    window.sessionStorage?.setItem(QUALITY_STORAGE_KEY, quality)
  } catch {
    // Ignore storage access errors
  }
}

function getSensibleDefaultQuality(preferLarge = false) {
  if (typeof window === 'undefined') return 'hd720'
  if (preferLarge || window.innerWidth >= 1024) return 'hd1080'
  return 'hd720'
}

function getFullscreenElement() {
  if (typeof document === 'undefined') return null
  return document.fullscreenElement || document.webkitFullscreenElement || null
}

function isCoarseTouchDevice() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches
  )
}

function buildQualityOptions(rawLevels) {
  const seen = new Set()
  const ordered = []

  if (Array.isArray(rawLevels)) {
    for (const q of QUALITY_ORDER) {
      if (rawLevels.includes(q) && !seen.has(q)) {
        seen.add(q)
        ordered.push({ id: q, label: QUALITY_LABELS[q] || q })
      }
    }
  }

  return [{ id: 'auto', label: QUALITY_LABELS.auto }, ...ordered]
}

function unloadCaptionsModules(player) {
  if (!player || typeof player.unloadModule !== 'function') return
  try {
    player.unloadModule('captions')
  } catch {
    // Captions module not loaded or unavailable
  }
  try {
    player.unloadModule('cc')
  } catch {
    // CC module not loaded or unavailable
  }
}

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

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  )
}

function IconFullscreen({ active }) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 3v3a2 2 0 0 1-2 2H3" />
        <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
        <path d="M3 16h3a2 2 0 0 1 2 2v3" />
        <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8V5a2 2 0 0 1 2-2h3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 8.5 6.5 11.5 12.5 5" />
    </svg>
  )
}

function destroyPlayerInstance(player) {
  if (!player) return
  try {
    player.pauseVideo?.()
  } catch {
    // Ignore pause errors during teardown
  }
  try {
    player.stopVideo?.()
  } catch {
    // Ignore stop errors during teardown
  }
  try {
    player.destroy?.()
  } catch {
    // Ignore destroy errors during teardown
  }
}

function LightboxStagePlayer({
  video,
  isPortraitFrame,
  hasMultiple,
  onNext,
  selectedQuality,
  onSelectQuality,
  onFullscreenChange,
  registerShortcuts,
}) {
  const fsShellRef = useRef(null)
  const fsAreaRef = useRef(null)
  const mountRef = useRef(null)
  const playerRef = useRef(null)
  const progressTrackRef = useRef(null)
  const qualityWrapRef = useRef(null)

  const isDraggingRef = useRef(false)
  const stageTapRef = useRef(null)
  const lastStageTapAtRef = useRef(0)
  const lastMousePosRef = useRef({ x: -1, y: -1 })
  const pendingPlayRef = useRef(true)
  const userMutedRef = useRef(false)
  const cuedRetryCountRef = useRef(0)
  const autoplayBlockedRetryUsedRef = useRef(false)
  const autoplayBlockedRef = useRef(false)
  const desiredQualityRef = useRef(selectedQuality)
  const reloadFallbackUsedRef = useRef(false)
  const postReloadPauseRef = useRef(false)
  const postReloadMuteRef = useRef(null)

  const revealDelayRef = useRef(null)
  const loadTimeoutRef = useRef(null)
  const qualityVerifyTimerRef = useRef(null)
  const hudTimerRef = useRef(null)
  const hintTimerRef = useRef(null)

  const fsModeRef = useRef(null) // null | 'native' | 'fill'
  const pushedHistoryRef = useRef(false)
  const ignoringPopRef = useRef(false)

  const [attemptKey, setAttemptKey] = useState(0)
  const [posterStep, setPosterStep] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isQualitySwitching, setIsQualitySwitching] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedRatio, setBufferedRatio] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [hasTimedOut, setHasTimedOut] = useState(false)
  const [availableLevels, setAvailableLevels] = useState([])
  const [actualQuality, setActualQuality] = useState('')
  const [qualityNote, setQualityNote] = useState('')
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false)

  const [fsMode, setFsMode] = useState(null) // null | 'native' | 'fill'
  const [fsLayout, setFsLayout] = useState({
    boxW: 0,
    boxH: 0,
    rotated: false,
    cropMargin: 64,
  })
  const [controlsVisible, setControlsVisible] = useState(true)
  const [hintDismissed, setHintDismissed] = useState(false)

  const isFullscreen = fsMode !== null

  useEffect(() => {
    fsModeRef.current = fsMode
    onFullscreenChange?.(fsMode !== null)
  }, [fsMode, onFullscreenChange])

  useEffect(() => {
    desiredQualityRef.current = selectedQuality
  }, [selectedQuality])

  const totalFallbackSteps = WEBP_POSTER_VARIANTS.length + JPG_FALLBACK_VARIANTS.length
  const posterUrl =
    posterStep < WEBP_POSTER_VARIANTS.length
      ? `https://i.ytimg.com/vi_webp/${video.id}/${WEBP_POSTER_VARIANTS[posterStep]}.webp`
      : `https://i.ytimg.com/vi/${video.id}/${
          JPG_FALLBACK_VARIANTS[posterStep - WEBP_POSTER_VARIANTS.length]
        }.jpg`

  const advancePoster = useCallback(() => {
    setPosterStep((prev) =>
      prev + 1 < totalFallbackSteps ? prev + 1 : prev,
    )
  }, [totalFallbackSteps])

  const clearTimers = useCallback(() => {
    if (revealDelayRef.current) {
      window.clearTimeout(revealDelayRef.current)
      revealDelayRef.current = null
    }
    if (loadTimeoutRef.current) {
      window.clearTimeout(loadTimeoutRef.current)
      loadTimeoutRef.current = null
    }
    if (qualityVerifyTimerRef.current) {
      window.clearTimeout(qualityVerifyTimerRef.current)
      qualityVerifyTimerRef.current = null
    }
    if (hudTimerRef.current) {
      window.clearTimeout(hudTimerRef.current)
      hudTimerRef.current = null
    }
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current)
      hintTimerRef.current = null
    }
  }, [])

  const syncAvailableAndCurrentQuality = useCallback((targetPlayer) => {
    if (!targetPlayer) return
    try {
      const raw = targetPlayer.getAvailableQualityLevels?.()
      if (Array.isArray(raw) && raw.length > 0) {
        setAvailableLevels(raw)
      }
      const q = targetPlayer.getPlaybackQuality?.()
      if (typeof q === 'string' && q && q !== 'unknown') {
        setActualQuality(q)
      }
    } catch {
      // Player not ready
    }
  }, [])

  const applyQualityWithReliableFallback = useCallback(
    (player, targetQuality, allowReloadFallback = true) => {
      if (!player || !targetQuality || targetQuality === 'auto') return

      if (qualityVerifyTimerRef.current) {
        window.clearTimeout(qualityVerifyTimerRef.current)
        qualityVerifyTimerRef.current = null
      }

      setQualityNote('')

      try {
        player.setPlaybackQuality?.(targetQuality)
      } catch {
        // Ignore if unavailable yet
      }

      qualityVerifyTimerRef.current = window.setTimeout(() => {
        const currentPlayer = playerRef.current
        if (!currentPlayer) return
        try {
          const levels = currentPlayer.getAvailableQualityLevels?.() || []
          if (levels.length > 0) setAvailableLevels(levels)
          const playingQuality = currentPlayer.getPlaybackQuality?.() || ''
          if (playingQuality && playingQuality !== 'unknown') {
            setActualQuality(playingQuality)
          }

          if (playingQuality === targetQuality) {
            setQualityNote('')
            return
          }

          if (!allowReloadFallback || reloadFallbackUsedRef.current) {
            if (playingQuality && playingQuality !== targetQuality) {
              setQualityNote(
                `YouTube kept ${QUALITY_LABELS[playingQuality] || playingQuality}`,
              )
            }
            return
          }

          if (levels.length > 0 && !levels.includes(targetQuality)) {
            return
          }

          reloadFallbackUsedRef.current = true
          cuedRetryCountRef.current = 0
          const resumeAt = Number(currentPlayer.getCurrentTime?.() || 0)
          const stateNow = currentPlayer.getPlayerState?.()
          const shouldKeepPlaying = stateNow !== 2
          const keepMuted = userMutedRef.current
          const keepVol = Number(currentPlayer.getVolume?.() ?? 100)

          postReloadPauseRef.current = !shouldKeepPlaying
          postReloadMuteRef.current = { keepMuted, keepVol }
          setIsQualitySwitching(true)
          setIsLoading(true)

          currentPlayer.loadVideoById?.({
            videoId: video.id,
            startSeconds: Number.isFinite(resumeAt) ? resumeAt : 0,
            suggestedQuality: targetQuality,
          })

          qualityVerifyTimerRef.current = window.setTimeout(() => {
            const reloaded = playerRef.current
            if (!reloaded) return
            try {
              const postQ = reloaded.getPlaybackQuality?.() || ''
              if (postQ && postQ !== 'unknown') {
                setActualQuality(postQ)
                if (postQ !== targetQuality) {
                  setQualityNote(
                    `YouTube kept ${QUALITY_LABELS[postQ] || postQ}`,
                  )
                } else {
                  setQualityNote('')
                }
              }
            } catch {
              // Ignore
            }
          }, 1200)
        } catch {
          // Ignore verification errors
        }
      }, 1000)
    },
    [video.id],
  )

  // Compute exact unzoomed container geometry inside fullscreen viewport (Mode A & Mode B)
  const measureFullscreenLayout = useCallback(() => {
    const mode = fsModeRef.current
    if (!mode) {
      setFsLayout({ boxW: 0, boxH: 0, rotated: false, cropMargin: 64 })
      return
    }

    const areaEl = fsAreaRef.current
    const rect = areaEl?.getBoundingClientRect()
    const areaW = Math.max(
      1,
      Math.floor(rect?.width || window.visualViewport?.width || window.innerWidth || 360),
    )
    const areaH = Math.max(
      1,
      Math.floor(rect?.height || window.visualViewport?.height || window.innerHeight || 640),
    )

    const shouldRotateLandscape =
      mode === 'fill' &&
      !isPortraitFrame &&
      areaH > areaW &&
      (areaW <= 680 || isCoarseTouchDevice())

    const targetAR = isPortraitFrame ? 9 / 16 : 16 / 9
    let boxW = 0
    let boxH = 0

    if (shouldRotateLandscape) {
      // Rotated 90deg clockwise: visual width spans areaH, visual height spans areaW
      if (areaH / areaW > targetAR) {
        boxH = areaW
        boxW = Math.floor(areaW * targetAR)
      } else {
        boxW = areaH
        boxH = Math.floor(areaH / targetAR)
      }
    } else if (areaW / areaH > targetAR) {
      boxH = areaH
      boxW = Math.floor(areaH * targetAR)
    } else {
      boxW = areaW
      boxH = Math.floor(areaW / targetAR)
    }

    // Scale vertical letterbox crop proportionally for large fullscreen sizes while preserving unzoomed 1:1 width
    const cropMargin = Math.max(64, Math.round(boxH * 0.12))

    setFsLayout({
      boxW: Math.max(200, boxW),
      boxH: Math.max(120, boxH),
      rotated: shouldRotateLandscape,
      cropMargin,
    })
  }, [isPortraitFrame])

  useEffect(() => {
    if (!isFullscreen) return undefined

    const rafId = window.requestAnimationFrame(measureFullscreenLayout)

    const onViewportChange = () => {
      measureFullscreenLayout()
    }

    window.addEventListener('resize', onViewportChange)
    window.addEventListener('orientationchange', onViewportChange)
    window.visualViewport?.addEventListener('resize', onViewportChange)

    let areaObserver = null
    if (typeof ResizeObserver === 'function' && fsAreaRef.current) {
      areaObserver = new ResizeObserver(onViewportChange)
      areaObserver.observe(fsAreaRef.current)
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('orientationchange', onViewportChange)
      window.visualViewport?.removeEventListener('resize', onViewportChange)
      areaObserver?.disconnect()
    }
  }, [isFullscreen, measureFullscreenLayout])

  // Re-apply preferred or high-res quality after container resizes smoothly into or out of fullscreen
  useEffect(() => {
    const player = playerRef.current
    if (!player || !hasStarted) return
    const targetQ =
      desiredQualityRef.current && desiredQualityRef.current !== 'auto'
        ? desiredQualityRef.current
        : getSensibleDefaultQuality(isFullscreen)
    try {
      player.setPlaybackQuality?.(targetQ)
    } catch {
      // Ignore while initializing
    }
  }, [fsLayout.boxW, fsLayout.boxH, hasStarted, isFullscreen])

  // Auto-hide controls after 3s of inactivity while playing in fullscreen
  const scheduleHudAutoHide = useCallback(() => {
    if (hudTimerRef.current) {
      window.clearTimeout(hudTimerRef.current)
      hudTimerRef.current = null
    }
    if (
      fsModeRef.current &&
      isPlaying &&
      hasStarted &&
      !isLoading &&
      !isQualitySwitching &&
      !qualityMenuOpen &&
      !isDraggingRef.current &&
      !hasError &&
      !hasTimedOut
    ) {
      hudTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false)
      }, HUD_HIDE_DELAY_MS)
    }
  }, [hasError, hasStarted, hasTimedOut, isLoading, isPlaying, isQualitySwitching, qualityMenuOpen])

  useEffect(() => {
    if (
      !isFullscreen ||
      !isPlaying ||
      !hasStarted ||
      isLoading ||
      isQualitySwitching ||
      qualityMenuOpen ||
      isDragging ||
      hasError ||
      hasTimedOut
    ) {
      if (hudTimerRef.current) {
        window.clearTimeout(hudTimerRef.current)
        hudTimerRef.current = null
      }
      return undefined
    }

    scheduleHudAutoHide()
    return () => {
      if (hudTimerRef.current) {
        window.clearTimeout(hudTimerRef.current)
        hudTimerRef.current = null
      }
    }
  }, [
    hasError,
    hasStarted,
    hasTimedOut,
    isDragging,
    isFullscreen,
    isLoading,
    isPlaying,
    isQualitySwitching,
    qualityMenuOpen,
    scheduleHudAutoHide,
  ])

  const revealControlsAndResetTimer = useCallback(() => {
    if (!fsModeRef.current) return
    setControlsVisible(true)
    scheduleHudAutoHide()
  }, [scheduleHudAutoHide])

  // Auto-dismiss rotation hint smoothly after 5s or if physically turned landscape
  useEffect(() => {
    if (fsLayout.rotated && !hintDismissed) {
      hintTimerRef.current = window.setTimeout(() => {
        setHintDismissed(true)
      }, 5000)
      return () => window.clearTimeout(hintTimerRef.current)
    }
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current)
      hintTimerRef.current = null
    }
    return undefined
  }, [fsLayout.rotated, hintDismissed])

  const cleanupHistoryOnFsExit = useCallback(() => {
    if (!pushedHistoryRef.current) return
    pushedHistoryRef.current = false
    try {
      if (window.history.state?.avsFullscreen) {
        ignoringPopRef.current = true
        window.history.back()
        window.setTimeout(() => {
          ignoringPopRef.current = false
        }, 120)
      }
    } catch {
      ignoringPopRef.current = false
    }
  }, [])

  const exitFullscreen = useCallback(async () => {
    const mode = fsModeRef.current
    try {
      window.screen?.orientation?.unlock?.()
    } catch {
      // Ignore unlock error
    }

    if (mode === 'native' || getFullscreenElement()) {
      try {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen
        if (typeof exitFn === 'function' && getFullscreenElement()) {
          const maybePromise = exitFn.call(document)
          if (maybePromise && typeof maybePromise.then === 'function') {
            await maybePromise.catch(() => {})
          }
        }
      } catch {
        // Ignore native exit failure
      }
    }

    cleanupHistoryOnFsExit()
    setFsMode(null)
    setControlsVisible(true)
  }, [cleanupHistoryOnFsExit])

  const enterFullscreen = useCallback(async () => {
    const el = fsShellRef.current
    if (!el) return

    setHintDismissed(false)
    setControlsVisible(true)

    const req = el.requestFullscreen || el.webkitRequestFullscreen
    if (typeof req === 'function') {
      try {
        const maybePromise = req.call(el)
        if (maybePromise && typeof maybePromise.then === 'function') {
          await maybePromise
        } else {
          // WebKit webkitRequestFullscreen can return void and populate fullscreenElement on the next tick
          await new Promise((resolveFs) => {
            let done = false
            const finish = () => {
              if (done) return
              done = true
              document.removeEventListener('fullscreenchange', finish)
              document.removeEventListener('webkitfullscreenchange', finish)
              resolveFs()
            }
            document.addEventListener('fullscreenchange', finish)
            document.addEventListener('webkitfullscreenchange', finish)
            window.setTimeout(finish, 120)
          })
        }

        if (getFullscreenElement() === el) {
          setFsMode('native')
          if (!isPortraitFrame && isCoarseTouchDevice()) {
            try {
              await window.screen?.orientation?.lock?.('landscape')
            } catch {
              // Orientation lock unsupported (e.g., iPadOS or desktop) — continue smoothly
            }
          }
          return
        }
      } catch {
        // Rejected or unsupported on current browser — fall back to Mode B cleanly
      }
    }

    // Mode B: "fill the screen" fixed overlay (iPhone Safari/Chrome & in-app browsers)
    try {
      window.history.pushState({ avsFullscreen: true }, '')
      pushedHistoryRef.current = true
    } catch {
      pushedHistoryRef.current = false
    }
    setFsMode('fill')
  }, [isPortraitFrame])

  const toggleFullscreen = useCallback(() => {
    if (fsModeRef.current) {
      exitFullscreen()
    } else {
      enterFullscreen()
    }
  }, [enterFullscreen, exitFullscreen])

  // Sync Mode A fullscreenchange / Back / system gesture exits & Mode B popstate Back exits
  useEffect(() => {
    const onNativeFsChange = () => {
      const currentFs = getFullscreenElement()
      if (!currentFs && fsModeRef.current === 'native') {
        try {
          window.screen?.orientation?.unlock?.()
        } catch {
          // Ignore
        }
        setFsMode(null)
        setControlsVisible(true)
      }
    }

    const onPopState = () => {
      if (ignoringPopRef.current) {
        ignoringPopRef.current = false
        return
      }
      if (fsModeRef.current === 'fill') {
        pushedHistoryRef.current = false
        try {
          window.screen?.orientation?.unlock?.()
        } catch {
          // Ignore
        }
        setFsMode(null)
        setControlsVisible(true)
      }
    }

    document.addEventListener('fullscreenchange', onNativeFsChange)
    document.addEventListener('webkitfullscreenchange', onNativeFsChange)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('fullscreenchange', onNativeFsChange)
      document.removeEventListener('webkitfullscreenchange', onNativeFsChange)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  // Ensure fullscreen & orientation cleanly tear down if StagePlayer unmounts (e.g., switching video or closing lightbox)
  useEffect(() => {
    return () => {
      try {
        window.screen?.orientation?.unlock?.()
      } catch {
        // Ignore
      }
      if (getFullscreenElement()) {
        try {
          const exitFn = document.exitFullscreen || document.webkitExitFullscreen
          exitFn?.call(document)?.catch?.(() => {})
        } catch {
          // Ignore
        }
      }
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false
        try {
          if (window.history.state?.avsFullscreen) {
            window.history.back()
          }
        } catch {
          // Ignore
        }
      }
    }
  }, [])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    let cancelled = false
    let localPlayer = null
    let resizeObserver = null
    pendingPlayRef.current = true
    userMutedRef.current = false
    cuedRetryCountRef.current = 0
    autoplayBlockedRetryUsedRef.current = false
    autoplayBlockedRef.current = false
    reloadFallbackUsedRef.current = false
    postReloadPauseRef.current = false
    postReloadMuteRef.current = null
    setIsMuted(false)

    const scheduleLoadTimeout = () => {
      if (loadTimeoutRef.current) window.clearTimeout(loadTimeoutRef.current)
      loadTimeoutRef.current = window.setTimeout(() => {
        if (cancelled) return
        setIsLoading(false)
        setIsQualitySwitching(false)
        setIsPlaying(false)
        setHasTimedOut(true)
      }, LOAD_TIMEOUT_MS)
    }

    const syncPlayerSize = (targetPlayer) => {
      const rect = container.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        // When rotated 90deg in Mode B, bounding rect swaps width/height so read clientWidth/clientHeight
        const w = Math.round(container.clientWidth || rect.width)
        const h = Math.round(container.clientHeight || rect.height)
        if (w > 0 && h > 0) {
          try {
            targetPlayer?.setSize?.(w, h)
          } catch {
            // Ignore resize errors
          }
          const iframe = targetPlayer?.getIframe?.()
          if (iframe) {
            iframe.width = String(w)
            iframe.height = String(h)
          }
        }
      }
    }

    const configureIframe = (targetPlayer) => {
      const iframe = targetPlayer?.getIframe?.()
      if (iframe) {
        iframe.setAttribute('title', 'Embedded brand showcase video')
        iframe.setAttribute(
          'allow',
          'autoplay; encrypted-media; picture-in-picture',
        )
        iframe.setAttribute('tabindex', '-1')
        iframe.setAttribute('playsinline', '')
        iframe.style.pointerEvents = 'none'
        iframe.classList.add('lightbox-iframe')
      }
      syncPlayerSize(targetPlayer)
    }

    const createPlayer = (YT) => {
      if (cancelled) return

      const host = document.createElement('div')
      container.replaceChildren(host)

      const initW = Math.max(300, Math.round(container.clientWidth || 640))
      const initH = Math.max(300, Math.round(container.clientHeight || 480))
      const initialSuggested =
        desiredQualityRef.current && desiredQualityRef.current !== 'auto'
          ? desiredQualityRef.current
          : getSensibleDefaultQuality(Boolean(fsModeRef.current))

      const playerVars = {
        autoplay: 1,
        cc_load_policy: 0,
        controls: 0,
        modestbranding: 1,
        rel: 0,
        iv_load_policy: 3,
        disablekb: 1,
        fs: 0,
        playsinline: 1,
        enablejsapi: 1,
        vq: initialSuggested,
      }
      if (typeof window !== 'undefined' && window.location?.origin) {
        playerVars.origin = window.location.origin
      }

      scheduleLoadTimeout()

      localPlayer = new YT.Player(host, {
        host: 'https://www.youtube-nocookie.com',
        width: initW,
        height: initH,
        videoId: video.id,
        playerVars,
        events: {
          onReady: (event) => {
            if (cancelled) return
            configureIframe(event.target)
            unloadCaptionsModules(event.target)
            const d = Number(event.target.getDuration?.() || 0)
            if (Number.isFinite(d) && d > 0) setDuration(d)

            if (!userMutedRef.current) {
              try {
                event.target.unMute?.()
                event.target.setVolume?.(100)
                setIsMuted(false)
              } catch {
                // Ignore unmute error
              }
            }

            try {
              event.target.setPlaybackQuality?.(initialSuggested)
            } catch {
              // Ignore
            }

            if (pendingPlayRef.current) {
              try {
                if (!userMutedRef.current) {
                  event.target.unMute?.()
                  event.target.setVolume?.(100)
                }
                event.target.playVideo?.()
              } catch {
                // Handled by autoplay/cued recovery
              }
            }
          },
          onApiChange: (event) => {
            if (cancelled) return
            unloadCaptionsModules(event.target)
          },
          onAutoplayBlocked: (event) => {
            if (cancelled) return
            if (!autoplayBlockedRetryUsedRef.current) {
              autoplayBlockedRetryUsedRef.current = true
              try {
                if (!userMutedRef.current) {
                  event.target.unMute?.()
                  event.target.setVolume?.(100)
                  setIsMuted(false)
                }
                unloadCaptionsModules(event.target)
                event.target.playVideo?.()
                return
              } catch {
                // Fall through to clean unmuted paused state
              }
            }
            autoplayBlockedRef.current = true
            pendingPlayRef.current = false
            if (loadTimeoutRef.current) {
              window.clearTimeout(loadTimeoutRef.current)
              loadTimeoutRef.current = null
            }
            setIsLoading(false)
            setIsPlaying(false)
          },
          onPlaybackQualityChange: (event) => {
            if (cancelled) return
            if (event?.data && event.data !== 'unknown') {
              setActualQuality(event.data)
            }
            syncAvailableAndCurrentQuality(event.target)
          },
          onStateChange: (event) => {
            if (cancelled) return
            const state = event.data

            if (state === 1) {
              cuedRetryCountRef.current = 0
              autoplayBlockedRef.current = false
              unloadCaptionsModules(event.target)

              if (loadTimeoutRef.current) {
                window.clearTimeout(loadTimeoutRef.current)
                loadTimeoutRef.current = null
              }

              if (postReloadMuteRef.current) {
                const { keepMuted, keepVol } = postReloadMuteRef.current
                postReloadMuteRef.current = null
                try {
                  if (keepMuted && userMutedRef.current) {
                    event.target.mute?.()
                    setIsMuted(true)
                  } else {
                    userMutedRef.current = false
                    event.target.unMute?.()
                    event.target.setVolume?.(
                      Number.isFinite(keepVol) && keepVol > 0 ? keepVol : 100,
                    )
                    setIsMuted(false)
                  }
                } catch {
                  // Ignore
                }
              }

              if (!userMutedRef.current) {
                try {
                  if (event.target.isMuted?.()) {
                    event.target.unMute?.()
                    event.target.setVolume?.(100)
                  }
                  setIsMuted(false)
                } catch {
                  // Ignore unmute sync error
                }
              }

              if (postReloadPauseRef.current) {
                postReloadPauseRef.current = false
                try {
                  event.target.pauseVideo?.()
                  setIsPlaying(false)
                  setIsLoading(false)
                  setIsQualitySwitching(false)
                } catch {
                  // Ignore
                }
                return
              }

              setHasTimedOut(false)
              setHasError(false)
              setIsLoading(false)
              setIsPlaying(true)
              syncAvailableAndCurrentQuality(event.target)

              const d = Number(event.target.getDuration?.() || 0)
              if (Number.isFinite(d) && d > 0) setDuration(d)

              const desired = desiredQualityRef.current
              if (desired && desired !== 'auto') {
                const currQ = event.target.getPlaybackQuality?.()
                const levels = event.target.getAvailableQualityLevels?.() || []
                if (
                  currQ !== desired &&
                  !reloadFallbackUsedRef.current &&
                  (levels.length === 0 || levels.includes(desired))
                ) {
                  applyQualityWithReliableFallback(event.target, desired, true)
                }
              }

              if (revealDelayRef.current) {
                window.clearTimeout(revealDelayRef.current)
              }
              revealDelayRef.current = window.setTimeout(() => {
                if (!cancelled) {
                  setHasStarted(true)
                  setIsQualitySwitching(false)
                  syncAvailableAndCurrentQuality(event.target)
                }
              }, 220)
            } else if (state === 2) {
              if (loadTimeoutRef.current) {
                window.clearTimeout(loadTimeoutRef.current)
                loadTimeoutRef.current = null
              }
              setIsLoading(false)
              setIsPlaying(false)
              setIsQualitySwitching(false)
            } else if (state === 3) {
              setIsLoading(true)
              scheduleLoadTimeout()
            } else if (state === 0) {
              try {
                event.target.seekTo?.(0, true)
                event.target.playVideo?.()
                setCurrentTime(0)
                setIsPlaying(true)
              } catch {
                setIsPlaying(false)
              }
            } else if (state === 5) {
              unloadCaptionsModules(event.target)
              if (pendingPlayRef.current && !autoplayBlockedRef.current) {
                if (cuedRetryCountRef.current < 1) {
                  cuedRetryCountRef.current += 1
                  try {
                    if (!userMutedRef.current) {
                      event.target.unMute?.()
                      event.target.setVolume?.(100)
                      setIsMuted(false)
                    }
                    event.target.playVideo?.()
                  } catch {
                    setIsLoading(false)
                  }
                } else {
                  pendingPlayRef.current = false
                  setIsLoading(false)
                }
              } else {
                setIsLoading(false)
              }
            }
          },
          onError: () => {
            if (!cancelled) {
              clearTimers()
              setIsLoading(false)
              setIsQualitySwitching(false)
              setHasError(true)
              setIsPlaying(false)
            }
          },
        },
      })

      configureIframe(localPlayer)
      playerRef.current = localPlayer

      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(() => {
          syncPlayerSize(playerRef.current)
        })
        resizeObserver.observe(container)
      }
    }

    const readyYT = getReadyYouTubeAPI()
    if (readyYT) {
      createPlayer(readyYT)
    } else {
      scheduleLoadTimeout()
      loadYouTubeIframeAPI()
        .then((YT) => {
          createPlayer(YT)
        })
        .catch(() => {
          if (!cancelled) {
            clearTimers()
            setIsLoading(false)
            setHasError(true)
            setIsPlaying(false)
          }
        })
    }

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      clearTimers()
      destroyPlayerInstance(localPlayer || playerRef.current)
      playerRef.current = null
      container.replaceChildren()
    }
  }, [
    attemptKey,
    applyQualityWithReliableFallback,
    clearTimers,
    syncAvailableAndCurrentQuality,
    video.id,
  ])

  // Poll progress cleanly at 120ms to sync time, buffered bar, mute, quality & loop point
  useEffect(() => {
    if (hasError || hasTimedOut) return undefined

    const interval = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      try {
        const d = Number(player.getDuration?.() || 0)
        if (Number.isFinite(d) && d > 0) setDuration(d)

        const state = player.getPlayerState?.()
        const t = Number(player.getCurrentTime?.() || 0)
        if (
          !isDraggingRef.current &&
          d > 1.5 &&
          t >= d - 0.35 &&
          state === 1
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
          const mutedNow = Boolean(player.isMuted())
          if (mutedNow && !userMutedRef.current && state === 1) {
            player.unMute?.()
            player.setVolume?.(100)
            setIsMuted(false)
          } else {
            setIsMuted(mutedNow)
          }
        }

        const q = player.getPlaybackQuality?.()
        if (typeof q === 'string' && q && q !== 'unknown') {
          setActualQuality((prev) => (prev !== q ? q : prev))
        }
      } catch {
        // Player initializing
      }
    }, 120)

    return () => window.clearInterval(interval)
  }, [hasError, hasTimedOut])

  // Close quality menu on outside click/tap
  useEffect(() => {
    if (!qualityMenuOpen) return undefined
    const handleOutsidePointerDown = (event) => {
      if (
        qualityWrapRef.current &&
        !qualityWrapRef.current.contains(event.target)
      ) {
        setQualityMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [qualityMenuOpen])

  const handleRetry = useCallback(() => {
    clearTimers()
    destroyPlayerInstance(playerRef.current)
    playerRef.current = null
    setHasError(false)
    setHasTimedOut(false)
    setHasStarted(false)
    setIsQualitySwitching(false)
    setIsPlaying(false)
    setIsLoading(true)
    setCurrentTime(0)
    setAttemptKey((prev) => prev + 1)
  }, [clearTimers])

  // Read player.getPlayerState() directly so play/pause never drifts out of sync
  const togglePlay = useCallback(() => {
    if (hasError || hasTimedOut) {
      handleRetry()
      return
    }
    const player = playerRef.current
    if (!player) {
      pendingPlayRef.current = !pendingPlayRef.current
      return
    }
    try {
      const state = player.getPlayerState?.()
      if (state === 1 || state === 3) {
        pendingPlayRef.current = false
        player.pauseVideo?.()
        setIsPlaying(false)
        setIsLoading(false)
      } else {
        pendingPlayRef.current = true
        autoplayBlockedRef.current = false
        cuedRetryCountRef.current = 0
        if (!userMutedRef.current) {
          player.unMute?.()
          player.setVolume?.(100)
          setIsMuted(false)
        }
        unloadCaptionsModules(player)
        player.playVideo?.()
        if (state === -1 || state === 5) {
          setIsLoading(true)
        }
      }
      revealControlsAndResetTimer()
    } catch {
      // Ignore while initializing
    }
  }, [handleRetry, hasError, hasTimedOut, revealControlsAndResetTimer])

  const toggleMute = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    try {
      if (player.isMuted?.()) {
        userMutedRef.current = false
        player.unMute?.()
        player.setVolume?.(100)
        setIsMuted(false)
      } else {
        userMutedRef.current = true
        player.mute?.()
        setIsMuted(true)
      }
      revealControlsAndResetTimer()
    } catch {
      // Ignore while initializing
    }
  }, [revealControlsAndResetTimer])

  const handleChooseQuality = useCallback(
    (chosen) => {
      onSelectQuality(chosen)
      desiredQualityRef.current = chosen
      setQualityMenuOpen(false)
      revealControlsAndResetTimer()

      const player = playerRef.current
      if (!player) return

      if (chosen === 'auto') {
        if (qualityVerifyTimerRef.current) {
          window.clearTimeout(qualityVerifyTimerRef.current)
          qualityVerifyTimerRef.current = null
        }
        setQualityNote('')
        reloadFallbackUsedRef.current = false
        try {
          player.setPlaybackQuality?.('default')
        } catch {
          // Ignore
        }
        return
      }

      reloadFallbackUsedRef.current = false
      applyQualityWithReliableFallback(player, chosen, true)
    },
    [applyQualityWithReliableFallback, onSelectQuality, revealControlsAndResetTimer],
  )

  const closeQualityMenu = useCallback(() => {
    setQualityMenuOpen(false)
  }, [])

  const stopAndDestroy = useCallback(() => {
    clearTimers()
    destroyPlayerInstance(playerRef.current)
    playerRef.current = null
  }, [clearTimers])

  useEffect(() => {
    registerShortcuts?.({
      togglePlay,
      toggleMute,
      toggleFullscreen,
      exitFullscreen,
      isFullscreen,
      stopAndDestroy,
      isQualityMenuOpen: qualityMenuOpen,
      closeQualityMenu,
    })
    return () => registerShortcuts?.(null)
  }, [
    closeQualityMenu,
    exitFullscreen,
    isFullscreen,
    qualityMenuOpen,
    registerShortcuts,
    stopAndDestroy,
    toggleFullscreen,
    toggleMute,
    togglePlay,
  ])

  const getRatioFromPointer = (clientX, clientY) => {
    const track = progressTrackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    if (fsModeRef.current && fsLayout.rotated) {
      if (rect.height <= 0) return 0
      return Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    }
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

  const handleProgressPointerDown = (event) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    isDraggingRef.current = true
    setIsDragging(true)
    const ratio = getRatioFromPointer(event.clientX, event.clientY)
    const total = Number(playerRef.current?.getDuration?.() || duration || 0)
    if (total > 0) setCurrentTime(ratio * total)
    commitSeekRatio(ratio)
  }

  const handleProgressPointerMove = (event) => {
    if (!isDraggingRef.current) return
    const ratio = getRatioFromPointer(event.clientX, event.clientY)
    const total = Number(playerRef.current?.getDuration?.() || duration || 0)
    if (total > 0) setCurrentTime(ratio * total)
  }

  const handleProgressPointerUp = (event) => {
    if (!isDraggingRef.current) return
    event.stopPropagation()
    isDraggingRef.current = false
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    }
    const ratio = getRatioFromPointer(event.clientX, event.clientY)
    commitSeekRatio(ratio)
    scheduleHudAutoHide()
  }

  const handleStagePointerDown = (event) => {
    if (event.button > 0) return
    stageTapRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    }
  }

  const handleStagePointerUp = (event) => {
    const start = stageTapRef.current
    stageTapRef.current = null
    if (!start || start.pointerId !== event.pointerId) return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.hypot(dx, dy) >= 10) return

    const now = performance.now()
    if (now - lastStageTapAtRef.current < 160) return
    lastStageTapAtRef.current = now

    if (qualityMenuOpen) {
      setQualityMenuOpen(false)
      revealControlsAndResetTimer()
      return
    }

    // In fullscreen, first tap while controls are hidden ONLY reveals HUD
    if (fsModeRef.current && !controlsVisible) {
      setControlsVisible(true)
      scheduleHudAutoHide()
      return
    }

    togglePlay()
  }

  const handleShellPointerMove = (event) => {
    if (!fsModeRef.current || event.pointerType !== 'mouse') return
    const prev = lastMousePosRef.current
    if (
      Math.abs(event.clientX - prev.x) < 2 &&
      Math.abs(event.clientY - prev.y) < 2
    ) {
      return
    }
    lastMousePosRef.current = { x: event.clientX, y: event.clientY }
    revealControlsAndResetTimer()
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
      revealControlsAndResetTimer()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      const target = Math.max(0, currentTime - 5)
      player?.seekTo?.(target, true)
      setCurrentTime(target)
      revealControlsAndResetTimer()
    }
  }

  const playedPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
  const bufferedPercent = Math.min(100, Math.max(playedPercent, bufferedRatio * 100))

  const qualityOptions = useMemo(
    () => buildQualityOptions(availableLevels),
    [availableLevels],
  )
  const displayQualityId =
    selectedQuality !== 'auto' && qualityNote && actualQuality
      ? actualQuality
      : selectedQuality
  const activeQualityLabel =
    displayQualityId === 'auto'
      ? actualQuality && QUALITY_LABELS[actualQuality]
        ? `Auto · ${QUALITY_LABELS[actualQuality]}`
        : 'Auto'
      : QUALITY_LABELS[displayQualityId] || 'Auto'
  const actualBadgeText =
    actualQuality && QUALITY_LABELS[actualQuality]
      ? QUALITY_LABELS[actualQuality]
      : null

  const isPausedView = hasStarted && !isPlaying && !isLoading && !isQualitySwitching
  const showPosterCover = !hasStarted || isPausedView || isQualitySwitching
  const showRetryOverlay = hasError || hasTimedOut

  const hudHidden =
    isFullscreen &&
    isPlaying &&
    hasStarted &&
    !isLoading &&
    !isQualitySwitching &&
    !qualityMenuOpen &&
    !isDragging &&
    !hasError &&
    !hasTimedOut &&
    !controlsVisible

  const activeFsLayout = isFullscreen
    ? fsLayout
    : { boxW: 0, boxH: 0, rotated: false, cropMargin: 64 }

  const frameDynamicStyle = isFullscreen && activeFsLayout.boxW > 0
    ? {
        width: `${activeFsLayout.boxW}px`,
        height: `${activeFsLayout.boxH}px`,
        '--yt-crop-t': `${activeFsLayout.cropMargin}px`,
      }
    : undefined

  return (
    <div
      ref={fsShellRef}
      className={[
        'lightbox-fs-shell',
        isFullscreen ? 'is-fullscreen' : '',
        fsMode === 'native' ? 'is-fullscreen-native' : '',
        fsMode === 'fill' ? 'is-fullscreen-fill' : '',
        hudHidden ? 'is-hud-hidden' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onPointerMove={handleShellPointerMove}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div ref={fsAreaRef} className="lightbox-fs-viewport">
        <div
          className={`lightbox-fs-rotator ${
            activeFsLayout.rotated ? 'is-rotated-landscape' : ''
          }`}
          style={
            activeFsLayout.rotated && activeFsLayout.boxW > 0
              ? { width: `${activeFsLayout.boxW}px`, height: `${activeFsLayout.boxH}px` }
              : undefined
          }
        >
          {isFullscreen && (
            <button
              type="button"
              className="lightbox-fs-exit"
              onClick={exitFullscreen}
              aria-label="Exit full screen"
              title="Exit full screen (Esc)"
              tabIndex={hudHidden ? -1 : 0}
            >
              <IconFullscreen active={true} />
              <IconClose />
            </button>
          )}

          {isFullscreen && activeFsLayout.rotated && !hintDismissed && (
            <div className="lightbox-rotate-hint" role="status">
              <span>Rotate your phone for the best view</span>
              <button
                type="button"
                className="lightbox-rotate-dismiss"
                onClick={() => setHintDismissed(true)}
                aria-label="Dismiss rotation tip"
              >
                <IconClose />
              </button>
            </div>
          )}

          <div
            className={`lightbox-frame ${isFullscreen ? 'is-fullscreen-frame' : ''}`}
            style={frameDynamicStyle}
          >
            {showRetryOverlay ? (
              <div className="lightbox-error" role="status">
                <img
                  className="lightbox-poster-img lightbox-error-bg"
                  src={posterUrl}
                  alt=""
                  onError={advancePoster}
                  onLoad={(e) => {
                    if (e.currentTarget.naturalWidth <= 120) advancePoster()
                  }}
                />
                <div className="lightbox-error-scrim" aria-hidden="true" />
                <div className="lightbox-error-content">
                  <p className="lightbox-error-text">
                    {hasTimedOut
                      ? 'Video is taking a moment. Tap to retry'
                      : 'Unable to load this film right now'}
                  </p>
                  <div className="lightbox-error-actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={handleRetry}
                    >
                      Tap to retry
                    </button>
                    {!isFullscreen && hasMultiple && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={onNext}
                      >
                        Next video
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="lightbox-stage">
                <div className="lightbox-stage-clip">
                  <div ref={mountRef} className="lightbox-player-mount" />

                  {/* Opaque poster hides init transition, quality reload, and paused YouTube chrome */}
                  {showPosterCover && (
                    <div
                      className={`lightbox-poster ${isPausedView ? 'is-paused' : ''}`}
                      aria-hidden="true"
                    >
                      <img
                        className="lightbox-poster-img"
                        src={posterUrl}
                        alt=""
                        onError={advancePoster}
                        onLoad={(e) => {
                          if (e.currentTarget.naturalWidth <= 120) advancePoster()
                        }}
                      />
                      {isPausedView && <div className="lightbox-pause-scrim" />}
                    </div>
                  )}

                  {/* Stage tap catcher handles quick play/pause (or HUD reveal when hidden in fullscreen) */}
                  <div
                    className={`lightbox-tap-overlay ${
                      hudHidden ? 'is-hud-hidden' : ''
                    }`}
                    onPointerDown={handleStagePointerDown}
                    onPointerUp={handleStagePointerUp}
                    onPointerCancel={() => {
                      stageTapRef.current = null
                    }}
                    onContextMenu={(event) => event.preventDefault()}
                  />

                  {(isLoading || isQualitySwitching) && (
                    <div
                      className="lightbox-loading"
                      role="status"
                      aria-label="Loading video"
                    >
                      <span className="lightbox-spinner" aria-hidden="true" />
                    </div>
                  )}
                </div>

                {/* Minimal monochrome studio controls docked cleanly inside the fullscreen container */}
                <div
                  className={`lightbox-controls ${hudHidden ? 'is-hidden' : ''}`}
                  onPointerDownCapture={revealControlsAndResetTimer}
                  onContextMenu={(event) => event.preventDefault()}
                >
                  <button
                    type="button"
                    className="lightbox-ctrl-play"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    title={isPlaying ? 'Pause' : 'Play'}
                    tabIndex={hudHidden ? -1 : 0}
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
                    tabIndex={hudHidden ? -1 : 0}
                    aria-label="Seek video"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration)}
                    aria-valuenow={Math.round(currentTime)}
                    onPointerDown={handleProgressPointerDown}
                    onPointerMove={handleProgressPointerMove}
                    onPointerUp={handleProgressPointerUp}
                    onPointerCancel={handleProgressPointerUp}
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

                  <div ref={qualityWrapRef} className="lightbox-quality-wrap">
                    {qualityMenuOpen && (
                      <div
                        className="lightbox-quality-menu"
                        role="menu"
                        aria-label="Video quality"
                      >
                        <div className="lightbox-quality-header">
                          <span>Quality</span>
                          {actualBadgeText && (
                            <span className="lightbox-quality-actual">
                              Stream: {actualBadgeText}
                            </span>
                          )}
                        </div>
                        {qualityNote && (
                          <div className="lightbox-quality-note" role="status">
                            {qualityNote}
                          </div>
                        )}
                        <div className="lightbox-quality-list">
                          {qualityOptions.map((opt) => {
                            const isActive = displayQualityId === opt.id
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={isActive}
                                className={`lightbox-quality-option ${
                                  isActive ? 'is-active' : ''
                                }`}
                                onClick={() => handleChooseQuality(opt.id)}
                              >
                                <span className="lightbox-quality-tick" aria-hidden="true">
                                  {isActive ? <IconCheck /> : null}
                                </span>
                                <span className="lightbox-quality-label">
                                  {opt.label}
                                </span>
                                {opt.id === 'auto' && actualBadgeText && (
                                  <span className="lightbox-quality-sub">
                                    {actualBadgeText}
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      className={`lightbox-ctrl-btn lightbox-ctrl-quality ${
                        qualityMenuOpen ? 'is-open' : ''
                      }`}
                      onClick={() => {
                        setQualityMenuOpen((prev) => !prev)
                        revealControlsAndResetTimer()
                      }}
                      aria-label={`Video quality (${activeQualityLabel})`}
                      aria-expanded={qualityMenuOpen}
                      aria-haspopup="menu"
                      title={`Quality: ${activeQualityLabel}`}
                      tabIndex={hudHidden ? -1 : 0}
                    >
                      <IconSettings />
                      {displayQualityId !== 'auto' && (
                        <span className="lightbox-quality-dot" aria-hidden="true">
                          {(QUALITY_LABELS[displayQualityId] || '').replace('p', '')}
                        </span>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="lightbox-ctrl-btn"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    tabIndex={hudHidden ? -1 : 0}
                  >
                    <IconVolume muted={isMuted} />
                  </button>

                  <button
                    type="button"
                    className="lightbox-ctrl-btn lightbox-ctrl-fs"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                    title={isFullscreen ? 'Exit full screen (F)' : 'Enter full screen (F)'}
                    tabIndex={hudHidden ? -1 : 0}
                  >
                    <IconFullscreen active={isFullscreen} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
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
  const [selectedQuality, setSelectedQuality] = useState(readSessionQuality)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const isDesktop = useIsDesktop()

  const handleSelectQuality = useCallback((nextQuality) => {
    setSelectedQuality(nextQuality)
    writeSessionQuality(nextQuality)
  }, [])

  useEffect(() => {
    returnFocusRef.current = returnFocusTo
  }, [returnFocusTo])

  const total = playlist.length
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0
  const currentVideo = playlist[safeIndex]

  const requestClose = useCallback(() => {
    if (isClosing) return
    shortcutsRef.current?.exitFullscreen?.()
    shortcutsRef.current?.stopAndDestroy?.()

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
    }, 280)
  }, [isClosing, onClose])

  useEffect(() => {
    return () => window.clearTimeout(closeTimerRef.current)
  }, [])

  const goPrev = useCallback(() => {
    if (total <= 1) return
    shortcutsRef.current?.exitFullscreen?.()
    onChangeIndex((safeIndex - 1 + total) % total)
  }, [onChangeIndex, safeIndex, total])

  const goNext = useCallback(() => {
    if (total <= 1) return
    shortcutsRef.current?.exitFullscreen?.()
    onChangeIndex((safeIndex + 1) % total)
  }, [onChangeIndex, safeIndex, total])

  const handleRegisterShortcuts = useCallback((api) => {
    shortcutsRef.current = api
  }, [])

  useEffect(() => {
    const unlockScroll = lockPageScroll()
    dialogRef.current?.focus({ preventScroll: true })

    return () => {
      unlockScroll()
      if (
        returnFocusRef.current &&
        typeof returnFocusRef.current.focus === 'function'
      ) {
        returnFocusRef.current.focus({ preventScroll: true })
      }
    }
  }, [])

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
        if (shortcutsRef.current?.isQualityMenuOpen) {
          shortcutsRef.current.closeQualityMenu?.()
        } else if (shortcutsRef.current?.isFullscreen) {
          shortcutsRef.current.exitFullscreen?.()
        } else {
          requestClose()
        }
      } else if (event.key === 'ArrowLeft') {
        if (shortcutsRef.current?.isFullscreen) return
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        if (shortcutsRef.current?.isFullscreen) return
        event.preventDefault()
        goNext()
      } else if (event.key === ' ') {
        const tag = event.target?.tagName
        if (tag === 'BUTTON' || tag === 'A') return
        event.preventDefault()
        shortcutsRef.current?.togglePlay?.()
      } else if (event.key.toLowerCase() === 'm') {
        if (event.metaKey || event.ctrlKey || event.altKey) return
        event.preventDefault()
        shortcutsRef.current?.toggleMute?.()
      } else if (event.key.toLowerCase() === 'f') {
        if (event.metaKey || event.ctrlKey || event.altKey) return
        const tag = event.target?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA') return
        event.preventDefault()
        shortcutsRef.current?.toggleFullscreen?.()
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
    if (shortcutsRef.current?.isFullscreen) return
    if (event.target === event.currentTarget) {
      requestClose()
    }
  }

  const handleTouchStart = (event) => {
    if (shortcutsRef.current?.isFullscreen) {
      touchStartRef.current = null
      return
    }
    if (
      event.target.closest(
        '.lightbox-controls, .lightbox-quality-menu, .lightbox-error, button',
      )
    ) {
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
    if (!start || shortcutsRef.current?.isFullscreen) return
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
      className={`lightbox ${isClosing ? 'is-closing' : ''} ${
        isFullscreen ? 'is-fullscreen' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`${tierName} video showcase`}
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`lightbox-stage-col ${
          isPortraitFrame
            ? 'lightbox-stage-col--portrait'
            : 'lightbox-stage-col--landscape'
        }`}
      >
        {!isFullscreen && (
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
        )}

        <div className="lightbox-player-wrap">
          {isDesktop && !isFullscreen && (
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
            isPortraitFrame={isPortraitFrame}
            hasMultiple={total > 1}
            onNext={goNext}
            selectedQuality={selectedQuality}
            onSelectQuality={handleSelectQuality}
            onFullscreenChange={setIsFullscreen}
            registerShortcuts={handleRegisterShortcuts}
          />
        </div>
      </div>
    </div>
  )
}
