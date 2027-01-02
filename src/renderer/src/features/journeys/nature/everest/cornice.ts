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
/** How far right of the way the ridge's light is read for the lip, m: short of its crest, which faces away past it. */
const CREST_M = -2

export function cornice(path: RoadPath, topM: number, u: CountryUniforms): THREE.Group {
  const start = SOUTH_SUMMIT_M - 24
  const from = pathAt(path, start)
  const position: number[] = []
  const idx: number[] = []
  const firm: number[] = []
  const over: number[] = []
  /** The ridge's own snow beside each point, as placeOf has it: past the crest the land under the lip faces away, and lit as that is there was a line along it at sunset. */
  const home: number[] = []
  const rows = Math.ceil((topM - 8 - start) / STEP_M)
  for (let r = 0; r <= rows; r++) {
    const m = start + r * STEP_M
    const p = pathAt(path, m)
    const k = corniceAt(m)
    LIP.forEach(([right, up], i) => {
      const out = 1.1 + (right - 1.1) * (0.35 + 0.65 * k) + Math.sin(m * 1.7 + i) * 0.05
      const high = up > 0 ? up * k - 0.3 * (1 - k) : up
      position.push(p.x + Math.cos(p.heading) * out - from.x, p.z + high - from.z, -(p.y - Math.sin(p.heading) * out - from.y))
      // it comes out of the ridge's own snow: nothing of it at its inner edge, at either end, or where the wind has left next to none
      firm.push(Math.min(1, i / 2) * Math.min(1, r / 8, (rows - r) / 8) * Math.max(0, Math.min(1, (k - 0.1) * 4)))
      over.push(i)
      const beside = Math.min(out, CREST_M)
      home.push(p.x + Math.cos(p.heading) * beside, p.y - Math.sin(p.heading) * beside)
      if (r > 0 && i > 0) {
        const [a, b] = [(r - 1) * LIP.length + i, r * LIP.length + i]
        idx.push(a - 1, a, b - 1, a, b, b - 1)
      }
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('firm', new THREE.Float32BufferAttribute(firm, 1))
  g.setAttribute('over', new THREE.Float32BufferAttribute(over, 1))
  g.setAttribute('home', new THREE.Float32BufferAttribute(home, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // drawn twice: all that's solid, then what fades into the ridge over it, or the near end of the fading hides the far end
  const material = (fades: boolean) =>
    countryMaterial(
      u,
      {
        name: fades ? 'everest-cornice-edge' : 'everest-cornice',
        vertexHead: 'attribute float firm,over;attribute vec2 home;varying float vFirm,vOver;varying vec2 vHome;',
        vertex: 'vFirm=firm;vOver=over;vHome=home;',
        head: `varying float vFirm,vOver;varying vec2 vHome;uniform sampler2D shade,plain;uniform float boxM,sunBack,bare;${COUNTRY_PLACE}`,
        facing: /* glsl */ `
          vec3 at=placeOf(vWorld);float near1=exp(-length(vWorld-eye)/60.);
          float w=fb(vec2(at.x/2.1+at.y/9.,at.z/.5)),s=fb2(vec2(at.z*3.1,at.y/7.));
          vec2 e=vec2(at.x/2.1+at.y/9.,at.z/.5);normal=normalize(normalize(normal)+vec3(fb(e+vec2(.06,0.))-w,(fb(e+vec2(0.,.2))-w)*1.5,0.)*1.6*near1);
          float under=smoothstep(-.15,-.75,normal.y);
          diffuseColor.rgb=mix(vec3(.87,.90,.935),vec3(.58,.72,.84),under*.8+.2*smoothstep(.55,.7,s));
          // wherever it comes out of the ridge it's the ridge's own snow, lit as nearly level snow is (facing as the land does there it was a dark sheet at sunset), and only its lip has a light of its own
          float own=1.-smoothstep(5.,6.5,vOver);vec2 gn=texture2D(shade,vHome/boxM+.5).ba*2.-1.;
          normal=normalize(mix(normal,vec3(-abs(gn.x)*.45,1.,-gn.y*.3),own));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.765,.815,.885),vec3(.905,.92,.935),smoothstep(.28,.68,fb(at.xy/14.))),own);
          // and the wind has carved it as it has the ridge (ground.ts): smooth, it was a white sheet laid on the snow
          float top=smoothstep(.15,.6,normal.y),far=length(vWorld-eye);vec2 S=vec2(at.x/3.4+at.y/21.,at.y/.62)/32.;
          float carved=(texture2D(noise,S+vec2(0.,.35/32.)).b-texture2D(noise,S).b)*1.9*exp(-far/130.)*smoothstep(.35,.6,texture2D(plain,at.xy/1504.+.21875).b);
          normal=normalize(normal+vec3(0.,0.,carved*1.36)*top);
          diffuseColor.rgb*=mix(1.,.86+.2*texture2D(noise,at.xy/118.4).b+.1*(texture2D(noise,at.xy/25.6).r-.5),exp(-far/90.)*top);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3),bare);
          // it comes up out of the ridge little by little, so there's no edge where the two meet
          diffuseColor.a=smoothstep(.3,.95,vFirm+.2*(fb(at.xy*.7)-.5));if(${fades ? 'diffuseColor.a<.02||diffuseColor.a>=.99' : 'diffuseColor.a<.99'})discard;`,
        light: 'reflectedLight.directDiffuse*=sunBack*mix(1.,smoothstep(.04,.96,texture2D(shade,vHome/boxM+.5).r),own);reflectedLight.indirectDiffuse+=vec3(.01,.04,.07)*under;',
      },
      { side: THREE.DoubleSide, transparent: fades, depthWrite: !fades, forceSinglePass: true },
    )
  const both = new THREE.Group()
  for (const fades of [false, true]) {
    const mesh = new THREE.Mesh(g, material(fades))
    // it throws no shadow of its own: the part of it that's left out would, and that lay along the ridge in rags
    mesh.receiveShadow = true
    both.add(mesh)
  }
  both.position.set(from.x, from.z, -from.y)
  return both
}
