import Reveal from './Reveal'
import './ToolsSection.css'

const TOOLS = [
  'ChatGPT',
  'Claude',
  'Midjourney',
  'Gemini',
  'Kling',
  'Seedance',
  'Veo',
  'ElevenLabs',
  'Suno',
]

export default function ToolsSection() {
  return (
    <section id="tools" className="section-block tools-section">
      <div className="container">
        <Reveal className="tools-header">
          <p className="section-label">TOOLKIT</p>
          <h2 className="section-heading">
            Built with the <span className="heading-muted">best AI tools.</span>
          </h2>
        </Reveal>

        <div className="tools-grid">
          {TOOLS.map((tool, index) => (
            <Reveal key={tool} className="tool-chip" delay={index * 30}>
              <span className="tool-name">{tool}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
