import { useState } from 'react'
import { TIERS } from '../data/tiers'
import { VIDEOS } from '../data/videos'
import Reveal from './Reveal'
import YouTubeCard from './YouTubeCard'
import './WorkSection.css'

function TierSection({ tier, activeVideoId, onPlayVideo }) {
  const tierVideos = VIDEOS.filter((video) => video.tier === tier.key)
  const landscapeVideos = tierVideos.filter(
    (video) => video.orientation === 'landscape',
  )
  const portraitVideos = tierVideos.filter(
    (video) => video.orientation === 'portrait',
  )

  const [featuredVideo, ...remainingLandscape] = landscapeVideos

  return (
    <div className="work-tier">
      <Reveal className="work-tier-header">
        <span className="work-tier-index">{tier.index}</span>
        <h3 className="work-tier-title">{tier.name}</h3>
        <p className="work-tier-desc">{tier.description}</p>
      </Reveal>

      {featuredVideo && (
        <div className="video-featured">
          <YouTubeCard
            id={featuredVideo.id}
            orientation="landscape"
            crop={featuredVideo.crop}
            zoom={featuredVideo.zoom}
            featured={true}
            eager={tier.key === 'cinematic'}
            isActive={activeVideoId === featuredVideo.id}
            onActivate={() => onPlayVideo(featuredVideo.id)}
          />
        </div>
      )}

      {remainingLandscape.length > 0 && (
        <div className="video-grid video-grid--landscape">
          {remainingLandscape.map((video, index) => (
            <YouTubeCard
              key={video.id}
              id={video.id}
              orientation="landscape"
              crop={video.crop}
              zoom={video.zoom}
              delay={(index % 2) * 55}
              isActive={activeVideoId === video.id}
              onActivate={() => onPlayVideo(video.id)}
            />
          ))}
        </div>
      )}

      {portraitVideos.length > 0 && (
        <div className="video-grid video-grid--portrait">
          {portraitVideos.map((video, index) => (
            <YouTubeCard
              key={video.id}
              id={video.id}
              orientation="portrait"
              crop={video.crop}
              zoom={video.zoom}
              delay={(index % 4) * 45}
              isActive={activeVideoId === video.id}
              onActivate={() => onPlayVideo(video.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function WorkSection() {
  const [activeVideoId, setActiveVideoId] = useState(null)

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
            <TierSection
              key={tier.key}
              tier={tier}
              activeVideoId={activeVideoId}
              onPlayVideo={setActiveVideoId}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
