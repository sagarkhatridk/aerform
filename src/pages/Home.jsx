import Hero from '../components/home/Hero.jsx'
import ColourEvolution from '../components/home/ColourEvolution.jsx'
import DesignInMotion from '../components/home/DesignInMotion.jsx'
import Anatomy from '../components/home/Anatomy.jsx'
import FeaturedCollection from '../components/home/FeaturedCollection.jsx'
import Lookbook from '../components/home/Lookbook.jsx'
import Philosophy from '../components/home/Philosophy.jsx'
import FinalStatement from '../components/home/FinalStatement.jsx'

export default function Home() {
  return (
    <>
      <Hero />
      <ColourEvolution />
      <DesignInMotion />
      <Anatomy />
      <FeaturedCollection />
      <Lookbook />
      <Philosophy />
      <FinalStatement />
    </>
  )
}
