import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const DATA_FILE = resolve(process.cwd(), 'src/data/videos.js')

export function normalizeMatchText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export async function fetchOEmbed(id) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${id}`,
  )}&format=json`

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) {
      return { ok: false, status: res.status, title: `[HTTP ${res.status}]` }
    }
    const data = await res.json()
    return {
      ok: true,
      status: res.status,
      title: data.title || '',
      width: Number(data.width) || 0,
      height: Number(data.height) || 0,
    }
  } catch (err) {
    return { ok: false, status: 'ERR', title: `[ERR: ${err.message}]` }
  }
}

async function main() {
  const mod = await import(`${pathToFileURL(DATA_FILE).href}?t=${Date.now()}`)
  const entries = mod.VIDEOS || []

  const rows = await Promise.all(
    entries.map(async (video) => {
      const info = await fetchOEmbed(video.id)
      return {
        ID: video.id,
        Tier: (video.tier || video.category || '').toUpperCase(),
        Orientation: video.orientation,
        Crop: video.crop,
        Title: info.title,
      }
    }),
  )

  const target = 'shaji home decor 2'
  const matches = rows.filter((r) => normalizeMatchText(r.Title).includes(target))

  console.log(`\nFetched oEmbed titles for ${rows.length} videos:\n`)
  console.table(rows)

  console.log(`\nMatches for "${target}": ${matches.length}`)
  for (const m of matches) {
    console.log(`- ${m.ID} (${m.Tier}, ${m.Orientation}, crop=${m.Crop}): ${m.Title}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
