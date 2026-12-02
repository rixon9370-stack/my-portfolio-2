import Reveal from './Reveal'
import './AboutSection.css'

const FACTS = [
  { value: '15 sec - 5 min', label: 'Video length' },
  { value: 'National + International', label: 'Brands' },
  { value: 'Kerala, India', label: 'Based in' },
]

export default function AboutSection() {
  return (
    <section id="about" className="section-block about-section">
      <div className="container">
        <Reveal className="about-header">
          <p className="section-label">ABOUT</p>
          <h2 className="section-heading about-heading">
            Brand stories, made with AI.{' '}
            <span className="heading-muted">Built to perform.</span>
          </h2>
        </Reveal>

        <Reveal className="about-body" delay={50}>
          <p className="about-paragraph">
            We are an AI video creation team based in Wayanad, Kerala, making
            brand films, product videos and commercials for national and
            international brands. Every project starts with the brand itself,
            its goals, audience and tone, and ends with a video ready for the
            platforms it will run on. From 15 seconds to 5 minutes, one idea
            guides every frame: it should look cinematic and feel true to the
            brand.
          </p>
        </Reveal>

        <div className="about-facts">
          {FACTS.map((fact, index) => (
            <Reveal key={fact.label} className="about-fact" delay={index * 50}>
              <p className="about-fact-value">{fact.value}</p>
              <p className="about-fact-label">{fact.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
