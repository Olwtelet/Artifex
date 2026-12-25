/**
 * Draws the site's social card as an 80s TV station ident (1200x630).
 *
 *   pnpm generate:ident
 *
 * The "A" mark, in airbrushed chrome, flies in from a distant star and leaves
 * the site's seven SMPTE colour bars behind it as a slit-scan trail; under it,
 * OLWTELET in multi-line lettering drawn here, so no font is involved. The
 * clean picture then goes through a small composite-video simulation: narrow,
 * smeared chroma, sharpened luma, scanlines, tape noise and the torn lines a
 * VCR leaves at the bottom of the frame.
 *
 * Everything random is seeded, so a rerun draws the same picture. The output,
 * public/assets/og/ident.jpg, is committed. It is a JPEG because grain makes a
 * PNG too heavy for WhatsApp's link previews. Chat apps cache cards by URL:
 * after a redesign, give the file a new name instead of replacing it.
 */
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { readLogo } from './logo.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outFile = path.join(root, 'public', 'assets', 'og', 'ident.jpg')

const W = 1200
const H = 630
/** Supersampling: the thin trail lines need it. */
const SCALE = 2

/** The site's colour bars, ordered from the logo back to the star. */
const BARS = [
  '#3350ff',
  '#e4262b',
  '#cf35bf',
  '#1fb552',
  '#18bfc6',
  '#e6c412',
  '#f3efe2',
]

let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
/** Roughly normal, standard deviation about 0.7. */
const noise = () => (random() + random() + random() + random() - 2) * 1.2
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// ---------------------------------------------------------------------------
// The mark and its flight path
// ---------------------------------------------------------------------------

const logo = await readLogo()
const [vx, vy, vw, vh] = logo.viewBox
/** One subpath per face of the prism, so each can catch the light alone. */
const faces = logo.d.split(/(?=M )/).map((face) => face.trim())

const MARK_HEIGHT = 338
/** Cubic Bézier from the finished logo back to the star it came from. */
const FLIGHT = [
  [600, 236],
  [1140, 500],
  [1370, -90],
  [96, 250],
]
const TRAIL_FRAMES = 300

function flightPoint(t) {
  const u = 1 - t
  const [a, b, c, d] = FLIGHT
  return [0, 1].map(
    (k) =>
      u * u * u * a[k] +
      3 * u * u * t * b[k] +
      3 * u * t * t * c[k] +
      t * t * t * d[k]
  )
}

/** Places the mark centred on (x, y) at a given height. */
const place = (x, y, height, rotation = 0) =>
  `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rotation.toFixed(2)}) scale(${(height / vh).toFixed(5)}) translate(${-(vx + vw / 2)} ${-(vy + vh / 2)})`

/** Every past frame of the flight, farthest first, each hiding the last. */
function trail() {
  let frames = ''
  for (let i = TRAIL_FRAMES; i >= 1; i--) {
    const t = i / TRAIL_FRAMES
    const [x, y] = flightPoint(t ** 0.9)
    const height = MARK_HEIGHT * lerp(1, 0.012, t ** 0.72)
    const color = BARS[Math.min(BARS.length - 1, Math.floor(t * BARS.length))]
    frames += `<g transform="${place(x, y, height, -16 * t)}"><path d="${logo.d}" fill="#04050d" fill-opacity="0.5" stroke="${color}" stroke-opacity="${(0.95 - 0.35 * t).toFixed(2)}" stroke-width="${((1.5 * vh) / height).toFixed(1)}" stroke-linejoin="round"/></g>`
  }
  return frames
}

function mark() {
  const paints = ['tall', 'facet', 'side', 'front', 'facet', 'side']
  const [x, y] = FLIGHT[0]
  return `<g transform="${place(x, y, MARK_HEIGHT)}">
    <path d="${logo.d}" fill="#05060f" stroke="#05060f" stroke-width="10"/>
    ${faces.map((d, i) => `<path d="${d}" fill="url(#${paints[i % paints.length]})"/>`).join('')}
    <path d="${logo.d}" fill="none" stroke="#fffaf0" stroke-width="2.4" stroke-opacity="0.85"/>
  </g>`
}

/** Canvas position of a point given in the logo's own coordinates. */
const onMark = (x, y) => [
  FLIGHT[0][0] + ((x - (vx + vw / 2)) * MARK_HEIGHT) / vh,
  FLIGHT[0][1] + ((y - (vy + vh / 2)) * MARK_HEIGHT) / vh,
]

// ---------------------------------------------------------------------------
// Lettering: glyph centre lines on a 100-unit cap height, stroked several
// times in alternating black and white to split each stroke into parallel lines
// ---------------------------------------------------------------------------

