import { Component, lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/geist-mono'
import { endIntro } from './intro.js'

// Three.js and the physics engine load after the page itself.
const Badge = lazy(() => import('./Badge.jsx'))
// Shown when the 3D card fails, usually because WebGL is off. If this can't load either, the plain text has to do.
const FlatCard = lazy(() =>
  import('./FlatCard.jsx').catch(() => {
    document.querySelector('.details').classList.add('visible')
    return { default: () => null }
  }),
)

class CardStage extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    endIntro()
  }
  render() {
    return <Suspense fallback={null}>{this.state.failed ? <FlatCard /> : <Badge />}</Suspense>
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CardStage />
  </StrictMode>,
)
