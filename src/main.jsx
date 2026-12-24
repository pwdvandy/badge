import { Component, lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono'
import './style.css'
import { endIntro } from './intro.js'
import { profile } from './profile.js'

// Three.js and the physics engine load after the page itself.
const Badge = lazy(() => import('./Badge.jsx'))
// Shown when the 3D card fails, usually because WebGL is off. If this can't load either, the plain text has to do.
const FlatCard = lazy(() => import('./FlatCard.jsx').catch(() => ({ default: () => <Details visible /> })))

// Plain HTML version of the card for screen readers and keyboards, shown to everyone if no card can load.
function Details({ visible }) {
  return (
    <section className={visible ? 'details visible' : 'details'} aria-label="About">
      <h1>{profile.name}</h1>
      <p>{profile.role}, {profile.location}</p>
      <p>{profile.about}</p>
      <ul>
        {profile.socials.map((s) => (
          <li key={s.label}><a href={s.url} target="_blank" rel="noopener">{s.label}</a></li>
        ))}
      </ul>
    </section>
  )
}

class CardStage extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    endIntro()
  }
  render() {
    return (
      <main>
        {this.state.failed ? (
          <Suspense fallback={<Details />}><FlatCard><Details /></FlatCard></Suspense>
        ) : (
          <>
            <Details />
            <Suspense fallback={null}><Badge /></Suspense>
          </>
        )}
      </main>
    )
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CardStage />
  </StrictMode>,
)
