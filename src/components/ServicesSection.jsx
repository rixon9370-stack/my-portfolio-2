import Reveal from './Reveal'
import './ServicesSection.css'

const SERVICES = [
  {
    number: '01',
    title: 'AI Video Creation',
    description:
      'Cinematic brand films, product videos and commercials, from 15 seconds to 5 minutes.',
  },
  {
    number: '02',
    title: 'AI Music Creation',
    description:
      'Original background music and jingles that match the mood of your brand.',
  },
  {
    number: '03',
    title: 'AI Script Writing',
    description:
      "Concepts, scripts and storylines written in your brand's voice.",
  },
  {
    number: '04',
    title: 'AI Motion Graphics (3D)',
    description:
      '3D animated graphics, logo reveals and product visuals that bring your brand to life.',
  },
  {
    number: '05',
    title: 'AI Poster Design',
    description:
      'Posters, social creatives and campaign visuals for print and digital.',
  },
  {
    number: '06',
    title: 'AI Voice-Over Creation',
    description:
      'Natural AI voice-overs for ads, films and explainers, in the tone your brand needs.',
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
        </Reveal>

        <ol className="services-grid">
          {SERVICES.map((service, index) => (
            <Reveal
              key={service.number}
              as="li"
              className="service-card"
              delay={index * 60}
            >
              <span className="service-number">{service.number}</span>
              <h3 className="service-title">{service.title}</h3>
              <p className="service-desc">{service.description}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="services-cta-row">
          <p className="services-cta-text">Have something specific in mind?</p>
          <a href="#contact" className="services-cta-btn">
            Start a project
          </a>
        </Reveal>
      </div>
    </section>
  )
}
