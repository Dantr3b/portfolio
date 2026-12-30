import * as T from 'three'
import { Kit, paint, tau } from '../core/kit'
import { podium as p, site } from '../../config/site-layout'
const metal = '#b7bec1'
function sign(n: number) {
  const map = paint(512, 256, (c) => {
    c.fillStyle = '#212226'
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#f6f5f0'
    c.font = 'bold italic 147px Arial'
    c.textAlign = 'center'
    c.fillText(String(n), 256, 170)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 12; j++) {
        const a = j * 0.167
        const x = 256 + 110 * side * Math.sin(a),
          y = 125 + 91 * Math.cos(a)
        for (const v of [-1, 1]) {
          c.beginPath()
          c.ellipse(x, y, 16, 5, side * (v * 0.68 - a), 0, tau)
          c.fill()
        }
      }
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) c.fillRect(221 + i * 9, 217 + j * 9, 9, 9)
  })
  return new T.MeshStandardMaterial({ map })
}
export function podium(scene: T.Scene) {
  const root = new Kit(scene, 'Podium', 0, 0, 0, site.yaw)
  const k = new Kit(root.group, 'Treillis', p.x, 0, p.z, p.yaw)
  const w = p.width / 2,
    h = p.height
  k.box('#d6c3a2', 0, 0.092, 0.66, p.width + 1.3, 0.185, 2.97)
  k.box('#141518', 0, h * 0.5 + 0.068, 0, p.width - 0.46, h - 0.32, 0.136)
  const map = paint(1024, 512, (c) => {
    c.fillStyle = '#191a1c'
    c.fillRect(0, 0, 1024, 512)
    c.textAlign = 'center'
    c.font = 'italic 900 68px Arial'
    c.fillStyle = '#f59a21'
    c.fillText('CIRCUIT DE LA SARRÉE', 512, 116, 935)
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 7; j++) {
        if ((i + j) % 2) continue
        c.fillStyle = 'rgba(166,165,161,' + (0.022 + j * 0.014) + ')'
        c.fillRect(i * 32, 288 + j * 32, 32, 32)
      }
  })
  k.add(
    'panel',
    new T.MeshStandardMaterial({ map }),
    [0, h * 0.5 + 0.068, 0.072],
    [p.width - 0.48, h - 0.33, 1],
  )
  for (const z of [-0.135, 0.19]) {
    for (const y of [h - 0.19, h + 0.116]) {
      k.beam(metal, [-w, y, z], [w, y, z], 0.05)
    }
    for (let j = 0; j < 24; j++) {
      const x = -w + (p.width * j) / 24,
        t = h - 0.19 + (j % 2) * 0.306
      k.beam(metal, [x, t, z], [x + p.width / 24, 2 * h - 0.074 - t, z], 0.032)
    }
    for (const s of [-1, 1]) {
      const x = s * w
      for (const dx of [-0.134, 0.134]) k.beam(metal, [x + dx, 0.18, z], [x + dx, h + 0.14, z], 0.055)
      for (let j = 0; j < 14; j++) {
        const y = 0.18 + (j * (h - 0.2)) / 14,
          a = (j % 2 ? 1 : -1) * 0.134
        k.beam(metal, [x + a, y, z], [x - a, y + (h - 0.2) / 14, z], 0.034)
        k.beam(metal, [x + a, y, -0.135], [x - a, y, 0.19], 0.029)
      }
    }
  }
  for (const [x, n, height] of [
    [-1.42, 2, 0.435],
    [0, 1, 0.676],
    [1.42, 3, 0.32],
  ]) {
    k.drum('#202124', x, 0.18 + height / 2, 0.987, 1.39, height)
    k.drum('#363637', x, 0.19 + height, 0.987, 1.395, 0.031)
    const logo = new T.Mesh(
      new T.CylinderGeometry(0.701, 0.701, height * 0.93, 32, 1, true, -0.69, 1.38),
      sign(n),
    )
    logo.position.set(x, 0.184 + height / 2, 0.987)
    k.group.add(logo)
  }
  k.finish()
}
