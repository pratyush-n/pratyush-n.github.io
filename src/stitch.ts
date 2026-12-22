// Replays the drone stitching. Each photo slides down its own camera's line of sight, lands where the
// pipeline placed it, then gets cut to the piece the final map kept. scripts/export_stitch.py makes the data.
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Line, LineBasicMaterial, LineSegments, Mesh,
  NearestFilter, NoColorSpace, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderer,
} from 'three'

type Data = { size: [number, number]; thumb: [number, number]; cols: number; photos: number[][] }

const BASE = import.meta.env.BASE_URL
const TRAIL = 14 // photos still in the air or untrimmed behind the drone
const SLICE = 0.15 // where along its sight line a photo starts, and how big the little cameras are drawn
const RISE = 1.146 // flying height over photo width: a 5.5 mm lens on a 4.8 mm sensor

const picture = async (name: string) => {
  const img = new Image()
  img.src = `${BASE}stitch/${name}`
  await img.decode()
  return img
}
const texture = (img: HTMLImageElement, crisp = false) => {
  const t = new Texture(img)
  t.colorSpace = NoColorSpace // drawn exactly as stored
  t.minFilter = crisp ? NearestFilter : LinearMipmapLinearFilter
  t.magFilter = crisp ? NearestFilter : LinearFilter
  t.generateMipmaps = !crisp
  t.anisotropy = crisp ? 1 : 8
  t.needsUpdate = true
  return t
}

