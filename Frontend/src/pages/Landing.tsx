import { useEffect } from 'react'
import { Hero } from '../components/landing/Hero'
import { Intro } from '../components/landing/FeatureGrid'
import { EmotionDemo } from '../components/landing/EmotionDemo'
import { How } from '../components/landing/How'
import { Faq } from '../components/landing/Faq'
import { Cta, Footer } from '../components/landing/Closing'

export default function Landing() {
  // The marketing site is always dark, so keep overscroll areas black too.
  useEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = '#050505'
    return () => { document.body.style.background = prev }
  }, [])

  return (
    <div className="dark" style={{ background: '#050505', color: 'var(--text)' }}>
      <main>
        <Hero />
        <Intro />
        <EmotionDemo />
        <How />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  )
}
