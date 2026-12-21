import { useState, useEffect } from 'react'
import './App.css'
import Header from './components/Header/Header'
import PixelHero from './components/PixelHero/PixelHero'
import HeroAbout from './components/HeroAbout/HeroAbout'
import Services from './components/Services/Services'
import TechStack from './components/TechStack/TechStack'
import Projects from './components/Projects/Projects'
import Studies from './components/Studies/Studies'
import Contact from './components/Contact/Contact'
import TechBackground from './components/common/TechBackground'
import Preloader from './components/common/Preloader'
import { AnimatePresence } from 'framer-motion'

function App() {
  const [lang, setLang] = useState('pt') // 'pt' | 'en'
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false)
    }, 1800)

    return () => clearTimeout(timer)
  }, [])

  // Keep <html lang>, title and meta description in sync with the chosen language (SEO + a11y)
  useEffect(() => {
    const seo = {
      pt: {
        htmlLang: 'pt-BR',
        title: 'Allison Rodrigues | Desenvolvedor Full Stack .NET, React & Azure — Franca/SP',
        description: 'Allison Rodrigues, desenvolvedor Full Stack, Back-end (C# .NET, Node.js), Front-end (React, TypeScript), Mobile (React Native) e Cloud Azure em Franca/SP. Disponível para trabalho remoto e presencial.',
      },
      en: {
        htmlLang: 'en',
        title: 'Allison Rodrigues | Full Stack .NET, React & Azure Developer — Franca, Brazil',
        description: 'Allison Rodrigues, Full Stack, Back-end (C# .NET, Node.js), Front-end (React, TypeScript), Mobile (React Native) and Azure Cloud developer based in Franca, SP, Brazil. Available for remote and on-site work.',
      },
    }[lang]
    document.documentElement.lang = seo.htmlLang
    document.title = seo.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', seo.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', seo.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', seo.description)
  }, [lang])

  return (
    <div className="app">
      <AnimatePresence mode="wait">
        {loading && <Preloader />}
      </AnimatePresence>

      <TechBackground />
      <Header lang={lang} setLang={setLang} />
      <main style={{ position: 'relative', zIndex: 1 }}>
        <PixelHero lang={lang} />
        <HeroAbout lang={lang} />
        <Services lang={lang} />
        <TechStack lang={lang} />
        <Projects lang={lang} />
        <Studies lang={lang} />
        <Contact lang={lang} />
      </main>
    </div>
  )
}

export default App
