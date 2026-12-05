import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'
import './AboutSection.css'

function AnimatedRangeValue() {
  const ref = useRef(null)
  const [counts, setCounts] = useState({ sec: 15, min: 5 })
  const hasAnimatedRef = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof window === 'undefined') return undefined

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced || !('IntersectionObserver' in window)) {
      return undefined
    }

    let rafId = 0

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            hasAnimatedRef.current = true
            observer.disconnect()
            const duration = 700
            const start = performance.now()
            const tick = (now) => {
              const progress = Math.min(1, (now - start) / duration)
              // Cubic-out interpolation matching motion curve
              const eased = 1 - (1 - progress) ** 3
              setCounts({
                sec: Math.round(eased * 15),
                min: Math.round(eased * 5),
              })
              if (progress < 1) {
                rafId = window.requestAnimationFrame(tick)
              }
            }
            setCounts({ sec: 0, min: 0 })
            rafId = window.requestAnimationFrame(tick)
            break
          }
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <span ref={ref}>
      {counts.sec} sec &ndash; {counts.min} min
    </span>
  )
}

const FACTS = [
  { key: 'length', render: () => <AnimatedRangeValue />, label: 'Film runtime' },
  { key: 'brands', render: () => 'National + Global', label: 'Client reach' },
  { key: 'base', render: () => 'Kerala, India', label: 'Production studio' },
]

export default function AboutSection() {
  return (
    <section id="about" className="section-block about-section">
      <div className="container">
        <Reveal className="about-header">
          <p className="section-label">ABOUT US</p>
          <h2 className="section-heading about-heading">
            Brand stories, made with AI.{' '}
            <span className="heading-muted">Built to perform.</span>
          </h2>
        </Reveal>

        <Reveal className="about-body" delay={70}>
          <p className="about-paragraph">
            We are an AI film and commercial studio based in Wayanad, Kerala,
            partnering with national and international brands. Every production
            begins with clear positioning&mdash;your goals, audience and tone&mdash;and
            finishes with master deliverables cut for the channels your campaign
            runs on. From 15 seconds to 5 minutes, one discipline guides our
            work: every frame should look theatrical and feel unmistakable.
          </p>
        </Reveal>

        <div className="about-facts">
          {FACTS.map((fact, index) => (
            <Reveal key={fact.key} className="about-fact" delay={index * 70}>
              <p className="about-fact-value">{fact.render()}</p>
              <p className="about-fact-label">{fact.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
