import { useMemo, useState } from 'react'
import { TIERS } from '../data/tiers'
import { VIDEOS } from '../data/videos'
import Reveal from './Reveal'
import VideoLightbox from './VideoLightbox'
import YouTubeCard from './YouTubeCard'
import './WorkSection.css'

function splitTierRows(videos, tier) {
  const landscape = videos.filter((v) => v.orientation === 'landscape')
  const portrait = videos.filter((v) => v.orientation === 'portrait')

  const defaultLandscape = landscape.slice(0, tier.defaultLandscape)
  const extraLandscape = landscape.slice(tier.defaultLandscape)
  const defaultPortrait = portrait.slice(0, tier.defaultPortrait)
  const extraPortrait = portrait.slice(tier.defaultPortrait)

  // Only promote a full-width 16:9 lead film when default landscape count is odd
  const hasLead = defaultLandscape.length % 2 === 1
  const featured = hasLead ? defaultLandscape[0] : null
  const landscapeGrid = hasLead ? defaultLandscape.slice(1) : defaultLandscape

  return {
    featured,
    landscapeGrid,
    extraLandscape,
    defaultPortrait,
    extraPortrait,
    playlist: [...landscape, ...portrait],
    extraCount: extraLandscape.length + extraPortrait.length,
  }
}

function TierSection({ tier, allVideos, isFirstTier, onSelectVideo }) {
  const [expanded, setExpanded] = useState(false)

  const {
    featured,
    landscapeGrid,
    extraLandscape,
    defaultPortrait,
    extraPortrait,
    playlist,
    extraCount,
  } = useMemo(() => splitTierRows(allVideos, tier), [allVideos, tier])

  const hasMore = extraCount > 0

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

  const defaultCols = tier.defaultPortraitCols || tier.portraitCols || 4
  const extraCols = tier.extraPortraitCols || tier.portraitCols || 4
  const defaultPortraitGridClass =
    defaultCols === 3
      ? 'video-grid video-grid--portrait video-grid--portrait-3'
      : 'video-grid video-grid--portrait'
  const extraPortraitGridClass =
    extraCols === 3
      ? 'video-grid video-grid--portrait video-grid--portrait-3'
      : 'video-grid video-grid--portrait'

  return (
    <div className="work-category">
      <Reveal className="work-category-header">
        <div className="work-category-meta">
          <span className="work-category-index">{tier.index}</span>
          <span className="work-category-count">
            {allVideos.length} {allVideos.length === 1 ? 'film' : 'films'}
          </span>
        </div>
        <h3 className="work-category-title">{tier.name}</h3>
        <p className="work-category-desc">{tier.description}</p>
      </Reveal>

      {featured && (
        <div className="video-featured">
          <YouTubeCard
            id={featured.id}
            orientation="landscape"
            crop={featured.crop}
            zoom={featured.zoom}
            featured={true}
            eager={isFirstTier}
            onSelect={openVideo}
          />
        </div>
      )}

      {landscapeGrid.length > 0 && (
        <div className="video-grid video-grid--landscape">
          {landscapeGrid.map((video, index) => (
            <YouTubeCard
              key={video.id}
              id={video.id}
              orientation="landscape"
              crop={video.crop}
              zoom={video.zoom}
              delay={(index % 2) * 60}
              onSelect={openVideo}
            />
          ))}
        </div>
      )}

      {extraLandscape.length > 0 && (
        <div
          className={`work-more-collapse ${expanded ? 'is-expanded' : ''}`}
          aria-hidden={!expanded}
        >
          <div className="work-more-inner">
            <div className="video-grid video-grid--landscape">
              {extraLandscape.map((video, index) => (
                <YouTubeCard
                  key={video.id}
                  id={video.id}
                  orientation="landscape"
                  crop={video.crop}
                  zoom={video.zoom}
                  delay={(index % 2) * 60}
                  forceVisible={expanded}
                  onSelect={openVideo}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {defaultPortrait.length > 0 && (
        <div className={defaultPortraitGridClass}>
          {defaultPortrait.map((video, index) => (
            <YouTubeCard
              key={video.id}
              id={video.id}
              orientation="portrait"
              crop={video.crop}
              zoom={video.zoom}
              delay={(index % defaultCols) * 55}
              onSelect={openVideo}
            />
          ))}
        </div>
      )}

      {extraPortrait.length > 0 && (
        <div
          className={`work-more-collapse ${expanded ? 'is-expanded' : ''}`}
          aria-hidden={!expanded}
        >
          <div className="work-more-inner">
            <div className={extraPortraitGridClass}>
              {extraPortrait.map((video, index) => (
                <YouTubeCard
                  key={video.id}
                  id={video.id}
                  orientation="portrait"
                  crop={video.crop}
                  zoom={video.zoom}
                  delay={(index % extraCols) * 55}
                  forceVisible={expanded}
                  onSelect={openVideo}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {hasMore && (
        <div className="work-more-actions">
          <button
            type="button"
            className="btn btn--secondary work-more-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? 'Show fewer' : `View more (${extraCount})`}
          </button>
        </div>
      )}
    </div>
  )
}

export default function WorkSection() {
  const [activeTab, setActiveTab] = useState('all')
  const [lightbox, setLightbox] = useState(null)

  const groupedByTier = useMemo(() => {
    return TIERS.map((tier) => ({
      tier,
      videos: VIDEOS.filter((v) => v.tier === tier.key),
    }))
  }, [])

  const visibleGroups = useMemo(() => {
    if (activeTab === 'all') return groupedByTier
    return groupedByTier.filter((g) => g.tier.key === activeTab)
  }, [activeTab, groupedByTier])

  return (
    <section id="work" className="section-block work-section">
      <div className="container">
        <Reveal className="work-header">
          <p className="section-label">SELECTED WORK</p>
          <h2 className="section-heading">
            Work that <span className="heading-muted">speaks for itself.</span>
          </h2>
          <p className="section-lead">
            Brand films, commercials and vertical social campaigns produced by our
            studio for regional and international labels.
          </p>
        </Reveal>

        <div
          className="work-tabs"
          role="tablist"
          aria-label="Filter projects by category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`work-tab ${activeTab === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <span>All</span>
            <span className="work-tab-count">{VIDEOS.length}</span>
          </button>

          {groupedByTier.map(({ tier, videos }) => (
            <button
              key={tier.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tier.key}
              className={`work-tab ${
                activeTab === tier.key ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab(tier.key)}
            >
              <span>{tier.name}</span>
              <span className="work-tab-count">{videos.length}</span>
            </button>
          ))}
        </div>

        <div key={activeTab} className="work-tiers work-tiers--animated">
          {visibleGroups.map(({ tier, videos }, idx) => (
            <TierSection
              key={tier.key}
              tier={tier}
              allVideos={videos}
              isFirstTier={idx === 0}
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
