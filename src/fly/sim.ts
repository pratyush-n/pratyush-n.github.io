// The spiking network and the game, ported line for line from the Python project
// (spiking.py and env.py). Outputs match the original to about 1e-15.

export interface FlyMeta {
  n: number
  theta: number[] // 16 readout weights and a bias: the only trained numbers
  poolN: number[]
  at: Record<string, [offset: number, length: number]>
}

type Typed<T> = new (b: ArrayBuffer, offset: number, length: number) => T
export const view = <T>(buf: ArrayBuffer, meta: FlyMeta, key: string, T: Typed<T>) => new T(buf, ...meta.at[key])

const TICKS = 8
const TAU = 8
const THRESHOLD = 0.4
const REFRACTORY = 2
const TRACE_DECAY = 0.85
const GAIN = 12
const INHIBITION = 1.2
const DRIVE = 5

export class Brain {
  readonly spikes: Uint8Array
  private n: number
  private theta: number[]
  private poolN: number[]
  private group: Uint8Array
  private pool: Uint8Array
  private wobble: Float64Array
  private post: Uint16Array
  private start: Uint32Array
  private w: Float64Array
  private v: Float64Array
  private trace: Float64Array
  private refractory: Uint8Array
  private input: Float64Array

  constructor(buf: ArrayBuffer, meta: FlyMeta) {
    const n = (this.n = meta.n)
    this.theta = meta.theta
    this.poolN = meta.poolN
    this.group = view(buf, meta, 'grp', Uint8Array)
    this.pool = view(buf, meta, 'pool', Uint8Array)
    this.wobble = view(buf, meta, 'wob', Float64Array)
    this.post = view(buf, meta, 'post', Uint16Array)
    const degree = view(buf, meta, 'deg', Uint16Array)
    const synapses = view(buf, meta, 'w', Uint16Array)
    const inhibitory = view(buf, meta, 'inh', Uint8Array)

    this.start = new Uint32Array(n + 1)
    for (let i = 0; i < n; i++) this.start[i + 1] = this.start[i] + degree[i]
    const total = new Float64Array(n)
    for (let e = 0; e < synapses.length; e++) total[this.post[e]] += synapses[e]
    this.w = new Float64Array(synapses.length)
    for (let i = 0; i < n; i++)
      for (let e = this.start[i]; e < this.start[i + 1]; e++)
        this.w[e] = ((GAIN * synapses[e]) / total[this.post[e]]) * (inhibitory[i] ? -INHIBITION : 1)

    this.v = new Float64Array(n)
    this.trace = new Float64Array(n)
    this.refractory = new Uint8Array(n)
    this.input = new Float64Array(n)
    this.spikes = new Uint8Array(n)
  }

  reset() {
    this.v.fill(0)
    this.trace.fill(0)
    this.refractory.fill(0)
    this.spikes.fill(0)
  }

  /** Runs eight ticks on one game observation and returns the flap probability. */
  act([height, velocity, distance, gap]: number[]) {
    const { n, v, trace, refractory, input, wobble, group, post, start, w, spikes } = this
    const drive = [
      0,
      DRIVE * (1.2 * velocity + 0.3 * (height - 0.5)), // optic flow cells
      DRIVE * (1.5 * (1 - distance) - 0.4), // looming detectors
      DRIVE * (1.5 * gap + 0.4 * (0.5 - height)), // object detectors
    ]
    spikes.fill(0)
    for (let t = 0; t < TICKS; t++) {
      input.fill(0)
      for (let i = 0; i < n; i++) {
        if (refractory[i]) refractory[i]--
        trace[i] *= TRACE_DECAY
        if (v[i] >= THRESHOLD && !refractory[i]) {
          v[i] = 0
          refractory[i] = REFRACTORY
          trace[i] += 1
          spikes[i]++
          for (let e = start[i], end = start[i + 1]; e < end; e++) input[post[e]] += w[e]
        }
      }
      for (let i = 0; i < n; i++) if (!refractory[i]) v[i] += (1 / TAU) * (-v[i] + input[i] + drive[group[i]] + wobble[i])
    }
    const pools = new Float64Array(this.poolN.length)
    for (let i = 0; i < n; i++) if (this.pool[i] !== 255) pools[this.pool[i]] += trace[i]
    let x = this.theta[pools.length]
    pools.forEach((sum, k) => (x += (sum / this.poolN[k]) * this.theta[k]))
    return 0.5 * (1 + Math.tanh(0.5 * x))
  }
}

export const W = 288
export const H = 512
export const PIPE_W = 52
export const GAP = 115
export const GROUND = 40
export const BIRD_X = 96
const SPACING = 220
const clip = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

export class Game {
  y = H / 2
  v = 0
  steps = 0
  score = 0
  dead = false
  pipes: { x: number; y: number; passed: boolean }[]
  private made = 0

  constructor(private gapAt: (k: number) => number) {
    this.pipes = [{ x: W + 40, y: gapAt(this.made++), passed: false }]
  }

  observe() {
    const p = this.pipes.find((p) => p.x + PIPE_W > BIRD_X - 6) ?? this.pipes[this.pipes.length - 1]
    return [this.y / H, clip(this.v / 10, -1, 1), clip((p.x - BIRD_X) / W, 0, 1), clip((p.y + GAP / 2 - this.y) / H, -1, 1)].map(Math.fround)
  }

  step(flap: boolean) {
    this.steps++
    this.v = flap ? -8.5 : Math.min(this.v + 0.5, 10)
    this.y += this.v
    for (const p of this.pipes) p.x -= 3
    if (this.pipes[this.pipes.length - 1].x < W + 20 - SPACING) this.pipes.push({ x: W + 20, y: this.gapAt(this.made++), passed: false })
    this.pipes = this.pipes.filter((p) => p.x + PIPE_W > -30)
    const top = this.y - 5
    const bottom = this.y + 5
    this.dead = top < 0 || bottom > H - GROUND
    for (const p of this.pipes) {
      if (this.dead) return
      if (p.x < BIRD_X + 6 && p.x + PIPE_W > BIRD_X - 6 && (top < p.y || bottom > p.y + GAP)) this.dead = true
      else if (!p.passed && p.x + PIPE_W < BIRD_X - 6) {
        p.passed = true
        this.score++
      }
    }
  }
}
