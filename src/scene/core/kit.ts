import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { XYZ } from '../../config/site-layout'
export type Paint = string | T.Material
export const tau = Math.PI * 2
export function random(seed = 1234) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function tile<TMap extends T.Texture>(mat: TMap, x = 1, y = x) {
  mat.wrapS = mat.wrapT = T.RepeatWrapping
  mat.repeat.set(x, y)
  return mat
}

const unitY = new T.Vector3(0, 1, 0)
const shapes = {
  box: new T.BoxGeometry(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.088),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  tube: new T.TorusGeometry(0.36, 0.14, 6, 14).rotateX(Math.PI / 2),
  stone: new T.IcosahedronGeometry(0.5, 0),
  panel: new T.PlaneGeometry(),
}
const surface = new T.MeshStandardMaterial({ roughness: 0.8 })

/** A static batch per material and primitive, scoped to a movable architectural group. */
export class Kit {
  group = new T.Group()
  private transform = new T.Matrix4()
  place(x = 0, y = 0, z = 0, yaw = 0) {
    this.transform.makeRotationY(yaw).setPosition(x, y, z)
  }
  private lists = new Map<
    string,
    { material: T.Material; shape: T.BufferGeometry; matrices: T.Matrix4[]; colors: T.Color[] }
  >()
  constructor(parent: T.Object3D, name: string, x = 0, y = 0, z = 0, yaw = 0) {
    this.group.name = name
    this.group.position.set(x, y, z)
    this.group.rotation.y = yaw
    parent.add(this.group)
  }
  add(
    type: keyof typeof shapes,
    p: Paint,
    pos: XYZ,
    scale: XYZ,
    rotate: number | XYZ | T.Quaternion = 0,
    tint = '#ffffff',
  ) {
    const m = typeof p === 'string' ? surface : p
    const key = type + m.uuid
    let list = this.lists.get(key)
    if (!list) {
      list = { material: m, shape: shapes[type], matrices: [], colors: [] }
      this.lists.set(key, list)
    }
    const q =
      rotate instanceof T.Quaternion
        ? rotate
        : new T.Quaternion().setFromEuler(
            typeof rotate === 'number' ? new T.Euler(0, rotate, 0) : new T.Euler(...rotate, 'YXZ'),
          )
    list.matrices.push(
      new T.Matrix4()
        .compose(new T.Vector3(...pos), q, new T.Vector3(...scale))
        .premultiply(this.transform),
    )
    list.colors.push(new T.Color(typeof p === 'string' ? p : tint))
  }
  box(p: Paint, x: number, y: number, z: number, w: number, h: number, d: number, r: number | XYZ = 0) {
    this.add('box', p, [x, y, z], [w, h, d], r)
  }
  drum(p: Paint, x: number, y: number, z: number, d: number, h: number, r: number | XYZ = 0) {
    this.add('drum', p, [x, y, z], [d, h, d], r)
  }
  beam(p: Paint, a: XYZ, b: XYZ, d: number, rect = false) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      v = to.clone().sub(from)
    const len = v.length()
    this.add(
      rect ? 'box' : 'rod',
      p,
      from.lerp(to, 0.5).toArray(),
      [d, len, d],
      new T.Quaternion().setFromUnitVectors(unitY, v.normalize()),
    )
  }
  finish() {
    for (const { shape, material, matrices, colors } of this.lists.values()) {
      const batch = new T.InstancedMesh(shape, material, matrices.length)
      matrices.forEach((v, i) => {
        batch.setMatrixAt(i, v)
        batch.setColorAt(i, colors[i])
      })
      batch.castShadow =
        !material.transparent && (!(material instanceof T.MeshBasicMaterial) || !!material.alphaTest)
      batch.receiveShadow = true
      this.group.add(batch)
    }
    this.lists.clear()
    return this.group
  }
}

export function textMat(label: string, bg: string, fg: string, w = 768, h = 128, font = 'bold') {
  const map = paint(w, h, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.font = font + ' ' + Math.round(h * 0.58) + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(label, w / 2, h * 0.54, w * 0.92)
  })
  return new T.MeshStandardMaterial({ map })
}
export function shadowMat() {
  return new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
    map: paint(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 5, 64, 64, 64)
      g.addColorStop(0, '#1c1513')
      g.addColorStop(0.52, '#1c1513a0')
      g.addColorStop(1, '#1c151300')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    }),
  })
}
