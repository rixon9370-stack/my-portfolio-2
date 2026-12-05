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
        <h1 className="hero-title">
          <span className="hero-line-mask">
            <span className="hero-line-inner hero-line-inner--1">AI VIDEO</span>
          </span>{' '}
          <span className="hero-line-mask">
            <span className="hero-line-inner hero-line-inner--2">FOR BRANDS</span>
          </span>
        </h1>

        <p className="hero-subtitle">Films that make brands unforgettable.</p>

        <a
          href="#brands"
          className="hero-scroll"
          aria-label="Scroll to brands and selected work"
        >
          <span className="hero-scroll-text">Scroll</span>
          <span className="hero-scroll-track" aria-hidden="true">
            <span className="hero-scroll-dot" />
          </span>
        </a>
      </div>
    </section>
  )
}
