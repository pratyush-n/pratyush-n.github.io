import { burn, part, scratch, SIZE, smudge, solder, type Tool } from './defects'
import type { Found, FromDetector, ToDetector } from './detect.worker'

const HINTS: Record<Tool, string> = {
  scratch: 'Drag across the board to scratch it.',
  burn: 'Click anywhere to burn it.',
  solder: 'Click near the big chip’s pins to bridge two of them.',
  part: 'Click a small part to knock it off.',
  smudge: 'Click the serial number to smear it.',
}
const DOWNLOAD = 14_848_852 + 3_030_386 // runtime plus model, uncompressed

const YELLOW = '#ffcf0f'
const FONT = '"Geologica Variable", sans-serif'

function markBoard(c: CanvasRenderingContext2D, found: Found[], size: number) {
  const taken: [number, number, number][] = []
  for (const [name, score, [x1, y1, x2, y2]] of found) {
    const [x, y, w, h] = [x1 - 3, y1 - 3, (x2 - x1) + 6, (y2 - y1) + 6]
    c.strokeStyle = YELLOW
    c.lineWidth = size / 5
    c.strokeRect(x, y, w, h)
    const label = `${name} ${score.toFixed(2)}`
    c.font = `600 ${size}px ${FONT}`
    const wide = c.measureText(label).width + size * 0.9
    const left = Math.max(2, Math.min(x - size / 10, 640 - wide - 2))
    const tall = size * 1.55
    // Above the box, or below it when another label is already there or the board ends
    const clash = taken.some(([l, t, w]) => left < l + w && l < left + wide && Math.abs(t - (y - tall)) < tall)
    const top = clash || y < tall ? y + h : y - tall
    taken.push([left, top, wide])
    c.fillStyle = YELLOW
    c.fillRect(left, top, wide, tall)
    c.fillStyle = '#141518'
    c.fillText(label, left + size * 0.45, top + size * 1.15)
  }
}

export function startBoard() {
  const view = document.querySelector<HTMLCanvasElement>('#board')!
  const say = document.querySelector<HTMLElement>('#finding')!
  const tools = [...document.querySelectorAll<HTMLButtonElement>('[data-tool]')]
  const c = view.getContext('2d')!
  const real = document.createElement('canvas') // what the detector sees, without marks
  real.width = real.height = SIZE
  const r = real.getContext('2d', { willReadFrequently: true })!
  const clean = new Image()
  clean.src = import.meta.env.BASE_URL + 'img/board.webp'

  let tool: Tool = 'scratch'
  let found: Found[] = []
  let worker: Worker | undefined
  let ready = false
  let job = 0
  let damage = 0
  let stroke: [number, number][] = []

  const paint = () => {
    c.drawImage(real, 0, 0)
    markBoard(c, found, Math.max(17, (14 * SIZE) / (view.clientWidth || SIZE)))
  }
  const tell = (title: string, detail: string) => {
    const strong = document.createElement('strong')
    strong.textContent = title
    say.replaceChildren(strong, ' ', detail)
  }
  const reset = () => {
    job++
    damage = 0
    found = []
    r.drawImage(clean, 0, 0, SIZE, SIZE)
    paint()
    tell('Clean board', HINTS[tool])
  }
  void clean.decode().then(reset)

  function send(m: ToDetector, move: Transferable[] = []) {
    worker!.postMessage(m, move)
  }
  function wake() {
    if (worker) return
    worker = new Worker(new URL('./detect.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<FromDetector>) => {
      if ('loaded' in data) {
        if (damage) tell('Loading the detector', `${Math.min(99, Math.round((data.loaded / DOWNLOAD) * 100))}%. This happens once.`)
      } else if ('ready' in data) {
        ready = true
        if (damage) tell('Looking', 'One moment.')
      } else if ('error' in data) {
        console.error(data.error)
        tell('The detector didn’t load', 'Check your connection, then reload the page.')
      } else if (data.id === job) {
        found = data.found
        paint()
        const took = `Checked in ${(data.ms / 1000).toFixed(1)} s on your device.`
        if (!found.length) tell('It missed that one', `${took} Try another spot.`)
        else tell(found.length === 1 ? 'Found 1 defect' : `Found ${found.length} defects`, `${found.map(([n, s]) => `${n} ${Math.round(s * 100)}%`).join(', ')}. ${took}`)
      }
    }
    send({ load: new URL(import.meta.env.BASE_URL + 'model/specguard.onnx', location.href).href })
  }
  function look() {
    damage++
    job++
    found = []
    paint()
    wake()
    tell(ready ? 'Looking' : 'Loading the detector', ready ? 'One moment.' : 'About 7 MB, just this once.')
    const { data } = r.getImageData(0, 0, SIZE, SIZE)
    send({ pixels: data, id: job }, [data.buffer])
  }

  const spot = (e: PointerEvent): [number, number] => {
    const box = view.getBoundingClientRect()
    return [Math.round(((e.clientX - box.left) / box.width) * SIZE), Math.round(((e.clientY - box.top) / box.height) * SIZE)]
  }
  const inside = ([x, y]: [number, number]): [number, number] => [Math.max(30, Math.min(SIZE - 30, x)), Math.max(30, Math.min(SIZE - 30, y))]

  view.addEventListener('pointerdown', (e) => {
    const [x, y] = inside(spot(e))
    if (tool === 'scratch') {
      stroke = [[x, y]]
      view.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }
    if (tool === 'burn') burn(r, x, y)
    if (tool === 'solder') solder(r, x, y)
    if (tool === 'part') part(r, x, y)
    if (tool === 'smudge') smudge(r, x)
    look()
  })
  view.addEventListener('pointermove', (e) => {
    if (!stroke.length) return
    const p = inside(spot(e))
    const from = stroke[stroke.length - 1]
    if (Math.hypot(p[0] - from[0], p[1] - from[1]) < 5) return
    stroke.push(p)
    c.drawImage(real, 0, 0)
    scratch(c, stroke)
  })
  const finish = () => {
    if (!stroke.length) return
    // A plain click still leaves a mark
    if (stroke.length === 1) stroke.push([stroke[0][0] + 22, stroke[0][1] + 6], [stroke[0][0] + 44, stroke[0][1] + 2])
    scratch(r, stroke)
    stroke = []
    look()
  }
  view.addEventListener('pointerup', finish)
  view.addEventListener('pointercancel', () => {
    stroke = []
    paint()
  })

  // Keyboard users can't point, so Enter on the board damages a random spot.
  view.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    const at = () => 120 + Math.random() * 400
    const [x, y] = [at(), at()]
    if (tool === 'scratch') scratch(r, [[x, y], [x + 24, y + 7], [x + 46, y + 2]])
    if (tool === 'burn') burn(r, Math.round(x), Math.round(y))
    if (tool === 'solder') solder(r, x, y)
    if (tool === 'part') part(r, x, y)
    if (tool === 'smudge') smudge(r, x)
    look()
  })

  const choose = (next: Tool) => {
    tool = next
    tools.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === next)))
    view.style.touchAction = next === 'scratch' ? 'none' : 'manipulation'
    if (!damage) tell('Clean board', HINTS[tool])
    else tell(HINTS[tool], '')
  }
  tools.forEach((b) => b.addEventListener('click', () => choose(b.dataset.tool as Tool)))
  // Dragging would fight with scrolling on a phone, so start with a tap there.
  choose(matchMedia('(pointer: coarse)').matches ? 'burn' : 'scratch')
  document.querySelector('#fresh')!.addEventListener('click', reset)
}
