import { useState } from 'react'
import { TIERS } from '../data/tiers'
import { VIDEOS, portraitOverrides } from '../data/videos'
import PortraitScroller from './PortraitScroller'
import RatePanel from './RatePanel'
import Reveal from './Reveal'
import YouTubeCard from './YouTubeCard'
import './WorkSection.css'

const INITIAL_LANDSCAPE_COUNT = 4

function TierSection({ tier }) {
  const [expanded, setExpanded] = useState(false)

  const tierVideos = VIDEOS.filter((video) => video.tier === tier.key)
  const isPortraitVideo = (video) =>
    video.isShort ||
    video.orientation === 'portrait' ||
    portraitOverrides.includes(video.id)

  const landscapeVideos = tierVideos.filter((video) => !isPortraitVideo(video))
  const portraitVideos = tierVideos.filter(isPortraitVideo)

  const [featuredVideo, ...remainingLandscape] = landscapeVideos
  const visibleLandscape = expanded
    ? remainingLandscape
    : remainingLandscape.slice(0, INITIAL_LANDSCAPE_COUNT)
  const hiddenCount = remainingLandscape.length - INITIAL_LANDSCAPE_COUNT

  return (
    <div className="work-tier">
      <Reveal className="work-tier-header">
        <span className="work-tier-index">{tier.index}</span>
        <h3 className="work-tier-title">{tier.name}</h3>
        <p className="work-tier-desc">{tier.description}</p>
      </Reveal>

      <RatePanel tier={tier} />

      {featuredVideo && (
        <div className="video-featured">
          <YouTubeCard
            id={featuredVideo.id}
            orientation="landscape"
            featured={true}
            eager={tier.key === 'cinematic'}
          />
        </div>
      )}

      {portraitVideos.length > 0 && (
        <PortraitScroller videos={portraitVideos} tierName={tier.name} />
      )}

      {visibleLandscape.length > 0 && (
        <>
          <div className="video-grid video-grid--landscape">
            {visibleLandscape.map((video, index) => (
              <YouTubeCard
                key={video.id}
                id={video.id}
                orientation="landscape"
                delay={(index % 2) * 55}
              />
            ))}
          </div>

          {!expanded && hiddenCount > 0 && (
            <div className="work-show-more-wrap">
              <button
                type="button"
                className="work-show-more-btn"
                onClick={() => setExpanded(true)}
              >
                Show more ({hiddenCount})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function WorkSection() {
  return (
    <section id="work" className="section-block work-section">
      <div className="container">
        <Reveal className="work-header">
          <p className="section-label">SELECTED WORK</p>
          <h2 className="section-heading">
            Work that <span className="heading-muted">speaks for itself.</span>
          </h2>
        </Reveal>

        <div className="work-tiers">
          {TIERS.map((tier) => (
            <TierSection key={tier.key} tier={tier} />
          ))}
        </div>
      </div>
    </section>
  )
}
