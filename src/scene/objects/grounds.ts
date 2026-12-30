import * as T from 'three'
import { Kit, paint, shadowMat, textMat, tile, random } from '../core/kit'
import {
  paddock as p,
  site,
  building,
  plan,
  miniBorder,
  trackFenceZ,
  type Point,
} from '../../config/site-layout'
import { olive, oliveLeaves } from '../environment/landscape'
import { aggregate } from '../environment/materials'
import { kart, van } from './vehicles'
const steel = '#343938',
  light = '#e8e4d7'
function fence(
  k: Kit,
  mesh: T.Material,
  x: number,
  z: number,
  width: number,
  yaw: number,
  y = 0,
  h = 1.46,
) {
  const n = Math.ceil(width / 2.39)
  k.place(x, y, z, yaw)
  for (let i = 0; i <= n; i++) k.box(steel, width * (i / n - 0.5), h * 0.5, 0, 0.062, h + 0.09, 0.062)
  for (let i = 0; i < 3; i++) k.box(steel, 0, 0.12 + i * (h - 0.14) * 0.5, 0, width, 0.034, 0.034)
  k.add('panel', mesh, [0, h / 2, 0], [width, h, 1])
  k.place()
}
function flag(k: Kit, x: number, z: number, h: number, m: T.Material) {
  k.beam('#babcb9', [x, 0.04, z], [x, h, z], 0.059)
  k.drum(steel, x, 0.15, z, 0.571, 0.213)
  const g = new T.PlaneGeometry(1.46, 0.92, 18, 4),
    pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.73
    pos.setXYZ(i, u, pos.getY(i) - u * 0.115, 0.159 * u * Math.sin(6 * u + pos.getY(i)))
  }
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, m)
  mesh.position.set(x, h - 0.56, z)
  mesh.rotation.y = -0.23
  mesh.castShadow = true
  k.group.add(mesh)
}
export function grounds(scene: T.Scene) {
  const k = new Kit(scene, 'Paddock et stands', 0, building.base, 0, site.yaw)
  const lower = new Kit(scene, 'Pied des gradins', 0, 0, 0, site.yaw)
  const r = random(721),
    shade = shadowMat(),
    leaves = oliveLeaves()
  const net = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    map: tile(
      paint(256, 64, (c) => {
        c.fillStyle = '#202e26bb'
        for (let i = 0; i < 256; i += 7) c.fillRect(i, 0, 1, 64)
        for (let i = 0; i < 64; i += 17) c.fillRect(0, i, 256, 1)
      }),
      2,
      1,
    ),
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  })
  const karts = new Kit(k.group, 'Karts stationnés')
  const colors = ['#d9ef28', '#00a4c6', '#ed6c20', '#de2939']
  const pavement = new T.MeshStandardMaterial({ map: tile(aggregate('road'), 5, 2), roughness: 0.89 })
  const gravel = new T.MeshStandardMaterial({ map: tile(aggregate('concrete'), 4, 1.6) })
  k.box(pavement, 32.75, -0.068, 5.5, 35.5, 0.154, 19)
  lower.box(gravel, 1.3, -0.043, 27.86, 20.9, 0.142, 8.86)
  const first = p.x - 4
  for (let i = 0; i <= p.spaces; i++) {
    const x = first + i * p.pitch
    k.box(light, x, 0.03, p.z, 0.062, 0.015, 5.94)
    if (i === p.spaces) break
    k.box(light, x + 1.265, 0.03, p.z - 2.95, 2.56, 0.015, 0.055)
    if ([0, 2, 3, 7, 9].includes(i))
      van(
        k,
        shade,
        i === 2 ? '#41474c' : i === 7 ? '#aaa8a1' : '#ebeae6',
        x + 1.28,
        p.z - 0.37,
        0.018,
        i === 3 || i === 9,
      )
  }
  for (const i of [0, 1, 3, 4]) k.box('#d2cdc4', 14.84, 0.31, 0.81 + i * 2.88, 0.33, 0.62, 2.78)
  // Low walls enclose the service area behind the hall.
  k.box(light, 1.42, 0.36, -12.23, 12.22, 0.72, 0.24)
  k.box(light, 7.5, 0.36, -10.06, 0.24, 0.72, 4.56)
  k.box(light, -4.58, 0.36, -10.96, 0.24, 0.72, 2.67)
  van(k, shade, '#d7dadc', -12.5, -11.8, Math.PI * 0.56)
  van(k, shade, '#404650', -11.6, -22, -0.06)
  van(k, shade, '#ede9de', -8.49, -22.12, 0.1)
  for (const x of [-3.61, -2.14, -0.67]) {
    k.box('#38514a', x, 0.52, -11.57, 1.27, 1, 0.88)
    k.box('#303735', x, 1.06, -11.57, 1.32, 0.097, 0.94)
  }
  for (const i of [1, 2, 3]) {
    kart(karts, shade, colors[i], 23 + i * 2.15, 4.93, Math.PI * 0.79)
    for (let j = 0; j < 4; j++)
      k.add('tube', '#232328', [24 + i * 2.15, 0.15 + j * 0.195, 4.79], [0.63, 0.67, 0.63])
  }
  for (const x of [-5.58, -1.83]) {
    lower.box('#9b886e', x, 0.26, 28.03, 2.09, 0.51, 1.55)
    lower.box('#68563c', x, 0.536, 28.03, 1.82, 0.03, 1.27)
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        lower.box(
          i % 2 ? '#c5b497' : '#b9a485',
          x - 0.858 + 0.345 * i,
          0.298,
          28.03 + s * 0.712,
          0.34,
          0.54,
          0.173,
        )
    for (const s of [-1, 1]) lower.box('#d2c19f', x + s * 0.969, 0.298, 28.03, 0.141, 0.54, 1.55)
    olive(lower, x, 28.03, 0.554, leaves)
    lower.add('panel', shade, [x, 0.047, 28.03], [3.54, 2.78, 1], [-Math.PI / 2, 0, 0])
  }
  fence(lower, net, 1.55, trackFenceZ, 19.4, 0)
  fence(lower, net, 11.25, 26.55, 6, Math.PI / 2)
  fence(k, net, -13.52, 15.2, 15, -1.23)
  fence(lower, net, -8.55, 26.55, 6.05, -1.44)
  fence(k, net, 32, 14, 36, 0)
  fence(k, net, 1.42, -12.23, 12.22, 0, 0.72, 0.83)
  const flagMat = new T.MeshStandardMaterial({
    map: paint(256, 128, (c) => {
      c.fillStyle = '#202326'
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#ec7625'
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) c.fillRect(i * 32, j * 32, 32, 32)
    }),
  })
  flagMat.side = T.DoubleSide
  for (let i = 0; i < 3; i++) flag(k, first + (1.5 + i) * p.pitch, p.z + 4.51, 5.24 + i * 0.15, flagMat)
  // Covered walkway by pit entry.
  k.place(-13.55, 0.05, 14.61, -1.26)
  for (const s of [-1, 1]) {
    k.box('#323435', 0, 2.56, s * 0.6, 11.86, 0.091, 1.32, [s * 0.34, 0, 0])
    for (let i = 0; i < 6; i++) {
      const x = -5.85 + i * 2.34
      k.box('#1d2325', x, 1.21, s * 1.04, 0.074, 2.42, 0.074)
      k.box('#575956', x, 2.59, s * 0.6, 0.046, 0.069, 1.34, [s * 0.34, 0, 0])
    }
  }
  k.add(
    'panel',
    textMat('PIT   LANE     /     LA  SARRÉE', '#232528', '#f4e3c9'),
    [0, 1.27, 1.068],
    [6.76, 0.653, 1],
  )
  k.place()
  for (const z of [8.52, 13.89, 17.92]) {
    k.drum('#302f2c', -9.17, 0.48, z, 0.54, 0.92)
    for (let i = 0; i < 13; i++)
      k.box(
        '#916649',
        -9.17 + Math.sin(i * 0.484) * 0.264,
        0.423,
        z + Math.cos(i * 0.484) * 0.264,
        0.098,
        0.741,
        0.032,
        i * 0.484,
      )
  }
  for (let j = 0; j < 8; j++) {
    const z = 8.32 + 2.075 * j,
      x = -19.92 + (z - 8.32) * 0.37
    kart(karts, shade, colors[j % 2], x, z, 0.39)
    if (j < 5) kart(karts, shade, colors[0], x - 2.01, z + 0.33, 0.37)
  }
  // Add soft creases at the bottom of the façades.
  const ao = new T.MeshBasicMaterial({
    map: paint(128, 128, (c) => {
      const a = c.createLinearGradient(0, 0, 0, 128)
      a.addColorStop(0, '#1c1917ac')
      a.addColorStop(0.24, '#1c191744')
      a.addColorStop(1, '#1c191700')
      c.fillStyle = a
      c.fillRect(0, 0, 128, 128)
    }),
    transparent: true,
    depthWrite: false,
  })
  k.add('panel', ao, [-0.37, 0.03, 15.45], [15.62, 2.03, 1], [-Math.PI / 2, 0, 0])
  k.add('panel', ao, [-9.35, 0.03, 3], [21.5, 2.16, 1], [-Math.PI / 2, -Math.PI / 2, 0])
  k.add('panel', ao, [0, building.floor + 0.02, 8.58], [16.79, 1.62, 1], [-Math.PI / 2, 0, 0])
  const pad = new Kit(scene, 'Accès et stationnement', 0, building.base)
  function perimeter(points: Point[], h: number) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = plan(points[i - 1]),
        [xx, zz] = plan(points[i])
      fence(
        pad,
        net,
        (x + xx) / 2,
        (z + zz) / 2,
        Math.hypot(xx - x, zz - z),
        Math.atan2(z - zz, xx - x),
        0,
        h,
      )
    }
  }
  perimeter(
    [
      [587, 416],
      [635, 417],
      [692, 418],
      [714, 417.6],
      [730, 418],
      [747, 419],
      [776, 414],
      [795, 403],
    ],
    1.61,
  )
  // Leave the short edge by the building open to the grid.
  perimeter(miniBorder, 1.29)
  for (const a of [
    [399, 697],
    [352, 569],
    [552, 322],
    [565, 343],
    [731, 223],
    [782, 222],
    [791, 216],
    [681, 248],
  ]) {
    const [x, z] = plan([a[0], a[1]])
    van(pad, shade, r() > 0.62 ? '#4c5256' : '#d6d3c8', x, z, r() * 0.25 + 0.58)
  }
  for (let j = 0; j < 5; j++) {
    const [x, z] = plan([791 - 65 * j, 536 + 37 * j])
    pad.box('#b6a08b', x, 0.208, z, 2.1, 0.414, 2.15)
    for (const s of [-1, 1]) {
      pad.box('#805f47', x + 2.51, 0.521, z + s * 0.57, 2.28, 0.095, 0.34, 0.48)
      pad.box('#947759', x + 2.51, 0.87, z, 2.42, 0.108, 0.781, 0.48)
      pad.box(steel, x + 2.51 + s * 0.73, 0.45, z, 0.103, 0.872, 0.6, 0.48)
    }
  }
  k.finish()
  karts.finish()
  pad.finish()
  lower.finish()
}
