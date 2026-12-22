// Krishi-Sathi's moisture model and irrigation rules, ported line for line from models.py and
// nudge_engine.py (github.com/pratyush-n/krishi-sathi) so they run in the browser on real pixels.
export type Site = {
  key: string; name: string; state: string; lon: number; lat: number; date: string; satellite: string; zone: string
  crop: string; irrigation: string; days: number; kc: number
  rain: number; et0: number; tmax: number; tmin: number; humidity: number; wind: number
}
export type Bands = Record<'b02' | 'b03' | 'b04' | 'b05' | 'b08' | 'b8a' | 'b11' | 'b12', Float32Array>
export type Lang = 'en' | 'hi' | 'pa' | 'kn' | 'te'

const ZONE: Record<string, number> = { 'Southern Plateau': -2, 'Semi-Arid Deccan': -4.5, 'Indo-Gangetic Plains': 3, 'Western Plateau': -1.5, 'Western Ghats Foothills': 1.5, 'Central Highlands': -0.5 }
const WATERED: Record<string, number> = { drip: 3, canal: 5, tubewell: 4.5, sprinkler: 4, rainfed: 0 }
const { min, max, log, exp, sqrt } = Math

/** Everything in the estimate that is the same for the whole tile: weather, crop stage and region. */
export function common(s: Site, rain7: number) {
  const [rain14, rain30] = [rain7 * 1.8, rain7 * 3.5]
  const mean = (s.tmax + s.tmin) / 2
  const es = 0.6108 * exp((17.27 * mean) / (mean + 237.3))
  const vpd = max(0, es - es * (s.humidity / 100))
  const rain = min(rain7 * 0.45, 16) + min(rain14 * 0.12, 6) + min(rain30 * 0.03, 3)
  const stage = s.days >= 40 && s.days <= 90 ? -2 : s.days > 120 ? 1.5 : 0
  return rain - s.et0 * 0.18 - vpd * 2.5 - max(mean - 25, 0) * 0.3 + max(s.humidity - 50, 0) * 0.08 - max(s.wind - 8, 0) * 0.15 - s.kc * 3.5 + (WATERED[s.irrigation] ?? 0) + stage + (ZONE[s.zone] ?? 0)
}

/** The part that changes from pixel to pixel. NDWI here is (B8A - B11) / (B8A + B11), as the model's notes define it. */
export function perPixel(b: Bands, i: number) {
  const [blue, green, red, edge, nir, nir2, sw1, sw2] = [b.b02[i], b.b03[i], b.b04[i], b.b05[i], b.b08[i], b.b8a[i], b.b11[i], b.b12[i]]
  const nd = (p: number, q: number) => (p + q === 0 ? 0 : (p - q) / (p + q))
  const ndvi = nd(nir, red)
  const evi = (2.5 * (nir - red)) / (nir + 6 * red - 7.5 * blue + 1)
  const savi = ((nir - red) / (nir + red + 0.5)) * 1.5
  const msavi = (2 * nir + 1 - sqrt(max(0, (2 * nir + 1) ** 2 - 8 * (nir - red)))) / 2
  const spectral = (25 + nd(nir2, sw1) * 40) * 0.6 + (22 + nd(nir, sw1) * 35) * 0.4
  const vigour = (ndvi * 0.3 + evi * 0.25 + savi * 0.2 + msavi * 0.15 + nd(nir, green) * 0.1) * 8
  const lai = min(max(-log((0.95 - min(max(ndvi, 0.05), 0.94)) / 0.9) / 0.5, 0), 5) * 0.8
  const cover = min(max(((ndvi - 0.05) / 0.85) ** 2, 0), 1) * 2.5
  const green2 = (nd(nir, edge) * 0.35 + (green ? nir / green - 1 : 0) * 0.1 + (edge ? nir / edge - 1 : 0) * 0.08) * -2
  return spectral + vigour + lai + cover + green2 - nd(sw1 + red, nir + blue) * 10 + nd(nir, sw2) * 3
}

