import assert from 'node:assert'
import { test } from 'vite-plus/test'
import { icons } from '../textures/icons.js'
import { profile } from './profile.js'
import { QR_LINK } from './qr.js'

const MAX_SOCIALS = 4

test('the QR code opens the email link in the profile', () => {
  const email = profile.socials.find((s) => s.icon === 'email')
  assert.equal(email?.url, QR_LINK, 'make a new QR code in qr.js')
})

test('every social link fits on the card and has an icon', () => {
  assert(profile.socials.length <= MAX_SOCIALS)
  for (const s of profile.socials) assert(icons[s.icon], `no icon for ${s.label}`)
})

test('every highlight is a phrase from the about text', () => {
  for (const phrase of profile.highlights) assert(profile.about.includes(phrase), phrase)
})
