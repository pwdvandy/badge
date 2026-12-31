import { WHITE } from './canvas.js'

export const display = (size) => `800 expanded ${size}px "Archivo Variable", system-ui, sans-serif`
export const mono = (size, weight = 500) => `${weight} ${size}px "Geist Mono Variable", ui-monospace, monospace`

export function fitFont(g, lines, size, minSize, maxW) {
  do g.font = display(size)
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > maxW && (size -= 4) > minSize)
  return size
}

export function wrapMonoText(g, text, x, y, maxW, lineH, maxLines, highlights = [], highlightFont = g.font) {
  const phrases = highlights.map((p) => p.replaceAll(' ', '\u00a0'))
  highlights.forEach((p, i) => {
    text = text.replaceAll(p, phrases[i])
  })
  const lines = ['']
  for (const word of text.split(/ +/)) {
    const next = `${lines.at(-1)} ${word}`.trim()
    if (g.measureText(next).width <= maxW) lines[lines.length - 1] = next
    else lines.push(word)
  }
  if (lines.length > maxLines) lines[maxLines - 1] += '…'
  lines.slice(0, maxLines).forEach((l, i) => {
    const lineY = y + i * lineH
    let plain = l
    for (const phrase of phrases) {
      const at = l.indexOf(phrase)
      if (at < 0) continue
      const phraseX = x + g.measureText(l.slice(0, at)).width
      g.save()
      g.font = highlightFont
      g.fillStyle = WHITE
      g.fillText(phrase, phraseX, lineY)
      g.restore()
      plain = plain.replace(phrase, ' '.repeat(phrase.length))
    }
    g.fillText(plain, x, lineY)
  })
}
