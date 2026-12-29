import { drawFlat, links } from './cardTexture.js'
import { previewLink } from './linkPreview.js'

const face = await drawFlat()

// The badge's front as a still picture, for browsers that can't run the 3D one.
export default function FlatCard() {
  return (
    <div className="flat">
      <div className="flat-card" aria-hidden="true">
        <div ref={(el) => { el?.replaceChildren(face) }} />
        {/* Mouse and touch only. Keyboards and screen readers get the links in the HTML. */}
        {links.map((l) => (
          <a
            key={l.label}
            href={l.url}
            target="_blank"
            rel="noopener"
            tabIndex={-1}
            style={l.style}
            onPointerMove={(e) => previewLink(l, e)}
            onPointerDown={(e) => previewLink(undefined, e)}
            onPointerLeave={(e) => previewLink(undefined, e)}
          />
        ))}
      </div>
      <p role="status">
        <mark>The 3D card couldn't load.</mark> Turn on WebGL or hardware acceleration in your browser, then reload.
      </p>
    </div>
  )
}
