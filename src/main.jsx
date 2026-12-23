import { Component, lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono'
import './style.css'
import { profile } from './profile.js'
import Doodles from './Doodles.jsx'

// Three.js and the physics engine load after the page itself.
const Badge = lazy(() => import('./Badge.jsx'))

// Plain HTML version of the card for screen readers and keyboards, shown to everyone if WebGL fails.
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
  render() {
    const { failed } = this.state
    return (
      <main>
        <Doodles />
        <Details visible={failed} />
        {!failed && <Suspense fallback={null}><Badge /></Suspense>}
      </main>
    )
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CardStage />
  </StrictMode>,
)
