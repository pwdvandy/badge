import { hidePreview, showPreview } from '../page/linkPreview.js'
import { drawFlat } from '../textures/cardFaces.js'
import { links } from '../textures/cardLayout.js'

const face = await drawFlat()

export default function FlatCard() {
  return (
    <div className="flat">
      <div className="flat-card" aria-hidden="true">
        <div
          ref={(el) => {
            el?.replaceChildren(face)
          }}
        />
        {links.map((l) => (
          <a
            key={l.label}
            href={l.url}
            target="_blank"
            rel="noopener"
            tabIndex={-1}
            style={l.style}
            onPointerMove={(e) => showPreview(l, e)}
            onPointerDown={hidePreview}
            onPointerLeave={hidePreview}
          />
        ))}
      </div>
      <p role="status">
        <mark>The 3D card couldn't load.</mark> Turn on WebGL or hardware acceleration in your browser, then reload.
      </p>
    </div>
  )
}
