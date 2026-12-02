import Reveal from './Reveal'
import './ProcessSection.css'

const STEPS = [
  {
    number: '01',
    title: 'Brand Discovery',
    description:
      'Every project begins with the brand itself, its goals, audience, competitors, and tone, before a single frame is made.',
  },
  {
    number: '02',
    title: 'Brief',
    description:
      'Project goals, aesthetic references, target platforms, and delivery schedule are locked in upfront.',
  },
  {
    number: '03',
    title: 'Concept & Script',
    description:
      "The concept and script take shape, built around the brand's voice and the message it needs to send.",
  },
  {
    number: '04',
    title: 'AI Generation',
    description:
      'Prompting and direction come from Claude and ChatGPT. Images are generated with Midjourney and Gemini, video with Kling, Seedance, and Veo, and audio and music with ElevenLabs and Suno.',
  },
  {
    number: '05',
    title: 'Edit',
    description:
      'Pacing, color grading, and sound design are shaped to match the tone of the brand.',
  },
  {
    number: '06',
    title: 'Review & Delivery',
    description:
      'The cut is reviewed and revised until it is right, then delivered in the formats your platforms need.',
  },
]

export default function ProcessSection() {
  return (
    <section id="process" className="section-block process-section">
      <div className="container">
        <Reveal className="process-header">
          <p className="section-label">PROCESS</p>
          <h2 className="section-heading">
            From first idea{' '}
            <span className="heading-muted">to final delivery.</span>
          </h2>
        </Reveal>

        <ol className="process-grid">
          {STEPS.map((step, index) => (
            <Reveal
              key={step.number}
              as="li"
              className="process-card"
              delay={index * 45}
            >
              <span className="process-number">{step.number}</span>
              <h3 className="process-title">{step.title}</h3>
              <p className="process-desc">{step.description}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="process-highlight">
          <p className="process-highlight-text">
            Videos from 15 seconds to 5 minutes.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
