import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'
import './ProcessSection.css'

const STEPS = [
  {
    number: '01',
    title: 'Brand Discovery',
    description:
      'We align on your market positioning, audience insight and creative direction before a frame is drafted.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'Creative Brief',
    description:
      'Campaign scope, visual references, aspect ratios and delivery milestones are locked cleanly upfront.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'Concept & Script',
    description:
      'Our writers shape the hook, scene breakdown and narrative beat around your exact brand voice.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19v18H6.5a2.5 2.5 0 0 1 0-5H19" />
      </svg>
    ),
  },
  {
    number: '04',
    title: 'AI Generation',
    description:
      'We direct specialized language, still, motion and voice models in concert to generate consistent cinema.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-3.6-5.4-2.1 2.1m-6.6 6.6-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1" />
      </svg>
    ),
  },
  {
    number: '05',
    title: 'Edit & Sound Finish',
    description:
      'Precision editorial pacing, color grading, sound design and custom scoring unite every shot.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="4" y1="6" x2="20" y2="6" />
        <circle cx="9" cy="6" r="2" fill="var(--surface)" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <circle cx="15" cy="12" r="2" fill="var(--surface)" />
        <line x1="4" y1="18" x2="20" y2="18" />
        <circle cx="11" cy="18" r="2" fill="var(--surface)" />
      </svg>
    ),
  },
  {
    number: '06',
    title: 'Review & Delivery',
    description:
      'We refine feedback collaboratively and ship platform-ready masters across every required aspect ratio.',
    icon: (
      <svg className="agency-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 2 11 13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
    ),
  },
]

export default function ProcessSection() {
  const trackRef = useRef(null)
  const [lineDrawn, setLineDrawn] = useState(
    () =>
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  )

  useEffect(() => {
    if (lineDrawn) return undefined
    const node = trackRef.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setLineDrawn(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [lineDrawn])

  return (
    <section id="process" className="section-block process-section">
      <div className="container">
        <Reveal className="process-header">
          <p className="section-label">OUR PROCESS</p>
          <h2 className="section-heading">
            From first idea{' '}
            <span className="heading-muted">to final delivery.</span>
          </h2>
          <p className="section-lead">
            A structured six-stage workflow built for speed, clarity and
            agency-grade consistency.
          </p>
        </Reveal>

        <div
          ref={trackRef}
          className={`process-rail ${lineDrawn ? 'is-drawn' : ''}`}
          aria-hidden="true"
        >
          <span className="process-rail-line" />
          {STEPS.map((step, index) => (
            <span
              key={step.number}
              className="process-rail-node"
              style={{ transitionDelay: `${index * 90}ms` }}
            >
              {step.number}
            </span>
          ))}
        </div>

        <ol className="agency-grid">
          {STEPS.map((step, index) => (
            <Reveal
              key={step.number}
              as="li"
              className="agency-card"
              delay={index * 70}
            >
              <div className="agency-card-top">
                <span className="agency-card-index">{step.number}</span>
                {step.icon}
              </div>
              <h3 className="agency-card-title">{step.title}</h3>
              <p className="agency-card-desc">{step.description}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="process-highlight" delay={100}>
          <p className="process-highlight-text">
            Films delivered from 15 seconds to 5 minutes across landscape and
            vertical masters.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
