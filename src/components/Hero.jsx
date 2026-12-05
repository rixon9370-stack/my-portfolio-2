import { useState } from 'react'
import './Hero.css'

function shouldPlayHeroVideo() {
  if (typeof window === 'undefined') return false
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false
  }
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  if (conn?.saveData) return false
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') {
    return false
  }
  return true
}

export default function Hero() {
  const [allowVideo] = useState(shouldPlayHeroVideo)
  const [videoReady, setVideoReady] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  return (
    <section id="hero" className="hero">
      <img
        className="hero-poster"
        src="/assets/hero-poster.webp"
        alt=""
        width={1280}
        height={720}
        decoding="async"
        fetchPriority="high"
        aria-hidden="true"
      />

      {allowVideo && !videoFailed && (
        <video
          className={`hero-video ${videoReady ? 'is-ready' : ''}`}
          src="/assets/hero.mp4"
          poster="/assets/hero-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          onPlaying={() => setVideoReady(true)}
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