export async function startStitch() {
  const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
  const section = $('.stitch')
  const view = $('#field')
  const canvas = $<HTMLCanvasElement>('#mosaic')
  const dial = $<HTMLInputElement>('#placed')
  const play = $<HTMLButtonElement>('#play')
  const count = $('#count')
  const looks = [...section.querySelectorAll<HTMLButtonElement>('[data-look]')]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const [data, map, infrared, pieces, photos] = await Promise.all([
    fetch(`${BASE}stitch/stitch.json`).then((r) => r.json() as Promise<Data>),
    picture('map.webp'), picture('infrared.webp'), picture('pieces.png'), picture('photos.webp'),
  ])
  const total = data.photos.length
  const [mw, mh] = data.size
  // Map pixels to the ground, turned a quarter so the long side runs across the screen
  const ground = (x: number, y: number): [number, number] => [y / mh - 0.5, -(x - mw / 2) / mh]

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(24, 1, 0.1, 20)
  const world = new Group()
  scene.add(world)

  const land = new ShaderMaterial({
    uniforms: {
      map: { value: texture(map) }, infrared: { value: texture(infrared) }, pieces: { value: texture(pieces, true) },
      cut: { value: 0 }, warm: { value: 0 }, seams: { value: 0 }, texel: { value: [1 / mw, 1 / mh] },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D map, infrared, pieces;
      uniform float cut, warm, seams;
      uniform vec2 texel;
      varying vec2 vUv;
      float id(vec2 at) { vec4 p = texture2D(pieces, at); return floor(p.r * 255.0 + 0.5) + 256.0 * floor(p.g * 255.0 + 0.5); }
      void main() {
        float me = id(vUv);
        if (me < 0.5) discard;
        vec3 c = mix(texture2D(map, vUv).rgb, texture2D(infrared, vUv).rgb, warm);
        float on = clamp(cut - me + 1.0, 0.0, 1.0);
        vec2 w = max(texel, fwidth(vUv)) * 0.8;
        float edge = step(0.5, abs(id(vUv + vec2(w.x, 0.0)) - me) + abs(id(vUv + vec2(0.0, w.y)) - me));
        vec3 ghost = vec3(0.93, 1.0, 0.96) * dot(c, vec3(0.33));
        gl_FragColor = vec4(mix(ghost, mix(c, vec3(1.0), edge * seams * 0.9), on), mix(0.1, 1.0, on));
      }`,
    transparent: true, depthTest: false, depthWrite: false, side: DoubleSide,
  })
  const floor = new Mesh(new PlaneGeometry(1, 1), land)
  {
    const at = floor.geometry.attributes.position as BufferAttribute
    ;[[0, 0], [mw, 0], [0, mh], [mw, mh]].forEach(([x, y], i) => {
      const [gx, gz] = ground(x, y)
      at.setXYZ(i, gx, 0, gz)
    })
  }
  floor.frustumCulled = false
  world.add(floor)

  // Every camera: where it hung in the air and where its photo touches the ground
  const cameras = data.photos.map((q) => {
    const feet = [0, 2, 4, 6].map((k) => ground(q[k], q[k + 1])) // top left, top right, bottom left, bottom right
    const x = feet.reduce((a, f) => a + f[0], 0) / 4
    const z = feet.reduce((a, f) => a + f[1], 0) / 4
    return { feet, x, z, y: Math.hypot(feet[1][0] - feet[0][0], feet[1][1] - feet[0][1]) * RISE }
  })
  const along = (c: (typeof cameras)[number], k: number, s: number) => [c.x + (c.feet[k][0] - c.x) * s, c.y * (1 - s), c.z + (c.feet[k][1] - c.z) * s]

  const lines = (points: number[], color: string, opacity: number, joined = false) => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    const m = new LineBasicMaterial({ color: new Color(color).convertLinearToSRGB(), transparent: true, opacity, depthTest: false, depthWrite: false })
    m.toneMapped = false
    const l = joined ? new Line(g, m) : new LineSegments(g, m)
    l.frustumCulled = false
    world.add(l)
    return l
  }
  const EDGES = [[0, 1], [1, 3], [3, 2], [2, 0]]
  const rigs = lines(cameras.flatMap((c) => [...[0, 1, 2, 3].flatMap((k) => [c.x, c.y, c.z, ...along(c, k, SLICE)]), ...EDGES.flatMap(([a, b]) => [...along(c, a, SLICE), ...along(c, b, SLICE)])]), '#ffffff', 0.5)
  const path = lines(cameras.flatMap((c) => [c.x, c.y, c.z]), '#ffcf0f', 0.9, true)
  const sight = lines(new Array(48).fill(0), '#ffcf0f', 1)

  // A small pool of quads carries whichever photos are in the air
  const film = new ShaderMaterial({
    uniforms: { map: { value: texture(photos) } },
    vertexShader: 'attribute vec3 spot; attribute vec4 cell; varying vec3 vSpot; varying vec4 vCell; void main() { vSpot = spot; vCell = cell; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      varying vec3 vSpot; // photo position times its projective weight
      varying vec4 vCell; // atlas corner, brightness of the border, opacity
      void main() {
        vec2 p = vSpot.xy / vSpot.z;
        vec2 e = min(p, 1.0 - p);
        vec2 w = max(fwidth(p) * 1.5, vec2(0.006, 0.008));
        float rim = 1.0 - smoothstep(0.6, 1.0, min(e.x / w.x, e.y / w.y));
        vec2 size = vec2(${(1 / data.cols).toFixed(8)}, ${(1 / Math.ceil(total / data.cols)).toFixed(8)});
        vec2 at = (vCell.xy + clamp(p, 0.004, 0.996)) * size;
        vec3 c = texture2D(map, vec2(at.x, 1.0 - at.y)).rgb;
        gl_FragColor = vec4(mix(c, vec3(1.0), rim * vCell.z), vCell.w);
      }`,
    transparent: true, depthTest: false, depthWrite: false, side: DoubleSide,
  })
  const pool = TRAIL + 2
  const air = new BufferGeometry()
  const pos = new BufferAttribute(new Float32Array(pool * 12), 3)
  const spot = new BufferAttribute(new Float32Array(pool * 12), 3)
  const cell = new BufferAttribute(new Float32Array(pool * 16), 4)
  air.setAttribute('position', pos).setAttribute('spot', spot).setAttribute('cell', cell)
  air.setIndex(Array.from({ length: pool }, (_, i) => [0, 2, 1, 1, 2, 3].map((k) => i * 4 + k)).flat())
  const flying = new Mesh(air, film)
  flying.frustumCulled = false
  world.add(flying)
  floor.renderOrder = 0
  flying.renderOrder = 1
  path.renderOrder = 2
  rigs.renderOrder = 3
  sight.renderOrder = 4
  // Weights that keep the photo straight inside a quad that isn't a perfect rectangle
  const weights = cameras.map(({ feet: [a, b, c, d] }) => {
    const [ux, uy, vx, vy] = [d[0] - a[0], d[1] - a[1], c[0] - b[0], c[1] - b[1]]
    const k = ux * vy - uy * vx
    const s = ((b[0] - a[0]) * vy - (b[1] - a[1]) * vx) / k
    const t = ((b[0] - a[0]) * uy - (b[1] - a[1]) * ux) / k
    return [1 / (1 - s), 1 / (1 - t), 1 / t, 1 / s]
  })
  const ease = (v: number) => 1 - (1 - v) ** 3

  let value = 0 // photos placed so far
  let seams = 1
  let look = 'map'
  let [yaw, toYaw] = [0, 0]
  function build() {
    const now = value + (TRAIL * value) / total // the last photos still need to land and be cut
    land.uniforms.cut.value = now - TRAIL
    const from = Math.max(0, Math.floor(now) - TRAIL)
    let n = 0
    for (let i = from; i < Math.min(total, Math.ceil(now)) && n < pool; i++, n++) {
      const c = cameras[i]
      const age = now - i
      const s = SLICE + (1 - SLICE) * ease(Math.min(1, age / 6))
      const fade = Math.min(1, age * 2) * Math.min(1, Math.max(0, TRAIL - age))
      for (let k = 0; k < 4; k++) {
        const [x, y, z] = along(c, k, s)
        pos.setXYZ(n * 4 + k, x, y, z)
        const w = weights[i][k]
        spot.setXYZ(n * 4 + k, (k % 2) * w, (k >> 1) * w, w)
        cell.setXYZW(n * 4 + k, i % data.cols, Math.floor(i / data.cols), 0.95, fade)
      }
    }
    air.setDrawRange(0, n * 6)
    pos.needsUpdate = spot.needsUpdate = cell.needsUpdate = true
    const seen = Math.min(total, Math.ceil(now))
    const done = Math.max(0, (value - total + 6) / 6) // the rig fades once the map is finished
    path.geometry.setDrawRange(0, seen)
    rigs.geometry.setDrawRange(0, seen * 16)
    ;(rigs.material as LineBasicMaterial).opacity = 0.42 * (1 - done)
    ;(path.material as LineBasicMaterial).opacity = 0.9 * (1 - done)
    sight.visible = seen > 0 && value < total
    if (sight.visible) {
      const c = cameras[seen - 1]
      const p = sight.geometry.attributes.position as BufferAttribute
      p.array.set([...[0, 1, 2, 3].flatMap((k) => [c.x, c.y, c.z, ...along(c, k, 1)]), ...EDGES.flatMap(([a, b]) => [...along(c, a, 1), ...along(c, b, 1)])])
      p.needsUpdate = true
    }
    land.uniforms.seams.value = look === 'seams' ? 1 : look === 'map' ? 0.55 * seams * (1 - done) : 0
    const shown = Math.round(value)
    count.textContent = `${shown} of ${total} photos placed`
    dial.value = String(shown)
    dial.setAttribute('aria-valuetext', count.textContent)
  }

  let [width, height] = [0, 0]
  const middle = new Vector3()
  function setup() {
    const box = view.getBoundingClientRect()
    width = box.width
    height = box.height
    const full = canvas.parentElement!.getBoundingClientRect()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(full.width, full.height, false)
    camera.aspect = width / height
    // The map is centred in its own box, but photos may fly over the rest of the section
    camera.setViewOffset(width, height, full.left - box.left, full.top - box.top, full.width, full.height)
  }
  function draw() {
    build()
    const rise = (42 + 16 * (value / total)) * (Math.PI / 180)
    const deep = mw / mh
    const half = Math.tan((camera.fov * Math.PI) / 360)
    const d = Math.max(1.08 / 2 / half / camera.aspect + (deep / 2) * Math.cos(rise), (deep * Math.sin(rise) + 0.12) / 2 / half) * 0.95
    camera.position.set(Math.sin(yaw) * Math.cos(rise) * d, Math.sin(rise) * d, Math.cos(yaw) * Math.cos(rise) * d)
    camera.lookAt(middle.set(0, 0.03, 0))
    renderer.render(scene, camera)
  }

  let visible = false
  let playing = false
  let going = false
  let before = 0
  let clock = 0
  let warm = 0
  const SECONDS = 15
  const setPlaying = (on: boolean) => {
    playing = on
    play.textContent = on ? 'Pause' : value >= total ? 'Play again' : 'Play'
    if (on) go()
  }
  // Slow for the first few photos, fast through the middle, slow for the last few
  const curve = (u: number) => total * (u * u * (3 - 2 * u) * 0.9 + u * 0.1)
  const invert = (v: number) => {
    let [a, b] = [0, 1]
    for (let i = 0; i < 24; i++) curve((a + b) / 2) < v ? (a = (a + b) / 2) : (b = (a + b) / 2)
    return a
  }
  function frame(now: number) {
    if (!visible) return void (going = false)
    const dt = Math.min(now - before, 60) / 1000
    before = now
    if (playing) {
      clock = Math.min(1, clock + dt / SECONDS)
      value = curve(clock)
      if (clock >= 1) {
        value = total
        setPlaying(false)
      }
    }
    const target = look === 'infrared' ? 1 : 0
    warm = calm ? target : warm + (target - warm) * Math.min(1, dt * 7)
    if (Math.abs(target - warm) < 0.004) warm = target
    land.uniforms.warm.value = warm
    yaw += (toYaw - yaw) * Math.min(1, dt * 4)
    draw()
    if (playing || warm !== target || Math.abs(toYaw - yaw) > 0.0004) requestAnimationFrame(frame)
    else going = false
  }
  const go = () => {
    if (going || !visible) return
    going = true
    before = performance.now()
    requestAnimationFrame(frame)
  }
  dial.addEventListener('input', () => {
    value = +dial.value
    clock = invert(value)
    setPlaying(false)
    go()
  })
  play.addEventListener('click', () => {
    if (!playing && value >= total) clock = value = 0
    setPlaying(!playing)
  })
  for (const b of looks)
    b.addEventListener('click', () => {
      look = b.dataset.look!
      looks.forEach((o) => o.setAttribute('aria-pressed', String(o === b)))
      if (look !== 'map' && value < total) {
        value = total // seams and infrared are views of the finished map
        clock = 1
        setPlaying(false)
      }
      go()
    })
  if (!calm)
    view.addEventListener('pointermove', (e) => {
      const box = view.getBoundingClientRect()
      toYaw = ((e.clientX - box.left) / box.width - 0.5) * -0.5
      go()
    })
  view.addEventListener('pointerleave', () => {
    toYaw = 0
    go()
  })

  if (calm) {
    value = total
    clock = 1
  }
  dial.max = String(total)
  setPlaying(false)
  new ResizeObserver(() => {
    setup()
    draw()
  }).observe(section)
  setup()
  draw()
  section.classList.add('ready')
  let started = calm
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting
      if (!visible) return
      if (!started && e.intersectionRatio > 0.45) {
        started = true
        setPlaying(true)
      }
      go()
    },
    { threshold: [0, 0.5] },
  ).observe(view)
}
