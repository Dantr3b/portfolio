import * as T from 'three'
import { tracks } from '../../config/track-layouts'
import { site, building, plan } from '../../config/site-layout'
import { zones } from '../../config/camera-presets'
import { levelAt } from '../../config/elevation'
import { curve } from '../tracks/circuit'

interface Debug {
  scene: T.Scene
  camera: T.PerspectiveCamera
  renderer: T.WebGLRenderer
  request: () => void
  target: T.Vector3
  positions: T.Vector3[]
}
export function inspect({ scene, camera, renderer, request, target, positions }: Debug) {
  const root = new T.Group()
  scene.add(root)
  const panel = document.createElement('details')
  panel.open = true
  panel.style.cssText =
    'position:fixed;z-index:10;top:90px;left:8px;max-height:68vh;width:249px;overflow:auto;background:#111e;color:#eee;font:12px/1.65 monospace;padding:10px'
  panel.innerHTML = `<summary>Calage · développement</summary>
    <pre></pre>
    <label><input id="axes" type="checkbox" checked/> Axes et grille</label><br/>
    <label><input id="zones" type="checkbox" checked/> Zones et caméras</label><br/>
    <label><input id="curves" type="checkbox" checked/> Axes des pistes</label><br/>
    <label><input id="walls" type="checkbox" checked/> Volumes du bâtiment</label><br/>
    <label>Photo verticale 1 600 × 899
    <input type="file" accept="image/*"/></label>
    Opacité <input type="range" min="0" max="1" value=".43" step=".01"/><hr/>
    <select><option>Bâtiment</option>${zones.map((_, i) => '<option>Repère 0' + (i + 1) + '</option>').join('')}</select>
    <div></div>
    <button style="margin-top:12px;border:1px solid;padding:5px">Exporter le calage JSON</button>`
  document.body.append(panel)
  const pre = panel.querySelector('pre')!
  const model = scene.getObjectByName('Bâtiment principal')!
  const axes = new T.Group()
  const grid = new T.GridHelper(440, 220)
  grid.position.set(45, building.base + 0.23, 28)
  axes.add(grid, new T.AxesHelper(24))
  const markers = new T.Group(),
    lines = new T.Group(),
    walls = new T.BoxHelper(model, 0xffbb33)
  root.add(axes, markers, lines, walls)
  const pointMeshes = positions.map((point, i) => {
    const ball = new T.Mesh(new T.SphereGeometry(0.52), new T.MeshBasicMaterial({ color: '#ff6a29' }))
    ball.position.copy(point)
    const eye = new T.Mesh(new T.OctahedronGeometry(0.57), new T.MeshBasicMaterial({ color: '#6bd1ff' }))
    eye.position.set(...zones[i].eye)
    const path = new T.Line(
      new T.BufferGeometry().setFromPoints([point, eye.position]),
      new T.LineBasicMaterial({ color: '#6bd1ff' }),
    )
    markers.add(ball, eye, path)
    return { ball, path }
  })
  tracks.forEach((t) => {
    const points = curve(t.points, t.loop).getSpacedPoints(580)
    for (const point of points) point.y = levelAt(point.x, point.z)
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: '#fafa13' }),
    )
    line.position.y = 0.24
    lines.add(line)
  })
  for (const [key, obj] of Object.entries({ axes, zones: markers, curves: lines, walls })) {
    const input = panel.querySelector<HTMLInputElement>('#' + key)!
    input.onchange = () => {
      obj.visible = input.checked
      request()
    }
  }
  const opacity = panel.querySelector<HTMLInputElement>('[type=range]')!
  const image = new T.MeshBasicMaterial({
    transparent: true,
    opacity: +opacity.value,
    depthTest: false,
    depthWrite: false,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(1600 * site.scale, 899 * site.scale), image)
  const [x, z] = plan([800, 449.5])
  plane.position.set(x, building.base + 0.26, z)
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = 10
  plane.visible = false
  root.add(plane)
  opacity.oninput = () => {
    image.opacity = +opacity.value
    request()
  }
  const file = panel.querySelector<HTMLInputElement>('[type=file]')!
  file.onchange = () => {
    if (!file.files?.length) return
    const url = URL.createObjectURL(file.files[0])
    new T.TextureLoader().load(
      url,
      (map) => {
        URL.revokeObjectURL(url)
        image.map?.dispose()
        map.colorSpace = T.SRGBColorSpace
        image.map = map
        image.needsUpdate = true
        plane.visible = true
        request()
      },
      undefined,
      () => URL.revokeObjectURL(url),
    )
  }
  const select = panel.querySelector('select')!
  function fields() {
    const area = panel.querySelector('div')!
    area.replaceChildren()
    const i = select.selectedIndex - 1
    function number(label: string, value: number, edit: (v: number) => void) {
      const input = document.createElement('input')
      input.type = 'number'
      input.step = '.05'
      input.value = value.toFixed(3)
      input.style.width = '82px'
      const row = document.createElement('label')
      row.style.cssText = 'display:flex;justify-content:space-between;margin:3px 0'
      row.append(label, input)
      area.append(row)
      input.oninput = () => {
        if (!Number.isFinite(input.valueAsNumber)) return
        edit(input.valueAsNumber)
        walls.update()
        renderer.shadowMap.needsUpdate = true
        request()
      }
    }
    const position = i === -1 ? model.position : positions[i]
    for (const axis of ['x', 'y', 'z'] as const) {
      number(axis, position[axis], (v) => {
        position[axis] = v
        if (i >= 0) {
          pointMeshes[i].ball.position.copy(position)
          pointMeshes[i].path.geometry.setFromPoints([position, new T.Vector3(...zones[i].eye)])
        }
      })
      if (i < 0)
        number('Échelle ' + axis, model.scale[axis], (v) => (model.scale[axis] = Math.max(0.05, v)))
    }
    if (i < 0) number('Rotation Y (rad)', model.rotation.y, (v) => (model.rotation.y = v))
  }
  select.onchange = fields
  fields()
  panel.querySelector('button')!.onclick = () => {
    const a = document.createElement('a')
    const data = {
      site,
      building,
      transform: {
        position: model.position.toArray(),
        scale: model.scale.toArray(),
        yaw: model.rotation.y,
      },
      anchors: positions.map((p) => p.toArray()),
      view: { eye: camera.position.toArray(), target: target.toArray() },
      tracks,
    }
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = 'sarree-calage.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  let cursor = ''
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const print = (v: T.Vector3) =>
    v
      .toArray()
      .map((n) => n.toFixed(1))
      .join(' ')
  function pointer(e: PointerEvent) {
    ray.setFromCamera(
      new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
      camera,
    )
    const pt = ray.ray.intersectPlane(ground, new T.Vector3())
    if (pt) {
      for (let i = 0; i < 3; i++) {
        ground.constant = -levelAt(pt.x, pt.z)
        ray.ray.intersectPlane(ground, pt)
      }
      cursor = print(pt)
    }
  }
  const canvas = renderer.domElement
  canvas.addEventListener('pointermove', pointer)
  const interval = setInterval(() => {
    const stats = renderer.info.render
    pre.textContent = [
      'Œil   ' + print(camera.position),
      'Cible ' + print(target),
      'Sol   ' + cursor,
      stats.calls + ' appels · ' + stats.triangles + ' triangles',
    ].join('\n')
  }, 175)
  return () => {
    clearInterval(interval)
    panel.remove()
    canvas.removeEventListener('pointermove', pointer)
  }
}