export const clampMoisture = (v: number) => max(3, min(v, 58))

const LIMITS: Record<string, [trigger: number, target: number, critical: number, minutes: number]> = {
  drip: [22, 32, 15, 45], sprinkler: [24, 34, 16, 60], canal: [20, 33, 14, 75], tubewell: [22, 33, 15, 60], rainfed: [18, 28, 12, 0],
}
type Words = Partial<Record<Lang, string>> & { en: string }
const SAY = {
  irrigate: {
    en: 'Field {field}: Water stress detected — irrigate tonight ({duration} mins {method}). Reply YES to confirm.',
    hi: 'खेत {field}: पानी की कमी — आज रात सिंचाई करें ({duration} मिनट {method})। YES भेजें।',
    pa: 'ਖੇਤ {field}: ਪਾਣੀ ਦੀ ਘਾਟ — ਅੱਜ ਰਾਤ ਸਿੰਚਾਈ ਕਰੋ ({duration} ਮਿੰਟ {method})। YES ਭੇਜੋ।',
    kn: 'ಹೊಲ {field}: ನೀರಿನ ಕೊರತೆ — ಇಂದು ರಾತ್ರಿ ನೀರು ಹಾಕಿ ({duration} ನಿಮಿಷ {method})। YES ಕಳುಹಿಸಿ.',
    te: 'పొలం {field}: నీటి ఒత్తిడి — ఈ రాత్రి నీళ్ళు పెట్టండి ({duration} నిమిషాలు {method}). YES పంపండి.',
  },
  skip: {
    en: 'Field {field}: Soil moisture adequate — skip irrigation this week. Savings: ~{savings}L water.',
    hi: 'खेत {field}: मिट्टी में नमी पर्याप्त — इस हफ्ते सिंचाई न करें। बचत: ~{savings}L पानी।',
    pa: 'ਖੇਤ {field}: ਮਿੱਟੀ ਵਿੱਚ ਨਮੀ ਕਾਫ਼ੀ — ਇਸ ਹਫ਼ਤੇ ਸਿੰਚਾਈ ਨਾ ਕਰੋ। ਬੱਚਤ: ~{savings}L ਪਾਣੀ।',
  },
  conserve: {
    en: 'Field {field}: {stress} on rainfed plot (SMC {smc}%). Apply mulching/soil bunding to conserve moisture and monitor rainfall forecast.',
    hi: 'खेत {field}: वर्षा आधारित खेत में नमी की कमी (SMC {smc}%)। मल्चिंग/मेड़बंदी से नमी बचाएं और बारिश के पूर्वानुमान पर नज़र रखें।',
  },
  monitor: { en: 'Field {field}: Soil moisture OK ({smc}%). Next check in 2 days.' },
} satisfies Record<string, Words>

/** One hectare, no rain in the forecast. Returns the message in every language the project has it in. */
export function advise(s: Site, moisture: number, field: string): { kind: keyof typeof SAY; words: Words } {
  const [trigger, target, critical, minutes] = LIMITS[s.irrigation] ?? LIMITS.drip
  const urgent = moisture <= critical
  const kind = moisture >= target ? 'skip' : urgent || moisture <= trigger * (0.85 + s.kc * 0.3) ? (minutes ? 'irrigate' : 'conserve') : 'monitor'
  const fill: Record<string, string> = {
    field, method: s.irrigation, smc: moisture.toFixed(1), savings: String((minutes || 0) * 8),
    duration: String(Math.round(minutes * (urgent ? 1.2 : 1))), stress: urgent ? 'Critical moisture stress' : 'Low soil moisture',
  }
  const words = Object.fromEntries(Object.entries(SAY[kind]).map(([l, t]) => [l, t.replace(/\{(\w+)\}/g, (_, k: string) => fill[k])])) as Words
  return { kind, words }
}
