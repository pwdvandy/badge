import { Component, lazy, Suspense } from 'react'
import { endIntro } from '../page/intro.js'

const Scene = lazy(() => import('./badge/Scene.jsx'))
const FlatCard = lazy(() =>
  import('./FlatCard.jsx').catch(() => {
    document.querySelector('.details').classList.add('visible')
    return { default: () => null }
  }),
)

export default class CardStage extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    endIntro()
  }
  render() {
    return <Suspense fallback={null}>{this.state.failed ? <FlatCard /> : <Scene />}</Suspense>
  }
}
