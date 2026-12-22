// A small port of ClauseSentinel's citation check: exact match after normalizing
// whitespace, quotes and case, then the best aligned window by edit similarity.

export type Verdict = { state: 'exact' | 'close' | 'none' | 'short'; score: number; from: number; to: number }
export const THRESHOLD = 0.86

const plain = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s/g, ' ').toLowerCase()

function shared(a: string, b: string) {
  let row = new Uint16Array(b.length + 1)
  let up = new Uint16Array(b.length + 1)
  for (let i = 1; i <= a.length; i++) {
    ;[row, up] = [up, row]
    for (let j = 1; j <= b.length; j++) row[j] = a[i - 1] === b[j - 1] ? up[j - 1] + 1 : Math.max(up[j], row[j - 1])
  }
  return row[b.length]
}

export function check(quote: string, source: string): Verdict {
  const q = plain(quote).replace(/ +/g, ' ').trim().slice(0, 400)
  const s = plain(source)
  if (q.length < 12) return { state: 'short', score: 0, from: 0, to: 0 }
  const at = s.indexOf(q)
  if (at >= 0) return { state: 'exact', score: 1, from: at, to: at + q.length }
  let best = { score: 0, from: 0 }
  const scan = (from: number, to: number, by: number) => {
    for (let i = Math.max(0, from); i <= Math.min(to, Math.max(0, s.length - q.length)); i += by) {
      const window = s.slice(i, i + q.length)
      const score = (2 * shared(q, window)) / (q.length + window.length)
      if (score > best.score) best = { score, from: i }
    }
  }
  scan(0, s.length, 6)
  scan(best.from - 6, best.from + 6, 1)
  // Grow the match to whole words so the highlight reads cleanly.
  let from = best.from
  let to = Math.min(s.length, best.from + q.length)
  while (from > 0 && s[from - 1] !== ' ') from--
  while (to < s.length && !/[ .,;]/.test(s[to])) to++
  return { state: best.score >= THRESHOLD ? 'close' : 'none', score: best.score, from, to }
}
