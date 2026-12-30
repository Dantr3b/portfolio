export type Point = [number, number]
export type XYZ = [number, number, number]

// Plan in the reference image. All other lengths in metres, Y up, Z towards the foreground.
export const site = { origin: [884, 380] as Point, scale: 0.21, yaw: 0.49 }
export function plan([u, v]: Point): Point {
  return [(u - site.origin[0]) * site.scale, (v - site.origin[1]) * site.scale]
}
export const building = {
  width: 16.8,
  depth: 15.5,
  base: 1.04,
  floor: 3.38,
  upper: 3.12,
  deckEnd: 16.2,
  deckLeft: -9.75,
  deckRight: 8.4,
  liftWidth: 2.32,
  stepsStart: 20.6,
  stepCount: 6,
  tread: 0.48,
  bays: [-4.1, 3.8],
  counter: 12.9,
}
export function local(x: number, z: number): Point {
  const c = Math.cos(site.yaw),
    s = Math.sin(site.yaw)
  return [x * c + z * s, z * c - x * s]
}
export function at(x: number, y: number, z: number): XYZ {
  const [a, b] = local(x, z)
  return [a, y, b]
}
export const trackFenceZ = 29.55
export const podium = { x: 4.7, z: trackFenceZ + 0.24, yaw: 0, width: 5.35, height: 3.35 }
export const paddock = { x: 26, z: 16.6, row: 14, pitch: 2.3 }
export const accessTrees: Point[] = [
  [512, 694],
  [584, 644],
  [650, 603],
  [717, 570],
  [790, 536],
  [636, 286],
  [572, 222],
  [1132, 213],
  [1104, 311],
  [622, 874],
  [749, 873],
  [432, 286],
  [474, 420],
  [488, 684],
  [352, 233],
  [394, 244],
  [527, 279],
  [545, 246],
  [608, 853],
  [516, 745],
  [1146, 280],
]
export const paths: Point[][] = [
  [
    [-100, 383],
    [160, 329],
    [338, 236],
    [535, 101],
    [795, 76],
    [931, 47],
    [1010, -26],
    [1224, -160],
  ],
  [
    [327, 1050],
    [489, 865],
    [486, 663],
    [468, 502],
    [516, 415],
    [640, 302],
    [706, 278],
    [904, 253],
    [1000, 246],
    [1032, 286],
    [1147, 231],
  ],
  [
    [505, 828],
    [553, 907],
    [748, 931],
    [1259, 944],
    [1690, 975],
    [1911, 1060],
    [2135, 1110],
  ],
  [
    [524, 407],
    [574, 393],
    [628, 406],
    [694, 408.5],
    [725, 410],
    [749, 411],
    [771, 405],
    [790, 394],
    [822, 380],
  ],
  [
    [868, 280],
    [855, 180],
    [795, 124],
    [613, 159],
    [491, 255],
  ],
  [
    [944, 0],
    [1030, 46],
    [1152, 158],
    [1240, 210],
    [1454, 243],
    [1630, 289],
    [1830, 328],
    [2070, 455],
  ],
]
// Ground area of the small loop between the service road and the car park.
export const miniBorder: Point[] = [
  [760, 402.8],
  [742, 402.1],
  [711, 400],
  [645, 395],
  [611, 388],
  [600, 375],
  [604, 357],
  [632, 325],
  [689, 308],
  [714, 306],
  [775, 360],
  [780, 387],
]
export const surfaces: { color: string; points: Point[] }[] = [
  {
    color: '#b8a382',
    points: [
      [118, 543],
      [404, 416],
      [448, 472],
      [476, 686],
      [395, 774],
      [170, 788],
    ],
  },
  {
    color: '#bda98a',
    points: [
      [567, 247],
      [683, 143],
      [858, 149],
      [900, 235],
      [712, 262],
      [649, 294],
    ],
  },
  {
    color: '#8a8580',
    points: [
      [720, 286],
      [802, 276],
      [993, 241],
      [1073, 351],
      [980, 402],
      [817, 440],
      [751, 377],
    ],
  },
  {
    color: '#837f7a',
    points: [
      [757, 410],
      [982, 300],
      [1131, 237],
      [1186, 294],
      [1024, 396],
      [1050, 480],
      [933, 518],
      [874, 463],
      [802, 444],
    ],
  },
  {
    color: '#8c8984',
    points: [
      [780, 433],
      [822, 409],
      [931, 494],
      [985, 480],
      [1037, 468],
      [1008, 566],
      [950, 555],
      [907, 524],
    ],
  },
  {
    color: '#c0b194',
    points: [
      [626, 594],
      [807, 501],
      [814, 556],
      [654, 630],
    ],
  },
  {
    color: '#bba789',
    points: [
      [250, 366],
      [456, 290],
      [618, 325],
      [465, 425],
      [383, 440],
    ],
  },
  { color: '#a78669', points: miniBorder },
  // Service corridor between the junior track and the kart park.
  {
    color: '#8c8984',
    points: [
      [778, 432],
      [830, 440],
      [822, 460],
      [811, 478],
      [807, 496],
      [811, 513],
      [797, 512],
      [789, 490],
      [783, 468],
    ],
  },
]
