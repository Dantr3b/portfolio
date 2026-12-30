import * as T from 'three'
import { paint, tile, random } from '../core/kit'

const mix = (a: number, b: number, q: number) => a + (b - a) * q
export function noise(size: number, seed: number) {
  const r = random(seed),
    field = Float32Array.from({ length: size * size }, () => r() - 0.5)
  const v = (x: number, y: number) => field[(x & (size - 1)) + (y & (size - 1)) * size]
  return (x: number, y: number) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      t = y - b,
      s = u * u * (3 - 2 * u)
    return mix(mix(v(a, b), v(a + 1, b), s), mix(v(a, b + 1), v(a + 1, b + 1), s), t * t * (3 - 2 * t))
  }
}

const maps = new Map<string, T.CanvasTexture>()
// Seamless multi-scale noise for gravel, soil and bitumen. No imagery from the survey.
export function aggregate(kind: 'soil' | 'road' | 'concrete') {
  const cached = maps.get(kind)
  if (cached) return cached.clone()
  const soil = kind === 'soil',
    road = kind === 'road'
  const r = random(2983),
    n = noise(8, 415)
  const size = soil ? 1024 : 512
  const tex = paint(size, size, (c) => {
    const data = c.createImageData(size, size)
    for (let i = 0; i < size * size; i++) {
      const x = ((i % size) * 8) / size,
        y = (Math.floor(i / size) * 8) / size
      const fine = r() - 0.5
      const broad = n(x, y) + 0.67 * n(x * 2, y * 2) + 0.45 * n(x * 4, y * 4)
      const grain = n(16 * x, 16 * y) + 0.55 * n(32 * x, 32 * y)
      const tint = soil ? Math.max(-1, Math.min(1, broad * 1.98 + grain * 0.42)) : 0
      const l = soil
        ? 130 + grain * 35 + fine * 71 + n(8 * x, 8 * y) * 24
        : road
          ? 105 + broad * 10 + grain * 7 + fine * 42
          : 178 + broad * 14 + grain * 14 + fine * 34
      data.data.set(
        soil
          ? [l + 9 + tint * 38, l + 1 + tint * 10, l - 36 + tint * 19, 255]
          : [l, l + (road ? 2 : -4), l + (road ? 3 : -11), 255],
        i * 4,
      )
    }
    c.putImageData(data, 0, 0)
  })
  maps.set(kind, tile(tex))
  return tex.clone()
}

export function courtTiles() {
  return new T.MeshStandardMaterial({
    map: tile(
      paint(512, 512, (c) => {
        const r = random()
        c.fillStyle = '#867e74'
        c.fillRect(0, 0, 512, 512)
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            const v = Math.floor(183 + r() * 17)
            c.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')'
            c.fillRect(i * 64 + 1, j * 64 + 1, 63, 63)
          }
        for (let i = 0; i < 100000; i++) {
          c.fillStyle = r() < 0.5 ? '#261a1211' : '#fff2'
          c.fillRect(r() * 512, r() * 512, 1.3, 1.3)
        }
      }),
      4,
      2,
    ),
    roughness: 0.72,
  })
}
