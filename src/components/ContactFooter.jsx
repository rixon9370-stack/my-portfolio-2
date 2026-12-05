import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'
import './ContactFooter.css'

const WHATSAPP_LINKS = [
  { label: '+91 95623 84588', href: 'https://wa.me/919562384588' },
  { label: '+91 95269 03396', href: 'https://wa.me/919526903396' },
]

const EMAIL_LINKS = [
  { label: 'rixon9370@gmail.com', href: 'mailto:rixon9370@gmail.com' },
  { label: 'ffaijasp@gmail.com', href: 'mailto:ffaijasp@gmail.com' },
]

const CLOSING_WORDS = ["Let's", 'make', 'it', 'unforgettable.']

export default function ContactFooter() {
  const headlineRef = useRef(null)
  const [wordsVisible, setWordsVisible] = useState(
    () =>
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  )

  useEffect(() => {
    if (wordsVisible) return undefined
    const node = headlineRef.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setWordsVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.15 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [wordsVisible])

  return (
    <>
      <section id="contact" className="section-block contact-section">
        <div className="container">
          <Reveal className="contact-layout">
            <div
              ref={headlineRef}
              className={`contact-heading-col ${wordsVisible ? 'is-visible' : ''}`}
            >
              <p className="section-label">DIRECT CHANNELS</p>
              <h2 className="section-heading contact-heading">
                <span className="contact-line-plain">Have a brand story? </span>
                <span className={`heading-muted ${wordsVisible ? 'is-visible' : ''}`}>
                  {CLOSING_WORDS.map((word, index) => (
                    <span key={word} className="word-mask">
                      <span
                        className="word-inner"
                        style={{ transitionDelay: `${index * 80}ms` }}
                      >
                        {word}
                        {index < CLOSING_WORDS.length - 1 ? '\u00A0' : ''}
                      </span>
                    </span>
                  ))}
                </span>
              </h2>
            </div>

            <div className="contact-columns">
              <div className="contact-col">
                <h3 className="contact-col-title">WhatsApp</h3>
                <ul className="contact-list">
                  {WHATSAPP_LINKS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener"
                        className="btn btn--secondary contact-btn"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="contact-col">
                <h3 className="contact-col-title">Email</h3>
                <ul className="contact-list">
                  {EMAIL_LINKS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        className="btn btn--secondary contact-btn"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-copy">
            &copy; 2026 AI Videos Studio &mdash; Crafted in Kerala for global
            brands.
          </p>

          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#brands" className="footer-link animated-link">
              Brands
            </a>
            <a href="#work" className="footer-link animated-link">
              Work
            </a>
            <a href="#about" className="footer-link animated-link">
              About
            </a>
            <a href="#services" className="footer-link animated-link">
              Services
            </a>
            <a href="#process" className="footer-link animated-link">
              Process
            </a>
            <a href="#contact" className="footer-link animated-link">
              Contact
            </a>
          </nav>

          <a href="#hero" className="footer-top animated-link">
            Back to top &uarr;
          </a>
        </div>
      </footer>
    </>
  )
}