const GLYPHS = {
  O: {
    width: 108,
    d: 'M34 0 H74 A34 34 0 0 1 108 34 V66 A34 34 0 0 1 74 100 H34 A34 34 0 0 1 0 66 V34 A34 34 0 0 1 34 0 Z',
  },
  L: { width: 78, d: 'M0 -17 V72 A28 28 0 0 0 28 100 H95' },
  W: {
    width: 140,
    d: 'M0 -17 V72 A28 28 0 0 0 28 100 H112 A28 28 0 0 0 140 72 V-17 M70 -17 V100',
  },
  T: { width: 104, d: 'M-17 0 H121 M52 0 V117' },
  E: {
    width: 82,
    d: 'M99 0 H28 A28 28 0 0 0 0 28 V72 A28 28 0 0 0 28 100 H99 M0 50 H90',
  },
}
const LINES = [
  [34, 'white'],
  [27.5, 'black'],
  [21, 'white'],
  [14.5, 'black'],
  [8, 'white'],
]
const LETTER_GAP = 52
const WORD = { text: 'OLWTELET', width: 800, top: 468 }

function wordMask() {
  let x = 0
  const letters = [...WORD.text].map((letter) => {
    const { width, d } = GLYPHS[letter]
    const placed = `<path transform="translate(${x} 0)" d="${d}"/>`
    x += width + LETTER_GAP
    return placed
  })
  const length = x - LETTER_GAP
  const k = WORD.width / (length + LINES[0][0])
  const layers = LINES.map(
    ([width, color]) =>
      `<g fill="none" stroke="${color}" stroke-width="${width}">${letters.join('')}</g>`
  )
  return `<g transform="translate(${((W - length * k) / 2).toFixed(2)} ${WORD.top}) scale(${k.toFixed(5)})">${layers.join('')}</g>`
}

const WORDMARK = `<rect width="${W}" height="${H}" fill="url(#word)" mask="url(#letters)"/>`

// ---------------------------------------------------------------------------
// Sky and star-filter glints
// ---------------------------------------------------------------------------

function stars() {
  let sky = ''
  for (let i = 0; i < 260; i++) {
    const brightness = random() ** 4
    sky += `<circle cx="${(random() * W).toFixed(1)}" cy="${(random() * H).toFixed(1)}" r="${(0.5 + brightness * 1.5).toFixed(2)}" fill="${random() > 0.75 ? '#ffd9b0' : '#cfe0ff'}" opacity="${(0.25 + brightness * 0.75).toFixed(2)}"/>`
  }
  return sky
}

function glint([x, y], radius, opacity = 1) {
  const ray = (angle, length, thickness) =>
    `<ellipse rx="${length}" ry="${thickness}" transform="rotate(${angle})" fill="url(#ray)"/>`
  return `<g opacity="${opacity}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(8)">
    ${ray(0, radius, 1.5)}${ray(90, radius, 1.5)}
    ${ray(45, radius * 0.42, 1.1)}${ray(135, radius * 0.42, 1.1)}
    <circle r="${radius * 0.16}" fill="url(#core)"/>
  </g>`
}

const GLINTS =
  glint(onMark(395, 140), 120) +
  glint(onMark(1030, 838), 62, 0.8) +
  glint(flightPoint(1), 84, 0.95)

// ---------------------------------------------------------------------------
// Picture
// ---------------------------------------------------------------------------

const stops = (list) =>
  list
    .map(
      ([offset, color, opacity = 1]) =>
        `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`
    )
    .join('')

const DEFS = `<defs>
  <radialGradient id="sky" cx="50%" cy="38%" r="75%">${stops([
    [0, '#16205c'],
    [0.38, '#0a0e30'],
    [1, '#020208'],
  ])}</radialGradient>
  <linearGradient id="tall" x1="0" y1="0" x2="0" y2="1">${stops([
    [0, '#f7fbff'],
    [0.25, '#8fb6f0'],
    [0.5, '#23408f'],
    [0.56, '#0b1030'],
    [0.6, '#6b2a12'],
    [0.78, '#f0a040'],
    [1, '#fff3cf'],
  ])}</linearGradient>
  <linearGradient id="facet" x1="0" y1="0" x2="1" y2="1">${stops([
    [0, '#dfeaff'],
    [0.45, '#5e7fd0'],
    [0.62, '#151a45'],
    [1, '#d98a3a'],
  ])}</linearGradient>
  <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">${stops([
    [0, '#1a1f4a'],
    [1, '#b8c8f0'],
  ])}</linearGradient>
  <linearGradient id="front" x1="0" y1="0" x2="0" y2="1">${stops([
    [0, '#fff6dc'],
    [1, '#c2641e'],
  ])}</linearGradient>
  <linearGradient id="word" gradientUnits="userSpaceOnUse" x1="0" y1="${WORD.top - 14}" x2="0" y2="${WORD.top + 90}">${stops(
    [
      [0, '#ffffff'],
      [0.48, '#ffe9b8'],
      [0.52, '#ffb347'],
      [1, '#f2542d'],
    ]
  )}</linearGradient>
  <radialGradient id="ray">${stops([
    [0, '#fff'],
    [0.25, '#fff', 0.75],
    [1, '#bcd4ff', 0],
  ])}</radialGradient>
  <radialGradient id="core">${stops([
    [0, '#fff'],
    [0.4, '#fff', 0.7],
    [1, '#fff', 0],
  ])}</radialGradient>
  <mask id="letters" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="black"/>${wordMask()}
  </mask>
</defs>`

