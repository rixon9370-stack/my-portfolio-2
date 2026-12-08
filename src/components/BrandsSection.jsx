import Reveal from './Reveal'
import './BrandsSection.css'

const BRANDS = [
  {
    src: '/assets/logos-white/amana-toyota.png',
    webp: '/assets/logos-white/amana-toyota.webp',
    width: 371,
    height: 152,
    name: 'Amana Toyota',
  },
  {
    src: '/assets/logos-white/lulu-mall.png',
    webp: '/assets/logos-white/lulu-mall.webp',
    width: 347,
    height: 152,
    name: 'LuLu Mall',
  },
  {
    src: '/assets/logos-white/nahdi-mandi.png',
    webp: '/assets/logos-white/nahdi-mandi.webp',
    width: 211,
    height: 152,
    name: 'Nahdi Mandi Restaurant',
  },
  {
    src: '/assets/logos-white/nesto.png',
    webp: '/assets/logos-white/nesto.webp',
    width: 376,
    height: 152,
    name: 'Nesto',
  },
  {
    src: '/assets/logos-white/odyssia.png',
    webp: '/assets/logos-white/odyssia.webp',
    width: 238,
    height: 152,
    name: 'Odyssia',
  },
  {
    src: '/assets/logos-white/rajakumari-group.png',
    webp: '/assets/logos-white/rajakumari-group.webp',
    width: 236,
    height: 152,
    name: 'Rajakumari Group',
  },
]

export default function BrandsSection() {
  return (
    <section id="brands" className="brands-section">
      <div className="container">
        <Reveal className="brands-header">
          <p className="section-label">OUR TEAM&apos;S EXPERIENCE</p>
          <h2 className="brands-heading">
            Brands <span className="heading-muted">we&apos;ve created for.</span>
          </h2>
          <p className="brands-note">
            Work done by our team during previous roles.
          </p>
        </Reveal>

        <div className="brands-grid">
          {BRANDS.map((brand, index) => (
            <Reveal
              key={brand.name}
              className="brand-cell"
              delay={index * 60}
            >
              <picture className="brand-picture">
                <source srcSet={brand.webp} type="image/webp" />
                <img
                  src={brand.src}
                  alt={brand.name}
                  width={brand.width}
                  height={brand.height}
                  loading="lazy"
                  decoding="async"
                  className="brand-logo"
                />
              </picture>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
