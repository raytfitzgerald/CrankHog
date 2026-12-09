import * as THREE from 'three'

// Hair that isn't paint: a ponytail out the back of the helmet. It's built
// round its tie (the group's origin; +Z forward, Y up, metres), falling down
// and a touch back along HANG. The rig turns the whole group each frame so it
// hangs with gravity standing still and streams back with speed.

/** The way the tail falls from the tie, as built. */
export const HANG = new THREE.Vector3(0, -1, -0.12).normalize()

/** How long the tail is, m. */
const LENGTH = 0.25

/** How thick the tail is a share `t` of the way down it, m: gathered at the tie, full, then to a point. */
const thickness = (t: number) => 0.017 + 0.011 * Math.sin(Math.min(1, t / 0.6) * Math.PI * 0.9) - 0.012 * Math.max(0, (t - 0.55) / 0.45) ** 1.5

export function buildPonytail(colour: string): THREE.Group {
  const g = new THREE.Group()
  const hair = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8 })
  // out from the head a little, then down, with a slight curl at the end
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.025, -0.028),
    new THREE.Vector3(0, -0.09, -0.042),
    new THREE.Vector3(0, -0.17, -0.038),
    new THREE.Vector3(0, -LENGTH, -0.02),
  ])
  const rings = 24
  const sides = 12
  const geo = new THREE.TubeGeometry(path, rings, 1, sides)
  // TubeGeometry is one radius all the way: give each ring its own, a little flatter side to side
  const p = geo.getAttribute('position')
  const c = new THREE.Vector3()
  for (let i = 0; i <= rings; i++) {
    path.getPointAt(i / rings, c)
    const r = thickness(i / rings)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r * 0.85, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r)
    }
  }
  geo.computeVertexNormals()
  const tail = new THREE.Mesh(geo, hair)
  // where it's gathered, and the band round it
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), hair)
  knot.scale.set(1, 0.85, 0.8)
  knot.position.set(0, -0.004, 0.004)
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 6, 18), new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.6 }))
  tie.position.set(0, -0.022, -0.022)
  tie.rotation.x = Math.PI / 2 - 0.5
  g.add(tail, knot, tie)
  return g
}
