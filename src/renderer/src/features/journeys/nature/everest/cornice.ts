import { pathAt, type RoadPath } from '@core/nature'
import { corniceAt } from '@core/nature/everest/blocks'
import { SOUTH_SUMMIT_M } from '@core/nature/everest'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'

// The Cornice Traverse: snow the wind has curled out over the Kangshung Face,
// on the right of the way from the South Summit to the top.

/** Right of the way and up from it: over the lip, and back under it. */
const LIP = [[1.1, -0.06], [2.0, 0.1], [3.1, 0.42], [4.2, 0.66], [5.2, 0.66], [5.9, 0.4], [6.05, 0], [5.6, -0.42], [4.8, -0.95], [3.9, -1.9], [3.3, -3.6], [3.2, -6]] as const
const STEP_M = 1.2

export function cornice(path: RoadPath, topM: number, u: CountryUniforms): THREE.Mesh {
  const start = SOUTH_SUMMIT_M - 24
  const from = pathAt(path, start)
  const position: number[] = []
  const idx: number[] = []
  const firm: number[] = []
  const rows = Math.ceil((topM - 8 - start) / STEP_M)
  for (let r = 0; r <= rows; r++) {
    const m = start + r * STEP_M
    const p = pathAt(path, m)
    const k = corniceAt(m)
    LIP.forEach(([right, up], i) => {
      const out = 1.1 + (right - 1.1) * (0.35 + 0.65 * k) + Math.sin(m * 1.7 + i) * 0.05
      const high = up > 0 ? up * k - 0.3 * (1 - k) : up
      position.push(p.x + Math.cos(p.heading) * out - from.x, p.z + high - from.z, -(p.y - Math.sin(p.heading) * out - from.y))
      // it comes out of the ridge's own snow: nothing of it at its inner edge or at either end
      firm.push(Math.min(1, i / 2) * Math.min(1, r / 8, (rows - r) / 8))
      if (r > 0 && i > 0) {
        const [a, b] = [(r - 1) * LIP.length + i, r * LIP.length + i]
        idx.push(a - 1, a, b - 1, a, b, b - 1)
      }
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('firm', new THREE.Float32BufferAttribute(firm, 1))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(
    g,
    countryMaterial(
      u,
      {
        name: 'everest-cornice',
        vertexHead: 'attribute float firm;varying float vFirm;',
        vertex: 'vFirm=firm;',
        head: `varying float vFirm;uniform sampler2D shade;uniform float boxM,sunBack,bare;${COUNTRY_PLACE}`,
        facing: /* glsl */ `
          vec3 at=placeOf(vWorld);float near1=exp(-length(vWorld-eye)/60.);
          float w=fb(vec2(at.x/2.1+at.y/9.,at.z/.5)),s=fb2(vec2(at.z*3.1,at.y/7.));
          vec2 e=vec2(at.x/2.1+at.y/9.,at.z/.5);normal=normalize(normalize(normal)+vec3(fb(e+vec2(.06,0.))-w,(fb(e+vec2(0.,.2))-w)*1.5,0.)*1.6*near1);
          float under=smoothstep(.1,-.5,normal.y);
          diffuseColor.rgb=mix(vec3(.87,.90,.935),vec3(.58,.72,.84),under*.8+.2*smoothstep(.55,.7,s));
          // where it starts it's the ridge's own snow, lit as the ridge is: a thin clear skin drew a line along it, and crumbs drew streaks
          float own=smoothstep(.95,.4,vFirm)*step(0.,normal.y);vec2 gn=texture2D(shade,at.xy/boxM+.5).ba*2.-1.;
          normal=normalize(mix(normal,vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y),own));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.765,.815,.885),vec3(.905,.92,.935),smoothstep(.28,.68,fb(at.xy/14.))),own);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3),bare);
          if(vFirm<.35+.22*(fb(at.xy*.7)-.5))discard;`,
        light: 'reflectedLight.directDiffuse*=sunBack;reflectedLight.indirectDiffuse+=vec3(.01,.04,.07)*under;',
      },
      { side: THREE.DoubleSide },
    ),
  )
  mesh.position.set(from.x, from.z, -from.y)
  // it throws none of its own: the part of it that's left out would, and that lay along the ridge in rags
  mesh.receiveShadow = true
  return mesh
}
