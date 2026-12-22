// SpecGuard's YOLO11n detector (INT8 ONNX), run with ONNX Runtime in the browser.
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { retry } from '../steady'

export type Found = [name: string, score: number, box: [number, number, number, number]]
export type ToDetector = { load: string } | { pixels: Uint8ClampedArray; id: number }
export type FromDetector = { loaded: number } | { ready: true } | { id: number; found: Found[]; ms: number } | { error: string }

const NAMES = ['solder bridge', 'missing part', 'scratch', 'bent pin', 'burn', 'smudge']
const SIZE = 640
const say = (m: FromDetector) => postMessage(m)
let session: Promise<ort.InferenceSession> | undefined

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
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0])
  const h = Math.min(a[3], b[3]) - Math.max(a[1], b[1])
  if (w <= 0 || h <= 0) return 0
  return (w * h) / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - w * h)
}

async function detect(pixels: Uint8ClampedArray): Promise<Found[]> {
  const net = await session!
  const n = SIZE * SIZE
  const input = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) input[k * n + i] = pixels[i * 4 + k] / 255
  const result = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) })
  const out = result[net.outputNames[0]]
  const data = out.data as Float32Array
  const count = out.dims[2]
  const all: Found[] = []
  for (let i = 0; i < count; i++) {
    let best = 0
    for (let k = 1; k < NAMES.length; k++) if (data[(4 + k) * count + i] > data[(4 + best) * count + i]) best = k
    const score = data[(4 + best) * count + i]
    if (score < 0.25) continue
    const [x, y, w, h] = [0, 1, 2, 3].map((k) => data[k * count + i])
    all.push([NAMES[best], score, [x - w / 2, y - h / 2, x + w / 2, y + h / 2]])
  }
  all.sort((a, b) => b[1] - a[1])
  const kept: Found[] = []
  for (const f of all) if (!kept.some((k) => k[0] === f[0] && overlap(k[2], f[2]) > 0.45)) kept.push(f)
  return kept
}

addEventListener('message', async ({ data }: MessageEvent<ToDetector>) => {
  try {
    if ('load' in data) {
      session = load(data.load)
      await session
      return
    }
    await session
    const start = performance.now()
    const found = await detect(data.pixels)
    say({ id: data.id, found, ms: performance.now() - start })
  } catch (e) {
    say({ error: String(e) })
  }
})
