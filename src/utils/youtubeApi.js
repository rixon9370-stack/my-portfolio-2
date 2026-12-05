let apiPromise = null

export function getReadyYouTubeAPI() {
  if (typeof window === 'undefined') return null
  return window.YT?.Player ? window.YT : null
}

/**
 * Lazily loads https://www.youtube.com/iframe_api once, with single-flight deduplication.
 * Resolves with window.YT once YT.Player is ready.
 */
export function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'))
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT)
  }

  if (apiPromise) {
    return apiPromise
  }

  apiPromise = new Promise((resolve, reject) => {
    let settled = false
    const previousReady = window.onYouTubeIframeAPIReady

    const timeoutId = window.setTimeout(() => {
      if (settled) return
      settled = true
      apiPromise = null
      reject(new Error('Timed out loading YouTube IFrame API'))
    }, 10000)

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        previousReady()
      }
      if (settled) return
      settled = true
      window.clearTimeout(timeoutId)
      if (window.YT?.Player) {
        resolve(window.YT)
      } else {
        apiPromise = null
        reject(new Error('YouTube IFrame API failed to initialize'))
      }
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    )

    if (!existingScript) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.onerror = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timeoutId)
        script.remove()
        apiPromise = null
        reject(new Error('Failed to load YouTube IFrame API'))
      }
      document.head.appendChild(script)
    }
  })

  return apiPromise
}

/**
 * Preloads the YouTube IFrame API during browser idle so the first video tap
 * can construct YT.Player synchronously without losing mobile user activation.
 */
export function preloadYouTubeIframeAPI() {
  if (typeof window === 'undefined' || window.YT?.Player || apiPromise) {
    return
  }

  const warm = () => {
    loadYouTubeIframeAPI().catch(() => {})
  }

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(warm, { timeout: 2500 })
  } else {
    window.setTimeout(warm, 900)
  }
}
