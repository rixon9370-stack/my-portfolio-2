/**
 * Portfolio video catalog organized by production tier.
 * Orientation comes strictly from this file (no auto-detection).
 *
 * Each video item has:
 * - id: YouTube video ID
 * - tier: 'cinematic' | 'premium' | 'standard'
 * - orientation: 'landscape' | 'portrait'
 * - crop: boolean (true crops a 9:16 vertical center from a 16:9 upload)
 * - zoom?: number (optional scale factor, default 1, to crop baked-in letterbox bars)
 */

export const VIDEOS = [
  // CINEMATIC (all landscape, crop false)
  { id: 'acCwk5Bo_VA', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'Xt_TWYgWYfo', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: '-rEQePOjpgE', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'On822tVcMEc', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'uR42AzqZaws', tier: 'cinematic', orientation: 'landscape', crop: false },
  { id: 'UgW39yqrxyo', tier: 'cinematic', orientation: 'landscape', crop: false, zoom: 1.19 },
  { id: 'hOiLGPXxrWc', tier: 'cinematic', orientation: 'landscape', crop: false },

  // PREMIUM, landscape (crop false)
  { id: 'mUlv6JqkXY4', tier: 'premium', orientation: 'landscape', crop: false },
  { id: 'juC_UY1-br0', tier: 'premium', orientation: 'landscape', crop: false },
  { id: 'Rn5x2rLLyKo', tier: 'premium', orientation: 'landscape', crop: false },
  { id: '-u1vz8weQyU', tier: 'premium', orientation: 'landscape', crop: false },

  // PREMIUM, portrait
  { id: 'qjjcvzCOiqA', tier: 'premium', orientation: 'portrait', crop: true },
  { id: '4rXP2ByKMMY', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'JpcPY1siw1U', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'jxyKPByB55Q', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'wPOaCnT5BX8', tier: 'premium', orientation: 'portrait', crop: false },
  { id: 'gr1CWym3nxo', tier: 'premium', orientation: 'portrait', crop: true },
  { id: 'm3DNoUom3gc', tier: 'premium', orientation: 'portrait', crop: true },
  { id: 'wL_kaVnF4Ro', tier: 'premium', orientation: 'portrait', crop: true },

  // STANDARD, landscape (crop false)
  { id: 'MmA_llYvIl0', tier: 'standard', orientation: 'landscape', crop: false },

  // STANDARD, portrait
  { id: 'G3dilJgEeao', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'tWq8qc8AIqY', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'bXUb_rIlEdo', tier: 'standard', orientation: 'portrait', crop: false },
  { id: 'daQ61zPQKy4', tier: 'standard', orientation: 'portrait', crop: true },
]

// unassigned:
// - JQs8_6fVAmk
// - 17-1CKbtkOE
