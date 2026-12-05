import { useEffect } from 'react'
import AboutSection from './components/AboutSection'
import BrandsSection from './components/BrandsSection'
import ContactFooter from './components/ContactFooter'
import Hero from './components/Hero'
import Navbar from './components/Navbar'
import ProcessSection from './components/ProcessSection'
import ServicesSection from './components/ServicesSection'
import ToolsSection from './components/ToolsSection'
import WorkSection from './components/WorkSection'
import { preloadYouTubeIframeAPI } from './utils/youtubeApi'

export default function App() {
  useEffect(() => {
    preloadYouTubeIframeAPI()
  }, [])

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <BrandsSection />
        <WorkSection />
        <AboutSection />
        <ServicesSection />
        <ToolsSection />
        <ProcessSection />
        <ContactFooter />
      </main>
    </>
  )
}
