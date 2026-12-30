import * as T from 'three'
import { Kit, random, tile, paint } from '../core/kit'
import { levelAt } from '../../config/elevation'
import { paths, plan, surfaces, type Point } from '../../config/site-layout'
import {
  tracks,
  blue,
  pitPavement,
  pitWalls,
  paddockGround,
  paddockIsland,
  paddockKerb,
  paddockPassage,
  paddockVerge,
  paddockYard,
  grandPits,
  juniorPits,
  pitGravel,
  tyreWalls,
} from '../../config/track-layouts'
import { aggregate } from '../environment/materials'
import type { Graphics } from '../../config/graphics-settings'

export function curve(points: Point[], closed = false) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => {
      const [x, z] = plan(p)
      return new T.Vector3(x, 0, z)
    }),
    closed,
    'centripetal',
  )
  path.arcLengthDivisions = points.length * 20
  return path
}
type Node = { x: number; z: number; nx: number; nz: number; u: number; turn: number }
function sample(path: T.CatmullRomCurve3, precision: number) {
  const len = path.getLength(),
    n = Math.ceil(len / precision)
  const nodes: Node[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      p = path.getPointAt(u),
      t = path.getTangentAt(u)
    const a = path.getTangentAt(Math.max(0, u - 2 / len)),
      b = path.getTangentAt(Math.min(1, u + 2 / len))
    nodes.push({ x: p.x, z: p.z, nx: -t.z, nz: t.x, u, turn: a.x * b.z - b.x * a.z })
  }
  return nodes
}
type Width = number | ((a: Node) => number)
function ribbon(
  parent: T.Object3D,
  nodes: Node[],
  left: Width,
  right: Width,
  y: number,
  m: T.Material,
  interval = 8,
  divisions = 1,
) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  let distance = 0
  nodes.forEach((v, i) => {
    const a = nodes[i - 1]
    if (a) distance += Math.hypot(v.x - a.x, v.z - a.z)
    const min = typeof left === 'number' ? left : left(v)
    const max = typeof right === 'number' ? right : right(v)
    for (let j = 0; j <= divisions; j++) {
      const t = j / divisions,
        w = min + t * (max - min)
      const x = v.x + v.nx * w,
        z = v.z + v.nz * w
      pos.push(x, levelAt(x, z) + y, z)
      uv.push(t, distance / interval)
      if (i && j) {
        const k = pos.length / 3 - 1,
          prev = k - divisions - 1
        indices.push(prev - 1, prev, k - 1, prev, k, k - 1)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, m)
  mesh.receiveShadow = true
  parent.add(mesh)
}
function area(parent: T.Object3D, points: Point[], y: number, m: T.Material) {
  const boundary = points.map((p) => new T.Vector2(...plan(p)))
  const vertices: number[] = [],
    uv: number[] = []
  // Refine only triangles crossing a bank. A single plane would bridge the
  // grade between the pit apron and the lower track, covering the road.
  function triangle(a: T.Vector2, b: T.Vector2, c: T.Vector2) {
    const ha = levelAt(a.x, a.y),
      hb = levelAt(b.x, b.y),
      hc = levelAt(c.x, c.y)
    const ab = a.distanceToSquared(b),
      bc = b.distanceToSquared(c),
      ca = c.distanceToSquared(a)
    const longest = Math.max(ab, bc, ca)
    if (
      longest > 0.36 &&
      (longest > 25 ||
        ha !== hb ||
        hb !== hc ||
        levelAt((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3) !== ha)
    ) {
      if (longest === bc) [a, b, c] = [b, c, a]
      else if (longest === ca) [a, b, c] = [c, a, b]
      const mid = a.clone().lerp(b, 0.5)
      triangle(a, mid, c)
      triangle(mid, b, c)
      return
    }
    vertices.push(a.x, ha, a.y, c.x, hc, c.y, b.x, hb, b.y)
    uv.push(a.x / 10, -a.y / 10, c.x / 10, -c.y / 10, b.x / 10, -b.y / 10)
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(boundary, []))
    triangle(boundary[a], boundary[b], boundary[c])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, m)
  mesh.position.y = y
  mesh.receiveShadow = true
  parent.add(mesh)
}
export function circuit(scene: T.Scene, g: Graphics) {
  const batch = new Kit(scene, 'Pistes et voies')
  const roadMap = aggregate('road'),
    dirtMap = aggregate('concrete')
  const paved = new T.MeshLambertMaterial({ map: roadMap, color: '#ffffff' })
  const pale = new T.MeshLambertMaterial({ map: roadMap, color: '#868895' })
  const dirt = new T.MeshLambertMaterial({ map: dirtMap, color: '#eadbc8' })
  const runoff = new T.MeshLambertMaterial({ map: dirtMap, color: '#348bd0' })
  const white = new T.MeshLambertMaterial({ color: '#e4dfcd' })
  const kerb = new T.MeshLambertMaterial({
    map: tile(
      paint(64, 256, (c) => {
        c.fillStyle = '#edeae3'
        c.fillRect(0, 0, 64, 256)
        c.fillStyle = '#cb302b'
        c.fillRect(0, 0, 64, 128)
        for (let i = 0; i < 256; i += 8) {
          c.fillStyle = '#2e29211c'
          c.fillRect(0, i, 64, 2)
        }
      }),
    ),
    side: T.DoubleSide,
  })
  const rubber = new T.MeshLambertMaterial({
    map: tile(
      paint(128, 512, (c) => {
        const r = random(71)
        const grad = c.createLinearGradient(0, 0, 128, 0)
        for (const [x, a] of [
          [0, 0],
          [0.12, 0.15],
          [0.4, 0.84],
          [0.64, 0.8],
          [0.9, 0.23],
          [1, 0],
        ])
          grad.addColorStop(x, 'rgba(39,33,32,' + a + ')')
        c.fillStyle = grad
        c.fillRect(0, 0, 128, 512)
        for (let i = 0; i < 280; i++) {
          c.fillStyle = 'rgba(12,10,9,' + r() * 0.12 + ')'
          c.fillRect(24 + 81 * r(), 512 * r(), 0.8, 50 + r() * 240)
        }
      }),
    ),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  })
  surfaces.forEach(({ color, points }, i) =>
    area(
      batch.group,
      points,
      -0.028 + i * 0.003,
      new T.MeshLambertMaterial({ map: dirtMap, color: new T.Color(color).multiplyScalar(1.9) }),
    ),
  )
  paths.forEach((p, i) => {
    const nodes = sample(curve(p), 0.65)
    if (i === 3) {
      // Narrow access along the start grid, ending at the service apron.
      const lane = nodes.filter((v) => v.u > 0.28)
      ribbon(batch.group, nodes, -1.4, 1.4, -0.001, dirt)
      ribbon(batch.group, lane, -1.38, 1.38, 0.013, paved)
      for (const side of [-1, 1])
        ribbon(batch.group, lane, side * 1.25 - 0.03, side * 1.25 + 0.03, 0.02, white)
    } else ribbon(batch.group, nodes, -3.1, 3.1, -0.003 + i * 0.003, dirt, 8, 8)
  })
  blue.forEach((a) => area(batch.group, a, 0.013, runoff))
  const r = random(122)
  type Barrier = 'tyres' | 'blocks' | 'rail'
  function barrier(line: T.Vector3[], kind: Barrier, mini = false) {
    line.forEach((p, j) => {
      p.y = levelAt(p.x, p.z)
      if (!j) return
      const last = line[j - 1]
      const d = p.distanceTo(last),
        mid = p.clone().lerp(last, 0.5)
      const yaw = Math.atan2(last.z - p.z, p.x - last.x)
      const { x, y: base, z } = mid
      const rotation: [number, number, number] = [
        0,
        yaw,
        Math.atan2(p.y - last.y, Math.hypot(p.x - last.x, p.z - last.z)),
      ]
      if (kind === 'tyres') {
        for (let k = 0; k < 2; k++)
          batch.add(
            'rod',
            r() > 0.5 ? '#2a2929' : '#33312f',
            [x, base + 0.16 + k * 0.245, z],
            [0.76, 0.24, 0.76],
          )
      } else if (kind === 'blocks') {
        const color = j % 2 ? '#e7e2db' : '#cc3035'
        batch.box(color, x, base + 0.28, z, d + 0.012, 0.48, 0.46, rotation)
        batch.box(color, x, base + 0.55, z, d * 0.97, 0.135, 0.34, rotation)
        if (g.detail > 0.55) batch.box('#44403e', x, base + 0.067, z, d, 0.09, 0.48, rotation)
      } else {
        batch.box(
          mini ? '#efede6' : '#c3c0bd',
          x,
          base + (mini ? 0.185 : 0.32),
          z,
          d + 0.03,
          mini ? 0.21 : 0.43,
          0.13,
          rotation,
        )
        if (!mini || j % 4 === 0)
          batch.box('#383c40', p.x, p.y + (mini ? 0.17 : 0.28), p.z, 0.1, mini ? 0.34 : 0.58, 0.1)
      }
    })
  }
  area(batch.group, pitPavement, 0.02, paved)
  for (const { points, loop } of pitWalls) {
    const path = curve(points, loop)
    barrier(path.getSpacedPoints(Math.round(path.getLength() / 1.65)), 'blocks')
  }
  const asphalt = new T.MeshLambertMaterial({ map: roadMap, color: '#a3a6ab' })
  const verge = new T.MeshLambertMaterial({ map: dirtMap, color: '#b98c68' })
  area(batch.group, paddockVerge, 0.008, verge)
  area(batch.group, pitGravel, 0.006, new T.MeshLambertMaterial({ map: dirtMap, color: '#fff6e8' }))
  area(batch.group, grandPits, 0.008, paved)
  area(batch.group, juniorPits, 0.008, paved)
  area(batch.group, paddockYard, 0.012, asphalt)
  area(batch.group, paddockPassage, 0.014, paved)
  area(batch.group, paddockGround, 0.016, paved)
  ribbon(batch.group, sample(curve(paddockKerb), 0.6), -0.75, 0.75, 0.03, kerb, 2.4)
  const island = curve(paddockIsland, true)
  barrier(island.getSpacedPoints(Math.round(island.getLength() / 1.4)), 'blocks')
  for (const line of tyreWalls) {
    const tyres = curve(line)
    barrier(tyres.getSpacedPoints(Math.round(tyres.getLength() / 0.75)), 'tyres')
  }
  tracks.forEach((track, index) => {
    const path = curve(track.points, track.loop)
    const mini = track.name === 'mini'
    const ramp = ['stands', 'sortie', 'paddock', 'retour-paddock'].includes(track.name)
    const nodes = sample(path, mini ? 0.18 : ramp ? 0.36 : (track.width < 5 ? 0.45 : 0.74) / g.detail)
    const w = track.width / 2,
      y = 0.053 - index * 0.003
    ribbon(batch.group, nodes, -w, w, y, mini || track.dark ? pale : paved, 8, ramp ? 10 : 1)
    if (mini) miniMarkings(batch, path, track.points, track.width)
    if (index < 4 || track.edges !== undefined) {
      const painted = nodes.filter((v) => v.u >= (track.edges ?? 0))
      for (const side of [-1, 1]) {
        ribbon(batch.group, painted, side * w - 0.045, side * w + 0.045, y + 0.014, white)
        if (index < 3) {
          const curbWidth = Math.min(0.62, w * 0.19)
          const width = (v: Node) =>
            track.openings?.some(([a, b, s]) => s === side && v.u >= a && v.u <= b)
              ? w
              : w + curbWidth * T.MathUtils.smoothstep(Math.abs(v.turn), 0.048, 0.19)
          ribbon(
            batch.group,
            nodes,
            (v) => side * Math.min(w, width(v)),
            (v) => side * width(v),
            y + 0.008,
            kerb,
            2.4,
          )
        }
      }
      if (index < 3) {
        const line = (v: Node) => Math.tanh(v.turn * 3) * (w * 0.5)
        ribbon(
          batch.group,
          nodes,
          (v) => line(v) - w * 0.53,
          (v) => line(v) + w * 0.53,
          y + 0.009,
          rubber,
          27,
        )
      }
    }
    track.runoffs?.forEach(([a, b, side, size]) => {
      const s = nodes.filter((n) => n.u >= a && n.u <= b)
      const bulge = (v: Node) => Math.sin((Math.PI * (v.u - a)) / (b - a))
      ribbon(
        batch.group,
        s,
        (v) => (side === 1 ? w - 0.01 : -w - Math.max(size, 0) * bulge(v)),
        (v) => (side === 1 ? w + size * bulge(v) : -w + 0.01 + Math.max(-size, 0) * bulge(v)),
        y + (size < 0 ? 0.0125 : 0.002),
        runoff,
      )
    })
    track.walls?.forEach(([start, end, side, kind, gap]) => {
      const spacing = mini ? 0.39 : kind === 'tyres' ? 0.75 : kind === 'blocks' ? 1.65 : 2.1
      const count = Math.ceil((path.getLength() * (end - start)) / spacing)
      const line: T.Vector3[] = []
      for (let j = 0; j <= count; j++) {
        const u = start + ((end - start) * j) / count
        const p = path.getPointAt(u),
          t = path.getTangentAt(u)
        const offset =
          side * (w + (gap ?? (index === 3 ? 0.19 : index === 2 ? 0.55 : kind === 'tyres' ? 2.4 : 1.55)))
        p.x -= t.z * offset
        p.z += t.x * offset
        line.push(p)
      }
      barrier(line, kind, mini)
    })
  })
  const grid = plan([1263, 858])
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 2; j++) {
      const x = grid[0] + 3 + i * 3.1,
        z = grid[1] - 2.13 + j * 3.65
      batch.box('#e4dfd1', x, 0.073, z, 0.085, 0.014, 2.1)
      for (const s of [-1, 1]) batch.box('#e4dfd1', x + 1.55, 0.066, z + s * 1.05, 3.1, 0.014, 0.078)
    }
  }
  batch.place(grid[0], 0, grid[1])
  checker(batch, 8.1, 26)
  batch.finish()
}

