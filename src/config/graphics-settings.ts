export const settings = {
  low: { dpr: 1, shadow: 1024, trees: 1050, detail: 0.5 },
  medium: { dpr: 1.4, shadow: 2048, trees: 2100, detail: 0.75 },
  high: { dpr: 1.85, shadow: 4096, trees: 3400, detail: 1 },
}
export type Quality = 'auto' | keyof typeof settings
export type Graphics = typeof settings.high
export function resolveQuality(q: Quality) {
  if (q !== 'auto') return settings[q]
  if (matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4) return settings.low
  return navigator.hardwareConcurrency >= 8 ? settings.high : settings.medium
}