const draw = (body) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W} ${H}">${DEFS}${body}</svg>`
    )
  )

async function picture() {
  const lights = trail() + mark() + WORDMARK
  const [sky, art, bloom, glints] = await Promise.all([
    draw(`<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars()}`)
      .png()
      .toBuffer(),
    draw(lights).png().toBuffer(),
    draw(`<rect width="${W}" height="${H}"/>${lights}`)
      .blur(9)
      .png()
      .toBuffer(),
    draw(GLINTS).png().toBuffer(),
  ])
  // optical glow: a tight halo plus a wide haze, both from the same light
  const [halo, haze] = await Promise.all([
    sharp(bloom).linear(0.3, 0).png().toBuffer(),
    sharp(bloom).blur(44).linear(0.85, 0).png().toBuffer(),
  ])
  return sharp(sky)
    .composite([
      { input: art },
      { input: halo, blend: 'screen' },
      { input: haze, blend: 'screen' },
      { input: glints, blend: 'screen' },
    ])
    .png()
    .toBuffer()
}

// ---------------------------------------------------------------------------
// Composite video
// ---------------------------------------------------------------------------

/** Horizontal Gaussian blur of one plane, optionally delayed to the right. */
function smear(plane, sigma, delay = 0) {
  const radius = Math.ceil(sigma * 3)
  const kernel = []
  for (let j = -radius; j <= radius; j++) {
    kernel.push(Math.exp((-j * j) / (2 * sigma * sigma)))
  }
  const sum = kernel.reduce((a, b) => a + b, 0)
  const result = new Float32Array(plane.length)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let total = 0
      for (let j = -radius; j <= radius; j++) {
        total +=
          plane[y * W + clamp(x + j - delay, 0, W - 1)] * kernel[j + radius]
      }
      result[y * W + x] = total / sum
    }
  }
  return result
}

/** Encodes RGB as YIQ, wears each plane the way tape does, and decodes it. */
function tape(rgb) {
  const planes = [0, 1, 2].map(() => new Float32Array(W * H))
  for (let i = 0; i < W * H; i++) {
    const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]
    planes[0][i] = 0.299 * r + 0.587 * g + 0.114 * b
    planes[1][i] = 0.596 * r - 0.274 * g - 0.322 * b
    planes[2][i] = 0.211 * r - 0.523 * g + 0.312 * b
  }
  const luma = smear(planes[0], 0.75)
  const soft = smear(planes[0], 2.6, 1)
  const inPhase = smear(planes[1], 4.2, 3)
  const quadrature = smear(planes[2], 6, 4)

  const TORN_LINES = 9
  const out = Buffer.alloc(W * H * 3)
  for (let y = 0; y < H; y++) {
    const scanline = [1, 1.05, 0.86][y % 3]
    const hum = noise() * 0.9
    const tear = Math.max(0, (y - (H - TORN_LINES)) / TORN_LINES)
    const shift = Math.round(
      noise() * 0.35 + tear * tear * 46 + tear * noise() * 9
    )
    let grain = 0
    for (let x = 0; x < W; x++) {
      const p = y * W + clamp(x + shift, 0, W - 1)
      grain = grain * 0.55 + noise() * 3.4
      const dx = (x / W - 0.5) * 2
      const dy = (y / H - 0.5) * 2
      const vignette =
        1 - 0.34 * Math.min(1.5, (dx * dx + dy * dy) * 0.75) ** 1.6
      const Y =
        (luma[p] + (luma[p] - soft[p]) * 0.5) * scanline * vignette +
        5 +
        hum +
        grain
      const chroma = 0.96 * vignette * (tear ? 0.5 : 1)
      const I = inPhase[p] * chroma
      const Q = quadrature[p] * chroma
      const o = (y * W + x) * 3
      out[o] = clamp(Y + 0.956 * I + 0.621 * Q, 0, 255)
      out[o + 1] = clamp(Y - 0.272 * I - 0.647 * Q, 0, 255)
      out[o + 2] = clamp(Y - 1.106 * I + 1.703 * Q, 0, 255)
    }
  }
  return out
}

const clean = await sharp(await picture())
  .resize(W, H)
  .removeAlpha()
  .raw()
  .toBuffer()

await mkdir(path.dirname(outFile), { recursive: true })
const { size } = await sharp(tape(clean), {
  raw: { width: W, height: H, channels: 3 },
})
  .jpeg({ quality: 84, chromaSubsampling: '4:4:4', mozjpeg: true })
  .toFile(outFile)
console.log(`wrote ident.jpg (${Math.round(size / 1024)} kB)`)
