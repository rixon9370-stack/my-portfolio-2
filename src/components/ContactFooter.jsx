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

export default function ContactFooter() {
  return (
    <>
      <section id="contact" className="section-block contact-section">
        <div className="container">
          <div className="contact-layout">
            <Reveal className="contact-heading-col">
              <h2 className="section-heading contact-heading">
                Have a brand story?{' '}
                <span className="heading-muted">
                  Let&apos;s make it unforgettable.
                </span>
              </h2>
            </Reveal>

            <Reveal className="contact-columns" delay={60}>
              <div className="contact-col">
                <h3 className="contact-col-title">WhatsApp</h3>
                <ul className="contact-list">
                  {WHATSAPP_LINKS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener"
                        className="contact-link"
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
                      <a href={item.href} className="contact-link">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-copy">
            &copy; 2026 AI Video Creation for Brands
          </p>

          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#work" className="footer-link">
              Work
            </a>
            <a href="#about" className="footer-link">
              About
            </a>
            <a href="#services" className="footer-link">
              Services
            </a>
            <a href="#contact" className="footer-link">
              Contact
            </a>
          </nav>

          <a href="#hero" className="footer-top">
            Back to top &uarr;
          </a>
        </div>
      </footer>
    </>
  )
}
