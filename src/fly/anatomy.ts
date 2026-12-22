import { view, type FlyMeta } from './sim'

// Draws the nervous system: 56,000 real cell bodies as context, the simulated
// neurons on top, and a sample of the synapses that carry each spike.

const VERT = `
attribute vec3 p; attribute float a;
uniform mat3 turn; uniform vec2 scale, shift; uniform float dot; uniform mediump float kind;
varying float act;
void main(){
  vec3 q = turn * p;
  float near = 1. / (1. + .28 * q.z);
  gl_Position = vec4(q.x * near * scale.x + shift.x, -q.y * near * scale.y + shift.y, 0., 1.);
  gl_PointSize = dot * near * (kind < .5 ? 1.15 : 1.5 + 1.7 * a);
  act = a;
}`
const FRAG = `
precision mediump float; varying float act; uniform float kind;
void main(){
  if (kind < 1.5 && distance(gl_PointCoord, vec2(.5)) > .5) discard;
  if (kind < .5) gl_FragColor = vec4(.17, .01, .07, .5);
  else if (kind < 1.5) gl_FragColor = mix(vec4(.98, .56, .65, .8), vec4(.90, 1., .95, 1.), min(1., act * 1.6));
  else gl_FragColor = vec4(.90, 1., .95, act * .34);
}`

const LINES = 1400
const LINES_PER_STEP = 130

export type Place = { x: number; y: number; size: number }

export class Anatomy {
  /** Screen anchors for the three labels, in CSS pixels. */
  anchors: Record<'eyes' | 'mid' | 'cord', [number, number]> = { eyes: [0, 0], mid: [0, 0], cord: [0, 0] }
  private gl: WebGLRenderingContext
  private u: Record<string, WebGLUniformLocation | null> = {}
  private pos: Int16Array
  private post: Uint16Array
  private start: Uint32Array
  private glow: Float32Array
  private shown: Float32Array
  private mapped: number[] = []
  private buffers: Record<'context' | 'cells' | 'glow' | 'lines' | 'fade', WebGLBuffer>
  private linePos = new Int16Array(LINES * 6)
  private lineFade = new Float32Array(LINES * 2)
  private nextLine = 0
  private counts: { context: number; cells: number }
  private centres: Record<'eyes' | 'mid' | 'cord', number[]>

