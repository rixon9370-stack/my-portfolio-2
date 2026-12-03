import { useMemo, useState } from 'react'
import { TIERS } from '../data/tiers'
import { VIDEOS } from '../data/videos'
import Reveal from './Reveal'
import VideoLightbox from './VideoLightbox'
import YouTubeCard from './YouTubeCard'
import './WorkSection.css'

function TierSection({ tier, onSelectVideo }) {
  const { landscapeVideos, portraitVideos, playlist } = useMemo(() => {
    const tierVideos = VIDEOS.filter((video) => video.tier === tier.key)
    const landscape = tierVideos.filter(
      (video) => video.orientation === 'landscape',
    )
    const portrait = tierVideos.filter(
      (video) => video.orientation === 'portrait',
    )
    return {
      landscapeVideos: landscape,
      portraitVideos: portrait,
      playlist: [...landscape, ...portrait],
    }
  }, [tier.key])

  const [featuredVideo, ...remainingLandscape] = landscapeVideos

  const openVideo = (videoId, triggerEl) => {
    const index = playlist.findIndex((v) => v.id === videoId)
    if (index !== -1) {
      onSelectVideo({
        tierName: tier.name,
        playlist,
        index,
        triggerEl,
      })
    }
  }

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
            onSelect={openVideo}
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
              onSelect={openVideo}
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
              onSelect={openVideo}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function WorkSection() {
  const [lightbox, setLightbox] = useState(null)
  const [preferredQuality, setPreferredQuality] = useState('highest')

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
              onSelectVideo={setLightbox}
            />
          ))}
        </div>
      </div>

      {lightbox && (
        <VideoLightbox
          tierName={lightbox.tierName}
          playlist={lightbox.playlist}
          currentIndex={lightbox.index}
          preferredQuality={preferredQuality}
          onSelectPreferredQuality={setPreferredQuality}
          onChangeIndex={(nextIndex) =>
            setLightbox((prev) =>
              prev ? { ...prev, index: nextIndex } : null,
            )
          }
          onClose={() => setLightbox(null)}
          returnFocusTo={lightbox.triggerEl}
        />
      )}
    </section>
  )
}
