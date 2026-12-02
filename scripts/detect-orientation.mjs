import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const VIDEOS_FILE = resolve(process.cwd(), 'src/data/videos.js')
const TIERS_FILE = resolve(process.cwd(), 'src/data/tiers.js')

async function detectVideoOrientation(video) {
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${video.id}`,
  )}&format=json`

  try {
    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      return {
        orientation: video.isShort ? 'portrait' : 'landscape',
        dimensions: `HTTP ${response.status} (fallback)`,
      }
    }

    const data = await response.json()
    const width = Number(data?.width)
    const height = Number(data?.height)
    const hasDims =
      Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0

    let orientation = 'landscape'
    if (video.isShort) {
      orientation = 'portrait'
    } else if (hasDims && height > width) {
      orientation = 'portrait'
    }

    return {
      orientation,
      dimensions: hasDims ? `${width}x${height}` : 'unknown (fallback)',
    }
  } catch (error) {
    return {
      orientation: video.isShort ? 'portrait' : 'landscape',
      dimensions: `${error.name || 'error'} (fallback)`,
    }
  }
}

function escapeSingleQuotes(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

function serializeVideosFile(tiers, videos, portraitOverrides = []) {
  const overrideList = portraitOverrides
    .map((id) => `'${escapeSingleQuotes(id)}'`)
    .join(', ')

  const groupedBlocks = tiers.map((tier) => {
    const tierVideos = videos.filter((v) => v.tier === tier.key)
    const lines = tierVideos.map(
      (v) =>
        `  { id: '${escapeSingleQuotes(v.id)}', tier: '${escapeSingleQuotes(v.tier)}', isShort: ${v.isShort}, orientation: '${v.orientation}' },`,
    )
    return `  // ${tier.key.toUpperCase()}\n${lines.join('\n')}`
  })

  return `/**
 * Portfolio video catalog organized by production tier.
 * Add or remove entries here to update the Work section.
 *
 * - portraitOverrides: add any video ID here to force it into the 9:16 portrait row.
 * - orientation: 'landscape' | 'portrait' (populated by scripts/detect-orientation.mjs)
 */

export const portraitOverrides = [${overrideList}]

export const VIDEOS = [
${groupedBlocks.join('\n\n')}
]
`
}

async function main() {
  const [videosMod, tiersMod] = await Promise.all([
    import(`${pathToFileURL(VIDEOS_FILE).href}?t=${Date.now()}`),
    import(`${pathToFileURL(TIERS_FILE).href}?t=${Date.now()}`),
  ])
  const { VIDEOS, portraitOverrides = [] } = videosMod
  const { TIERS } = tiersMod

  const results = await Promise.all(
    VIDEOS.map(async (video) => {
      const { orientation, dimensions } = await detectVideoOrientation(video)
      return {
        id: video.id,
        tier: video.tier,
        isShort: video.isShort,
        orientation,
        dimensions,
      }
    }),
  )

  const updatedVideos = results.map(({ id, tier, isShort, orientation }) => ({
    id,
    tier,
    isShort,
    orientation,
  }))

  await writeFile(
    VIDEOS_FILE,
    serializeVideosFile(TIERS, updatedVideos, portraitOverrides),
    'utf8',
  )

  console.log('\nDetected video orientations:\n')
  console.table(
    results.map(({ id, tier, orientation, isShort, dimensions }) => ({
      'Video ID': id,
      Tier: tier,
      Orientation: orientation,
      Short: isShort ? 'yes' : 'no',
      oEmbed: dimensions,
    })),
  )
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
