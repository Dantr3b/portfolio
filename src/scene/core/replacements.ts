import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Replacement } from '../../config/models'

/** Preserve the procedural mesh until its optional replacement is ready. */
export async function insertModel(scene: T.Scene, spec: Replacement, current: () => boolean) {
  const group = scene.getObjectByName(spec.group)
  if (!group || !current()) return
  const gltf = await new GLTFLoader().loadAsync(spec.url)
  const model = gltf.scene
  if (!current()) {
    model.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          Object.values(m).forEach((v) => {
            if (v instanceof T.Texture) v.dispose()
          })
          m.dispose()
        }
      }
    })
    return
  }
  model.position.set(...(spec.offset ?? [0, 0, 0]))
  model.rotation.y = spec.yaw ?? 0
  model.scale.setScalar(spec.scale ?? 1)
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  group.children.forEach((child) => {
    child.visible = false
  })
  group.add(model)
}
