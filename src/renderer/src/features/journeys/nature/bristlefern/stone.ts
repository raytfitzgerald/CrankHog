import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import { FIRELIGHT, FIRES } from './firelight'

// What everything built on the coast is made of, all in one material: laid
// stone with moss and rain down it, slate, lit windows, timber, daub, thatch
// and cloth. masonry.ts says which a face is.

export interface StoneLook {
  name: string
  /** The stone's darkest and lightest. */
  dark: string
  light: string
  slate: string
  /** How much has grown on it, 0 to 1 and a little past. */
  moss: number
  /** Rubble, as poor men build, rather than cut blocks. */
  rubble?: boolean
  /** Torches and braziers near it light it up, and pale walls all round fill its shade with their own warm light. */
  streets?: boolean
  /** People rather than stone: each their own robe, on their own two feet. */
  folk?: { seconds: { value: number } }
}

/** Cloth, daub, boards and skin by number: a Mason's `hue`. */
const HUES = [
  '.50,.43,.31', '.42,.33,.20', '.36,.34,.30', '.47,.36,.24', '.30,.075,.05', '.07,.15,.10', '.08,.12,.21', '.36,.25,.07',
  '.45,.41,.33', '.13,.10,.075', '.42,.27,.19', '.17,.17,.17', '.27,.17,.09', '.055,.045,.04', '.23,.27,.17', '.62,.58,.50',
] as const

const HEAD = /* glsl */ `
varying vec3 vMade,vSpot,vOut;uniform vec3 stoneDark,stoneLight,slateCol;uniform float moss,fire;
float up=0.;vec3 glow=vec3(0.);
const vec3 HUE[${HUES.length}]=vec3[${HUES.length}](${HUES.map((h) => `vec3(${h})`).join(',')});
float dice(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// blocks in courses: how deep into its joint a spot is, and which block
vec3 blocks(vec2 u){
  vec2 b=u/vec2(1.05,.47);b.y+=.03*sin(u.x*.7);
  float row=floor(b.y),wide=.75+.6*dice(vec2(row,11.));b.x=b.x/wide+dice(vec2(row,3.))*7.;
  vec2 id=floor(b),f=fract(b);f+=(vec2(ns(u*5.),ns(u*6.+9.))-.5)*vec2(.07,.10);
  return vec3(smoothstep(-.008,.067,min(min(f.x,1.-f.x)*1.05*wide,min(f.y,1.-f.y)*.47)),id);
}
vec3 rubble(vec2 u){
  vec2 g=u*vec2(1.9,2.7),i=floor(g),f=fract(g),is=vec2(0.);float d1=9.,d2=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y)),e=i+o,p=o+vec2(dice(e),dice(e+37.))*.8+.1-f;float d=dot(p,p);
    if(d<d1){d2=d1;d1=d;is=e;}else if(d<d2)d2=d;
  }
  return vec3(smoothstep(.01,.10,(sqrt(d2)-sqrt(d1))*.3),is);
}`

