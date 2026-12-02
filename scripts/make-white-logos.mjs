import { mkdir, readdir } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import sharp from 'sharp'

const INPUT_DIR = resolve(process.cwd(), 'public/assets')
const OUTPUT_DIR = resolve(process.cwd(), 'public/assets/logos-white')

async function convertLogo(filename) {
  const inputPath = resolve(INPUT_DIR, filename)
  const outputPath = resolve(OUTPUT_DIR, filename)

  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const out = Buffer.alloc(data.length)

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const srcAlpha = data[i + 3]

    // Skip near-empty background pixels from original PNG alpha
    if (srcAlpha <= 8) {
      out[i] = 255
      out[i + 1] = 255
      out[i + 2] = 255
      out[i + 3] = 0
      continue
    }

    const lumAlpha = 255 - Math.min(r, g, b)
    if (lumAlpha <= 8) {
      out[i] = 255
      out[i + 1] = 255
      out[i + 2] = 255
      out[i + 3] = 0
      continue
    }

    // Boost slightly so thin strokes and lighter brand colors stay crisp white
    const boosted = Math.min(
      255,
      Math.round(Math.pow(lumAlpha / 255, 0.78) * 255 * 1.15),
    )
    const outAlpha = Math.round((boosted * srcAlpha) / 255)

    out[i] = 255
    out[i + 1] = 255
    out[i + 2] = 255
    out[i + 3] = outAlpha
  }

  // Trim empty transparent space around the logo, leaving a clean 4px safety margin
  const trimmed = await sharp(out, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .trim({ threshold: 2 })
    .extend({
      top: 4,
      bottom: 4,
      left: 4,
      right: 4,
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })
    .png()
    .toFile(outputPath)

  return {
    file: filename,
    size: `${trimmed.width}x${trimmed.height}`,
    bytes: trimmed.size,
  }
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true })
  const entries = await readdir(INPUT_DIR, { withFileTypes: true })
  const pngs = entries
    .filter((e) => e.isFile() && extname(e.name).toLowerCase() === '.png')
    .map((e) => e.name)
    .sort()

  const results = []
  for (const file of pngs) {
    results.push(await convertLogo(file))
  }

  console.table(results)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
