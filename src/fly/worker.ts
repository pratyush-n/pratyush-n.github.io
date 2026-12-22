import { Brain, type FlyMeta } from './sim'

export type ToBrain = { buf: ArrayBuffer; meta: FlyMeta } | { see: number[]; fresh: boolean }
export type FromBrain = { flap: boolean; spikes: Uint8Array }

let brain: Brain | undefined
addEventListener('message', ({ data }: MessageEvent<ToBrain>) => {
  if ('buf' in data) {
    brain = new Brain(data.buf, data.meta)
    return
  }
  if (!brain) return
  if (data.fresh) brain.reset()
  const flap = brain.act(data.see) > 0.5
  postMessage({ flap, spikes: brain.spikes } satisfies FromBrain)
})
