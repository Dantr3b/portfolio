import { building, site } from './site-layout'

const cos = Math.cos(site.yaw),
  sin = Math.sin(site.yaw)
function smooth(t: number) {
  t = Math.max(0, Math.min(t, 1))
  return t * t * (3 - 2 * t)
}

// Constant slope through the middle, rounded transitions at the ends.
function ramp(t: number) {
  const edge = 0.12
  if (t <= 0) return 0
  if (t >= 1) return 1
  if (t < edge) return (t * t) / (2 * edge * (1 - edge))
  if (t > 1 - edge) return 1 - (1 - t) ** 2 / (2 * edge * (1 - edge))
  return (t - edge / 2) / (1 - edge)
}

// Horizontal datum at the adult tracks. Work in the building's frame so the
// retaining walls, the six steps and the two pit ramps share the same edges.
export function levelAt(worldX: number, worldZ: number) {
  const x = worldX * cos - worldZ * sin
  const z = worldX * sin + worldZ * cos
  const west = smooth((x + 25) / 8)
  const pits = 1 - ramp((z - (21.6 + 2.3 * west)) / (6.7 - 1.15 * west))
  const steps =
    1 - Math.min(1, Math.max(0, (z - building.stepsStart) / (building.tread * building.stepCount)))
  const apron = pits + (steps - pits) * smooth((x + 10.85) / 1.8)
  // The paddock platform ends at the fence line above the main track.
  const bank = 1 - smooth((z - 21.7) / 5.5)
  const frontage = apron + (bank - apron) * smooth((x - 11.15) / 3.8)
  const ends = smooth((x + 149) / 22) * (1 - smooth((x - 51) / 17))
  return building.base * frontage * ends
}