function checker(k: Kit, width: number, count: number) {
  const d = width / count
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 3; j++)
      k.box(
        (i + j) % 2 ? '#202128' : '#f6f5eb',
        (j - 1) * d,
        0.084,
        (i + 0.5 - count / 2) * d,
        d,
        0.014,
        d,
      )
}

function miniMarkings(k: Kit, path: T.CatmullRomCurve3, points: Point[], width: number) {
  const white = '#f5f2e7'
  // Markings follow the tangent in the direction of travel, including on the bends.
  function align(t: number) {
    const p = path.getPoint(t),
      d = path.getTangent(t)
    k.place(p.x, levelAt(p.x, p.z), p.z, Math.atan2(-d.z, d.x))
  }
  align(2 / points.length)
  checker(k, width - 0.12, 12)
  for (let i = 0; i < 5; i++) {
    align((1.85 - i * 0.23) / points.length)
    const side = i % 2 ? 1 : -1
    k.box(white, 0, 0.076, side * 0.6, 0.047, 0.01, 0.68)
    for (const z of [0.26, 0.94]) k.box(white, -0.16, 0.076, side * z, 0.34, 0.01, 0.045)
  }
  for (const i of [3.65, 6.6, 9.6, 12.6, 18.55, 22.35]) {
    align(i / points.length)
    k.box(white, 0, 0.076, 0, 1.43, 0.01, 0.067)
    for (const s of [-1, 1]) k.box(white, 0.51, 0.076, s * 0.095, 0.49, 0.01, 0.061, s * 0.45)
  }
  k.place()
}
