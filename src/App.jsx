import AboutSection from './components/AboutSection'
import BrandsSection from './components/BrandsSection'
import ContactFooter from './components/ContactFooter'
import Hero from './components/Hero'
import Navbar from './components/Navbar'
import ProcessSection from './components/ProcessSection'
import ToolsSection from './components/ToolsSection'
import WorkSection from './components/WorkSection'

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <WorkSection />
        <BrandsSection />
        <AboutSection />
        <ToolsSection />
        <ProcessSection />
        <ContactFooter />
      </main>
    </>
  )
}
