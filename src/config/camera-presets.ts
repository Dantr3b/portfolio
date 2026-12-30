import { at, plan, podium, type XYZ, type Point, building as b, paddock } from './site-layout'
export interface View {
  eye: XYZ
  target: XYZ
  portrait?: { target: XYZ; minWidth: number }
}
export interface Zone extends View {
  anchor: XYZ
  interior: boolean
  offset: Point
}
function zone(anchor: XYZ, eye: XYZ, offset: Point, interior = true): Zone {
  return { anchor, eye, target: anchor, offset, interior }
}
const h = b.base + b.floor
const spot = plan([1058, 504])
export const zones = [
  zone(at(-b.width / 2, b.base + 1.6, b.bays[0]), at(-26, 6, -10), [-77, -96]),
  zone(at(-b.width / 2, b.base + 1.6, b.bays[1]), at(-22, 5, 12), [-68, -46]),
  zone(at(-b.width / 2, b.base + 1.6, b.counter), at(-18, 4.9, 24), [-66, 56]),
  zone(at(-4, h + 1.5, b.depth / 2), at(-15, 10, 26), [-14, -120]),
  zone(at(podium.x, 1.9, podium.z), at(podium.x - 3.1, 3.25, podium.z + 10.1), [78, -65], false),
  zone(at(4.5, h + 1.45, b.depth / 2), at(10, 9, 24), [52, -96]),
  zone(at(paddock.x, b.base + 1.55, paddock.z), at(38, 13, 33), [26, -63], false),
  zone([spot[0], 0.2, spot[1]], [70, 92, 166], [-48, -80], false),
]
zones[7].target = [83, 0, 44]
zones[4].target = at(podium.x - 0.95, 1.25, podium.z + 0.65)
zones[4].portrait = { target: at(podium.x, 1.25, podium.z + 0.65), minWidth: 7.6 }
zones[6].target = at(19.2, 3, 6.8)
zones[6].portrait = { target: at(20.8, 3, 7.2), minWidth: 16.8 }
export const overview: View = { eye: at(-59, 28, 57), target: at(6, 2.4, 13) }
export const aerial: View = { eye: [60, 268, 67], target: [60, 0, 37] }
export const limits = {
  min: 4,
  max: 350,
  polarMin: 0.02,
  polarMax: 1.49,

  bounds: [-106, 210, -28, 108],
}
export const introSeconds = 4.5
