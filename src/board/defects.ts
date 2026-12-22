// Draws the same defects SpecGuard's generator was trained on
// (specguard/synth/pcb_generator.py), at the spot the visitor picks.

type Ctx = CanvasRenderingContext2D
export const SIZE = 640
export type Tool = 'scratch' | 'burn' | 'solder' | 'part' | 'smudge'

const PARTS: [number, number, number, number][] = [
  ...[148, 198, 248, 392, 442].map((y): [number, number, number, number] => [132, y, 34, 16]),
  ...[148, 198, 248, 392, 442].map((y): [number, number, number, number] => [508, y, 34, 16]),
  [250, 126, 16, 34], [390, 126, 16, 34], [250, 488, 16, 34], [390, 488, 16, 34],
]
const PINS = Array.from({ length: 9 }, (_, i) => i * 12).flatMap((d) => [
  { x: 272 + d, y: 228, flat: true },
  { x: 272 + d, y: 388, flat: true },
  { x: 240, y: 260 + d, flat: false },
  { x: 400, y: 260 + d, flat: false },
])
const SERIAL = [170, 535, 470, 588]

const nearest = <T>(all: T[], d: (t: T) => number) => all.reduce((a, b) => (d(b) < d(a) ? b : a))
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number) => {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 7)
}

export function scratch(c: Ctx, points: [number, number][]) {
  const path = (dx: number, dy: number, width: number, color: string) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)))
    c.stroke()
  }
  c.lineCap = c.lineJoin = 'round'
  path(0, 0, 6, 'rgb(62,48,36)')
  path(0, 0, 3, 'rgb(232,178,96)')
  path(1, -1, 1, 'rgb(250,228,195)')
}

export function burn(c: Ctx, x: number, y: number) {
  const r = 20
  const image = c.getImageData(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8)
  for (let j = 0; j < image.height; j++)
    for (let i = 0; i < image.width; i++) {
      const d = Math.hypot((i - r - 4) / r, (j - r - 4) / (r * 0.85)) + (Math.random() + Math.random() - 1) * 0.22
      const halo = 0.85 * Math.pow(Math.max(0, Math.min(1, 1 - d)), 1.3)
      const core = 0.92 * Math.max(0, Math.min(1, 1 - d * 1.85))
      ;[[88, 18], [44, 14], [28, 12]].forEach(([brown, black], k) => {
        const p = (j * image.width + i) * 4 + k
        image.data[p] = (image.data[p] * (1 - halo) + brown * halo) * (1 - core) + black * core
      })
    }
  c.putImageData(image, x - r - 4, y - r - 4)
}

export function solder(c: Ctx, x: number, y: number) {
  const p = nearest(PINS, (q) => Math.hypot(q.x - x, q.y - y))
  const [rx, ry] = p.flat ? [14, 9] : [9, 14]
  c.fillStyle = 'rgb(216,208,198)'
  oval(c, p.x, p.y, rx, ry)
  c.fill()
  c.fillStyle = 'rgb(252,248,242)'
  oval(c, p.x - 2, p.y - 2, rx - 5, ry - 4)
  c.fill()
  c.strokeStyle = 'rgb(138,128,118)'
  c.lineWidth = 1
  oval(c, p.x, p.y, rx, ry)
  c.stroke()
}

export function part(c: Ctx, x: number, y: number) {
  const [cx, cy, w, h] = nearest(PARTS, (q) => Math.hypot(q[0] - x, q[1] - y))
  const [l, t, r, b] = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
  const fill = (x1: number, y1: number, x2: number, y2: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x1, y1, x2 - x1 + 1, y2 - y1 + 1)
  }
  const pads = (d: number, e: number, s: number, color: string) => {
    if (w > h) {
      fill(l - d, t + s, l + e, b - s, color)
      fill(r - e, t + s, r + d, b - s, color)
    } else {
      fill(l + s, t - d, r - s, t + e, color)
      fill(l + s, b - e, r - s, b + d, color)
    }
  }
  pads(4, 7, 1, 'rgb(202,195,185)')
  fill(l, t, r, b, 'rgb(20,66,32)')
  pads(3, 6, 2, 'rgb(212,165,72)')
  c.strokeStyle = 'rgb(118,74,42)'
  c.lineWidth = 2
  oval(c, cx, cy, w / 2, h / 2)
  c.stroke()
}

export function smudge(c: Ctx, x: number) {
  const cx = Math.max(SERIAL[0] + 42, Math.min(SERIAL[2] - 48, x))
  const [l, t, w, h] = [Math.round(cx) - 28, 545, 56, 33]
  const from = c.getImageData(l, t, w, h)
  const to = c.createImageData(w, h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      for (let k = 0; k < 3; k++) {
        let sum = 0
        for (let d = -7; d <= 7; d++) sum += from.data[(j * w + Math.max(0, Math.min(w - 1, i + d))) * 4 + k]
        const p = (j * w + i) * 4
        to.data[p + k] = (sum / 15) * 0.65 + [180, 184, 175][k] * 0.35
        to.data[p + 3] = 255
      }
  c.putImageData(to, l, t)
}
