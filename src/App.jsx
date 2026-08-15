import { useState } from 'react'
import LandingPage from './pages/LandingPage.jsx'
import ExperiencePage from './pages/ExperiencePage.jsx'

export default function App() {
  const [view, setView] = useState('landing')

  if (view === 'experience') {
    return <ExperiencePage onExit={() => setView('landing')} />
  }

  return <LandingPage onStart={() => setView('experience')} />
}
