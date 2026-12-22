// The hero: a photo goes into a neural network and every layer it passes through hangs in the air.
// The blue sheets are real activations. scripts/export_lens.py makes them for the street photo;
// worker.ts makes them live for a visitor's own camera or picture.
import {
  CanvasTexture, Color, CustomBlending, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh,
  MeshBasicMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, SrcColorFactor,
  SRGBColorSpace, Texture, Vector3, WebGLRenderer, ZeroFactor,
} from 'three'
import type { Found, FromEye, Sheet, ToEye } from './worker'

type Data = { cols: number; cell: [number, number]; sheets: [string, number, number][]; found: Found[]; flips: number[]; names: string[] }

const GROUND = '#e4e7ec'
const BLUE = '#1230f0'
const RED = '#ff3a12'
const WIDE = 1.5 // the photo is 1.5 x 1
const FLOOR = -0.6
const FONT = '"Geologica Variable", "Segoe UI", sans-serif'
const BASE = import.meta.env.BASE_URL

const picture = async (src: string) => {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

const vertex = /* glsl */ `
  uniform float fall; // 1 draws this sheet's shadow on the floor instead
  varying vec2 vUv;
  varying float drop;
  void main() {
    vUv = uv;
    vec4 p = modelMatrix * vec4(position, 1.0);
    drop = 0.0;
    if (fall > 0.5) {
      drop = p.y - (${FLOOR.toFixed(2)});
      p.x += drop * 0.3;
      p.z += drop * 0.55;
      p.y = ${FLOOR.toFixed(2)};
    }
    gl_Position = projectionMatrix * viewMatrix * p;
  }`
const fragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 ink;
  uniform float density;
  uniform float fall;
  varying vec2 vUv;
  varying float drop;
  void main() {
    vec2 e = min(vUv, 1.0 - vUv);
    if (fall > 0.5) {
      float v = texture2D(map, vUv, 2.5 + drop * 2.0).r;
      float soft = smoothstep(0.0, 0.03 + drop * 0.12, min(e.x * ${WIDE.toFixed(1)}, e.y));
      gl_FragColor = vec4(mix(vec3(1.0), ink, density * soft * (0.18 + v) * exp(-drop * 1.5)), 1.0);
      return;
    }
    float a = smoothstep(0.06, 0.95, texture2D(map, vUv).r) * density;
    vec2 w = max(fwidth(e) * 1.4, vec2(0.0024, 0.0036));
    float rim = 1.0 - smoothstep(0.0, 1.0, min(e.x / w.x, e.y / w.y));
    gl_FragColor = vec4(mix(vec3(0.975, 0.982, 1.0), ink, max(a, rim * 0.62)), 1.0);
  }`

const film = (map: Texture, ink: string, density: number, fall = 0) =>
  new ShaderMaterial({
    uniforms: { map: { value: map }, ink: { value: new Color(ink).convertLinearToSRGB() }, density: { value: density }, fall: { value: fall } },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending, // multiply, like ink on acetate, so drawing order never matters
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
  })

/** What the network reports: the scene fades to a pale print and only the things it found keep their colour. */
function drawAnswer(c: HTMLCanvasElement, photo: CanvasImageSource, found: Found[]) {
  const x = c.getContext('2d')!
  const [w, h] = [c.width, c.height]
  x.globalAlpha = 1
  x.filter = 'grayscale(1)'
  x.drawImage(photo, 0, 0, w, h)
  x.filter = 'none'
  x.fillStyle = 'rgba(246,248,252,.8)'
  x.fillRect(0, 0, w, h)
  const u = w / 1200
  const boxes = found.map(([name, score, [bx, by, bw, bh]]) => {
    const x1 = Math.max(0, bx * w)
    const y1 = Math.max(0, by * w)
    return { name, score, x1, y1, bw: Math.min(w, (bx + bw) * w) - x1, bh: Math.min(h, (by + bh) * w) - y1 }
  })
  x.save()
  x.beginPath()
  for (const b of boxes) x.rect(b.x1, b.y1, b.bw, b.bh)
  x.clip()
  x.drawImage(photo, 0, 0, w, h)
  x.restore()
  x.lineWidth = 5 * u
  x.strokeStyle = RED
  for (const b of boxes) x.strokeRect(b.x1 + 2.5 * u, b.y1 + 2.5 * u, b.bw - 5 * u, b.bh - 5 * u)
  x.strokeRect(2.5 * u, 2.5 * u, w - 5 * u, h - 5 * u)
  const size = 34 * u
  x.font = `620 ${size}px ${FONT}`
  x.textBaseline = 'middle'
  const taken: [number, number, number, number][] = []
  for (const b of boxes.filter((b) => b.bw > 70 * u || boxes.length < 5).slice(0, 7)) {
    const label = `${b.name} ${Math.round(b.score * 100)}%`
    const tw = x.measureText(label).width + size * 0.7
    const th = size * 1.36
    const left = Math.max(0, Math.min(b.x1, w - tw))
    // above the box, else inside its top, else inside its bottom: wherever no other label is
    const top = [b.y1 - th, b.y1, b.y1 + b.bh - th].find((t) => t >= 0 && !taken.some(([l, y, r, z]) => left < r && left + tw > l && t < z && t + th > y))
    if (top === undefined) continue
    taken.push([left, top, left + tw, top + th])
    x.fillStyle = RED
    x.fillRect(left, top, tw, th)
    x.fillStyle = '#fff'
    x.fillText(label, left + size * 0.35, top + th * 0.54)
  }
}

const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h })

export async function startLens() {
  const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
  const hero = $('.hero')
  const stage = $('#stage')
  const canvas = $<HTMLCanvasElement>('#lens')
  const tip = $('#tip')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const [data, street, atlas] = await Promise.all([
    fetch(`${BASE}lens/lens.json`).then((r) => r.json() as Promise<Data>),
    picture(`${BASE}lens/street.webp`), picture(`${BASE}lens/layers.webp`), document.fonts.load(`620 34px ${FONT}`),
  ])

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(GROUND)
  const scene = new Scene()
  const camera = new PerspectiveCamera(11, 1, 1, 60)
  const plane = new PlaneGeometry(WIDE, 1)
  const rig = new Group() // x is the direction the signal flows
  scene.add(rig)
  const hang = (material: MeshBasicMaterial | ShaderMaterial) => {
    const m = new Mesh(plane, material)
    m.rotation.y = -Math.PI / 2
    m.frustumCulled = false
    rig.add(m)
    return m
  }

  // The photo, the sheets and the answer
  const sharp = (t: Texture) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const photoPad = canvasOf(1152, 768)
  const answerPad = canvasOf(1200, 800)
  const photoMap = sharp(new CanvasTexture(photoPad))
  const answerMap = sharp(new CanvasTexture(answerPad))
  const solid = new DataTexture(new Uint8Array([255]), 1, 1, RedFormat)
  solid.needsUpdate = true
  const photo = hang(new MeshBasicMaterial({ map: photoMap, side: DoubleSide }))
  const answer = hang(new MeshBasicMaterial({ map: answerMap, side: DoubleSide }))
  const photoShade = hang(film(solid, '#4c566b', 0.5, 1))
  const answerShade = hang(film(solid, '#4c566b', 0.4, 1))
  photo.renderOrder = answer.renderOrder = -1

  const [cw, ch] = data.cell
  const sheets = data.sheets.map(([stageName, w, h], i) => {
    const c = canvasOf(cw, ch)
    const x = c.getContext('2d')!
    x.drawImage(atlas, (i % data.cols) * cw, Math.floor(i / data.cols) * ch, cw, ch, 0, 0, cw, ch)
    const still = new CanvasTexture(c)
    still.anisotropy = 8
    still.minFilter = LinearMipmapLinearFilter
    still.magFilter = LinearFilter
    // Busy layers get thinner ink, so every sheet stays see-through
    const tiny = canvasOf(24, 16)
    const q = tiny.getContext('2d')!
    q.drawImage(c, 0, 0, 24, 16)
    const mean = q.getImageData(0, 0, 24, 16).data.reduce((a, v, k) => (k % 4 ? a : a + v), 0) / 384 / 255
    const final = i === data.sheets.length - 1
    const ink = final ? RED : BLUE
    const face = hang(film(still, ink, 0.7))
    const shade = hang(film(still, ink, 0.3, 1))
    return { stageName, w, h, final, face, shade, still, live: null as DataTexture | null, thin: final ? 1 : Math.min(0.72, 0.07 / Math.max(mean, 0.02)) }
  })
  const show = (s: (typeof sheets)[number], t: Texture) => {
    for (const m of [s.face, s.shade]) (m.material as ShaderMaterial).uniforms.map.value = t
  }

  const showStreet = () => {
    photoPad.getContext('2d')!.drawImage(street, 0, 0, photoPad.width, photoPad.height)
    photoMap.needsUpdate = true
    drawAnswer(answerPad, street, data.found)
    answerMap.needsUpdate = true
    for (const s of sheets) show(s, s.still)
  }
  showStreet()

  // Layout and camera ----------------------------------------------------------------------------
  const count = sheets.length
  let slow = 0
  let detail = Math.min(devicePixelRatio, 2)
  let width = 0
  let height = 0
  let tall = false
  let focus = -3
  let hover = false
  let aim = 0
  let [yaw, pitch, toYaw, toPitch] = [0, 0, 0, 0]
  let [first, step, spread, way, clear] = [0, 0, 0, 1, 0]
  let gap = 0 // between one stage of the network and the next
  const stageOf = sheets.map((s) => [...new Set(sheets.map((t) => t.stageName))].indexOf(s.stageName))
  const rest = (i: number) => first + i * step + stageOf[i] * gap
  const spot = new Vector3()

  function setup() {
    width = stage.clientWidth
    height = stage.clientHeight
    const full = Math.ceil(hero.getBoundingClientRect().bottom - stage.getBoundingClientRect().top) // the floor runs on under the caption
    tall = width < height * 1.5
    ;[first, step, spread, way, clear, gap] = tall ? [0.62, 0.042, 0.16, -1, 0.42, 0.05] : [0.92, 0.05, 0.2, 1, 1.1, 0.12]
    renderer.setPixelRatio(detail)
    renderer.setSize(width, full, false)
    canvas.style.height = `${full}px`
    camera.aspect = width / height
    camera.setViewOffset(width, height, 0, 0, width, full)
  }
  const length = () => rest(count - 1) + spread + clear

  function place() {
    const middle = length() / 2
    const at = (x: number) => (x - middle) * way
    sheets.forEach((s, i) => {
      const near = Math.exp(-(((i - focus) / 1.1) ** 2))
      s.face.position.set(at(rest(i) + spread * Math.tanh((i - focus) / 1.3)), near * 0.07, 0)
      s.shade.position.copy(s.face.position)
      ;(s.face.material as ShaderMaterial).uniforms.density.value = s.thin + near * (0.94 - s.thin)
    })
    photo.position.set(at(0), 0, 0)
    answer.position.set(at(length()), 0, 0)
    photoShade.position.copy(photo.position)
    answerShade.position.copy(answer.position)
  }

  function look() {
    const angle = ((tall ? 30 : 47) * Math.PI) / 180
    const rise = tall ? 0.42 : 0.17
    const across = Math.sin(angle) * length() + Math.cos(angle) * WIDE
    const up = Math.cos(rise) * 1.12 + Math.sin(rise) * Math.cos(angle) * length()
    const half = Math.tan((camera.fov * Math.PI) / 360)
    const d = Math.max((across / 2 / half / camera.aspect) * (tall ? 1.17 : 1.24), (up / 2 / half) * (tall ? 1.17 : 1.05))
    const [a, e] = [angle + yaw, rise + pitch]
    camera.position.set(-Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d)
    camera.lookAt(0, 0, 0)
  }

  function label() {
    const i = Math.round(focus)
    const s = sheets[i]
    tip.style.opacity = s ? '1' : '0'
    if (!s) return
    spot.set(s.face.position.x, 0.5 + s.face.position.y, 0).project(camera)
    const text = s.final ? 'Where it’s sure' : `${s.stageName}, ${s.live ? s.live.image.width : s.w} × ${s.live ? s.live.image.height : s.h}`
    if (tip.textContent !== text) tip.textContent = text
    const half = tip.offsetWidth / 2
    const x = Math.max(half + 8, Math.min(width - half - 8, ((spot.x + 1) / 2) * width))
    tip.style.transform = `translate(${(x - half).toFixed(1)}px,${(((1 - spot.y) / 2) * height).toFixed(1)}px)`
  }

  function draw() {
    place()
    look()
    renderer.render(scene, camera)
    label()
  }

  stage.addEventListener('pointermove', (e) => {
    const box = stage.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    toYaw = calm ? 0 : (x - 0.5) * 0.14
    toPitch = calm ? 0 : ((e.clientY - box.top) / box.height - 0.5) * 0.1
    hover = true
    let [best, near] = [0, Infinity]
    sheets.forEach((_, i) => {
      spot.set((rest(i) - length() / 2) * way, 0, 0).project(camera)
      const d = Math.abs((spot.x + 1) / 2 - x)
      if (d < near) [near, best] = [d, i]
    })
    aim = near < 0.05 ? best : x < 0.5 === way > 0 ? -3 : count + 2
    if (calm) {
      focus = aim
      draw()
    }
  })
  stage.addEventListener('pointerleave', () => {
    hover = false
    toYaw = toPitch = 0
  })

  let visible = true
  let going = false
  let before = 0
  let paint: (() => void) | null = null // copies the newest camera frame onto the photo
  function frame(now: number) {
    if (!visible || (calm && !paint)) return void (going = false)
    const gap = now - before
    const dt = Math.min(gap, 60) / 1000
    before = now
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 40 && detail > 1) {
      detail = Math.max(1, detail * 0.75)
      slow = 0
      setup()
    }
    if (hover) focus += (aim - focus) * Math.min(1, dt * 9)
    else if (!calm) {
      focus += dt * 4.2 // left alone, the signal walks through the network
      if (focus > count + 6) focus = -5
    }
    yaw += (toYaw - yaw) * Math.min(1, dt * 4)
    pitch += (toPitch - pitch) * Math.min(1, dt * 4)
    paint?.()
    draw()
    requestAnimationFrame(frame)
  }
  const go = () => {
    if (going || (calm && !paint)) return
    going = true
    before = performance.now()
    requestAnimationFrame(frame)
  }
  const observer = new ResizeObserver(() => {
    setup()
    draw()
  })
  observer.observe(stage)
  observer.observe(hero)
  setup()
  draw()
  hero.classList.add('live')
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) go()
  }).observe(stage)
  go()

  // Live: the visitor's camera or picture through the same kind of network ---------------------------
  const cam = $<HTMLButtonElement>('#cam')
  const file = $<HTMLInputElement>('#file')
  const back = $<HTMLButtonElement>('#back')
  const status = $('#status')
  const small = canvasOf(416, 277)
  const pen = small.getContext('2d', { willReadFrequently: true })!
  const shot = canvasOf(photoPad.width, photoPad.height) // the exact frame the network is looking at
  let worker: Worker | null = null
  let waiting: ((m: Extract<FromEye, { found: Found[] }>) => void) | null = null
  let ready: Promise<void> | null = null
  let run = 0 // goes up whenever the source changes, so late answers are dropped
  let stream: MediaStream | null = null
  const send = (m: ToEye, move: Transferable[] = []) => worker!.postMessage(m, move)

  function wake() {
    ready ??= new Promise<void>((done, fail) => {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data: m }: MessageEvent<FromEye>) => {
        if ('loaded' in m) status.textContent = `Loading the network, ${(m.loaded / 1e6).toFixed(0)} of 18 MB`
        else if ('ready' in m) done()
        else if ('error' in m) {
          ready = null
          worker?.terminate()
          fail(new Error(m.error))
        } else waiting?.(m)
      }
      worker.onerror = (e) => fail(new Error(e.message))
      send({ load: new URL(`${BASE}lens/nano.onnx`, document.baseURI).href, names: data.names, flips: data.flips })
    })
    return ready
  }

  const look1 = (source: CanvasImageSource) =>
    new Promise<Extract<FromEye, { found: Found[] }>>((done) => {
      waiting = done
      pen.drawImage(source, 0, 0, small.width, small.height)
      const { data: pixels } = pen.getImageData(0, 0, small.width, small.height)
      send({ pixels, w: small.width, h: small.height }, [pixels.buffer])
    })

  const load = (s: (typeof sheets)[number], { w, h, data: d }: Sheet) => {
    if (!s.live) {
      s.live = new DataTexture(d, w, h, RedFormat)
      s.live.unpackAlignment = 1
      s.live.magFilter = NearestFilter
      s.live.minFilter = LinearMipmapLinearFilter
      s.live.generateMipmaps = true
      s.live.anisotropy = 8
    } else s.live.image.data = d
    s.live.needsUpdate = true
    show(s, s.live)
  }

  const count2 = (found: Found[]) => {
    const n = new Map<string, number>()
    for (const [name] of found) n.set(name, (n.get(name) ?? 0) + 1)
    return [...n].map(([name, k]) => (k > 1 ? `${name} × ${k}` : name)).join(', ')
  }
  function report(m: Extract<FromEye, { found: Found[] }>) {
    m.sheets.forEach((s, i) => load(sheets[i], s))
    drawAnswer(answerPad, shot, m.found)
    answerMap.needsUpdate = true
    status.textContent = `${m.found.length ? `It sees: ${count2(m.found)}.` : 'Nothing it’s sure about.'} ${Math.round(m.ms)} ms a look, all on your device.`
  }

  const cover = (x: CanvasRenderingContext2D, source: CanvasImageSource, sw: number, sh: number, mirror: boolean) => {
    const { width: w, height: h } = x.canvas
    const k = Math.max(w / sw, h / sh)
    x.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0)
    x.drawImage(source, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k)
    x.setTransform(1, 0, 0, 1, 0, 0)
  }

  function stop() {
    run++
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    paint = null
    cam.hidden = false
    back.hidden = true
    hero.classList.remove('mine')
  }
  function begin() {
    stop()
    cam.hidden = true
    back.hidden = false
    hero.classList.add('mine')
    return run
  }
  const reset = () => {
    stop()
    status.textContent = ''
    for (const s of sheets) {
      s.live?.dispose()
      s.live = null
    }
    showStreet()
    if (calm) draw()
  }
  back.addEventListener('click', reset)

  cam.addEventListener('click', async () => {
    const mine = begin()
    status.textContent = 'Waiting for your camera'
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, facingMode: 'user' }, audio: false })
      if (mine !== run) return got.getTracks().forEach((t) => t.stop())
      stream = got
      const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: got })
      await video.play()
      const mirror = got.getVideoTracks()[0].getSettings().facingMode !== 'environment'
      const x = photoPad.getContext('2d')!
      let seen = -1
      paint = () => {
        if (video.currentTime === seen) return
        seen = video.currentTime
        cover(x, video, video.videoWidth, video.videoHeight, mirror)
        photoMap.needsUpdate = true
      }
      go()
      await wake()
      while (mine === run) {
        if (visible && !document.hidden) {
          cover(shot.getContext('2d')!, video, video.videoWidth, video.videoHeight, mirror)
          const m = await look1(shot)
          if (mine !== run) return
          report(m)
        }
        await new Promise((r) => setTimeout(r, visible ? 30 : 400))
      }
    } catch (e) {
      if (mine !== run) return
      reset()
      const denied = e instanceof DOMException
      status.textContent = denied ? 'No camera available. You can still use a photo.' : 'The network couldn’t load. Try again in a moment.'
      if (!denied) console.error(e)
    }
  })

  file.addEventListener('change', async () => {
    const picked = file.files?.[0]
    file.value = ''
    if (!picked) return
    const mine = begin()
    status.textContent = 'Opening your photo'
    const img = await createImageBitmap(picked).catch(() => null)
    if (mine !== run) return
    if (!img) {
      reset()
      status.textContent = 'That photo didn’t open. Try a JPG or PNG.'
      return
    }
    try {
      cover(shot.getContext('2d')!, img, img.width, img.height, false)
      photoPad.getContext('2d')!.drawImage(shot, 0, 0)
      photoMap.needsUpdate = true
      if (calm) draw()
      await wake()
      const m = await look1(shot)
      if (mine !== run) return
      report(m)
      if (calm) draw()
    } catch (e) {
      if (mine !== run) return
      reset()
      status.textContent = 'The network couldn’t load. Try again in a moment.'
      console.error(e)
    }
  })
}
