/**
 * Showcase category definitions preserving the four studio tiers
 * with balanced default card counts (6-8) and complete row geometry.
 */

export const TIERS = [
  {
    key: 'cinematic',
    index: '01',
    name: 'Cinematic',
    description:
      'Made for theatre and big-screen releases. Film-grade visuals, rich detail and a finish built to hold up on the largest screens.',
    defaultLandscape: 6,
    defaultPortrait: 0,
    portraitCols: 4,
  },
  {
    key: 'premium',
    index: '02',
    name: 'Premium',
    description:
      'High-end brand films for campaigns and premium advertising. Polished visuals, strong storytelling and a refined finish.',
    defaultLandscape: 4,
    defaultPortrait: 4,
    defaultPortraitCols: 4,
    extraPortraitCols: 3,
  },
  {
    key: 'standard',
    index: '03',
    name: 'Standard',
    description:
      'Dependable quality for everyday brand needs. Clean, well-finished videos for social media, web and ads at a balanced budget.',
    defaultLandscape: 3,
    defaultPortrait: 3,
    defaultPortraitCols: 3,
    extraPortraitCols: 4,
  },
  {
    key: 'normal',
    index: '04',
    name: 'Normal',
    description:
      'Simple, quick and budget-friendly videos. Ideal for fast promotions and smaller campaigns, delivered at an affordable price.',
    defaultLandscape: 0,
    defaultPortrait: 8,
    defaultPortraitCols: 4,
    extraPortraitCols: 3,
  },
]
