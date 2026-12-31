import { defineConfig } from 'vite-plus'
import react from '@vitejs/plugin-react'
import { profile } from './src/profile.js'

const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const site = profile.site.replace(/\/$/, '')

// Plain HTML version of the card for search engines, screen readers and keyboards. Everyone sees it if no card can load.
const details = `<section class="details" aria-label="About">
        <h1>${escape(profile.name)}</h1>
        <p>${escape(`${profile.role}, ${profile.location}`)}</p>
        <p>${escape(profile.about)}</p>
        <p>I build web and mobile applications.</p>
        <p>${escape(`Skills: ${profile.skills.join(', ')}`)}</p>
        <ul>
          ${profile.socials.map((s) => `<li><a href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.label)}</a></li>`).join('\n          ')}
        </ul>
      </section>`

const meta = (key, name, content) => ({ tag: 'meta', attrs: { [key]: name, content }, injectTo: 'head' })
const link = (rel, href, attrs) => ({ tag: 'link', attrs: { rel, href, ...attrs }, injectTo: 'head' })

// The same facts for machines. The links tell search engines and chatbots which Tomáš Boďa this is.
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  alternateName: profile.name.normalize('NFD').replace(/\p{M}/gu, ''), // how people type it without accents
  jobTitle: profile.role,
  description: profile.description,
  knowsAbout: ['Web development', 'Mobile app development', ...profile.skills],
  homeLocation: { '@type': 'Place', name: profile.location },
  sameAs: profile.socials.map((s) => s.url).filter((url) => url.startsWith('http')),
  ...(site && { url: `${site}/` }),
}

const page = {
  name: 'page',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => ({
      html: html.replace('<!--details-->', () => details),
      tags: [
        { tag: 'title', children: escape(profile.name), injectTo: 'head' },
        meta('name', 'description', profile.description),
        meta('property', 'og:type', 'website'),
        meta('property', 'og:title', profile.name),
        meta('property', 'og:description', profile.description),
        meta('property', 'og:site_name', profile.name),
        meta('property', 'og:image', `${site}/og.jpg`),
        meta('property', 'og:image:width', '1200'),
        meta('property', 'og:image:height', '630'),
        meta('property', 'og:image:alt', `${profile.name} logo`),
        meta('name', 'twitter:card', 'summary_large_image'), // X takes the rest from the og: tags
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(person).replaceAll('<', '\\u003c'), injectTo: 'head' },
        ...(site ? [meta('property', 'og:url', `${site}/`), link('canonical', `${site}/`)] : []),
      ],
    }),
  },
}

// The 3D card's files are only found once the first script runs, and its fonts once the card does. Start them all at once.
const preload = {
  name: 'preload',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const files = Object.keys(bundle)
        .map((f) => `/${f}`)
        .filter((f) => !html.includes(f))
      return [
        // Every script except the flat card, which most visitors never need
        ...files.filter((f) => f.endsWith('.js') && !f.includes('FlatCard')).map((f) => link('modulepreload', f, { crossorigin: true })),
        ...files.filter((f) => f.endsWith('.wasm')).map((f) => link('preload', f, { as: 'fetch', type: 'application/wasm', crossorigin: true })),
        ...files.filter((f) => /(archivo|geist-mono)-latin(-ext)?-.*woff2$/.test(f)).map((f) => link('preload', f, { as: 'font', type: 'font/woff2', crossorigin: true })),
        link('preload', '/logo.svg', { as: 'image' }),
      ]
    },
  },
}

// Rapier ships its WebAssembly as text inside the script. As a file it is a third smaller and compiles while it downloads.
const rapierWasm = {
  name: 'rapier-wasm',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/rapier3d-compat/rapier.mjs')) return
    const out = code.replace(/\w+\.toByteArray\("[\w+/=]+"\)\.buffer/, "{module_or_path:new URL('./rapier_wasm3d_bg.wasm',import.meta.url)}")
    if (out === code) this.error('Rapier changed how it embeds its WebAssembly')
    return { code: out, map: null }
  },
}

// One page and no router, so 'mpa' makes missing files a 404. The default answers with index.html, which Lighthouse reads as a broken llms.txt.
export default defineConfig({
  appType: 'mpa',
  plugins: [react(), page, preload, rapierWasm],
  fmt: { singleQuote: true, semi: false, printWidth: 200 },
  lint: { categories: { correctness: 'error' } },
})