  constructor(private canvas: HTMLCanvasElement, buf: ArrayBuffer, meta: FlyMeta) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false })
    if (!gl) throw new Error('WebGL unavailable')
    this.gl = gl
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'p')
    gl.bindAttribLocation(program, 1, 'a')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link')
    gl.useProgram(program)
    for (const name of ['turn', 'scale', 'shift', 'dot', 'kind']) this.u[name] = gl.getUniformLocation(program, name)

    const { n } = meta
    this.pos = view(buf, meta, 'pos', Int16Array)
    this.post = view(buf, meta, 'post', Uint16Array)
    const degree = view(buf, meta, 'deg', Uint16Array)
    const group = view(buf, meta, 'grp', Uint8Array)
    const context = view(buf, meta, 'ctx', Int16Array)
    this.start = new Uint32Array(n + 1)
    for (let i = 0; i < n; i++) this.start[i + 1] = this.start[i] + degree[i]
    this.glow = new Float32Array(n)
    this.counts = { context: context.length / 3, cells: n }

    const mean = (keep: (i: number, x: number, z: number) => boolean) => {
      const sum = [0, 0, 0, 0]
      for (let i = 0; i < n; i++) {
        const [x, y, z] = this.pos.subarray(i * 3, i * 3 + 3)
        if (x !== 32767 && keep(i, x, z)) [x, y, z, 1].forEach((v, k) => (sum[k] += v))
      }
      return sum.slice(0, 3).map((v) => v / (sum[3] || 1) / 32767)
    }
    this.centres = {
      eyes: mean((i, x) => group[i] > 0 && x > 0),
      mid: mean((i, x, z) => !group[i] && z < 0 && Math.abs(x) < 9000),
      cord: mean((_, __, z) => z > 8000),
    }

    const make = (data: AllowSharedBufferSource, use: number) => {
      const b = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, data, use)
      return b
    }
    // A few cells have no mapped position in the dataset. They are simulated but not drawn.
    for (let i = 0; i < n; i++) if (this.pos[i * 3] !== 32767) this.mapped.push(i)
    const cells = new Int16Array(this.mapped.flatMap((i) => [...this.pos.subarray(i * 3, i * 3 + 3)]))
    this.shown = new Float32Array(this.mapped.length)
    this.counts.cells = this.mapped.length
    this.buffers = {
      context: make(context, gl.STATIC_DRAW),
      cells: make(cells, gl.STATIC_DRAW),
      glow: make(this.shown, gl.DYNAMIC_DRAW),
      lines: make(this.linePos, gl.DYNAMIC_DRAW),
      fade: make(this.lineFade, gl.DYNAMIC_DRAW),
    }
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  fire(spikes: Uint8Array) {
    const active: number[] = []
    for (let i = 0; i < spikes.length; i++)
      if (spikes[i]) {
        this.glow[i] = Math.min(1, 0.45 + spikes[i] * 0.2)
        if (this.pos[i * 3] !== 32767 && this.start[i + 1] > this.start[i]) active.push(i)
      }
    for (let k = 0; k < LINES_PER_STEP && active.length; k++) {
      const from = active[(Math.random() * active.length) | 0]
      const to = this.post[this.start[from] + ((Math.random() * (this.start[from + 1] - this.start[from])) | 0)]
      if (this.pos[to * 3] === 32767) continue
      const slot = this.nextLine++ % LINES
      this.linePos.set(this.pos.subarray(from * 3, from * 3 + 3), slot * 6)
      this.linePos.set(this.pos.subarray(to * 3, to * 3 + 3), slot * 6 + 3)
      this.lineFade[slot * 2] = 1
      this.lineFade[slot * 2 + 1] = 0.35
    }
  }

  draw(place: Place, yaw: number, pitch: number, dt: number) {
    const { gl, u, canvas } = this
    const ratio = Math.min(devicePixelRatio, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    const decay = Math.exp(-dt / 160)
    for (let i = 0; i < this.glow.length; i++) this.glow[i] *= decay
    for (let i = 0; i < this.lineFade.length; i++) this.lineFade[i] *= decay

    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    const m = [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp] // column-major
    const scale = [(place.size * 2) / w, (place.size * 2) / h]
    const shift = [(place.x / w) * 2 - 1, 1 - (place.y / h) * 2]
    for (const key of ['eyes', 'mid', 'cord'] as const) {
      const [x, y, z] = this.centres[key]
      const q = [0, 1, 2].map((r) => m[r] * x + m[3 + r] * y + m[6 + r] * z)
      const near = 1 / (1 + 0.28 * q[2])
      this.anchors[key] = [place.x + q[0] * near * place.size, place.y + q[1] * near * place.size]
    }

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniformMatrix3fv(u.turn, false, m)
    gl.uniform2fv(u.scale, scale)
    gl.uniform2fv(u.shift, shift)
    gl.uniform1f(u.dot, ratio * Math.max(0.8, place.size / 560))

    const pass = (kind: number, points: WebGLBuffer, act: WebGLBuffer | null, mode: number, count: number) => {
      gl.uniform1f(u.kind, kind)
      gl.bindBuffer(gl.ARRAY_BUFFER, points)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 3, gl.SHORT, true, 0, 0)
      if (act) {
        gl.bindBuffer(gl.ARRAY_BUFFER, act)
        gl.enableVertexAttribArray(1)
        gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0)
      } else {
        gl.disableVertexAttribArray(1)
        gl.vertexAttrib1f(1, 0)
      }
      gl.drawArrays(mode, 0, count)
    }
    const send = (b: WebGLBuffer, data: AllowSharedBufferSource) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data)
    }
    this.mapped.forEach((i, k) => (this.shown[k] = this.glow[i]))
    send(this.buffers.glow, this.shown)
    send(this.buffers.lines, this.linePos)
    send(this.buffers.fade, this.lineFade)
    pass(0, this.buffers.context, null, gl.POINTS, this.counts.context)
    pass(2, this.buffers.lines, this.buffers.fade, gl.LINES, LINES * 2)
    pass(1, this.buffers.cells, this.buffers.glow, gl.POINTS, this.counts.cells)
  }
}
