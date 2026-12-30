import { grounds } from '../objects/grounds'
import { podium } from '../objects/podium'
import type { Scene } from 'three'
import type { Graphics } from '../../config/graphics-settings'
import { landscape, light } from '../environment/landscape'
import { circuit } from '../tracks/circuit'
import { clubhouse } from '../buildings/clubhouse'
export function createWorld(scene: Scene, graphics: Graphics) {
  light(scene, graphics)
  landscape(scene, graphics)
  circuit(scene, graphics)
  clubhouse(scene)
  podium(scene)
  grounds(scene)
}
