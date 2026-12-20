import dynamic from 'next/dynamic'
import Hero from '@/components/Hero'
import CoffeeAnimation from '@/components/CoffeeAnimation'

const SectionFallback = () => (
  <div className="py-16 container mx-auto px-4">
    <div className="skeleton h-8 w-48 mx-auto mb-6" />
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div className="skeleton h-48 rounded-2xl" />
      <div className="skeleton h-48 rounded-2xl" />
      <div className="skeleton h-48 rounded-2xl hidden lg:block" />
    </div>
  </div>
)

const Skills = dynamic(() => import('@/components/Skills'), { loading: SectionFallback })
const Courses = dynamic(() => import('@/components/Courses'), { loading: SectionFallback })
const Achievements = dynamic(() => import('@/components/Achievements'), { loading: SectionFallback })
const Videos = dynamic(() => import('@/components/Videos'), { loading: SectionFallback })
const Gallery = dynamic(() => import('@/components/Gallery'), { loading: SectionFallback })
const Certificates = dynamic(() => import('@/components/Certificates'), { loading: SectionFallback })
const Career = dynamic(() => import('@/components/Career'), { loading: SectionFallback })
const Contact = dynamic(() => import('@/components/Contact'), { loading: SectionFallback })

export default function Home() {
  return (
    <main className="min-h-screen bg-coffee-light">
      <CoffeeAnimation />
      <Hero />
      <section id="skills">
        <Skills />
      </section>
      <section id="courses">
        <Courses />
      </section>
      <section id="achievements">
        <Achievements />
      </section>
      <section id="videos">
        <Videos />
      </section>
      <section id="gallery">
        <Gallery />
      </section>
      <section id="certificates">
        <Certificates />
      </section>
      <section id="career">
        <Career />
      </section>
      <section id="contact">
        <Contact />
      </section>
    </main>
  )
}