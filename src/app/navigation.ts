export type Destination = number | 'overview' | 'map'
export type Stage = 'loading' | 'intro' | 'moving' | 'idle' | 'failed'
export type Panel = 'menu' | 'projects' | 'cv' | 'contact' | 'settings' | 'guide'
export const indices = [0, 1, 2, 3, 4, 5, 6, 7]
export const numberLabel = (id: number) => String(id + 1).padStart(2, '0')
export function fromHash(): Destination {
  const hash = location.hash.slice(1)
  if (hash === 'map') return hash
  return indices.find((i) => hash === numberLabel(i)) ?? 'overview'
}
export function url(lang: string, d: Destination) {
  return (
    '/' +
    lang +
    (import.meta.env.DEV ? location.search : '') +
    (typeof d === 'number' ? '#' + numberLabel(d) : d === 'map' ? '#map' : '')
  )
}
