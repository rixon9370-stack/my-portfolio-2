/**
 * Portfolio video catalog organized by production tier.
 * Orientation comes strictly from this file (no auto-detection).
 *
 * Each video item has:
 * - id: 11-character YouTube video ID
 * - tier: 'cinematic' | 'premium' | 'standard' | 'normal'
 * - orientation: 'landscape' | 'portrait'
 * - crop: boolean (true crops a 9:16 vertical center on page card thumbnails)
 * - zoom?: number (optional scale factor to cover baked-in black bars on card thumbnails)
 * - playerScale?: number (optional iframe scale factor in lightbox to eliminate pillar/letterbox bars)
 */

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/

/**
 * Normalizes a bare YouTube video ID or URL (watch, youtu.be, shorts, embed, live)
 * into its 11-character video ID, ignoring query parameters and surrounding spaces.
 */
export function normalizeVideoId(input) {
  if (typeof input !== 'string') return ''
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (YOUTUBE_ID_RE.test(trimmed)) return trimmed

  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  try {
    const url = new URL(withProto)
    const host = url.hostname
      .toLowerCase()
      .replace(/^www\./, '')
      .replace(/^m\./, '')

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] || ''
      return YOUTUBE_ID_RE.test(seg) ? seg : ''
    }

    if (
      host === 'youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'music.youtube.com'
    ) {
      const v = url.searchParams.get('v')
      if (v && YOUTUBE_ID_RE.test(v)) return v

      const parts = url.pathname.split('/').filter(Boolean)
      if (
        parts.length >= 2 &&
        ['shorts', 'embed', 'live', 'v'].includes(parts[0])
      ) {
        const candidate = parts[1]
        return YOUTUBE_ID_RE.test(candidate) ? candidate : ''
      }
    }
  } catch {
    // Fall back to regex extraction below
  }

  const match = trimmed.match(
    /(?:[?&]v=|youtu\.be\/|\/(?:shorts|embed|live|v)\/)([A-Za-z0-9_-]{11})/,
  )
  return match ? match[1] : ''
}

function buildUniqueVideos(items) {
  const seen = new Set()
  const result = []

  for (const item of items) {
    const id = normalizeVideoId(item.id)
    if (!id) {
      if (import.meta.env?.DEV) {
        console.warn(`[videos] Skipped invalid video ID: ${String(item.id)}`)
      }
      continue
    }
    if (seen.has(id)) {
      if (import.meta.env?.DEV) {
        console.warn(
          `[videos] Dropped duplicate video ID "${id}" (tier: ${item.tier})`,
        )
      }
      continue
    }
    seen.add(id)
    result.push({ ...item, id })
  }

  return result
}

const RAW_VIDEOS = [
  // CINEMATIC (6 landscape)
  { id: 'acCwk5Bo_VA', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'Xt_TWYgWYfo', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: '-rEQePOjpgE', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'On822tVcMEc', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'uR42AzqZaws', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'UgW39yqrxyo', tier: 'cinematic', orientation: 'landscape', crop: false, zoom: 1.33, playerScale: 1.46 },

  // PREMIUM, landscape (6 landscape)
  { id: 'mUlv6JqkXY4', tier: 'premium', orientation: 'landscape', crop: false },
  { id: 'juC_UY1-br0', tier: 'premium', orientation: 'landscape', crop: false },
  { id: 'Rn5x2rLLyKo', tier: 'premium', orientation: 'landscape', crop: false },
  { id: '-u1vz8weQyU', tier: 'premium', orientation: 'landscape', crop: false, zoom: 1.13, playerScale: 1.62 },
  { id: 'OPtid8QSvi8', tier: 'premium', orientation: 'landscape', crop: false },
  { id: 'hOiLGPXxrWc', tier: 'premium', orientation: 'landscape', crop: false },

  // PREMIUM, portrait (13 portrait)
  { id: 'qjjcvzCOiqA', tier: 'premium', orientation: 'portrait', crop: true },
  { id: '4rXP2ByKMMY', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'JpcPY1siw1U', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'jxyKPByB55Q', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'wPOaCnT5BX8', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'gr1CWym3nxo', tier: 'premium', orientation: 'portrait', crop: true },
  { id: 'm3DNoUom3gc', tier: 'premium', orientation: 'portrait', crop: true },
  { id: 'wL_kaVnF4Ro', tier: 'premium', orientation: 'portrait', crop: true },
  { id: 'e7JqRnef78U', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'Npcdu4ncQX4', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'AbJ6dxZE7kA', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'JQs8_6fVAmk', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'Pc__R_ybk9E', tier: 'premium', orientation: 'portrait', crop: false },

  // STANDARD, landscape (5 landscape)
  { id: 'MmA_llYvIl0', tier: 'standard', orientation: 'landscape', crop: false },
  { id: '55P5jGqN9Zg', tier: 'standard', orientation: 'landscape', crop: false },
  { id: 'N0S_o9pxJgA', tier: 'standard', orientation: 'landscape', crop: false },
  { id: '5Txuu9pvRf4', tier: 'standard', orientation: 'landscape', crop: false },
  { id: '6iU2vUMGq5o', tier: 'standard', orientation: 'landscape', crop: false },

  // STANDARD, portrait (11 portrait)
  { id: 'G3dilJgEeao', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'tWq8qc8AIqY', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'bXUb_rIlEdo', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'daQ61zPQKy4', tier: 'standard', orientation: 'portrait', crop: true },
  { id: 'aDEir2TpvO4', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'NvtiUDWpP7A', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'p6qy3B4ci08', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'Phy93DZdOxg', tier: 'standard', orientation: 'portrait', crop: true },
  { id: 'X-wsmoi3cYU', tier: 'standard', orientation: 'portrait', crop: false },
  { id: '2YODn9_NnTk', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'lpplob-xLiI', tier: 'standard', orientation: 'portrait', crop: false },

  // NORMAL, portrait (14 portrait; positions 1-7 exact order required)
  { id: 'FDs2X-lxVw4', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'PoS6v7zYmCU', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'z4LplSlcAUo', tier: 'normal', orientation: 'portrait', crop: false },
  { id: '5b3wbaKxQE0', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'MJ3uzjJ3OWk', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'zBJb3GVuTMo', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'KnnfAwwX1sM', tier: 'normal', orientation: 'portrait', crop: false },
  { id: '0viebnyy4-s', tier: 'normal', orientation: 'portrait', crop: false },
  { id: '4eWlHWxTgAE', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'zOK9LlcBRYg', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'UpPjQT1w51o', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'mXY1YoueFxs', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'PfmKugI_xqI', tier: 'normal', orientation: 'portrait', crop: false },
  { id: 'LCQ0exK3Ivc', tier: 'normal', orientation: 'portrait', crop: false },
]

export const VIDEOS = buildUniqueVideos(RAW_VIDEOS)

// Video IDs whose lightbox frame should open in 16:9 even when orientation is portrait
export const openAsLandscape = []

// unassigned:
// - 17-1CKbtkOE
