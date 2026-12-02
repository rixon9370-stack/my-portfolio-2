/**
 * Tier definitions and rate panel configuration.
 * Set `price` to a non-empty string (e.g. 'Starting from ₹25,000') to display pricing.
 */

export const TIERS = [
  {
    key: 'cinematic',
    index: '01',
    name: 'Cinematic',
    description:
      'Our highest-end films. Story-led, cinematic and built for flagship launches.',
    bestFor: 'Flagship launches, commercials and brand films',
    rateLevel: 3,
    price: '',
  },
  {
    key: 'premium',
    index: '02',
    name: 'Premium',
    description:
      'Polished commercials and brand videos for launches, promotions and events.',
    bestFor: 'Product videos, promotions and event videos',
    rateLevel: 2,
    price: '',
  },
  {
    key: 'standard',
    index: '03',
    name: 'Standard',
    description:
      'Clean, fast and effective content for everyday brand videos and social.',
    bestFor: 'Social content and everyday brand videos',
    rateLevel: 1,
    price: '',
  },
]
