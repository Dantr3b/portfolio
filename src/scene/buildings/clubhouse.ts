import * as T from 'three'
import { building as b, site } from '../../config/site-layout'
import { Kit, paint, textMat, random, tile as repeat } from '../core/kit'
import { courtTiles, aggregate } from '../environment/materials'

const anthracite = '#35383b',
  rib = '#494c4e',
  black = '#1f2426',
  steel = '#8e979d',
  pale = '#ccc6bd'
const half = b.width / 2,
  depth = b.depth / 2,
  slab = b.base,
  deck = slab + b.floor,
  top = deck + b.upper

function windowMaterial(balcony = false) {
  const r = random(673)
  const map = paint(512, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, balcony ? '#dcecef' : '#6d8591')
    grad.addColorStop(0.46, balcony ? '#b4d2d7' : '#9ca8a3')
    grad.addColorStop(0.52, '#45585b')
    grad.addColorStop(0.96, '#27343b')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 350; i++) {
      const x = r() * 512
      c.fillStyle = r() < 0.5 ? '#283b3b99' : '#34443d77'
      c.beginPath()
      c.arc(x, 153 + Math.sin(x * 0.024) * 16 - r() * 38, 6 + r() * 19, 0, 7)
      c.fill()
    }
    const glint = c.createLinearGradient(0, 0, 420, 120)
    glint.addColorStop(0, '#faf1dd66')
    glint.addColorStop(0.3, '#ecffff00')
    glint.addColorStop(0.83, '#d7e9f627')
    glint.addColorStop(1, '#e5e8e099')
    c.fillStyle = glint
    c.fillRect(0, 0, 512, 256)
  })
  return new T.MeshPhongMaterial({
    map,
    specular: '#fff8e6',
    shininess: 56,
    transparent: balcony,
    opacity: balcony ? 0.32 : 1,
    depthWrite: !balcony,
    side: T.DoubleSide,
    emissive: balcony ? '#2d4346' : '#263635',
  })
}
function windowFrame(
  k: Kit,
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  n: number,
  glass: T.Material,
  side = false,
) {
  const a = side ? -Math.PI / 2 : 0
  function bar(
    p: string | T.Material,
    u: number,
    v: number,
    w: number,
    height: number,
    offset: number,
    d: number,
  ) {
    k.box(p, x + (side ? -offset : u), y + v, z + (side ? u : offset), w, height, d, a)
  }
  bar(black, 0, 0, width + 0.21, h + 0.21, 0.085, 0.2)
  bar(glass, 0, 0, width, h, 0.197, 0.025)
  for (const sign of [-1, 1]) bar(anthracite, 0, h * 0.5 * sign, width + 0.15, 0.078, 0.23, 0.09)
  for (let i = 0; i <= n; i++) bar('#24292b', width * (i / n - 0.5), 0, 0.06, h + 0.04, 0.23, 0.1)
  bar(steel, 0, -h / 2 - 0.06, width + 0.3, 0.044, 0.21, 0.27)
}
function door(
  k: Kit,
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  side = false,
  style: 'single' | 'double' | 'garage' = 'single',
) {
  const garage = style === 'garage'
  function bar(p: string, u: number, v: number, w: number, height: number, d: number) {
    k.box(p, x + (side ? -d : u), y + v, z + (side ? u : d), w, height, 0.07, side ? -Math.PI / 2 : 0)
  }
  bar(black, 0, h / 2, width + 0.18, h + 0.1, 0.08)
  if (style === 'double') {
    for (const s of [-1, 1]) {
      bar('#43494d', (s * width) / 4, h / 2, width / 2 - 0.05, h - 0.08, 0.127)
      bar('#383e42', (s * width) / 4, 0.2, width / 2 - 0.16, 0.26, 0.137)
      bar(steel, s * 0.13, h * 0.4, 0.034, 0.42, 0.19)
      for (const v of [0.14, 0.5, 0.86]) bar(steel, s * (width / 2 - 0.05), h * v, 0.05, 0.13, 0.14)
    }
    return
  }
  bar(garage ? '#252a2d' : '#43494d', 0, h * 0.5, width - 0.06, h - 0.06, 0.127)
  if (garage) {
    for (let i = 0.1; i < h; i += 0.19) bar('#34383a', 0, i, width - 0.05, 0.024, 0.17)
    bar('#181a1b', 0, 0.05, width, 0.085, 0.2)
  } else {
    bar(steel, width * 0.34, h * 0.44, 0.03, 0.35, 0.19)
    bar('#202529', 0, h * 0.73, width * 0.35, 0.21, 0.17)
    bar('#f4ba60', 0, h * 0.73, width * 0.22, 0.035, 0.21)
  }
}

