// Badly drawn on purpose: lines overshoot, circles don't close. Each one sits in a 100x100 box.
// `fill` is a lime scribble under the pencil. Order is the order in the pattern, 4 to a row.
const doodles = [
  { // flower
    tilt: 8,
    fill: 'M45 31l8-6M45 37l12-9',
    ink: 'M50 23c-8-1-11 6-9 11 3 6 12 6 15 1 2-6-1-11-8-12M45 23C34 4 57-1 55 22M57 26c17-13 25 9 2 9M55 38c13 16-8 22-9 2M41 37c-18 10-22-11-1-10M51 52c-3 14 3 27-1 44M50 78c5-14 17-15 22-13-2 10-12 15-22 14',
  },
  { // cat
    tilt: -6,
    ink: 'M22 40L19 11l20 14c8-3 16-3 23 0L80 10l0 32c9 27-9 45-31 45C26 88 13 67 24 38M37 47l1 9M62 46l0 10M46 63l8 0-4 6-5-6M50 69c-1 8-10 8-12 3M50 69c2 8 11 7 12 1M27 62L6 58M27 68L7 73M72 62l21-5M73 68l20 6',
  },
  { // balloon
    tilt: 9,
    fill: 'M34 31l18-18M34 43l31-29M42 49l26-24',
    ink: 'M51 6C31 4 24 22 29 37c4 12 13 19 21 21 12-4 22-17 22-31C72 13 63 5 48 7M50 58l-6 7 12 0-6-8M50 65c-9 11 9 15 0 32',
  },
  { // boat
    tilt: 5,
    ink: 'M12 65l76-2c-5 14-11 20-19 22l-40 1C20 83 14 75 11 63M49 64L47 9l31 44-29 2M45 20L21 55l25-1M3 93c8-7 12 6 21-1 8-6 13 6 22 0 9-6 13 5 22-1 9-5 13 6 25-1',
  },
  { // smiley
    tilt: -9,
    ink: 'M54 9C28 6 8 25 10 52c2 26 22 41 46 38 25-3 37-23 34-46C87 22 70 8 46 12M36 34c-1 5 0 9 1 13M63 31c1 5 0 10 1 15M27 58c6 17 38 21 47-3M22 60l9-5M69 52l9 5',
  },
  { // star
    tilt: 6,
    ink: 'M22 91L51 8l25 85L7 38l87-3L18 94',
  },
  { // house
    tilt: -5,
    ink: 'M20 46l3 46 58-2-2-47M9 52L49 12l43 38M46 91l-1-22 14-1 2 23M65 27l0-15 10 0 1 24M26 53l11-1 1 10-12 1 1-12',
  },
  { // sun
    tilt: 0,
    fill: 'M36 44l14-11M35 55l27-20M40 63l27-20M50 67l17-12',
    ink: 'M52 30c-14-2-23 9-21 22 2 12 12 19 23 16 12-3 17-13 14-24-3-10-11-15-21-12M50 19l1-14M71 27l11-12M79 48l16-2M73 69l10 13M52 79l-2 16M31 70L18 82M22 51L5 53M30 31L19 17',
  },
  { // fish
    tilt: -8,
    ink: 'M69 52C50 23 21 27 7 51c15 26 45 25 63-1l23-20c-5 13-5 27 2 41L68 49M25 43c-3 1-2 6 1 5 3 0 2-5-2-5M38 36c7 9 7 20-1 30M50 45l6 5-6 5M9 53l9 2',
  },
  { // lightning
    tilt: 8,
    fill: 'M41 40l22-24M36 51l25-26M48 53l18-15M45 72l17-20',
    ink: 'M55 6L25 54l23-3L36 95l40-56-25 3L68 7 53 8',
  },
  { // cloud
    tilt: 3,
    ink: 'M24 68C4 70 4 46 23 47c-2-22 27-27 33-10 14-10 29 3 22 15 20 1 17 20 1 18L21 69M32 79l-4 11M50 78l-4 13M67 79l-4 10',
  },
  { // mushroom
    tilt: 7,
    fill: 'M20 43l24-23M29 49l34-31M45 49l28-25M60 50l20-17',
    ink: 'M10 53C9 5 88 3 91 51c-20 6-60 5-83 1M37 55c2 13 0 23-5 34 11 5 27 4 36-1-6-10-7-21-5-33M33 30c-6 1-6 10 1 9 7 0 6-10-2-9M62 27c-7 2-5 12 2 11 7-2 5-13-3-11',
  },
  { // stick figure
    tilt: -4,
    ink: 'M50 8c-10-1-15 8-12 16 4 9 18 9 22 0 3-9-2-16-12-15M49 31l-1 35M48 65L31 93M48 65l19 27M48 43L22 29M48 43l28-17M45 17l0 2M54 16l0 3M44 23c3 3 7 3 10 0',
  },
  { // spiral
    tilt: 0,
    ink: 'M51 51c3-6 10 0 6 6-6 9-20 3-19-9 1-16 24-20 33-6 10 18-4 37-24 35C22 74 14 45 29 27 47 7 80 15 88 40',
  },
  { // cup
    tilt: -5,
    ink: 'M18 41l5 46c14 5 33 4 45 0l5-47c-17 5-38 5-56-1 15-6 40-6 55 1M72 50c24-6 24 25-2 25M34 28c-7-8 6-11 0-21M48 27c-7-8 6-12 0-22M61 28c-6-7 5-10 1-19',
  },
]

const COLUMNS = 4
const CELL_W = 180
const CELL_H = 140
const SCALE = 0.85

// Every other row shifts by half a cell, like bricks.
const place = (i, tilt) => {
  const row = Math.floor(i / COLUMNS)
  const x = ((i % COLUMNS) + (row % 2 ? 0.75 : 0.25)) * CELL_W
  const y = (row + 0.5) * CELL_H
  return `translate(${x} ${y}) rotate(${tilt}) scale(${SCALE}) translate(-50 -50)`
}

export default function Doodles() {
  return (
    <svg className="doodles" aria-hidden="true">
      {/* Pencil: bend the line a little, then let paper grain show through it */}
      <filter id="pencil" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" xChannelSelector="R" yChannelSelector="G" result="line" />
        <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="8" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -1.4" result="grain" />
        <feComposite in="line" in2="grain" operator="in" />
      </filter>
      <pattern
        id="doodles"
        patternUnits="userSpaceOnUse"
        width={COLUMNS * CELL_W}
        height={Math.ceil(doodles.length / COLUMNS) * CELL_H}
        patternTransform="rotate(-14) scale(2.3)"
      >
        {doodles.map((d, i) => (
          <g key={d.ink} transform={place(i, d.tilt)}>
            {d.fill && <path className="scribble" d={d.fill} />}
            <path d={d.ink} />
            {/* Second, lighter pass that misses the first */}
            <path d={d.ink} opacity="0.5" transform="rotate(1.5 50 50) translate(1 -0.6)" />
          </g>
        ))}
      </pattern>
      <g filter="url(#pencil)">
        <rect width="100%" height="100%" fill="url(#doodles)" stroke="none" />
      </g>
    </svg>
  )
}
