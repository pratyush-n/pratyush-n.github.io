// YOLOX-Nano on ONNX Runtime, with extra outputs so the page can draw what the layers compute.
// Everything happens in this worker: pictures from the camera never leave the browser.
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { retry } from '../steady'

export type Found = [name: string, score: number, box: [x: number, y: number, w: number, h: number]] // in photo widths
export type Sheet = { w: number; h: number; data: Uint8Array<ArrayBuffer> }
export type ToEye = { load: string; names: string[]; flips: number[] } | { pixels: Uint8ClampedArray; w: number; h: number }
export type FromEye = { loaded: number } | { ready: true } | { found: Found[]; sheets: Sheet[]; ms: number } | { error: string }

const SIZE = 416
const say = (m: FromEye, move: Transferable[] = []) => postMessage(m, { transfer: move })
let session: Promise<ort.InferenceSession> | undefined
let names: string[] = []
let flips: number[] = []
const range: [number, number][] = []

async function load(modelUrl: string) {
  let bytes = 0
  const once = async (url: string) => {
    const response = await fetch(url)
    if (!response.ok || !response.body) throw new Error(`${response.status} ${url}`)
    const parts: Uint8Array[] = []
    const reader = response.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
      bytes += value.length
      say({ loaded: bytes })
    }
    return new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer())
  }
  const get = (url: string) => retry(() => once(url))
  const [wasm, model] = await Promise.all([get(wasmUrl), get(modelUrl)])
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary = wasm
  const made = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
  say({ ready: true })
  return made
}

const overlap = (a: number[], b: number[]) => {
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])
  const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])
  return w <= 0 || h <= 0 ? 0 : (w * h) / (a[2] * a[3] + b[2] * b[3] - w * h)
}

/** Stretch one activation to 0..255, easing the range between frames so the sheets don't flicker. */
function toSheet(all: Float32Array, from: number, w: number, rows: number, slot: number): Sheet {
  const values = all.subarray(from, from + w * rows)
  const step = Math.max(1, Math.floor(values.length / 1500))
  const some = new Float32Array(Math.floor(values.length / step))
  for (let i = 0; i < some.length; i++) some[i] = values[i * step]
  some.sort()
  const lo = some[Math.floor(some.length * 0.02)]
  const hi = some[Math.floor(some.length * 0.997)]
  const r = (range[slot] ??= [lo, hi])
  r[0] += (lo - r[0]) * 0.3
  r[1] += (hi - r[1]) * 0.3
  const scale = 255 / Math.max(r[1] - r[0], 1e-6)
  const data = new Uint8Array(values.length)
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < w; x++) {
      const v = Math.min(255, Math.max(0, (values[y * w + x] - r[0]) * scale))
      data[(rows - 1 - y) * w + x] = flips[slot] ? 255 - v : v // bottom row first, as WebGL wants
    }
  return { w, h: rows, data }
}

async function see(pixels: Uint8ClampedArray, w: number, h: number) {
  const net = await session!
  const n = SIZE * SIZE
  const input = new Float32Array(3 * n).fill(114)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) input[k * n + y * SIZE + x] = pixels[(y * w + x) * 4 + 2 - k] // blue first
  const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) })

  const p = out[net.outputNames[0]].data as Float32Array
  const wide = 5 + names.length
  const all: Found[] = []
  const sure = new Float32Array((SIZE / 8) ** 2)
  let i = 0
  for (const stride of [8, 16, 32]) {
    const side = SIZE / stride
    for (let gy = 0; gy < side; gy++)
      for (let gx = 0; gx < side; gx++, i++) {
        const at = i * wide
        let best = 0
        for (let k = 1; k < names.length; k++) if (p[at + 5 + k] > p[at + 5 + best]) best = k
        const score = p[at + 4] * p[at + 5 + best]
        const f = stride / 8
        for (let a = 0; a < f; a++)
          for (let b = 0; b < f; b++) {
            const c = (gy * f + a) * (SIZE / 8) + gx * f + b
            if (score > sure[c]) sure[c] = score
          }
        if (score < 0.4) continue
        const [bw, bh] = [Math.exp(p[at + 2]) * stride, Math.exp(p[at + 3]) * stride]
        const [x, y] = [(p[at] + gx) * stride - bw / 2, (p[at + 1] + gy) * stride - bh / 2]
        all.push([names[best], score, [x / w, y / w, bw / w, bh / w]])
      }
  }
  all.sort((a, b) => b[1] - a[1])
  const found: Found[] = []
  for (const f of all) if (!found.some((k) => k[0] === f[0] && overlap(k[2], f[2]) > 0.45)) found.push(f)

  const sheets: Sheet[] = []
  for (const name of net.outputNames.slice(1)) {
    const t = out[name]
    const [, channels, , side] = t.dims
    const rows = Math.max(1, Math.round((side * h) / SIZE))
    for (let c = 0; c < channels; c++) sheets.push(toSheet(t.data as Float32Array, c * side * side, side, rows, sheets.length))
  }
  const side = SIZE / 8
  const rows = Math.round((side * h) / SIZE)
  const last = new Uint8Array(side * rows)
  for (let y = 0; y < rows; y++) for (let x = 0; x < side; x++) last[(rows - 1 - y) * side + x] = Math.min(255, sure[y * side + x] * 280)
  sheets.push({ w: side, h: rows, data: last })
  return { found, sheets }
}

addEventListener('message', async ({ data }: MessageEvent<ToEye>) => {
  try {
    if ('load' in data) {
      names = data.names
      flips = data.flips
      session = load(data.load)
      await session
      return
    }
    const start = performance.now()
    const { found, sheets } = await see(data.pixels, data.w, data.h)
    say({ found, sheets, ms: performance.now() - start }, sheets.map((s) => s.data.buffer))
  } catch (e) {
    say({ error: String(e) })
  }
})
