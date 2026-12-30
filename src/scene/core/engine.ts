import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { aerial, introSeconds, limits, overview, zones, type View } from '../../config/camera-presets'
import { building as b, site } from '../../config/site-layout'
import { resolveQuality, type Quality } from '../../config/graphics-settings'
import type { Destination, Stage } from '../../app/navigation'
import { altitude } from '../environment/landscape'
import { createWorld } from './world'
import { replacements } from '../../config/models'

interface Options {
  destination: Destination
  quality: Quality
  motion: boolean
  stage: (stage: Stage) => void
  markers: HTMLElement
  intro: boolean
}
function free(scene: T.Scene) {
  const resources = new Set<{ dispose: () => void }>()
  scene.traverse((obj) => {
    if (obj instanceof T.DirectionalLight) resources.add(obj.shadow)
    if (obj instanceof T.Mesh || obj instanceof T.Line) {
      if (obj instanceof T.InstancedMesh) resources.add(obj)
      resources.add(obj.geometry)
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        resources.add(m)
        for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v)
      }
    }
  })
  resources.forEach((o) => o.dispose())
  scene.clear()
}

const up = new T.Vector3(0, 1, 0)

export function engine(canvas: HTMLCanvasElement, opt: Options) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(42, 1, 0.12, 1600)
  const controls = new OrbitControls(camera, canvas)
  const scene = new T.Scene()
  let motion = opt.motion,
    quality = resolveQuality(opt.quality),
    destination = opt.destination
  let frame = 0,
    dead = false,
    stage: Stage = 'loading',
    anim: ((now: number) => void) | undefined
  let width = 0,
    height = 0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  controls.minPolarAngle = limits.polarMin
  controls.maxPolarAngle = limits.polarMax
  controls.maxDistance = limits.max
  controls.minDistance = limits.min
  controls.enableDamping = false
  controls.screenSpacePanning = false
  controls.rotateSpeed = 0.55
  controls.zoomSpeed = 0.8
  const nodes = Array.from(opt.markers.querySelectorAll('button'))
  const positions = zones.map((z) => new T.Vector3(...z.anchor))
  function positionPins() {
    const rects: number[][] = []
    const small = width < 760
    for (const i of [0, 2, 4, 6, 7, 3, 1, 5]) {
      const el = nodes[i],
        p = positions[i].clone().project(camera)
      const x = ((p.x + 1) * width) / 2,
        y = ((1 - p.y) * height) / 2
      if (
        (small && i === 4 && width < 530) ||
        (destination === 'overview' &&
          [1, 5].includes(i) &&
          camera.position.distanceTo(controls.target) > 32) ||
        (destination === 'map' && ![0, 7].includes(i))
      ) {
        el.hidden = true
        continue
      }
      el.hidden = false
      const w = el.offsetWidth
      let visible = false
      if (p.z > 0 && p.z < 1 && x > 10 && x < width - 10 && y > 65 && y < height - 44) {
        let [dx, dy] = zones[i].offset
        if (small) {
          dx *= 0.55
          dy *= 0.82
        }
        for (const [a, b] of [
          [dx, dy],
          [dx, dy - 46],
          [dx, dy + 39],
          [-dx, dy],
          [dx, dy - 88],
        ]) {
          const left = Math.round(x + a - w / 2),
            top = Math.round(y + b - 16)
          if (
            top < (small ? 84 : 96) ||
            left < 12 ||
            left + w > width - 12 ||
            top > height - (small ? 226 : 180) ||
            Math.abs(b) < 22 ||
            (left + w > width - (small ? 64 : 112) && top > height * 0.26 && top < height * 0.69)
          )
            continue
          if (
            rects.some(([l, t, r]) => top < t + 42 && top > t - 42 && left < r + 10 && left + w > l - 10)
          )
            continue
          rects.push([left, top, left + w])
          el.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)'
          el.style.setProperty('--stem', Math.hypot(a, b) + 'px')
          el.style.setProperty('--tilt', Math.atan2(a, -b) + 'rad')
          visible = true
          break
        }
      }
      el.hidden = !visible
    }
  }
  function status(s: Stage) {
    stage = s
    opt.stage(s)
    controls.enabled = s === 'idle'
  }
  function constrain() {
    const t = controls.target,
      [xmin, xmax, zmin, zmax] = limits.bounds
    const safe = t.clone().clamp(new T.Vector3(xmin, 0, zmin), new T.Vector3(xmax, 9, zmax))
    camera.position.add(safe.clone().sub(t))
    t.copy(safe)
    const p = camera.position.clone().applyAxisAngle(up, -site.yaw)
    p.y = Math.max(1.7, p.y, altitude(camera.position.x, camera.position.z) + 2)
    const nearLift =
      p.x > b.width / 2 && p.x < b.width / 2 + 3 && p.z > b.depth / 2 - 3.5 && p.z < b.depth / 2 + 0.5
    if (nearLift || (Math.abs(p.x) < b.width / 2 + 1 && p.z > -b.depth / 2 - 1 && p.z < b.depth / 2 + 1))
      p.y = Math.max(p.y, b.base + b.floor + b.upper + 0.85)
    if (Math.abs(p.x) < 10.3 && p.z >= b.depth / 2 && p.z < b.deckEnd + 1)
      p.y = Math.max(p.y, b.base + b.floor + 1.6)
    camera.position.copy(p.applyAxisAngle(up, site.yaw))
    camera.lookAt(t)
  }
  function draw(now: number) {
    frame = 0
    if (dead) return
    anim?.(now)
    constrain()
    if (scene.fog instanceof T.FogExp2)
      scene.fog.density = 0.00285 * Math.min(1, 82 / camera.position.distanceTo(controls.target))
    const near = Math.max(0.12, camera.position.distanceTo(controls.target) * 0.012)
    if (camera.near !== near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    renderer.render(scene, camera)
    if (stage === 'idle' && typeof destination !== 'number') positionPins()
    if (anim) request()
  }
  function request() {
    if (!dead && !frame) frame = requestAnimationFrame(draw)
  }
  function size() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    camera.aspect = width / height
    camera.fov = width < height ? 57 : 42
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.dpr))
    renderer.setSize(width, height, false)
    request()
  }
  function view(d: Destination): View {
    const base = typeof d === 'number' ? zones[d] : d === 'map' ? aerial : overview
    const portrait = camera.aspect < 1 ? base.portrait : undefined
    const target = new T.Vector3(...(portrait?.target ?? base.target))
    const delta = new T.Vector3(...base.eye).sub(target)
    if (d === 'map') {
      const verticalFov = T.MathUtils.degToRad(camera.fov)
      delta.setLength(Math.max(134, 213 / camera.aspect) / Math.tan(verticalFov / 2))
    } else if (camera.aspect < 1) {
      delta.multiplyScalar(d === 'overview' ? 1.38 : 1.3)
      if (portrait) {
        const halfFov = T.MathUtils.degToRad(camera.fov / 2)
        const distance = portrait.minWidth / (2 * camera.aspect * Math.tan(halfFov))
        if (delta.length() < distance) delta.setLength(distance)
      }
    }
    return { eye: target.clone().add(delta).toArray(), target: target.toArray() }
  }
  function set(v: View) {
    camera.position.set(...v.eye)
    controls.target.set(...v.target)
    controls.maxDistance = Math.max(limits.max, camera.position.distanceTo(controls.target) + 1)
    camera.lookAt(controls.target)
  }
  function go(d: Destination, instant = false, intro = false) {
    destination = d
    const v = view(d)
    if (instant || !motion) {
      anim = undefined
      set(v)
      status('idle')
      controls.update()
      request()
      return
    }
    const start = camera.position.clone(),
      t0 = controls.target.clone()
    const end = new T.Vector3(...v.eye),
      t1 = new T.Vector3(...v.target)
    const lift = intro ? 0 : Math.min(24, start.distanceTo(end) * 0.29)
    let last = 0,
      elapsed = 0
    const duration = intro ? introSeconds * 1000 : Math.min(1850, 840 + start.distanceTo(end) * 6)
    status(intro ? 'intro' : 'moving')
    anim = (now) => {
      // A long frame, such as the first render, must not use up the animation.
      if (last) elapsed += Math.min(now - last, 100)
      last = now
      const raw = Math.min(1, elapsed / duration)
      const f = raw * raw * (3 - 2 * raw)
      camera.position.lerpVectors(start, end, f)
      camera.position.y += lift * Math.sin(f * Math.PI)
      controls.target.lerpVectors(t0, t1, f)
      if (raw === 1) {
        anim = undefined
        set(v)
        status('idle')
        controls.update()
      }
    }
    request()
  }
  function zoom(k: number) {
    if (stage !== 'idle') return
    const diff = camera.position.clone().sub(controls.target)
    camera.position.copy(controls.target).addScaledVector(diff, k)
    controls.update()
    request()
  }
  function keys(e: KeyboardEvent) {
    if (stage !== 'idle') return
    if (['+', '=', '-'].includes(e.key)) zoom(e.key === '-' ? 1.2 : 0.83)
    else if (e.key.startsWith('Arrow')) {
      const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const y = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      const diff = camera.position.clone().sub(controls.target)
      if (e.shiftKey) {
        const move = new T.Vector3(x, 0, -y)
          .applyAxisAngle(up, controls.getAzimuthalAngle())
          .multiplyScalar(diff.length() * 0.04)
        controls.target.add(move)
        camera.position.add(move)
      } else {
        const s = new T.Spherical().setFromVector3(diff)
        s.theta += x * 0.09
        s.phi -= y * 0.08
        camera.position.setFromSpherical(s.makeSafe()).add(controls.target)
      }
      controls.update()
      request()
    } else return
    e.preventDefault()
  }
  let cleanupDebug: (() => void) | undefined
  let generation = 0
  function rebuild() {
    cleanupDebug?.()
    const version = ++generation
    free(scene)
    createWorld(scene, quality)
    const current = () => !dead && version === generation
    for (const spec of replacements) {
      import('./replacements')
        .then((m) => m.insertModel(scene, spec, current))
        .then(() => {
          if (current()) {
            renderer.shadowMap.needsUpdate = true
            request()
          }
        })
        .catch(console.warn)
    }
    renderer.shadowMap.needsUpdate = true
    size()
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
      import('./inspect').then(({ inspect }) => {
        if (!dead && version === generation) {
          cleanupDebug = inspect({
            scene,
            camera,
            renderer,
            request,
            target: controls.target,
            positions,
          })
          request()
        }
      })
    }
  }
  function lose(e: Event) {
    e.preventDefault()
    anim = undefined
    status('failed')
  }
  function resize() {
    const changedOrientation = width < height !== canvas.clientWidth < canvas.clientHeight
    size()
    if (destination === 'map' || stage === 'moving' || changedOrientation) go(destination, true)
  }
  const ro = new ResizeObserver(resize)
  canvas.addEventListener('keydown', keys)
  canvas.addEventListener('webglcontextlost', lose)
  controls.addEventListener('change', request)
  controls.addEventListener('start', () => canvas.focus({ preventScroll: true }))
  rebuild()
  set(view('map'))
  if (opt.intro && motion && destination === 'overview') go('overview', false, true)
  else go(destination, true)
  ro.observe(canvas)

  return {
    go,
    zoom,
    refresh: request,
    setMotion(on: boolean) {
      motion = on
      if (!on && anim) go(destination, true)
    },
    setQuality(q: Quality) {
      const next = resolveQuality(q)
      if (next !== quality) {
        quality = next
        rebuild()
      }
    },
    dispose() {
      dead = true
      cleanupDebug?.()
      cancelAnimationFrame(frame)
      ro.disconnect()
      canvas.removeEventListener('keydown', keys)
      canvas.removeEventListener('webglcontextlost', lose)
      controls.dispose()
      free(scene)
      renderer.dispose()
    },
  }
}
