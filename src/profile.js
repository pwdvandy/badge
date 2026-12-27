// What the page says about you. The line about web and mobile applications is in vite.config.js.
export const profile = {
  // The site's address, like 'https://example.com'. Most apps show no picture in link previews without it.
  site: 'https://tomasboda.me',
  name: 'Tomáš Boďa',
  role: 'Software developer',
  location: 'Trnava, Slovakia',
  about: "A developer who loves bold design and modern technology. Better at building than writing bios, so let's connect.",
  // Not on the card. For search results, link previews, chatbots and screen readers.
  description: 'Software developer in Trnava, Slovakia. I build web and mobile apps with TypeScript, React and Swift.',
  skills: ['TypeScript', 'JavaScript', 'HTML', 'CSS', 'React', 'Swift', 'SwiftUI'],
  // Phrases from `about` to mark with a highlighter. Each stays together on one line.
  highlights: ['bold design', 'modern technology', "let's connect"],
  // icon must be a key of `icons` in cardTexture.js. Up to 4 fit on the card.
  socials: [
    { label: 'GitHub', icon: 'github', url: 'https://github.com/pwdvandy' },
    { label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/in/tomas-boda/' },
    { label: 'X', icon: 'x', url: 'https://x.com/pwdvandy' },
    // The QR code on the back opens this too. It doesn't follow changes here, so make a new one in qr.js.
    { label: 'Email', icon: 'email', url: 'mailto:tomasboda.dev@gmail.com' },
  ],
}
