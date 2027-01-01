import type * as THREE from 'three'

// A material's shader is made by whatever is first drawn with it, and the
// picture stops while it is. So each of the canyon's that could turn up
// mid-ride is drawn with once as the view opens, on a shape too small to see.

/** Frames to wait first: what's drawn before the scene has its lights gets shaders nothing after it can use. */
const WAIT = 3

/** Each frame: draws them once, and into the shadows if they throw one, then never again. Their shapes have no size. */
export function drawEarly(meshes: readonly THREE.Mesh[]): () => void {
  let frame = 0
  for (const mesh of meshes) {
    mesh.frustumCulled = mesh.visible = false
    let [drawn, thrown] = [false, !mesh.castShadow]
    const done = () => void (mesh.visible = !(drawn && thrown))
    mesh.onAfterRender = () => {
      drawn = true
      done()
    }
    mesh.onAfterShadow = () => {
      thrown = true
      done()
    }
  }
  return () => {
    if (frame <= WAIT && ++frame > WAIT) for (const mesh of meshes) mesh.visible = true
  }
}
