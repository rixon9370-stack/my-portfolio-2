import Reveal from './Reveal'
import './BrandsSection.css'

const BRANDS = [
  {
    src: '/assets/logos-white/amana-toyota.png',
    name: 'Amana Toyota',
  },
  {
    src: '/assets/logos-white/lulu-mall.png',
    name: 'LuLu Mall',
  },
  {
    src: '/assets/logos-white/nahdi-mandi.png',
    name: 'Nahdi Mandi Restaurant',
  },
  {
    src: '/assets/logos-white/nesto.png',
    name: 'Nesto',
  },
  {
    src: '/assets/logos-white/odyssia.png',
    name: 'Odyssia',
  },
  {
    src: '/assets/logos-white/rajakumari-group.png',
    name: 'Rajakumari Group',
  },
]

export default function BrandsSection() {
  return (
    <section id="brands" className="brands-section">
      <div className="container">
        <Reveal className="brands-header">
          <p className="section-label">TRUSTED BY</p>
          <h2 className="brands-heading">
            Brands <span className="heading-muted">we&apos;ve worked with.</span>
          </h2>
        </Reveal>

        <div className="brands-grid">
          {BRANDS.map((brand, index) => (
            <Reveal
              key={brand.name}
              className="brand-cell"
              delay={index * 60}
            >
              <img
                src={brand.src}
                alt={brand.name}
                loading="lazy"
                decoding="async"
                className="brand-logo"
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
