// Krishi-Sathi: Sentinel-2 circles the Earth, the view drops to a real farm, and each pass of the
// satellite lays down another layer: the photo, plant health, then the moisture estimate from model.ts.
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DataTexture, DirectionalLight,
  DoubleSide, Group, HemisphereLight, Line, LineBasicMaterial, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  Plane, PlaneGeometry, PMREMGenerator, Raycaster, RGFormat, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { advise, clampMoisture, common, perPixel, type Bands, type Lang, type Site } from './model'

const BASE = import.meta.env.BASE_URL
const N = 320 // band pixels per side, 20 m each
const GRID = 240 // relief mesh
const picture = async (name: string) => {
  const img = new Image()
  img.src = `${BASE}krishi/${name}`
  await img.decode()
  return img
}
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** A small Sentinel-2: gold foil body, one long solar wing, and the imager looking down. */
function makeSatellite() {
  const g = new Group()
  const add = (geo: BufferGeometry, mat: MeshStandardMaterial, x: number, y: number, z: number, parent: Group = g) => {
    const m = new Mesh(geo, mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const foil = document.createElement('canvas')
  foil.width = foil.height = 128
  const f = foil.getContext('2d')!
  f.fillStyle = '#808080'
  f.fillRect(0, 0, 128, 128)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 260; i++) {
    f.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.05 + rnd() * 0.2})`
    f.beginPath()
    const [x, y] = [rnd() * 128, rnd() * 128]
    f.moveTo(x, y)
    f.lineTo(x + rnd() * 34 - 17, y + rnd() * 34 - 17)
    f.lineTo(x + rnd() * 34 - 17, y + rnd() * 34 - 17)
    f.fill()
  }
  const gold = new MeshStandardMaterial({ color: '#f0ab2e', metalness: 0.95, roughness: 0.3, bumpMap: new CanvasTexture(foil), bumpScale: 3 })
  const white = new MeshStandardMaterial({ color: '#f4f5f7', metalness: 0.1, roughness: 0.55 })
  const dark = new MeshStandardMaterial({ color: '#16181d', metalness: 0.4, roughness: 0.5 })
  add(new BoxGeometry(0.62, 0.5, 1.05), gold, 0, 0, 0)
  add(new BoxGeometry(0.64, 0.34, 0.42), white, 0, 0.03, 0.2)
  add(new BoxGeometry(0.44, 0.2, 0.52), dark, 0, -0.33, -0.16)
  add(new CylinderGeometry(0.13, 0.17, 0.2, 24), white, 0.12, -0.34, 0.36)
  add(new CylinderGeometry(0.02, 0.02, 0.36, 8), white, -0.22, 0.4, -0.38)
  add(new CylinderGeometry(0.075, 0.03, 0.06, 20), white, -0.22, 0.6, -0.38)

  const cells = document.createElement('canvas')
  cells.width = 192
  cells.height = 128
  const c = cells.getContext('2d')!
  c.fillStyle = '#c9cfda'
  c.fillRect(0, 0, 192, 128)
  for (let x = 0; x < 12; x++)
    for (let y = 0; y < 8; y++) {
      c.fillStyle = (x + y) % 2 ? '#1a2f86' : '#20399b'
      c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14)
    }
  const map = new CanvasTexture(cells)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const panel = new MeshStandardMaterial({ map, metalness: 0.35, roughness: 0.28 })
  const wing = new Group()
  add(new BoxGeometry(0.5, 0.03, 0.03), white, 0.5, 0, 0, wing)
  for (let i = 0; i < 3; i++) add(new BoxGeometry(0.94, 0.02, 0.86), panel, 1.2 + i * 0.98, 0, 0, wing)
  wing.rotation.x = 0.55 // tipped towards the sun, and the visitor
  g.add(wing)
  return g
}

const tileVertex = /* glsl */ `
  uniform sampler2D field;
  uniform vec2 heading;
  uniform float scan, from, to, relief;
  varying vec2 vUv;
  varying vec3 vAt;
  varying float vSide;
  float level(float layer, vec2 v) { return layer < 0.5 ? 0.0 : layer < 1.5 ? max(v.x, 0.0) * 0.085 : v.y * 0.13; }
  void main() {
    vUv = clamp(uv, 0.0, 1.0);
    vSide = step(0.0001, max(max(-uv.x, uv.x - 1.0), max(-uv.y, uv.y - 1.0)));
    vec2 v = textureLod(field, vUv, 2.3).rg;
    vec3 p = vec3(vUv.x - 0.5, 0.0, 0.5 - vUv.y);
    float past = scan - dot(p.xz, heading);
    float t = clamp(past / 0.16, 0.0, 1.0);
    float up = 1.0 + 2.2 * pow(t - 1.0, 3.0) + 1.2 * pow(t - 1.0, 2.0); // rises behind the scan and settles
    p.y = mix(level(from, v), level(to, v), past < 0.0 ? 0.0 : up) * relief;
    if (vSide > 0.5) p.y = -0.055;
    vAt = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`
const tileFragment = /* glsl */ `
  uniform sampler2D field, photo;
  uniform vec2 heading, spot;
  uniform float scan, from, to, fade, first;
  varying vec2 vUv;
  varying vec3 vAt;
  varying float vSide;
  vec3 ramp3(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    return t < 0.333 ? mix(a, b, t * 3.0) : t < 0.667 ? mix(b, c, t * 3.0 - 1.0) : mix(c, d, clamp(t * 3.0 - 2.0, 0.0, 1.0));
  }
  vec3 look(float layer, vec3 rgb, vec2 v) {
    if (layer < 0.5) return rgb;
    float shade = 0.72 + 0.62 * dot(rgb, vec3(0.3, 0.5, 0.2));
    vec3 c = layer < 1.5
      ? ramp3(clamp(v.x / 0.9, 0.0, 1.0), vec3(0.72, 0.42, 0.24), vec3(0.96, 0.82, 0.42), vec3(0.36, 0.68, 0.24), vec3(0.02, 0.36, 0.17))
      : ramp3(clamp(v.y * 1.25 - 0.04, 0.0, 1.0), vec3(0.93, 0.62, 0.33), vec3(0.98, 0.91, 0.66), vec3(0.28, 0.67, 0.80), vec3(0.05, 0.20, 0.62));
    return c * shade;
  }
  void main() {
    vec3 rgb = texture2D(photo, vUv).rgb;
    vec2 v = texture2D(field, vUv).rg;
    float past = scan - dot(vAt.xz, heading);
    vec3 before = first > 0.5 ? mix(vec3(0.86, 0.92, 0.96), vec3(dot(rgb, vec3(0.33))), 0.16) : look(from, rgb, v);
    vec3 c = mix(before, look(to, rgb, v), step(0.0, past));
    vec3 n = normalize(cross(dFdx(vAt), dFdy(vAt)));
    c *= mix(1.0, 0.62 + 0.52 * clamp(abs(dot(n, normalize(vec3(-0.5, 0.75, 0.35)))), 0.0, 1.0), 0.75);
    c = mix(c, vec3(1.0, 0.86, 0.25), exp(-abs(past) * 130.0) * step(abs(scan), 0.74) * 0.95);
    if (vSide > 0.5) c = mix(vec3(0.34, 0.22, 0.15), vec3(0.52, 0.36, 0.24), smoothstep(-0.05, 0.02, vAt.y));
    float ring = abs(length((vUv - spot) * 100.0) - 1.5);
    c = mix(c, vec3(1.0), (1.0 - smoothstep(0.18, 0.42, ring)) * (1.0 - vSide));
    gl_FragColor = vec4(c, fade);
  }`

export async function startKrishi() {
  const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
  const section = $('.krishi')
  const view = $('#sky')
  const canvas = $<HTMLCanvasElement>('#orbit')
  const places = [...section.querySelectorAll<HTMLButtonElement>('[data-place]')]
  const layers = [...section.querySelectorAll<HTMLButtonElement>('[data-layer]')]
  const langs = [...section.querySelectorAll<HTMLButtonElement>('[data-lang]')]
  const rain = $<HTMLInputElement>('#rain')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const [sites, earth] = await Promise.all([fetch(`${BASE}krishi/sites.json`).then((r) => r.json() as Promise<Site[]>), picture('earth.webp')])

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.autoClear = false
  const srgb = (img: HTMLImageElement) => {
    const t = new Texture(img)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const env = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture

  // Space ----------------------------------------------------------------------------------------
  const space = new Scene()
  space.environment = env
  space.environmentIntensity = 0.55
  const spaceCam = new PerspectiveCamera(30, 1, 0.005, 30)
  const globe = new Mesh(new SphereGeometry(1, 96, 64), new MeshStandardMaterial({ map: srgb(earth), roughness: 0.85, metalness: 0, transparent: true }))
  space.add(globe)
  const sun = new DirectionalLight('#fff8ea', 2.6)
  space.add(sun, sun.target)
  const air = new Mesh(
    new SphereGeometry(1.045, 64, 48),
    new ShaderMaterial({
      uniforms: { fade: { value: 1 } },
      vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float fade; varying vec3 n; varying vec3 v; void main() { float k = pow(clamp(dot(n, v) * 2.6, 0.0, 1.0), 1.6); gl_FragColor = vec4(1.0, 1.0, 1.0, k * 0.85 * fade); }',
      transparent: true, side: BackSide, depthWrite: false,
    }),
  )
  space.add(air)
  const onGlobe = (lon: number, lat: number, r = 1) => {
    const [a, b] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180]
    return new Vector3(Math.cos(b) * Math.cos(a) * r, Math.sin(b) * r, -Math.cos(b) * Math.sin(a) * r)
  }
  const pins = sites.map((s) => {
    const m = new Mesh(new CircleGeometry(0.011, 20), new MeshBasicMaterial({ color: '#ff3a12', transparent: true, side: DoubleSide }))
    m.position.copy(onGlobe(s.lon, s.lat, 1.003))
    m.lookAt(0, 0, 0)
    space.add(m)
    return m
  })
  // Sentinel-2's real orbit: 786 km up, tilted 98.6 degrees, satellites spread around one ring
  const ORBIT = 1 + 786 / 6371
  const orbit = new Group()
  orbit.rotation.order = 'YXZ'
  orbit.rotation.set(0, (-(78 - 90) * Math.PI) / 180 + 0.32, 0)
  const tilted = new Group()
  tilted.rotation.x = 0
  tilted.rotation.z = (8.6 * Math.PI) / 180
  orbit.add(tilted)
  space.add(orbit)
  const TRAIL = 90
  const craft = [0, 2.1, 4.2].map((phase) => {
    const body = makeSatellite()
    body.scale.setScalar(0.03)
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(TRAIL * 3), 3)).setAttribute('color', new BufferAttribute(new Float32Array(TRAIL * 4), 4))
    const line = new Line(g, new LineBasicMaterial({ vertexColors: true, transparent: true }))
    line.frustumCulled = false
    tilted.add(body, line)
    return { phase, body, line }
  })
  const ringAt = (a: number) => new Vector3(0, Math.sin(a) * ORBIT, Math.cos(a) * ORBIT)

  // Farm -----------------------------------------------------------------------------------------
  const land = new Scene()
  land.environment = env
  land.environmentIntensity = 0.8
  land.add(new HemisphereLight('#ffffff', '#c9b28a', 1.1))
  const glow = new DirectionalLight('#ffffff', 2.2)
  glow.position.set(-1.5, 3, 1.2)
  land.add(glow)
  const landCam = new PerspectiveCamera(26, 1, 0.05, 30)
  const heading = new Vector2(-0.2, 0.98).normalize() // the daytime pass runs north to slightly west of south
  const blank = new DataTexture(new Uint8Array(4), 1, 1)
  blank.needsUpdate = true
  const ground = new ShaderMaterial({
    uniforms: {
      field: { value: blank }, photo: { value: blank }, heading: { value: heading }, spot: { value: new Vector2(-9, -9) },
      scan: { value: -1 }, from: { value: 0 }, to: { value: 0 }, relief: { value: 1 }, fade: { value: 1 }, first: { value: 1 },
    },
    vertexShader: tileVertex, fragmentShader: tileFragment, transparent: true, side: DoubleSide,
  })
  const tileShape = new PlaneGeometry(1, 1, GRID + 2, GRID + 2)
  {
    // The outermost ring of the mesh folds down to become the sides of the slab
    const uv = tileShape.attributes.uv as BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (GRID + 2) - 1) / GRID, (uv.getY(i) * (GRID + 2) - 1) / GRID)
  }
  const farm = new Group()
  const tile = new Mesh(tileShape, ground)
  tile.frustumCulled = false
  farm.add(tile)
  land.add(farm)
  const shadow = new Mesh(
    new PlaneGeometry(2.2, 2.2),
    new ShaderMaterial({
      uniforms: { fade: { value: 1 } },
      vertexShader: 'varying vec2 u; void main() { u = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float fade; varying vec2 u; void main() { vec2 q = max(abs(u + vec2(-0.02, 0.03)) * 2.2 - 0.46, 0.0); gl_FragColor = vec4(0.10, 0.22, 0.34, 0.34 * exp(-length(q) * 9.0) * fade); }',
      transparent: true, depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.17
  shadow.renderOrder = -1
  farm.add(shadow)
  const probe = new Mesh(new BoxGeometry(0.0035, 0.2, 0.0035), new MeshBasicMaterial({ color: '#ffffff', transparent: true }))
  const head = new Mesh(new SphereGeometry(0.0105, 16, 12), new MeshBasicMaterial({ color: '#ff3a12', transparent: true }))
  farm.add(probe, head)

  const sentinel = makeSatellite()
  sentinel.scale.setScalar(0.092)
  sentinel.rotation.y = Math.atan2(heading.x, heading.y)
  land.add(sentinel)
  const fan = new BufferGeometry()
  fan.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)).setAttribute('k', new BufferAttribute(new Float32Array([0, 1, 1]), 1))
  const beam = new Mesh(
    fan,
    new ShaderMaterial({
      uniforms: { power: { value: 0 } },
      vertexShader: 'attribute float k; varying float vK; void main() { vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float power; varying float vK; void main() { gl_FragColor = vec4(1.0, 0.80, 0.12, power * (0.12 + 0.5 * vK * vK)); }',
      transparent: true, side: DoubleSide, depthWrite: false,
    }),
  )
  beam.frustumCulled = false
  land.add(beam)

  // Data -----------------------------------------------------------------------------------------
  type Loaded = { site: Site; photo: Texture; ndvi: Float32Array; base: Float32Array; moisture: Float32Array; pack: Uint8Array<ArrayBuffer>; field: DataTexture; first: [number, number] }
  const cache = new Map<string, Promise<Loaded>>()
  const fill = (d: Loaded, mm: number) => {
    const c = common(d.site, mm)
    for (let i = 0; i < N * N; i++) {
      d.moisture[i] = clampMoisture(d.base[i] + c)
      d.pack[i * 2] = clamp(d.ndvi[i]) * 255
      d.pack[i * 2 + 1] = (d.moisture[i] / 60) * 255
    }
    d.field.needsUpdate = true
  }
  const fetchSite = (site: Site) => {
    let p = cache.get(site.key)
    if (!p) {
      p = (async () => {
        const [photo, sheet] = await Promise.all([picture(`${site.key}.webp`), picture(`${site.key}-bands.webp`)])
        const c = document.createElement('canvas')
        c.width = N * 4
        c.height = N * 2
        const x = c.getContext('2d', { willReadFrequently: true })!
        x.drawImage(sheet, 0, 0)
        const names = ['b02', 'b03', 'b04', 'b05', 'b08', 'b8a', 'b11', 'b12'] as const
        const bands = {} as Bands
        names.forEach((name, k) => {
          const px = x.getImageData((k % 4) * N, Math.floor(k / 4) * N, N, N).data
          const a = new Float32Array(N * N)
          for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) a[(N - 1 - r) * N + q] = (px[(r * N + q) * 4] / 255) ** 2 * 0.7 // bottom row first, as WebGL wants
          bands[name] = a
        })
        const base = new Float32Array(N * N)
        const ndvi = new Float32Array(N * N)
        for (let i = 0; i < N * N; i++) {
          base[i] = perPixel(bands, i)
          ndvi[i] = (bands.b08[i] - bands.b04[i]) / Math.max(bands.b08[i] + bands.b04[i], 1e-4)
        }
        const pack = new Uint8Array(N * N * 2)
        const field = new DataTexture(pack, N, N, RGFormat)
        field.unpackAlignment = 1
        field.magFilter = LinearFilter
        field.minFilter = LinearMipmapLinearFilter
        field.generateMipmaps = true
        const d: Loaded = { site, photo: srgb(photo), ndvi, base, moisture: new Float32Array(N * N), pack, field, first: [0.5, 0.5] }
        d.photo.colorSpace = '' // the shader draws the stored colours as they are
        fill(d, site.rain)
        // Start on the field nearest the middle that needs water, or just the nearest field if none does
        let best = Infinity
        for (let r = 60; r < 260; r += 2)
          for (let q = 60; q < 260; q += 2) {
            const i = r * N + q
            if (ndvi[i] < 0.3) continue
            const { kind } = advise(site, d.moisture[i], '')
            const miss = Math.hypot(r - 155, q - 150) + (kind === 'irrigate' || kind === 'conserve' ? 0 : 400)
            if (miss < best) [best, d.first] = [miss, [(q + 0.5) / N, (r + 0.5) / N]]
          }
        return d
      })()
      cache.set(site.key, p)
      p.catch(() => cache.delete(site.key))
    }
    return p
  }

  // Reading the farm -------------------------------------------------------------------------------
  let data: Loaded | null = null
  let lang: Lang = 'en'
  let layer = 0
  let spot: [number, number] = [0.5, 0.5]
  let arrived = false // no message until the satellite has finished its passes
  function read() {
    if (!data || !arrived) return
    const [q, r] = spot.map((v) => Math.min(N - 1, Math.floor(v * N)))
    const i = r * N + q
    const [ndvi, m] = [data.ndvi[i], Math.round(data.moisture[i] * 10) / 10]
    ground.uniforms.spot.value.set(spot[0], spot[1])
    const field = `${String(Math.floor(spot[0] * 64)).padStart(2, '0')}${String(Math.floor((1 - spot[1]) * 64)).padStart(2, '0')}`
    $('#health').textContent = ndvi.toFixed(2)
    $('#wet').textContent = `${Math.round(m)}%`
    const sms = $('#sms')
    const farmed = ndvi >= 0.2
    const { words } = advise(data.site, m, field)
    for (const b of langs) {
      const l = b.dataset.lang as Lang
      b.hidden = !farmed || !words[l]
      b.setAttribute('aria-pressed', String((words[lang] ? lang : 'en') === l))
    }
    const l = words[lang] ? lang : 'en'
    sms.lang = farmed ? l : 'en'
    sms.textContent = farmed ? words[l]! : 'Nothing is growing here, so no message goes out.'
  }
  const describe = (s: Site) => {
    $('#pass').textContent = `${s.name}, ${s.state}. ${s.satellite}, ${s.date}. Assumes ${s.crop}, ${s.irrigation === 'rainfed' ? 'rain-fed' : `${s.irrigation} irrigated`}, ${s.days} days after sowing.`
    rain.value = String(Math.round(s.rain))
    $('#mm').textContent = `${Math.round(s.rain)} mm, as it was`
  }

  // Story ------------------------------------------------------------------------------------------
  let width = 0
  let height = 0
  let drop = calm ? 1 : 0 // 0 in space, 1 at the farm
  let wantDrop = drop
  let here = onGlobe(sites[0].lon, sites[0].lat)
  let target = here.clone()
  let clock = 0
  let pass = -1 // progress of the satellite across the tile, or -1 when it is away
  let queue: number[] = []
  let wait = 0
  let [yaw, toYaw, pitch, toPitch] = [0, 0, 0, 0]
  let shown = 0 // probe opacity
  const setLayer = (n: number) => {
    layer = n
    layers.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.layer! === n)))
  }
  function settle() {
    ground.uniforms.from.value = ground.uniforms.to.value
    ground.uniforms.first.value = 0
  }
  function arrive() {
    if (arrived) return
    arrived = true
    section.classList.add('sent')
    read()
  }
  function fly(to: number) {
    if (calm) {
      Object.assign(ground.uniforms.to, { value: to })
      ground.uniforms.scan.value = 2
      settle()
      setLayer(to)
      return
    }
    if (pass >= 0) settle()
    ground.uniforms.to.value = to
    pass = 0
    setLayer(to)
  }
  let ticket = 0
  async function visit(key: string, wantLayers: number[]) {
    const mine = ++ticket
    const site = sites.find((s) => s.key === key)!
    places.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === key)))
    const loading = fetchSite(site)
    target = onGlobe(site.lon, site.lat)
    if (!calm && data) wantDrop = 0
    queue = []
    pass = -1
    let d: Loaded
    try {
      ;[d] = await Promise.all([loading, new Promise((r) => setTimeout(r, calm || !data ? 0 : 1500))])
    } catch (e) {
      if (mine === ticket) $('#pass').textContent = `${site.name} didn’t load. Try again in a moment.`
      return console.error(e)
    }
    if (mine !== ticket) return
    data = d
    fill(d, site.rain)
    Object.assign(ground.uniforms.photo, { value: d.photo })
    Object.assign(ground.uniforms.field, { value: d.field })
    ground.uniforms.from.value = ground.uniforms.to.value = 0
    ground.uniforms.first.value = 1
    ground.uniforms.scan.value = -1
    spot = [...d.first]
    describe(site)
    arrived = false
    section.classList.remove('sent')
    $('#sms').textContent = 'Waiting for the satellite'
    $('#sms').lang = 'en'
    $('#health').textContent = $('#wet').textContent = '–'
    langs.forEach((b) => (b.hidden = false))
    wantDrop = 1
    queue = wantLayers
    wait = calm ? 0 : 0.6
    if (calm) {
      fly(wantLayers[wantLayers.length - 1])
      arrive()
      draw(0)
    }
  }

  function setup() {
    const box = view.getBoundingClientRect()
    const full = canvas.getBoundingClientRect() // the whole section on wide screens, just its own box on narrow ones
    width = box.width
    height = box.height
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(full.width, full.height, false)
    for (const c of [spaceCam, landCam]) {
      c.aspect = width / height
      c.setViewOffset(width, height, full.left - box.left, full.top - box.top, full.width, full.height)
    }
  }

  const up = new Vector3()
  const eye = new Vector3()
  function draw(dt: number) {
    renderer.clear()
    // Space: the camera falls towards the site, a constant ratio per second, so it feels like one dive
    const inSpace = 1 - smooth(0.34, 0.56, drop)
    if (inSpace > 0) {
      const far = 1.2 / (Math.tan((spaceCam.fov * Math.PI) / 360) * Math.min(1, spaceCam.aspect)) - 1 // the whole orbit fits
      const dive = Math.min(drop / 0.74, 1)
      const alt = far * Math.pow(0.012, dive * dive * (3 - 2 * dive))
      eye.copy(here).multiplyScalar(1 + alt)
      const side = (1 - dive) * 0.32
      eye.applyAxisAngle(up.set(0, 1, 0), side + yaw * (1 - dive) * 1.4)
      spaceCam.position.copy(eye)
      spaceCam.up.set(0, 1, 0)
      spaceCam.near = Math.max(0.004, alt * 0.2)
      spaceCam.updateProjectionMatrix()
      spaceCam.lookAt(up.copy(here).multiplyScalar(smooth(0, 0.6, dive)))
      sun.position.copy(eye).applyAxisAngle(up.set(0, 1, 0), -0.7).setY(eye.y + 1.3)
      ;(globe.material as MeshStandardMaterial).opacity = inSpace
      ;(air.material as ShaderMaterial).uniforms.fade.value = inSpace * (1 - smooth(0.1, 0.5, dive))
      const pinned = inSpace * (1 - smooth(0.45, 0.7, dive))
      pins.forEach((p) => {
        ;(p.material as MeshBasicMaterial).opacity = pinned
        p.scale.setScalar(mix(1, 0.12, smooth(0.2, 0.8, dive)) * (1 + 0.18 * Math.sin(clock * 3)))
      })
      orbit.visible = dive < 0.55
      for (const c of craft) {
        const a = c.phase - clock * 0.22
        c.body.position.copy(ringAt(a))
        c.body.rotation.set(-a + Math.PI / 2, 0, 0)
        const p = c.line.geometry.attributes.position as BufferAttribute
        const k = c.line.geometry.attributes.color as BufferAttribute
        for (let i = 0; i < TRAIL; i++) {
          const v = ringAt(a + i * 0.021)
          p.setXYZ(i, v.x, v.y, v.z)
          k.setXYZW(i, 0.07, 0.19, 0.94, (1 - i / TRAIL) ** 1.4 * (1 - smooth(0.2, 0.5, dive)))
        }
        p.needsUpdate = k.needsUpdate = true
      }
      renderer.render(space, spaceCam)
      renderer.clearDepth()
    }

    // The farm rises out of the same dive, first from straight above, then from the side
    const near = smooth(0.3, 0.92, drop)
    if (near > 0 && data) {
      const settleIn = smooth(0.72, 1, drop)
      const rise = mix(89, 40, settleIn) * (Math.PI / 180) + pitch
      const turn = mix(0, -0.5, settleIn) + yaw + (calm ? 0 : Math.sin(clock * 0.16) * 0.05 * settleIn)
      const half = Math.tan((landCam.fov * Math.PI) / 360)
      const fit = Math.max(1.56 / 2 / half / landCam.aspect, 1.3 / 2 / half)
      const d = fit / Math.max(Math.pow(0.16, 1 - near), 0.001)
      landCam.position.set(Math.sin(turn) * Math.cos(rise) * d, Math.sin(rise) * d, Math.cos(turn) * Math.cos(rise) * d)
      landCam.near = d * 0.1
      landCam.far = d * 3
      landCam.updateProjectionMatrix()
      landCam.lookAt(0, 0.12 * settleIn, 0)
      ground.uniforms.fade.value = smooth(0.34, 0.5, drop)
      ;(shadow.material as ShaderMaterial).uniforms.fade.value = settleIn
      shown += ((pass < 0 && !queue.length && layer > 0 ? 1 : 0) - shown) * (calm ? 1 : Math.min(1, dt * 5))
      probe.visible = head.visible = shown > 0.02
      ground.uniforms.spot.value.set(shown > 0.02 ? spot[0] : -9, spot[1])
      const [q, r] = spot.map((v) => Math.min(N - 1, Math.floor(v * N)))
      const h = layer === 1 ? Math.max(data.ndvi[r * N + q], 0) * 0.085 : layer === 2 ? (data.moisture[r * N + q] / 60) * 0.13 : 0
      probe.position.set(spot[0] - 0.5, h + 0.1 * shown, 0.5 - spot[1])
      probe.scale.y = shown
      head.position.set(probe.position.x, h + 0.2 * shown, probe.position.z)

      // The satellite, its line of sight and the strip it is reading
      const at = pass < 0 ? 9 : mix(-1.9, 1.9, pass)
      sentinel.visible = beam.visible = pass >= 0
      if (pass >= 0) {
        const y = 0.62
        sentinel.position.set(heading.x * at, y, heading.y * at)
        const reach = 0.62
        const p = fan.attributes.position as BufferAttribute
        p.setXYZ(0, sentinel.position.x, y - 0.045, sentinel.position.z)
        p.setXYZ(1, heading.x * at - heading.y * reach, 0, heading.y * at + heading.x * reach)
        p.setXYZ(2, heading.x * at + heading.y * reach, 0, heading.y * at - heading.x * reach)
        p.needsUpdate = true
        ;(beam.material as ShaderMaterial).uniforms.power.value = (1 - smooth(0.58, 0.8, Math.abs(at))) * settleIn
        ground.uniforms.scan.value = at
      }
      renderer.render(land, landCam)
    }
  }

  let visible = false
  let going = false
  let before = 0
  function frame(now: number) {
    if (!visible || calm) return void (going = false)
    const dt = Math.min(now - before, 60) / 1000
    before = now
    clock += dt
    drop = wantDrop > drop ? Math.min(wantDrop, drop + dt / 2.6) : Math.max(wantDrop, drop - dt / 1.3)
    if (drop < 0.35) here.lerp(target, Math.min(1, dt * 3.4)).normalize()
    if (drop > 0.7) here.copy(target)
    if (pass >= 0) {
      pass += dt / 2.3
      if (pass >= 1) {
        pass = -1
        settle()
        if (!queue.length) arrive()
      }
    } else if (drop === 1 && queue.length) {
      wait -= dt
      if (wait <= 0) {
        fly(queue.shift()!)
        wait = 0.35
      }
    }
    yaw += (toYaw - yaw) * Math.min(1, dt * 3.5)
    pitch += (toPitch - pitch) * Math.min(1, dt * 3.5)
    draw(dt)
    requestAnimationFrame(frame)
  }
  const go = () => {
    if (going || calm || !visible) return
    going = true
    before = performance.now()
    requestAnimationFrame(frame)
  }

  // Controls ------------------------------------------------------------------------------------------
  places.forEach((b) => b.addEventListener('click', () => visit(b.dataset.place!, [0, layer || 2])))
  layers.forEach((b) =>
    b.addEventListener('click', () => {
      if (!data || drop < 1) return
      queue = []
      fly(+b.dataset.layer!)
      if (calm) draw(0)
    }),
  )
  langs.forEach((b) =>
    b.addEventListener('click', () => {
      lang = b.dataset.lang as Lang
      read()
    }),
  )
  rain.addEventListener('input', () => {
    if (!data) return
    const mm = +rain.value
    const real = Math.round(data.site.rain)
    $('#mm').textContent = `${mm} mm${mm === real ? ', as it was' : ''}`
    fill(data, mm === real ? data.site.rain : mm)
    if (drop === 1) arrive()
    read()
    if (layer !== 2 && drop === 1) {
      queue = []
      fly(2)
    }
    if (calm) draw(0)
  })
  const ray = new Raycaster()
  const flat = new Plane(new Vector3(0, 1, 0), -0.035)
  const hit = new Vector3()
  const aim = (e: PointerEvent) => {
    const box = view.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const y = (e.clientY - box.top) / box.height
    if (!calm && e.pointerType === 'mouse') {
      toYaw = (x - 0.5) * -0.3
      toPitch = (y - 0.5) * 0.12
    }
    if (drop < 1 || !data) return
    // setViewOffset shifts the picture, so undo it by casting through the full canvas
    const full = canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2(((e.clientX - full.left) / full.width) * 2 - 1, 1 - ((e.clientY - full.top) / full.height) * 2), landCam)
    if (!ray.ray.intersectPlane(flat, hit)) return
    if (Math.abs(hit.x) > 0.498 || Math.abs(hit.z) > 0.498) return
    if (!arrived) return
    spot = [hit.x + 0.5, 0.5 - hit.z]
    read()
    if (calm) draw(0)
  }
  view.addEventListener('pointermove', aim)
  view.addEventListener('pointerdown', aim)
  view.addEventListener('pointerleave', () => (toYaw = toPitch = 0))

  new ResizeObserver(() => {
    setup()
    draw(0)
  }).observe(canvas)
  setup()
  draw(0)
  section.classList.add('ready')
  let started = false
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting
      if (!visible) return
      if (!started && (e.intersectionRatio > 0.4 || calm)) {
        started = true
        setTimeout(() => visit('nashik', [0, 1, 2]), calm ? 0 : 1800) // a moment in orbit first
      }
      go()
    },
    { threshold: [0, 0.45] },
  ).observe(view)
}