// The opposite end of the service bays faces the paddock. Distances along
// this façade are measured left to right when viewed from the trucks.
const serviceBays = [
  { u: -3.49, width: 1.97, height: 2.74, label: 'ATELIER', style: 'double' },
  { u: 3.86, width: 2.45, height: 2.75, label: 'HANGAR', style: 'garage' },
] as const
const recess = 0.78
function serviceFacade(root: T.Group, glass: T.Material) {
  const k = new Kit(root, 'Façade paddock', half, slab, 0, Math.PI / 2)
  const led = new T.MeshBasicMaterial({ color: '#fff1cd' })
  function wall(left: number, right: number, bottom: number) {
    const center = (left + right) / 2,
      h = b.floor - bottom
    k.box(anthracite, center, bottom + h / 2, -recess / 2, right - left, h, recess)
    for (let i = left + 0.072; i < right; i += 0.154) k.box(rib, i, bottom + h / 2, 0, 0.046, h, 0.066)
    if (!bottom) k.box(black, center, 0.099, 0, right - left, 0.198, 0.09)
  }
  let edge = -depth
  for (const { u, width: w, height: h, label, style } of serviceBays) {
    const left = u - w / 2,
      right = u + w / 2
    wall(edge, left, 0)
    wall(left, right, h)
    edge = right
    k.box('#494949', u, 0.023, -recess / 2, w, 0.05, recess + 0.09)
    for (const x of [left, right]) {
      k.box('#252b2e', x, h / 2, -0.33, 0.102, h, 0.79)
      k.box(steel, x, h / 2, 0.081, 0.017, h, 0.023)
    }
    k.box(black, u, h, 0.02, w + 0.21, 0.13, 0.27)
    k.box(steel, u, h + 0.075, 0.027, w + 0.27, 0.031, 0.312)
    k.add(
      'panel',
      textMat(label, '#242a2d', '#ffe5ba', 512, 112),
      [u, h + 0.237, 0.065],
      [1.04, 0.218, 1],
    )
    // Closed, set just behind the jambs.
    door(k, u, 0, -0.2, w, h, false, style)
    k.box('#e29444', left - 0.158, h + 0.18, 0.095, 0.07, 0.155, 0.095)
  }
  wall(edge, depth, 0)
  windowFrame(k, -3.39, b.floor + 1.42, 0, 2.1, 1.66, 2, glass)
  k.box(black, depth - 0.23, 3.33, 0.1, 0.13, 0.24, 0.14)
  k.box(led, depth - 0.23, 3.32, 0.224, 0.28, 0.093, 0.13)
  k.finish()

  const shop = new Kit(root, 'Magasin sous le palier', half - 1, slab, 9.12, Math.PI / 2)
  door(shop, 0, 0, 0, 1.66, 2.37)
  shop.box(glass, 0, 1.32, 0.21, 1.43, 1.83, 0.038)
  shop.box(black, 0, 1.32, 0.243, 0.07, 1.89, 0.044)
  shop.box(steel, 0.52, 1.14, 0.284, 0.037, 0.42, 0.072)
  shop.box(led, 0, 2.38, 0.118, 1.34, 0.038, 0.12)
  shop.add('panel', textMat('MAGASIN', '#272b30', '#f6e3ba'), [0, 2.025, 0.275], [1.4, 0.225, 1])
  shop.finish()
}

// The same round sign hangs above the hangar on both the paddock and service façades.
function roundSigns(root: T.Group) {
  // Painted round sign, made locally without embedding a reference photo.
  const badge = paint(512, 512, (c) => {
    c.fillStyle = '#242729'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++)
        if ((i + j) % 2 === 0) {
          c.fillStyle = '#c6c7bc'
          c.fillRect(i * 32, j * 32, 32, 32)
        }
    c.fillStyle = '#313437'
    c.beginPath()
    c.arc(256, 256, 186, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#c66932'
    c.fillRect(0, 165, 512, 179)
    c.fillStyle = '#fff7e2'
    c.textAlign = 'center'
    c.font = 'italic bold 80px Arial'
    c.fillText('FUN-KART', 256, 256, 442)
    c.fillRect(50, 273, 412, 4)
    c.font = 'bold 40px Arial'
    c.fillText('R A C I N G', 256, 325)
  })
  const face = new T.CircleGeometry(0.907, 64),
    material = new T.MeshStandardMaterial({ map: badge })
  for (const [name, x, z, yaw] of [
    ['Enseigne paddock', half, -3.8, Math.PI / 2],
    ['Enseigne stands', -half, b.bays[0], -Math.PI / 2],
  ] as const) {
    const k = new Kit(root, name, x, slab + 4.59, z, yaw)
    k.drum(steel, 0, 0, 0.096, 1.9, 0.129, [Math.PI / 2, 0, 0])
    const disk = new T.Mesh(face, material)
    disk.position.z = 0.166
    k.group.add(disk)
    k.finish()
  }
}

