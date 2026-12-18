import { useEffect, useRef, useState } from 'react'
import { lockPageScroll } from '../utils/scrollLock'
import './Navbar.css'

const NAV_LINKS = [
  { label: 'Brands', href: '#brands' },
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Tools', href: '#tools' },
  { label: 'Process', href: '#process' },
  { label: 'Contact', href: '#contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef(null)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        toggleRef.current?.focus()
      }
    }

    const onResize = () => {
      if (window.innerWidth > 900) {
        setMenuOpen(false)
      }
    }

    const unlockScroll = lockPageScroll()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      unlockScroll()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [menuOpen])

  const handleLinkClick = () => {
    setMenuOpen(false)
  }

  return (
    <header className={`navbar ${scrolled || menuOpen ? 'navbar--solid' : ''}`}>
      <div className="container navbar-inner">
        <div className="navbar-left">
          <button
            ref={toggleRef}
            type="button"
            className={`navbar-toggle ${menuOpen ? 'is-open' : ''}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="navbar-toggle-bar" aria-hidden="true" />
            <span className="navbar-toggle-bar" aria-hidden="true" />
            <span className="navbar-toggle-bar" aria-hidden="true" />
          </button>

          <a
            href="#hero"
            className="navbar-brand"
            onClick={handleLinkClick}
          >
            Orange AI Studio
          </a>

          <nav className="navbar-links" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="navbar-link animated-link"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <a
          href="#contact"
          className="btn btn--primary btn--sm navbar-cta"
          onClick={handleLinkClick}
        >
          Start a project
        </a>
      </div>

      <nav
        id="mobile-menu"
        className={`navbar-mobile ${menuOpen ? 'is-open' : ''}`}
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        <div className="container navbar-mobile-inner">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="navbar-mobile-link"
              onClick={handleLinkClick}
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  )
}
