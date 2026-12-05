import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const DATA_FILE = resolve(process.cwd(), 'src/data/videos.js')

async function loadAllEntries() {
  const mod = await import(`${pathToFileURL(DATA_FILE).href}?t=${Date.now()}`)
  const entries = mod.VIDEOS.map((v) => ({
    id: v.id,
    tier: v.tier || v.category,
    orientation: v.orientation,
  }))

  // Also include commented unassigned IDs in src/data/videos.js so all 26 videos are checked
  const raw = await readFile(DATA_FILE, 'utf8')
  const unassignedSection = raw.split('// unassigned:')[1] || ''
  const matches = unassignedSection.matchAll(/^\/\/\s*-\s*([A-Za-z0-9_-]+)/gm)
  for (const match of matches) {
    entries.push({
      id: match[1],
      tier: 'unassigned',
      orientation: '-',
    })
  }

  return entries
}

async function checkVideo(entry) {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${entry.id}`,
  )}&format=json`
  const thumbUrl = `https://i.ytimg.com/vi/${entry.id}/maxresdefault.jpg`

  const [oembedStatus, thumbOk] = await Promise.all([
    fetch(oembedUrl, { signal: AbortSignal.timeout(10000) })
      .then((res) => res.status)
      .catch(() => 'ERR'),
    fetch(thumbUrl, { signal: AbortSignal.timeout(10000) })
      .then(async (res) => {
        if (!res.ok) return false
        const buf = Buffer.from(await res.arrayBuffer())
        const meta = await sharp(buf).metadata()
        return Number(meta.width) > 120
      })
      .catch(() => false),
  ])

  return {
    ID: entry.id,
    Tier: entry.tier,
    Orientation: entry.orientation,
    'oEmbed status': oembedStatus,
    'Thumbnail OK': thumbOk ? 'yes' : 'no',
  }
}

async function main() {
  const entries = await loadAllEntries()
  const results = await Promise.all(entries.map(checkVideo))

  console.log(`\nChecked ${results.length} videos:\n`)
  console.table(results)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