function stairs(k: Kit) {
  const start = depth + 1,
    total = b.deckEnd - start + 2.3,
    width = b.liftWidth,
    stairX = half + width / 2
  for (let i = 0; i < 19; i++) {
    const y = deck - ((i + 1) * b.floor) / 19,
      z = start + ((i + 0.5) * total) / 19
    k.box('#626669', stairX, y, z, width, 0.086, total / 19)
    k.box('#2c3033', stairX, y - 0.03, z + 0.054, width - 0.01, 0.14, 0.06)
  }
  k.box('#aaa9a7', stairX, deck - 0.211, start - 0.48, width, 0.425, 1.04)
  k.box(black, stairX + width / 2 - 0.03, deck + 0.51, start - 0.48, 0.05, 1.06, 1.02)
  k.box(steel, stairX + width / 2 - 0.03, deck + 1.057, start - 0.48, 0.06, 0.045, 1.02)
  for (const x of [stairX - width / 2 + 0.03, stairX + width / 2 - 0.03]) {
    for (const dy of [-0.22, 0.47, 0.95]) {
      k.beam(black, [x, deck + dy, start], [x, slab + dy, start + total], dy < 0 ? 0.16 : 0.054, true)
    }
    for (let i = 0; i <= 6; i++) {
      const y = deck - (b.floor * i) / 6
      k.box(black, x, y + 0.4, start + (total * i) / 6, 0.055, 1.17, 0.055)
    }
  }
}

