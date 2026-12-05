import Reveal from './Reveal'
import './ServicesSection.css'

const SERVICES = [
  {
    number: '01',
    title: 'AI Video Production',
    description:
      'Cinematic brand films, commercials and product stories tailored from 15 seconds to 5 minutes.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <polygon points="10 9 15.5 12 10 15 10 9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'AI Music & Soundscapes',
    description:
      'Original scores, custom jingles and cohesive sonic identity engineered to elevate your film.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 18V6l10-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'Concept & Script Writing',
    description:
      'Hooks, ad concepts and narrative scripts shaped around your brand voice and campaign objective.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    ),
  },
  {
    number: '04',
    title: '3D AI Motion Graphics',
    description:
      'Dimensional logo reveals, stylized product renders and kinetic visual sequences that command attention.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 2 8.5 5v10L12 22l-8.5-5V7L12 2Z" />
        <path d="m12 22V12m8.5-5L12 12 3.5 7" />
      </svg>
    ),
  },
  {
    number: '05',
    title: 'Campaign Key Visuals',
    description:
      'High-impact posters, key art and social stills crafted for both large-format print and digital launches.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    ),
  },
  {
    number: '06',
    title: 'AI Voice-Over & Localization',
    description:
      'Expressive multilingual studio voice-overs calibrated cleanly for broadcast commercials and reels.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="2.5" width="6" height="11" rx="3" />
        <path d="M5 10.5a7 7 0 0 0 14 0" />
        <path d="M12 17.5V21m-3.5 0h7" />
      </svg>
    ),
  },
]

export default function ServicesSection() {
  return (
    <section id="services" className="section-block services-section">
      <div className="container">
        <Reveal className="services-header">
          <p className="section-label">SERVICES</p>
          <h2 className="section-heading">
            Everything your brand needs,{' '}
            <span className="heading-muted">made with AI.</span>
          </h2>
          <p className="section-lead">
            End-to-end creative production uniting AI generation with studio
            direction, pacing and finishing.
          </p>
        </Reveal>

        <ol className="agency-grid">
          {SERVICES.map((service, index) => (
            <Reveal
              key={service.number}
              as="li"
              className="agency-card"
              delay={(index % 3) * 70}
            >
              <div className="agency-card-top">
                <span className="agency-card-index">{service.number}</span>
                {service.icon}
              </div>
              <h3 className="agency-card-title">{service.title}</h3>
              <p className="agency-card-desc">{service.description}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="services-cta-row" delay={80}>
          <p className="services-cta-text">
            Have a specific campaign format or deliverable in mind?
          </p>
          <a href="#contact" className="btn btn--secondary">
            Start a project
          </a>
        </Reveal>
      </div>
    </section>
  )
}
