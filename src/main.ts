import { contract, quotes, routing } from './content'
import { check, THRESHOLD } from './guard'
import { startBoard } from './board/demo'
import { startFly } from './fly/section'
import { retry } from './steady'

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!

retry(() => import('./lens/scene')).then((m) => m.startLens()).catch((e) => {
  console.error('The 3D view could not start.', e)
  $('.hero').classList.add('flat') // a still of the same scene
})
startBoard()

// The heavier sections load only when someone gets close.
const near = (target: string, start: () => Promise<void>) => {
  const watch = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return
      watch.disconnect()
      start().catch((err) => {
        console.error(`${target} could not start.`, err)
        $(target).classList.add('flat')
      })
    },
    { rootMargin: '900px' },
  )
  watch.observe($(target))
}
near('.stitch', () => retry(() => import('./stitch')).then((m) => m.startStitch()))
near('.krishi', () => retry(() => import('./krishi/scene')).then((m) => m.startKrishi()))
near('.fly', startFly)

// ClauseSentinel: check a quote against the contract
{
  const box = $<HTMLTextAreaElement>('#quote')
  const out = $<HTMLElement>('#verdict')
  const spans = [...document.querySelectorAll<HTMLElement>('#contract span')]
  const picks = [...document.querySelectorAll<HTMLButtonElement>('[data-quote]')]
  const run = () => {
    const results = contract.map(([, text]) => check(box.value, text))
    const best = results.reduce((a, b) => (b.score > a.score ? b : a))
    const where = results.indexOf(best)
    const show = best.state === 'exact' || best.state === 'close'
    spans.forEach((span, i) => {
      const text = contract[i][1]
      if (!show || i !== where) return void (span.textContent = text)
      const mark = document.createElement('mark')
      mark.textContent = text.slice(best.from, best.to)
      span.replaceChildren(text.slice(0, best.from), mark, text.slice(best.to))
    })
    const pct = `${Math.floor(best.score * 100)}%`
    const [title, detail] = {
      exact: ['Verified', 'Word for word in the contract.'],
      close: ['Close match', `${pct} the same. The contract’s real wording is highlighted, so a changed number shows.`],
      none: ['Rejected', `The nearest passage is only ${pct} the same and the bar is ${THRESHOLD * 100}%. A person takes it from here.`],
      short: ['Too short', 'Give it at least 12 characters.'],
    }[best.state]
    out.dataset.state = best.state
    const strong = document.createElement('strong')
    strong.textContent = title
    out.replaceChildren(strong, ' ', detail)
    picks.forEach((b, i) => b.setAttribute('aria-pressed', String(quotes[i][1] === box.value)))
  }
  let timer = 0
  box.addEventListener('input', () => {
    clearTimeout(timer)
    timer = window.setTimeout(run, 140)
  })
  picks.forEach((b, i) =>
    b.addEventListener('click', () => {
      box.value = quotes[i][1]
      run()
    }),
  )
  run()
}

// DriftShield: move along the measured operating points
{
  const dial = $<HTMLInputElement>('#route')
  const text = (id: string, v: string) => ($(id).textContent = v)
  const run = () => {
    const [ok, ask, no, saved, hit] = routing[+dial.value]
    text('#saved', `$${(saved / 1e6).toFixed(2)}M`)
    ;[ok, ask, no].forEach((v, i) => {
      $<HTMLElement>(`#f${i}`).style.flexGrow = String(v)
      text(`#w${i}`, `${v.toFixed(1)}%`)
    })
    text('#w3', `${hit.toFixed(1)}%`)
    dial.setAttribute('aria-valuetext', `${ok.toFixed(1)}% approved, $${(saved / 1e6).toFixed(2)}M saved`)
  }
  dial.addEventListener('input', run)
  run()
}

$<HTMLButtonElement>('#copy').addEventListener('click', async (e) => {
  const button = e.currentTarget as HTMLButtonElement
  try {
    await navigator.clipboard.writeText(button.dataset.copy!)
    button.textContent = 'Copied'
  } catch {
    button.textContent = 'Couldn’t copy'
  }
  setTimeout(() => (button.textContent = 'Copy'), 1800)
})