export function clubhouse(scene: T.Scene) {
  const root = new Kit(scene, 'Bâtiment principal', 0, 0, 0, site.yaw).group
  const body = new Kit(root, 'Enveloppe RDC')
  const upper = new Kit(root, 'Bardage étage')
  const openings = new Kit(root, 'Menuiseries RDC')
  const windows = new Kit(root, 'Menuiseries étage')
  const roof = new Kit(root, 'Toit')
  const terrace = new Kit(root, 'Terrasse')
  const rail = new Kit(root, 'Garde-corps')
  const apron = new Kit(root, 'Parvis')
  const stairsKit = new Kit(root, 'Escalier')
  const macadam = new T.MeshStandardMaterial({ map: repeat(aggregate('road'), 2.15, 2.15) })
  const glass = windowMaterial(),
    balustrade = windowMaterial(true),
    tile = courtTiles()

  // Slightly recessed core with full-height external vertical seams.
  function shell(
    k: Kit,
    x1: number,
    x2: number,
    y: number,
    h: number,
    z1: number,
    z2: number,
    inset = 0,
  ) {
    const w = x2 - x1,
      d = z2 - z1
    k.box(anthracite, (x1 + x2 - inset) / 2, y + h / 2, (z1 + z2) / 2, w - inset, h, d)
    for (const side of [-1, 1]) {
      const z = side === 1 ? z2 : z1,
        x = side === 1 ? x2 : x1
      for (let u = x1; u < x2; u += 0.154) k.box(rib, u, y + h / 2, z, 0.046, h, 0.067)
      if (!inset || side < 0)
        for (let u = z1; u < z2; u += 0.154) k.box(rib, x, y + h / 2, u, 0.066, h, 0.046)
      k.box('#25292b', x, y + h / 2, z, 0.11, h, 0.12)
      k.box(black, (x1 + x2) / 2, y + 0.08, z, w, 0.16, 0.12)
    }
  }
  shell(body, -half, half, slab, b.floor, -depth, depth, recess)
  serviceFacade(root, glass)
  roundSigns(root)
  const lift = new Kit(root, 'Ascenseur')
  shell(lift, half, half + b.liftWidth, slab, top - slab, depth - 2.7, depth)
  lift.box(steel, half + 1.16, top + 0.063, depth - 1.35, 2.46, 0.132, 2.85)
  lift.box('#45494b', half + 1.16, top + 0.15, depth - 1.35, 2.33, 0.045, 2.72)
  for (const y of [slab, deck]) {
    const center = half + 1.13
    lift.box(black, center, y + 1.14, depth + 0.07, 1.57, 2.28, 0.115)
    for (const s of [-1, 1])
      lift.box('#767f83', center + s * 0.339, y + 1.08, depth + 0.14, 0.657, 2.16, 0.045)
    lift.box(black, center + 0.928, y + 1.21, depth + 0.063, 0.135, 0.316, 0.11)
    lift.box('#f5b760', center + 0.928, y + 1.21, depth + 0.132, 0.069, 0.069, 0.036)
    lift.add(
      'panel',
      textMat('ASCENSEUR', black, '#ece8de'),
      [center, y + 2.45, depth + 0.103],
      [1.17, 0.186, 1],
    )
  }
  lift.finish()
  shell(body, -half + 0.25, half - 1, slab, b.floor, depth, 14.4)
  shell(upper, -half, half, deck, b.upper, -depth, depth)
  for (const [i, z] of b.bays.entries()) {
    door(openings, -half, slab, z, i ? 3.5 : 3.25, i ? 2.91 : 2.9, true, i ? 'double' : 'garage')
    openings.add(
      'panel',
      textMat(i ? 'ATELIER' : 'HANGAR', '#eda13b', '#141618'),
      [-half - 0.19, slab + 3.03, z],
      [1.68, 0.29, 1],
      [0, -Math.PI / 2, 0],
    )
    openings.box(black, -half - 0.13, slab + 3.23, z, 0.46, 0.085, 2.1)
    for (const sign of [-1, 1])
      openings.box('#d89821', -half - 0.26, slab + 0.34, z + sign * 1.86, 0.13, 0.69, 0.14)
  }
  door(openings, -half + 0.25, slab, 9.21, 1.21, 2.32, true)
  windowFrame(openings, -half + 0.25, slab + 1.6, b.counter, 2.52, 1.26, 2, glass, true)
  windowFrame(openings, -6, slab + 1.58, 14.4, 3.8, 1.27, 3, glass)
  windowFrame(openings, -1.35, slab + 1.63, 14.4, 2.83, 1.23, 2, glass)
  openings.box(steel, -8.29, slab + 0.86, b.counter, 0.62, 0.08, 2.74)
  openings.box(steel, -6, slab + 0.85, 14.61, 4.14, 0.08, 0.54)
  for (const x of [1.73, 3.31]) door(openings, x, slab, 14.4, 1.13, 2.37)
  openings.add(
    'panel',
    textMat('ACCUEIL', '#f2a438', '#151918'),
    [-8.5, slab + 2.64, b.counter],
    [1.74, 0.34, 1],
    [0, -Math.PI / 2, 0],
  )
  windowFrame(windows, -half, deck + 1.49, 3.27, 5.91, 1.24, 3, glass, true)
  windowFrame(windows, -4.01, deck + 1.46, depth, 5.86, 1.19, 5, glass)
  for (const x of [-7.4, 0.15, 4.13, 7.36]) door(windows, x, deck, depth, 1.04, 2.34)
  windows.add(
    'panel',
    textMat('BRIEFING', '#eba136', '#191817'),
    [4.13, deck + 2.48, depth + 0.2],
    [1.95, 0.28, 1],
  )
  roof.box('#5a5d5f', 0, top + 0.08, 0, b.width + 0.18, 0.18, b.depth + 0.18)
  for (let i = 0; i < 42; i++)
    roof.box('#65676b', -half + 0.2 + i * 0.4, top + 0.18, 0, 0.026, 0.057, b.depth)
  for (const v of [-1, 1]) {
    roof.box(steel, v * half, top + 0.155, 0, 0.15, 0.25, b.depth + 0.2)
    roof.box(steel, 0, top + 0.155, v * depth, b.width + 0.22, 0.25, 0.13)
  }
  for (const [x, z, w] of [
    [-5, -3, 1.06],
    [4, 2, 1.21],
    [1, -5.7, 3.16],
  ]) {
    roof.box('#aaa9a1', x, top + 0.26, z, w, 0.26, 0.88)
    roof.box('#dfe1dd', x, top + 0.41, z, w + 0.055, 0.069, 0.94)
    roof.box('#83898c', x, top + 0.47, z, w - 0.132, 0.06, 0.73)
  }
  roof.box('#34393c', 0, top - 0.08, depth + 0.57, b.width + 0.64, 0.29, 1.26)
  roof.box('#848a8f', 0, top + 0.092, depth + 0.55, b.width + 0.64, 0.065, 1.33)
  roof.box('#b2b4b1', 0, top + 0.04, depth + 1.21, b.width + 0.69, 0.059, 0.042)
  for (let j = 0; j < 4; j++)
    roof.box('#ffdaa1', -6 + j * 4, top - 0.24, depth + 0.56, 1.91, 0.042, 0.062)
  const l = b.deckLeft,
    r = b.deckRight,
    f = b.deckEnd
  terrace.box('#aba9a7', (l + r) / 2, deck - 0.226, (depth + f) / 2, r - l, 0.43, f - depth + 0.05)
  terrace.box(tile, (l + r) / 2, deck - 0.017, (depth + f) / 2, r - l, 0.045, f - depth)
  terrace.box(black, (l + r) / 2, deck - 0.076, f, r - l, 0.126, 0.12)
  for (const x of [l, r]) terrace.box(black, x, deck - 0.07, (depth + f) / 2, 0.12, 0.14, f - depth)
  for (const x of [-7.67, 6.99])
    terrace.box(anthracite, x, slab + b.floor / 2, 14.39, 0.27, b.floor, 0.27)
  for (let i = 0; i < 14; i++) {
    const w = (r - l) / 14,
      x = l + (i + 0.5) * w
    rail.add('panel', balustrade, [x, deck + 0.524, f - 0.055], [w - 0.018, 1.05, 1])
    rail.box('#6e888b', x - w / 2, deck + 0.52, f - 0.055, 0.015, 1.055, 0.019)
  }
  rail.box('#445c60', (l + r) / 2, deck + 1.057, f - 0.055, r - l, 0.027, 0.039)
  for (const x of [l + 0.06, r - 0.06]) {
    const from = x < 0 ? depth : depth + 1.03,
      d = (f - from) / 6
    rail.box('#455a5d', x, deck + 1.06, (f + from) / 2, 0.03, 0.027, d * 6)
    for (let j = 0; j < 6; j++) {
      rail.add(
        'panel',
        balustrade,
        [x, deck + 0.524, from + d * (j + 0.5)],
        [d - 0.015, 1.05, 1],
        [0, Math.PI / 2, 0],
      )
      rail.box('#597176', x, deck + 0.52, from + d * j, 0.018, 1.05, 0.018)
    }
  }
  for (const x of [0.96, 3.02, 6.4]) {
    terrace.drum('#252425', x, deck + 0.41, depth + 0.62, 0.45, 0.82)
    terrace.drum('#6b6d6d', x, deck + 0.81, depth + 0.62, 0.46, 0.032)
  }
  stairs(stairsKit)
  apron.box(macadam, 2, slab - 0.061, 1.3, 26, 0.128, 27.4)
  apron.box(macadam, 0.05, slab - 0.061, 17.8, 22.1, 0.128, 5.6)
  for (const x of [-10.5, 12.95]) {
    for (let i = 0; i < 5; i++)
      apron.box('#c3bfb1', x, slab + 0.018, -10.8 + i * 2.38, 0.074, 0.025, 1.31)
  }
  apron.box(tile, 1, slab + 0.005, 17.6, 20, 0.034, 6)
  for (let i = 0; i < b.stepCount; i++) {
    const h = slab * (1 - i / b.stepCount)
    const z = b.stepsStart + i * b.tread
    apron.box(pale, 1, h / 2, z + b.tread / 2, 20, h, b.tread + 0.005)
    apron.box('#ebe1cf', 1, h + 0.008, z + b.tread - 0.029, 20, 0.025, 0.064)
    apron.box('#6e6c6b', 1, h - 0.054, z + b.tread + 0.008, 20, 0.029, 0.012)
  }
  for (const s of [-1, 1]) {
    const x = 1 + s * 10.08
    apron.box(pale, x, slab * 0.5, 22, 0.21, slab, 3)
    for (const y of [slab + 0.54, slab + 1]) apron.box(black, x, y, 21.12, 0.048, 0.045, 4.8)
    for (let i = 0; i < 5; i++) apron.box(black, x, slab + 0.51, 18.75 + i * 1.18, 0.05, 1.02, 0.054)
  }
  for (const k of [body, upper, openings, windows, roof, terrace, rail, stairsKit, apron]) k.finish()
}
