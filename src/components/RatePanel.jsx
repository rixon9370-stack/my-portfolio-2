import Reveal from './Reveal'
import './RatePanel.css'

const WHATSAPP_NUMBER = '919562384588'

export default function RatePanel({ tier }) {
  const quoteText = `Hi, I'm interested in the ${tier.name} videos. Can you share the price?`
  const quoteUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(quoteText)}`

  return (
    <Reveal className="rate-panel-wrap">
      <div className="rate-panel">
        <div className="rate-col">
          <span className="rate-label">BEST FOR</span>
          <p className="rate-value">{tier.bestFor}</p>
        </div>

        <div className="rate-col">
          <span className="rate-label">RATE</span>
          <div
            className="rate-dots"
            role="img"
            aria-label={`Rate level ${tier.rateLevel} of 3`}
          >
            {[1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`rate-dot ${
                  dot <= tier.rateLevel ? 'rate-dot--filled' : ''
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rate-col">
          <span className="rate-label">PRICE</span>
          <p className={tier.price ? 'rate-price' : 'rate-price rate-price--muted'}>
            {tier.price || 'Price on request'}
          </p>
        </div>

        <div className="rate-col rate-col--action">
          <a
            href={quoteUrl}
            target="_blank"
            rel="noopener"
            className="rate-quote-btn"
          >
            GET A QUOTE
          </a>
        </div>
      </div>

      <p className="rate-note">
        Final price depends on video length and complexity.
      </p>
    </Reveal>
  )
}
