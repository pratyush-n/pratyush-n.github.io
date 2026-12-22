// Loading that survives a dropped connection: up to three tries before giving up.
export const retry = async <T>(job: () => Promise<T>, tries = 3): Promise<T> => {
  for (let left = tries; ; ) {
    try {
      return await job()
    } catch (e) {
      if (--left <= 0) throw e
      await new Promise((r) => setTimeout(r, (tries - left) * 900))
    }
  }
}
export const steady = (url: string) => retry(() => fetch(url))
export const picture = (src: string) =>
  retry(
    async () => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    },
    src.startsWith('blob:') ? 1 : 3, // a visitor's own file won't get better by asking again
  )
