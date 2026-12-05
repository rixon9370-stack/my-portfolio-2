import Reveal from './Reveal'
import './ToolsSection.css'

const TOOLS = [
  { name: 'ChatGPT', role: 'Strategy' },
  { name: 'Claude', role: 'Scripting' },
  { name: 'Midjourney', role: 'Frames' },
  { name: 'Gemini', role: 'Concept' },
  { name: 'Kling', role: 'Motion' },
  { name: 'Seedance', role: 'Cinema' },
  { name: 'Veo', role: 'Video' },
  { name: 'ElevenLabs', role: 'Voice' },
  { name: 'Suno', role: 'Score' },
]

function IconSpark() {
  return (
    <svg
      className="tool-tag-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 1.5 9.6 6.4 14.5 8l-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6L8 1.5Z" />
    </svg>
  )
}

export default function ToolsSection() {
  return (
    <section id="tools" className="section-block tools-section">
      <div className="container tools-layout">
        <Reveal className="tools-header">
          <p className="section-label">PRODUCTION STACK</p>
          <h2 className="tools-heading">
            Built with the <span className="heading-muted">best AI tools.</span>
          </h2>
          <p className="tools-copy">
            We combine frontier language, image, video and audio models behind
            consistent creative direction.
          </p>
        </Reveal>

        <div className="tools-tags" role="list" aria-label="AI production tools">
          {TOOLS.map((tool, index) => (
            <Reveal
              key={tool.name}
              as="span"
              role="listitem"
              className="tool-tag"
              delay={index * 45}
            >
              <IconSpark />
              <span className="tool-tag-name">{tool.name}</span>
              <span className="tool-tag-role">{tool.role}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
