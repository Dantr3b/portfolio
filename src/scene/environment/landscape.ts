import * as T from 'three'
import { Kit, paint, random, tau, shadowMat } from '../core/kit'
import { accessTrees, plan } from '../../config/site-layout'
import { levelAt } from '../../config/elevation'
import { aggregate, noise } from './materials'
import type { Graphics } from '../../config/graphics-settings'

const n = noise(256, 458)
function edge(x: number, z: number) {
  const dx = Math.abs((x - 55) / 189),
    dz = Math.abs((z - 41) / 87)
  return (dx ** 5 + dz ** 5) ** 0.2 + 0.088 * n(x * 0.044, z * 0.044) + 0.035 * n(x * 0.22, z * 0.22)
}
export function altitude(x: number, z: number) {
  const d = Math.min(1, Math.max(0, edge(x, z) - 1.04))
  const away = Math.hypot((x - 60) * 0.55, z - 40)
  const far = Math.max(0, Math.min(1, (away - 120) / 380))
  const rough = n(x * 0.02, z * 0.02) * 9 + n(0.075 * x, 0.075 * z) * 3 + n(x * 0.2, z * 0.2) * 1.3
  return (
    levelAt(x, z) -
    0.083 +
    d * (Math.min(46, Math.max(0, (away - 65) * 0.32)) * (1 + n(0.009 * x, 0.009 * z)) + rough) +
    far * (97 + n(x * 0.008, z * 0.008) * 89 + n(0.016 * x, 0.016 * z) * 64 + rough * 2)
  )
}
function ground(scene: T.Scene) {
  // Concentrate samples where the banks meet the tracks, leaving the hills coarse.
  const axis = (extent: number, start: number, end: number) => {
    const values: number[] = []
    for (let x = -extent; x < start; x += 10) values.push(x)
    for (let x = start; x < end; x += 0.625) values.push(x)
    for (let x = end; x <= extent; x += 10) values.push(x)
    return values
  }
  const xs = axis(925, -105, 75),
    zs = axis(810, -27, 85)
  const geometry = new T.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1)
  geometry.rotateX(-Math.PI / 2)
  const pos = geometry.getAttribute('position'),
    uv = geometry.getAttribute('uv'),
    colors = []
  const color = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = xs[i % xs.length],
      z = zs[Math.floor(i / xs.length)],
      y = altitude(x, z)
    pos.setXYZ(i, x, y, z)
    uv.setXY(i, (x + 2.25 * n(0.087 * x, 0.091 * z)) / 69, (z + 2.25 * n(0.07 * x, 0.09 * z)) / 69)
    const woods = Math.max(0, Math.min(1, (edge(x, z) - 0.94) * 5))
    color
      .setRGB(1 - 0.69 * woods, 1 - 0.6 * woods, 1 - 0.61 * woods)
      .multiplyScalar(1 + 0.44 * n(x * 0.036, z * 0.036) + 0.21 * n(x * 0.11, z * 0.11))
    const rock = T.MathUtils.smoothstep(y, 54, 143)
    color.lerp(new T.Color('#b6aca2'), rock)
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ map: aggregate('soil'), vertexColors: true })
  const mesh = new T.Mesh(geometry, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
}