const colour = (rough: boolean) => /* glsl */ `
{
  vec3 q=vSpot,N=normalize(vOut);
  vec2 u=abs(N.y)>.75?q.xz:(abs(N.x)>abs(N.z)?q.zy:q.xy);
  float dist=length(vWorld-eye),lod=exp(-dist/220.);vec3 c;int made=int(vMade.y+.5);vec3 hue=HUE[int(vMade.z+.5)];
  float n2=fb(u*.9),green=0.;
  if(made==0){
    // hue 1 is a stone nobody cut
    vec3 b=lod>.03&&vMade.z<.5?${rough ? 'rubble(u)' : 'blocks(u)'}:vec3(1.,0.,0.);float id=vMade.z<.5?dice(b.yz):fb(q.xy*.8+q.z);
    up=(b.x*.045+n2*.022+id*.02)*lod;
    c=mix(stoneDark,stoneLight,smoothstep(.3,.7,fb(u*.11)*.7+mix(.22,id*.45,lod)));
    c*=.72+.4*n2+.16*(dice(b.yz+7.)-.5)*lod+.05;c*=mix(.9,mix(.5,1.,b.x),lod);
    c*=1.-.42*smoothstep(.5,.68,fb(vec2(u.x*.9,u.y*.045)))*(1.-abs(N.y));
    green=smoothstep(.5,.68,fb(u*.23+9.)*.75+.35*smoothstep(.2,.9,N.y)+.2*n2)*moss;
  }else if(made==1){
    float round=fract(q.y*2.);up=-round*.03*lod;
    c=slateCol*(.62+.5*fb(u*.5)+.28*(dice(floor(vec2((q.x+q.z)*1.4+floor(q.y*2.)*.5,q.y*2.)))-.3)*lod)*mix(1.,.75+.35*round,lod);
    green=smoothstep(.55,.7,fb(u*.2+3.))*moss*.6;
  }else if(made==2)c=vec3(.012,.013,.016);
  else if(made==3){
    vec2 w=mat2(.707,.707,-.707,.707)*u*5.6,lead=abs(fract(w)-.5);
    c=vec3(.05,.035,.02);
    glow=mix(vec3(1.,.47,.13)*fire*(.55+.6*fb(u*1.7+3.)+.25*dice(floor(w))),vec3(.012),smoothstep(.40,.46,max(lead.x,lead.y))*mix(.5,1.,lod));
  }else if(made==4||made==9)c=hue*(.72+.4*fb(u*1.3));
  else if(made==5){float g=fb(vec2((abs(N.y)>.7?q.x:u.x)*9.,u.y*1.1));c=vec3(.085,.06,.04)*(.55+.9*g);up=g*.02*lod;}
  else if(made==6){
    float n3=fb(u*2.6);c=hue*(.62+.5*n3+.15*n2);up=n3*.03*lod;
    c=mix(c,hue*vec3(.42,.38,.32),smoothstep(.52,.72,fb(vec2(u.x*1.2,u.y*.16)+7.))*.75);
    c=mix(c,vec3(.16,.105,.07)*(.6+.8*n3),smoothstep(.64,.67,fb(u*.55+21.))*lod);
  }else if(made==7){
    vec2 b=vec2(abs(N.x)>abs(N.z)?q.z:q.x,q.y)/vec2(.34,.30);b.x+=dice(vec2(floor(b.y),5.))*.8;vec2 id=floor(b),f=fract(b);
    float e=smoothstep(0.,.16,f.y)*smoothstep(0.,.08,min(f.x,1.-f.x));up=(e*.012-f.y*.02+dice(id)*.012)*lod;
    c=mix(vec3(.085,.075,.068),vec3(.19,.155,.125),mix(.5,dice(id),lod))*mix(.8,mix(.35,1.,e),lod)*(.7+.5*fb(u*.4));
    green=smoothstep(.48,.66,fb(q.xz*.33+q.y*.2+3.))*moss*1.1;
  }else if(made==8){
    float s=fb(vec2((abs(N.x)>abs(N.z)?q.z:q.x)*11.,q.y*1.1));up=s*.05*lod;
    c=mix(vec3(.12,.095,.055),vec3(.34,.27,.16),s)*(.65+.55*fb(q.xz*.5+q.y*.3));green=smoothstep(.53,.68,fb(q.xz*.4+9.))*.8*moss;
  }else{
    float bd=(abs(N.y)>.7?q.x:(abs(N.x)>abs(N.z)?q.z:q.x))/.24,f=fract(bd);
    c=mix(vec3(.095,.072,.052),vec3(.20,.155,.115),dice(vec2(floor(bd),2.)))*(.6+.7*fb(vec2(bd*3.1,q.y*.9)))*mix(1.,smoothstep(0.,.1,min(f,1.-f)),lod*.8);
  }
  c=mix(c,vec3(.075,.105,.03)*(.6+.9*n2),clamp(green,0.,1.));
  diffuseColor.rgb=c*vMade.x;
}`

