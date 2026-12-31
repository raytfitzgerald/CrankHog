import { CITY } from '@core/nature/bristlefern-shape'
import type * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { SkyUniforms } from '../sky-and-water'
import { FIRELIGHT, FIRES } from './firelight'
import { COBBLES } from './ground'

// The road round the coast: dark asphalt still wet from the last shower, the
// sky lying in its puddles, and through the city and the castle no asphalt at
// all but cobbles, worn into two ruts and trodden with mud.

/** Where the cobbles stop: past the castle's sea gate, m along the lap. */
export const COBBLES_TO_M = 32_443

export const coastRoad = (shared: CountryUniforms, { top, mid, horizon }: SkyUniforms, fire: { value: number }): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'coast-road',
    uniforms: { top, mid, horizon, fire, fires: FIRES },
    vertexHead: 'varying vec2 vRoad;',
    vertex: 'vRoad=uv;',
    vertexEnd: 'gl_Position.z-=.024*max(0.,1.-12./max(gl_Position.w,.01));',
    head: /* glsl */ `
      varying vec2 vRoad;uniform sampler2D shade;uniform float boxM,sunBack,bare;uniform vec3 top,mid,horizon;
      float rPool=0.,rTown=0.;
      ${COUNTRY_PLACE}${COBBLES}${FIRELIGHT}`,
    colour: /* glsl */ `
      float e=abs(vRoad.x)+(ns(vRoad*vec2(1.,.3))-.5)*.12,far=length(vWorld-eye);
      float town=smoothstep(${(CITY.from - 8).toFixed(1)},${(CITY.from + 1).toFixed(1)},vRoad.y+ns(vRoad*3.)*3.)*(1.-smoothstep(${COBBLES_TO_M.toFixed(1)},${(COBBLES_TO_M + 6).toFixed(1)},vRoad.y+ns(vRoad*3.)*3.));
      if(e+(ns2(vRoad*24.)-.5)*.3>mix(2.7,3.1,town))discard;
      // where the wet lies: the hollows, longest along the ruts
      float dip=fb(vRoad*vec2(.42,.13)+3.)*.62+fb(vRoad*vec2(1.7,.9))*.38;
      vec3 c=vec3(.082,.085,.092)*(.7+.35*ns(vRoad*38.)+.45*fb(vRoad*vec2(.9,.12)));
      float damp=smoothstep(.36,.56,dip);
      c*=mix(1.15,.62,damp);
      rPool=smoothstep(.585,.66,dip+(ns2(vRoad*9.)-.5)*.03)*smoothstep(2.5,2.1,e);
      float px=fwidth(vRoad.x);
      float line=smoothstep(.06+px,.05-min(px,.04),abs(abs(vRoad.x)-2.3))*(.4+.6*smoothstep(.2,.42,ns2(vRoad*vec2(14.,5.))))*min(1.,.11/max(px,.001));
      c=mix(c,vec3(.62,.63,.6),line*.75);
      c=mix(c,vec3(.17,.15,.105)*(.6+.8*ns2(vRoad*31.)),smoothstep(2.42,2.6,e));
      c=mix(c,vec3(.075,.10,.03)*(.6+.7*ns2(vRoad*17.)),smoothstep(2.2,2.65,e+(fb(vRoad*.6)-.5)*.9)*.7);
      if(town>0.){
        float st,fine=exp(-far/60.);vec3 b=cobbles(vRoad,fine,st)*(.6+.75*fb(vRoad*vec2(.5,.2)));
        float rut=smoothstep(.42,.1,abs(abs(vRoad.x)-.85));
        float mud=smoothstep(.46,.62,fb(vRoad*vec2(.5,.16)+7.)+rut*.09);
        b=mix(b,vec3(.075,.056,.036)*(.6+.8*fb(vRoad*vec2(3.,1.2))),mud*.78);
        // straw
        b=mix(b,vec3(.34,.27,.13),smoothstep(.74,.82,ns2(vRoad*vec2(31.,6.)))*smoothstep(.54,.68,fb(vRoad*.33+11.))*fine*.35);
        c=mix(c,b,town);rTown=town;
        rPool=mix(rPool,smoothstep(.60,.63,dip+rut*.05)*mud,town);
      }
      diffuseColor.rgb=mix(mix(c,c*.35,rPool),vec3(.16),bare*.5);rPool*=1.-bare;`,
    light: /* glsl */ `
      float inSun=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r*sunBack;
      // a low sun never gets down between the houses, further off than the shadows are drawn
      if(rTown>0.){reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(2.7,1.75,1.2),rTown*smoothstep(.42,.1,toSun.y));inSun*=mix(1.,smoothstep(.1,.42,toSun.y),rTown);reflectedLight.directDiffuse+=diffuseColor.rgb*firelight(vWorld)*rTown/max(inSun,.02);}
      reflectedLight.directDiffuse*=inSun;
      {
        // the sky in the wet, stronger the lower it's looked across
        vec3 v=normalize(eye-vWorld);float F=.03+.97*pow(1.-max(v.y,0.),5.);
        float wet=max(rPool,.16);
        vec3 sky=mix(horizon,mid,smoothstep(0.,.3,v.y));
        reflectedLight.indirectDiffuse+=sky*F*wet*.62*(1.-bare);
        #if NUM_DIR_LIGHTS>0
        vec3 l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
        float glint=max(dot(reflect(-v,vec3(0.,1.,0.)),l),0.);
        reflectedLight.directDiffuse+=directionalLights[0].color*(pow(glint,18.)*.035*(1.-rPool)+pow(glint,420.)*.4*rPool)*inSun;
        #endif
      }`,
  })
