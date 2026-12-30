import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ appType: 'custom', server: { middlewareMode: true, hmr: false } })
try {
  const { tracks } = await server.ssrLoadModule('/src/config/track-layouts.ts')
  const { curve } = await server.ssrLoadModule('/src/scene/tracks/circuit.ts')
  const { levelAt } = await server.ssrLoadModule('/src/config/elevation.ts')
  const { building, local, paths, podium, trackFenceZ } = await server.ssrLoadModule(
    '/src/config/site-layout.ts',
  )
  const check = (actual, expected, name) =>
    assert.ok(
      Math.abs(actual - expected) < 1e-6,
      name + ' at ' + actual + ' m, expected ' + expected + ' m',
    )
  const top = building.base
  const road = curve(paths[3]).getSpacedPoints(325)
  for (const track of tracks) {
    const path = curve(track.points, track.loop)
    const high = ['mini', 'junior', 'stands-enfant'].includes(track.name)
    const ramp = ['stands', 'sortie', 'paddock', 'retour-paddock'].includes(track.name)
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000
      const p = path.getPointAt(t),
        d = path.getTangentAt(t)
      for (const side of [-1, 0, 1]) {
        const w = (side * track.width) / 2
        const height = levelAt(p.x - d.z * w, p.z + d.x * w)
        if (!ramp) check(height, high ? top : 0, track.name)
        else if (i === 0 || i === 1000) check(height, i === 0 ? top : 0, track.name)
        else assert.ok(height >= 0 && height <= top, track.name)
      }
      if (high) {
        const clearance = track.width / 2 + 1.4 + (track.name === 'mini' ? 0.26 : 0.79)
        assert.ok(
          road.every((q) => p.distanceToSquared(q) > clearance ** 2),
          'service road intersects ' + track.name,
        )
      }
    }
  }
  for (const [x, z] of [
    [0, 0],
    [10, 6],
    [-20, 9],
    [-15, 23],
    [23, 10],
    [49, 14.5],
    [14, 20.5],
    [38, 20],
  ])
    check(levelAt(...local(x, z)), top, 'upper platform')
  check(levelAt(...local(0, building.stepsStart)), top, 'first step')
  check(
    levelAt(...local(0, building.stepsStart + building.stepCount * building.tread)),
    0,
    'foot of stairs',
  )
  check(levelAt(...local(podium.x, podium.z)), 0, 'podium')
  assert.ok(podium.z > trackFenceZ && Math.cos(podium.yaw) > 0.999, 'podium should face the track')
  console.log('Verified track edges, ramps, service road, forecourt, paddock and podium')
} finally {
  await server.close()
}