// Tree crowns are shaded clusters on camera-facing cutouts. Branches and trunks stay in 3D.
const crowns = new Map<number, T.MeshBasicMaterial>()
function foliage(seed: number) {
  const cached = crowns.get(seed)
  if (cached) return cached
  const r = random(seed)
  const map = paint(512, 512, (c) => {
    const clusters = Array.from({ length: 157 }, () => {
      const a = r() * tau,
        rad = Math.sqrt(r()) * 193
      return { x: 256 + Math.cos(a) * rad, y: 256 + Math.sin(a) * rad * 0.94, rad }
    }).sort((a, b) => b.rad - a.rad)
    for (const { x, y, rad } of clusters) {
      const light = 0.49 + (1 - y / 512) * 0.67 + (1 - x / 512) * 0.24 + (r() - 0.5) * 0.49
      const radius = 22 + 37 * r()
      for (let k = 0; k < 196; k++) {
        const a = tau * r(),
          s = Math.sqrt(r()) * radius
        const dx = Math.sin(a) * s,
          dy = Math.cos(a) * s
        const l = Math.min(255, Math.floor((152 - dy * 1.48 - dx * 0.48 + (r() - 0.5) * 113) * light))
        c.fillStyle =
          'rgb(' +
          l +
          ',' +
          Math.floor(l * (0.99 + 0.04 * r())) +
          ',' +
          Math.floor(l * (0.76 + 0.18 * r())) +
          ')'
        c.beginPath()
        c.ellipse(x + dx, y + dy, 1.3 + r() * 7.8, 1.4 + r() * 4.6, a, 0, tau)
        c.fill()
      }
      if (rad < 100) continue
      c.fillStyle = '#ffedb450'
      for (let k = 0; k < 35; k++) c.fillRect(x + r() * 52 - 33, y + r() * 26 - 38, 1.6, 2.4)
    }
  })
  map.anisotropy = 1
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.47 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      gl_Position=projectionMatrix*mvPosition;
    `,
    )
  }
  crowns.set(seed, material)
  return material
}
export function landscape(scene: T.Scene, g: Graphics) {
  ground(scene)
  const wood = new Kit(scene, 'Boisements')
  const r = random(65),
    leaf = [foliage(243), foliage(78)],
    shade = shadowMat()
  const colors = [
    '#97a34d',
    '#82924b',
    '#bbb563',
    '#667b42',
    '#829244',
    '#657943',
    '#c3a84f',
    '#8c9a50',
    '#748143',
    '#a3974a',
  ]
  function tree(x: number, z: number, h: number, near: boolean, base = altitude(x, z)) {
    const y = base + h * 0.627,
      w = h * (0.61 + r() * 0.65)
    wood.add(
      'rod',
      '#514134',
      [x, base + 0.202 * h, z],
      [h * 0.039, 0.41 * h, 0.042 * h],
      [0.04, 0, (r() - 0.5) * 0.18],
    )
    const hue = colors[Math.floor(r() * colors.length)]
    wood.add('panel', leaf[0], [x, y, z], [w, h * (0.73 + 0.35 * r()), 1], [0, r() * tau, 0], hue)
    if (near) {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.39,
          y1 = y + h * (r() - 0.62) * 0.39
        const bx = x + Math.sin(a) * w * 0.28,
          bz = z + Math.cos(a) * w * 0.28
        wood.beam('#4b4233', [x, base + h * 0.26, z], [bx, y1, bz], h * 0.024)
        wood.add('panel', leaf[j % 2], [bx, y1, bz], [w * 0.52, h * 0.5, 1], [-0.3, a, 0], hue)
      }
    }
    if (near || h > 8)
      wood.add('panel', shade, [x, base + 0.079, z], [w * 1.45, w * 1.32, 1], [-Math.PI / 2, 0, 0])
  }
  accessTrees.forEach((p) => {
    const [x, z] = plan(p)
    tree(x, z, 4.7 + r() * 3.5, true)
  })
  for (let i = 0; i < g.trees; i++) {
    const a = r() * tau,
      dist = 1.02 + Math.pow(r(), 1.64) * 1.23
    const x = 52 + Math.cos(a) * 195 * dist,
      z = 41 + Math.sin(a) * 102 * dist
    if (edge(x, z) < 1.02 || (x < 35 && z < -4 && z > -53 && x > -146)) continue
    tree(x, z, (5 + r() * 9) * Math.min(1.7, dist), dist < 1.17 && i < 700)
  }
  for (let i = 0; i < 176; i++) {
    const x = -118 + r() * 234,
      z = -26 - r() * 36
    if ((x > 9 && z > -38) || (x < 0 && z > -34 && x > -50)) continue
    tree(x, z, 4 + r() * 6, true)
  }
  for (let i = 0; i < 1300 * g.detail; i++) {
    const a = r() * tau,
      d = 1 + r() * 0.18
    const x = 55 + 189 * d * Math.cos(a),
      z = 41 + 90 * d * Math.sin(a)
    if (edge(x, z) < 1) continue
    const w = 0.5 + r() * 2
    wood.add(
      'stone',
      r() > 0.5 ? '#a69981' : '#817765',
      [x, altitude(x, z), z],
      [w, w * r(), w * 0.9],
      r() * tau,
    )
  }
  wood.finish()
}

export function light(scene: T.Scene, g: Graphics) {
  scene.background = new T.Color('#fbe5c7')
  scene.fog = new T.FogExp2('#ead9bf', 0.0036)
  const sky = new T.Mesh(
    new T.SphereGeometry(1140, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 dir;
    void main(){
      vec3 ray=normalize(dir);
      float sun=max(0.,dot(ray,normalize(vec3(-.84,.39,.2))));
      vec3 sky=mix(vec3(1.,.817,.62),vec3(.255,.52,.76),smoothstep(.0,.54,ray.y));
      sky+=vec3(.53,.36,.15)*pow(sun,9.)+vec3(1.,.85,.54)*pow(sun,210.);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  const hemi = new T.HemisphereLight('#dce9ff', '#bead9f', 1.24)
  const sun = new T.DirectionalLight('#ffd49a', 5.45)
  sun.position.set(-83, 37, 29)
  sun.target.position.set(1, 0, 10)
  sun.castShadow = true
  sun.shadow.mapSize.set(g.shadow, g.shadow)
  Object.assign(sun.shadow.camera, { near: 1, far: 235, left: -76, right: 76, top: 69, bottom: -69 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00019
  sun.shadow.normalBias = 0.036
  sun.shadow.radius = 2
  scene.add(sky, hemi, sun, sun.target)
}

export function olive(batch: Kit, x: number, z: number, y: number, leaf: T.Material) {
  batch.beam('#584234', [x, y, z], [x + 0.25, y + 1.6, z], 0.21)
  for (let k = 0; k < 7; k++) {
    const a = (k * tau) / 7,
      bx = x + Math.sin(a) * 0.56,
      bz = z + Math.cos(a) * 0.56
    batch.beam('#594329', [x + 0.1, y + 0.63, z], [bx, y + 1.62, bz], 0.1)
    batch.add('panel', leaf, [bx, y + 1.83, bz], [1.55, 1.45, 1], [-0.6, a, 0], '#8b975d')
  }
}
export const oliveLeaves = () => foliage(14)
