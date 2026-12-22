import { Anatomy, type Place } from './anatomy'
import { BIRD_X, GAP, Game, GROUND, H, PIPE_W, W, type FlyMeta } from './sim'
import type { FromBrain, ToBrain } from './worker'
import { steady } from '../steady'

// Courses the controller flies well, found by searching random ones. After the
// listed gaps run out, the rest of a course is random.
const COURSES = [
  [112, 275, 314, 199, 255, 315, 316, 108],
  [208, 326, 170, 206, 317, 223, 131],
  [141, 267, 241, 160, 328, 249, 120],
  [162, 231, 319, 311, 257, 163, 129],
  [183, 267, 192, 186, 335, 186, 298],
  [131, 267, 174, 267, 190, 117, 314],
]
const STEP_MS = 1000 / 32
const CRIMSON = '#b4103f'
const MINT = '#c8f3e0'
const WINE = '#2a0511'

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!
const randomGap = () => 100 + Math.random() * 257

export async function startFly() {
  const section = $<HTMLElement>('.fly')
  const board = $<HTMLCanvasElement>('#game')
  const brainCanvas = $<HTMLCanvasElement>('#brain')
  const take = $<HTMLButtonElement>('#take')
  const tags = [...document.querySelectorAll<HTMLElement>('[data-tag]')]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ctx = board.getContext('2d')!

  let course = 0
  let human = false
  let waiting = false // the visitor has the controls but hasn't flapped yet
  let wantsFlap = false
  let flapAt = -1e9
  let deadAt = 0
  let running = !calm
  let game = newGame()

  function newGame() {
    const fixed = human ? [] : COURSES[course % COURSES.length]
    const extra: number[] = []
    return new Game((k) => fixed[k] ?? (extra[k] ??= randomGap()))
  }

  drawGame(0, 0)

  const base = import.meta.env.BASE_URL
  const [meta, buf] = await Promise.all([
    steady(`${base}fly/fly.json`).then((r) => r.json() as Promise<FlyMeta>),
    steady(`${base}fly/fly.bin`).then((r) => r.arrayBuffer()),
  ])
  let anatomy: Anatomy | undefined
  const build = () => {
    try {
      anatomy = new Anatomy(brainCanvas, buf, meta)
    } catch {
      anatomy = undefined // no WebGL: the game still runs
    }
  }
  build()
  brainCanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    anatomy = undefined
  })
  brainCanvas.addEventListener('webglcontextrestored', build)
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const send = (m: ToBrain) => worker.postMessage(m)
  send({ buf, meta })

  let answer: FromBrain | undefined
  worker.onmessage = ({ data }: MessageEvent<FromBrain>) => {
    answer = data
    anatomy?.fire(data.spikes)
  }
  const ask = (fresh = false) => {
    answer = undefined
    send({ see: game.observe(), fresh })
  }
  ask(true)

  function restart() {
    game = newGame()
    deadAt = 0
    wantsFlap = false
    waiting = human
    ask(true)
  }

  function label() {
    take.textContent = human ? 'Give it back to the fly' : running ? 'Fly it yourself' : 'Let the fly play'
  }
  label()
  take.addEventListener('click', () => {
    if (!running) running = true
    else {
      human = !human
      restart()
    }
    label()
  })
  const flap = () => {
    if (!human) return false
    if (deadAt) {
      if (performance.now() - deadAt > 350) restart()
      return true
    }
    waiting = false
    wantsFlap = true
    return true
  }
  board.addEventListener('pointerdown', (e) => {
    if (flap()) e.preventDefault()
  })
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !visible) return
    if (flap()) e.preventDefault()
  })
  // The button keeps focus after "Fly it yourself", and space would press it again. Enter still does.
  take.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && human) e.preventDefault()
  })

  let visible = true
  const watch = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) requestAnimationFrame(frame)
  })
  watch.observe(section)

  let aim = 0
  let lift = 0
  let yaw = 0
  let pitch = 0
  section.addEventListener('pointermove', (e) => {
    if (calm || e.pointerType === 'touch') return
    aim = (e.clientX / innerWidth - 0.5) * 0.7
    lift = (e.clientY / innerHeight - 0.5) * 0.3
  })

  let below = 0
  let above = 0
  const measure = () => {
    const top = section.getBoundingClientRect().top
    below = $('.fly .say').getBoundingClientRect().bottom - top
    above = $('.fly .cap').getBoundingClientRect().top - top
  }
  measure()
  addEventListener('resize', measure)
  void document.fonts.ready.then(measure)

  function place(): Place {
    const w = brainCanvas.clientWidth
    const h = brainCanvas.clientHeight
    if (w <= 760) return { x: w * 0.4, y: below + w * 0.5, size: w * 0.88 }
    if (w < 1000 && h > w) return { x: w * 0.4, y: below + w * 0.36, size: w * 0.66 }
    // It gets the space under the title, left of the game.
    const from = $('.fly h2').getBoundingClientRect().left
    const to = board.getBoundingClientRect().left
    const size = Math.min((to - from) * 0.62, above - below)
    return { x: (from + to) / 2, y: (below + above) / 2 + size * 0.06, size }
  }

  const born = performance.now()
  let last = born
  let clock = 0
  let queued = false
  function frame(now: number) {
    queued = false
    if (!visible) return
    const dt = Math.min(now - last, 100)
    last = now
    if (running && !waiting && !deadAt) {
      clock += dt
      if (clock >= STEP_MS && (answer || human)) {
        clock = Math.min(clock - STEP_MS, STEP_MS)
        const go = human ? wantsFlap : answer!.flap
        wantsFlap = false
        if (go) flapAt = now
        game.step(go)
        if (game.dead) deadAt = now
        else if (answer) ask()
      }
    } else if (deadAt && !human && now - deadAt > 1100) {
      course++
      restart()
    }
    drawGame(game.dead || waiting || !running ? 0 : Math.min(clock / STEP_MS, 1), now)

    if (anatomy) {
      const sway = calm ? 0 : Math.sin((now - born) / 5200) * 0.16
      yaw += (aim + sway - yaw) * 0.05
      pitch += (lift - pitch) * 0.05
      const p = place()
      const grown = calm ? 1 : 1 - Math.pow(1 - Math.min(1, (now - born) / 1100), 3)
      anatomy.draw({ ...p, size: p.size * (0.86 + 0.14 * grown) }, yaw, pitch, dt)
      brainCanvas.style.opacity = String(grown)
      for (const t of tags) {
        const [x, y] = anatomy.anchors[t.dataset.tag as 'eyes']
        t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
      }
      section.classList.add('ready')
    }
    if (!queued) {
      queued = true
      requestAnimationFrame(frame)
    }
  }

  function drawGame(part: number, now: number) {
    const scale = board.width / W
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.fillStyle = MINT
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = CRIMSON
    for (const p of game.pipes) {
      const x = p.x - 3 * part
      ctx.fillRect(x + 4, 0, PIPE_W - 8, p.y - 18)
      ctx.fillRect(x, p.y - 18, PIPE_W, 18)
      ctx.fillRect(x, p.y + GAP, PIPE_W, 18)
      ctx.fillRect(x + 4, p.y + GAP + 18, PIPE_W - 8, H)
    }
    ctx.fillStyle = WINE
    ctx.fillRect(0, H - GROUND, W, GROUND)

    ctx.save()
    ctx.translate(BIRD_X, game.y + game.v * part)
    ctx.rotate(Math.max(-0.5, Math.min(0.9, game.v * 0.07)))
    drawFly(now - flapAt < 170 ? Math.sin((now - flapAt) / 14) : 0.35)
    ctx.restore()

    ctx.fillStyle = WINE
    ctx.textAlign = 'center'
    ctx.font = `700 54px "Geologica Variable", sans-serif`
    ctx.strokeStyle = MINT
    ctx.lineWidth = 9
    ctx.lineJoin = 'round'
    ctx.strokeText(String(game.score), W / 2, 72)
    ctx.fillText(String(game.score), W / 2, 72)
    const small = Math.max(14, Math.min(20, (13 * W) / board.clientWidth))
    ctx.font = `500 ${small}px "Geologica Variable", sans-serif`
    ctx.fillStyle = MINT
    const line = human ? (deadAt ? 'Tap or space to retry' : waiting ? 'Tap or space to flap' : 'You’re flying') : 'The fly is flying'
    ctx.fillText(line, W / 2, H - GROUND / 2 + small * 0.34)
  }

  function drawFly(beat: number) {
    ctx.fillStyle = 'rgba(255,255,255,.92)'
    ctx.strokeStyle = WINE
    ctx.lineWidth = 1
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(-1, -3)
      ctx.rotate(-0.7 - beat * 0.7 + side * 0.16)
      ctx.beginPath()
      ctx.ellipse(-9, -2, 11, 4.4, 0, 0, 7)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = WINE
    ctx.beginPath()
    ctx.ellipse(-3, 0, 9, 5.4, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = CRIMSON
    ctx.beginPath()
    ctx.ellipse(6.5, -1, 4.8, 5, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(8, -2.6, 1.3, 0, 7)
    ctx.fill()
  }
}
