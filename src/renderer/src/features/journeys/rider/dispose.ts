// Letting go of what a 3D layer put on the GPU. The layer draws into the map's own WebGL context, which outlives it,
// so its renderer going away frees none of the buffers and textures its meshes left there: they're freed here.
import * as THREE from 'three'

/**
 * Frees every mesh under `root`: its geometry, its materials and their textures, and an instanced mesh's own
 * buffers. Anything under an object in `keep` is left alone (it belongs to something that frees it itself). A texture
 * shared with a layer still drawing is only uploaded again the next time that layer uses it.
 */
export function disposeTree(root: THREE.Object3D, keep: readonly THREE.Object3D[] = []): void {
  const skip = new Set(keep)
  const visit = (o: THREE.Object3D) => {
    if (skip.has(o)) return
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose()
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) disposeMaterial(m)
      if (o instanceof THREE.InstancedMesh) o.dispose()
    }
    for (const c of o.children) visit(c)
  }
  visit(root)
}

function disposeMaterial(m: THREE.Material): void {
  for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
  m.dispose()
}