/** Each block stands out of its joints, by how the height drawn above changes from one pixel to the next. */
const FACING = /* glsl */ `
if(up!=0.){
  vec3 px=dFdx(vWorld),py=dFdy(vWorld);vec3 nw=normalize(cross(px,py));if(dot(nw,eye-vWorld)<0.)nw=-nw;
  vec3 r1=cross(py,nw),r2=cross(nw,px);float det=dot(px,r1);
  vec3 g=sign(det)*(dFdx(up)*r1+dFdy(up)*r2);
  normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz/max(abs(det),1e-6)*.8);
}`

/** Someone shifting from foot to foot and looking about, or walking: life is their beat, their robe and how fast they go. */
const FOLK = {
  head: /* glsl */ `attribute vec3 made,life;uniform float seconds;varying vec3 vMade,vSpot,vOut;
    vec3 swayed(inout vec3 n){
      vec3 p=position;float t=seconds,f=life.x,walk=step(.01,life.z),up=p.y;
      float look=(sin(t*.31+f)+sin(t*.53+f*2.3))*.35*smoothstep(1.4,1.55,up)*(1.-.6*walk);
      float turn=look+sin(t*.17+f*3.)*.12*(1.-walk);
      mat2 r=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));p.xz=r*p.xz;n.xz=r*n.xz;
      float step1=t*life.z*4.6+f;
      p.x+=up*(sin(t*.7+f*5.)*.022*(1.-walk)+sin(step1)*.03*walk);
      p.y+=abs(sin(step1))*.035*walk;
      p.z+=sin(step1)*.07*sign(p.x)*smoothstep(.9,0.,up)*walk+(smoothstep(.7,.95,up)*smoothstep(1.35,1.1,up)*smoothstep(.12,.3,p.z))*.05*sin(t*1.9+f*4.);
      return p;
    }`,
  normal: 'vec3 at1=swayed(objectNormal);',
  vertex: 'transformed=at1;vMade=vec3(made.x/127.,made.y,made.z<.5?life.y:made.z);vSpot=position+vec3(life.x*3.,0.,0.);',
  end: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vOut=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;',
}

export function stoneMaterial(shared: CountryUniforms, fire: { value: number }, look: StoneLook): THREE.MeshLambertMaterial {
  return countryMaterial(
    shared,
    {
      name: look.folk ? 'coast-folk' : `coast-stone-${look.rubble ? 'rubble' : 'cut'}${look.streets ? '-streets' : ''}`,
      uniforms: {
        fire,
        stoneDark: { value: new THREE.Color(look.dark) },
        stoneLight: { value: new THREE.Color(look.light) },
        slateCol: { value: new THREE.Color(look.slate) },
        moss: { value: look.moss },
        ...(look.streets && { fires: FIRES }),
        ...look.folk,
      },
      ...(look.folk
        ? { vertexHead: FOLK.head, vertexNormal: FOLK.normal, vertex: FOLK.vertex, vertexEnd: FOLK.end }
        : { vertexHead: 'attribute vec3 made;varying vec3 vMade,vSpot,vOut;', vertex: 'vMade=vec3(made.x/127.,made.yz);vSpot=position;vOut=normal;' }),
      head: look.streets ? `${HEAD.replace('uniform float moss,fire;', 'uniform float moss;')}${COUNTRY_PLACE}${FIRELIGHT}` : HEAD,
      colour: colour(!!look.rubble),
      facing: FACING,
      light: `reflectedLight.directDiffuse+=glow;${look.streets ? 'float dusk=smoothstep(.42,.1,toSun.y);reflectedLight.indirectDiffuse*=mix(vec3(1.72,1.32,1.18),vec3(3.5,2.2,1.5),dusk);reflectedLight.directDiffuse+=diffuseColor.rgb*firelight(vWorld);' : ''}`,
    },
    { side: THREE.DoubleSide },
  )
}
