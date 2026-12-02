import { useState } from 'react'
import './Hero.css'

export default function Hero() {
  const [videoFailed, setVideoFailed] = useState(false)

  return (
    <section id="hero" className="hero">
      {!videoFailed && (
        <video
          className="hero-video"
          src="/assets/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          onError={() => setVideoFailed(true)}
        />
      )}

      <div className="hero-overlay" aria-hidden="true" />

      <div className="container hero-inner">
        <div className="hero-headline-wrap">
          <h1 className="hero-title">
            <span className="hero-title-line">AI VIDEO</span>{' '}
            <span className="hero-title-line">FOR BRANDS</span>
          </h1>
        </div>

        <div className="hero-bottom">
          <p className="hero-subtitle">Films that make brands unforgettable.</p>

          <aside className="hero-feature-card" aria-label="Featured offering">
            <span className="hero-feature-kicker">15 SEC TO 5 MINS</span>
            <p className="hero-feature-title">CINEMATIC AI FILMS FOR BRANDS</p>
            <a href="#work" className="hero-feature-link">
              VIEW WORK
            </a>
          </aside>
        </div>
      </div>
    </section>
  )
}
