import type * as THREE from 'three'
import { CITY_IN, CITY_OUT } from '@core/nature/bristlefern'
import { CASTLE } from '@core/nature/bristlefern-shape'
import { countryMaterial, COUNTRY_PLACE, type CountryUniforms } from '../country-shaders'
import { MIRROR_REACH, type GroundUniforms } from '../ground-material'
import { FIRELIGHT, FIRES } from './firelight'
import type { CoastOwn } from './light'

// The coast's ground: moss and needles under the trees, wind-combed turf on
// the cliff tops, bedded rock down them, shingle where the sea reaches, and
// cobbles in the city and the castle. It's most of a frame's work, so nothing
// is looked up where it wouldn't show.

const f = (n: number) => n.toFixed(2)

/** Laid stones, for the ground's courts and the street alike. `q` metres, `st` how far onto a stone. */
export const COBBLES = /* glsl */ `
vec3 cobbles(vec2 q,float fine,out float st){
  vec2 c=q/vec2(.42,.3);c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),e=fract(c)-.5;
  st=smoothstep(.52,.36,max(abs(e.x),abs(e.y)*1.05));
  float own=texture2D(noise,(id+.5)/32.).r;
  return mix(vec3(.115,.108,.095),vec3(.27,.25,.22),own)*mix(.75,mix(.35,1.,st),fine);
}`

/** Where the ground is paved: the castle's courts, the way to its bridge, and the old city. */
const PAVED = /* glsl */ `
float box(vec2 p,vec2 h){vec2 d=abs(p)-h;return max(d.x,d.y);}
float paved(vec2 P){
  vec2 c=P-vec2(${f(CASTLE.x)},${f(CASTLE.y)});
  if(abs(c.x)<700.&&c.y>-300.&&c.y<1320.){
    float court=smoothstep(3.,-3.,min(min(box(c-vec2(13.,0.),vec2(68.,94.)),min(box(c-vec2(10.,210.),vec2(58.,108.)),box(c-vec2(0.,250.),vec2(9.,160.)))),box(c-vec2(0.,-90.),vec2(9.,133.))));
    vec2 a=P-vec2(${f(CITY_IN.x)},${f(CITY_IN.y)});
    float along=dot(a,vec2(${f(Math.sin(CITY_IN.heading))},${f(Math.cos(CITY_IN.heading))}));
    float mid=${f(CITY_IN.x)}+${f(CITY_OUT.x - CITY_IN.x)}*clamp(-a.y/${f(CITY_IN.y - CITY_OUT.y)},0.,1.);
    float city=smoothstep(-4.,2.,along)*smoothstep(-3172.,-3164.,P.y)*smoothstep(-2250.,-2270.,P.y)*smoothstep(262.,235.,P.x-mid);
    return max(court,city*.96);
  }
  return 0.;
}`

export const coastGround = (shared: CountryUniforms, u: GroundUniforms, own: CoastOwn, mirror: boolean): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: mirror ? 'coast-mirror' : 'coast',
    uniforms: { ...u, ...own, ...(!mirror && { fires: FIRES }) },
    vertexHead: 'attribute vec4 about;varying vec2 vAbout;varying vec3 vFace;',
    vertex: `
      vAbout=about.xy;vFace=normal;
      {vec4 w0=modelMatrix*vec4(position,1.);transformed.y+=about.z*smoothstep(.75,1.,length(w0.xz-eye.xz)/(about.w*${mirror ? MIRROR_REACH.toFixed(3) : '1.'}));}`,
    head: /* glsl */ `
      varying vec2 vAbout;varying vec3 vFace;
      uniform sampler2D shade,hollows,plain,cover;uniform float boxM,sunBack,bare;
      float gSun=1.,gOpen=1.,gWet=0.,gLaid=0.;
      ${COUNTRY_PLACE}${COBBLES}${PAVED}${mirror ? '' : FIRELIGHT}
      const bool FINE=${String(!mirror)};
      vec2 dX,dY,pX,pY;
      vec4 face(vec2 p,vec2 by){return textureGrad(plain,p/by/32.,dX/by/32.,dY/by/32.);}
      vec4 near(vec2 p,float k){return textureGrad(noise,p*k/32.,pX*k/32.,pY*k/32.);}
      vec4 above(vec2 p,float k){return textureGrad(plain,p*k/32.,pX*k/32.,pY*k/32.);}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec2 P=at.xy;float H=at.z;
      vec3 aX=dFdx(at),aY=dFdy(at);pX=aX.xy;pY=aY.xy;
      float dist=length(vWorld-eye);
      vec4 A=texture2D(shade,P/boxM+.5),M=texture2D(cover,P/boxM+.5);
      vec2 gn=A.ba*2.-1.;
      vec3 broad=vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y);
      vec3 N=normalize(mix(normalize(vFace),broad,smoothstep(500.,1600.,dist)*.7));
      if(H<-2.2){diffuseColor.rgb=vec3(.02);normal=normalize((viewMatrix*vec4(N,0.)).xyz);}
      else{
      float slope=1.-N.y,gully=clamp((A.g*255.-128.)/127.,-1.,1.);
      float hollow=clamp((texture2D(hollows,P/boxM+.5).r*255.-128.)/127.,-1.,1.);
      float n1=above(P,1./140.).b,n2=above(P+vec2(133.,133.),1./19.).b;
      vec4 q3=near(P,1./2.7);float n3=q3.b;
      float fine=exp(-dist/90.);
      float n4=FINE&&dist<400.?near(P,1./.35).r:.5;
      float wood=M.r,sea=M.g*1020.;
      float rocky=smoothstep(.17,.32,slope+(n2-.5)*.14+(n3-.5)*.05);
      bool ew=abs(N.x)>abs(N.z);
      vec2 F=ew?vec2(P.y,H):vec2(P.x,H);dX=ew?aX.yz:aX.xz;dY=ew?aY.yz:aY.xz;
      float stony=0.,col=.5;vec3 rock=vec3(.1);
      if(rocky>0.){
        // beds of dark stone a little on the tilt, cracked upright
        vec2 w1=face(F,vec2(23.,31.)).ba,w2=face(F+3.,vec2(5.,36.)).ba,w3=face(F,vec2(1.5,7.)).ba;
        float tl=H*.9+P.x*.13+P.y*.08+w1.x*5.,dt=1./9./32.;
        vec2 tx=vec2(aX.z*.9+aX.x*.13+aX.y*.08,0.)*dt,ty=vec2(aY.z*.9+aY.x*.13+aY.y*.08,0.)*dt;
        float band=textureGrad(plain,vec2(tl/9.,n1*3.)/32.,tx,ty).r*.55+textureGrad(plain,vec2(tl/3.1,w1.x*3.)/32.,tx*2.9,ty*2.9).r*.42;
        col=w2.x;stony=w3.x;float fin=mix(.5,w3.y,exp(-dist/300.));
        rock=mix(vec3(.045,.05,.055),vec3(.215,.21,.195),smoothstep(.22,.78,band*.55+w1.x*.25+col*.25));
        rock=mix(rock,rock*vec3(1.25,1.,.78),smoothstep(.45,.7,n1));
        rock*=.5+.5*col+.42*stony+.35*fin;
        rock*=1.-.6*(smoothstep(.5,.34,col)*.8+smoothstep(.42,.30,stony)*.5*exp(-dist/500.));
        rock=mix(rock,vec3(.40,.40,.33)*(.6+.7*fin),smoothstep(.6,.74,face(F+5.,vec2(2.6,6.)).b)*.4*smoothstep(8.,24.,H));
        float weed=1.-smoothstep(2.,7.5+w1.x*5.,H);rock*=1.-.5*weed;
        rock=mix(rock,vec3(.035,.05,.022),weed*smoothstep(.4,.6,w3.y)*.7);
      }
      vec3 moss=mix(vec3(.040,.068,.012),vec3(.115,.158,.03),n3)*(.55+.8*mix(.5,n4,fine));
      vec3 g=vec3(0.);
      if(wood<1.){
        // sea turf: cropped, yellow-green to straw
        g=mix(vec3(.070,.110,.028),vec3(.19,.20,.066),smoothstep(.3,.72,n1*.45+n2*.6));
        g=mix(g,vec3(.19,.15,.07),smoothstep(.55,.72,above(P+77.,1./7.).b)*.5);
        g*=.55+.75*n3;if(FINE&&dist<400.)g*=mix(1.,.6+.8*near(P*vec2(1.,.72),7.).r,fine);
      }
      if(wood>.15){
        // under the trees: moss, needles, black earth
        vec3 duff=mix(vec3(.035,.024,.014),vec3(.10,.065,.035),n4*.6+n3*.4);
        vec3 fl=mix(moss,duff,smoothstep(.42,.62,above(P+13.,1./4.3).b*.7+n2*.3));
        // from far off, the crowns' own roof
        float far=smoothstep(300.,1100.,dist);
        if(far>0.){
          vec2 c0=above(P,1./9.).ba;
          vec3 roof=mix(vec3(.010,.022,.012),vec3(.052,.082,.026),smoothstep(.3,.72,c0.x))*(.6+.9*above(P,1./60.).b);
          fl=mix(fl,roof,far);
          vec2 cg=vec2(above(P+vec2(3.,0.),1./9.).b,above(P+vec2(0.,3.),1./9.).b)-c0.x;
          N=normalize(N+vec3(-cg.x,0.,cg.y)*3.2*far*exp(-dist/6000.)*(1.-rocky*.6));
        }
        g=mix(g,fl,smoothstep(.15,.6,wood));
      }
      // the road's worn edge
      g=mix(g,mix(vec3(.13,.115,.09),vec3(.24,.22,.18),n4)*(.7+.5*n3),smoothstep(4.6,3.,vAbout.x+(n3-.5)*2.)*.85);
      float laid=0.;
      if(H>30.&&dist<2500.){
        laid=paved(P)*(1.-rocky*.7);
        if(laid>0.){
          float st;vec3 cob=cobbles(P,fine,st)*(.65+.6*n2);
          // mud and straw trodden into the street, moss in the seams
          cob=mix(cob,vec3(.085,.066,.044)*(.6+.8*n3),smoothstep(.48,.66,above(P+31.,1./6.).b)*.7);
          cob=mix(cob,moss,smoothstep(.55,.7,n2+.15*(1.-st))*.5);
          g=mix(g,cob,laid);
        }
      }
      // shingle and sand
      float shore=(1.-smoothstep(3.2,6.5,H+(n2-.5)*3.))*(1.-smoothstep(60.,130.,sea));
      if(shore>0.){
        vec3 sand=mix(vec3(.21,.185,.15),vec3(.33,.30,.245),n3);
        if(FINE&&dist<200.)sand*=.85+.3*mix(.5,near(P,9.).r,fine);
        sand=mix(sand,vec3(.12)*(.6+.9*near(P,2.7).r),smoothstep(.52,.64,n2+H*.03)*.7);
        float wet=1.-smoothstep(.4,1.9,H+(n2-.5)*.8);sand*=1.-.52*wet;gWet=wet*shore;
        g=mix(g,sand,shore);
      }
      g=mix(g,rock,rocky*(1.-laid));
      // moss creeps over rock in the shade of the wood
      g=mix(g,moss*.8,rocky*smoothstep(.2,.7,wood)*smoothstep(.42,.62,n3*.5+n2*.6)*.75*smoothstep(.75,.45,slope));
      diffuseColor.rgb=mix(g,vec3(.30,.30,.31)*(.45+.7*n3),bare);
      gSun=A.r;
      gOpen=(1.-clamp(hollow,0.,1.)*.35)*(1.-clamp(gully*1.3,0.,1.)*.4)*(1.+max(-gully,0.)*.15);
      gLaid=laid;
      // thin light under the trees
      gOpen*=mix(1.,.62,wood*smoothstep(260.,60.,dist)*smoothstep(5.,16.,vAbout.x));
      if(FINE){
        if(dist<2600.){vec2 g1=vec2(above(P+vec2(1.3,0.),1./3.9).b,above(P+vec2(0.,1.3),1./3.9).b)-above(P,1./3.9).b;N=normalize(N+vec3(-g1.x,0.,g1.y)*mix(1.4,2.2,rocky)*(1.-.7*gWet)*(1.-.6*laid)*exp(-dist/900.));}
        if(rocky>0.&&dist<2400.){
          vec2 by=vec2(3.4,2.6);float f0=face(F,by).b;
          vec2 g2=vec2(face(F+vec2(.8,0.),by).b-f0,face(F+vec2(0.,.8),by).b-f0)*exp(-dist/800.)*(1.-smoothstep(1800.,2400.,dist));
          N=normalize(N+(ew?vec3(0.,-g2.y,g2.x):vec3(-g2.x,-g2.y,0.))*rocky*3.2);
        }
        if(dist<80.){
          float k=exp(-dist/22.)*(1.-smoothstep(60.,80.,dist));
          vec2 g3=vec2(near(P+vec2(.05,0.),2.).b,near(P+vec2(0.,.05),2.).b)-near(P,2.).b;
          N=normalize(N+vec3(-g3.x,0.,g3.y)*3.2*k);
          diffuseColor.rgb*=1.+k*.75*(near(P,3.6).b-.5);
        }
      }
      normal=normalize((viewMatrix*vec4(N,0.)).xyz);
      }`,
    light: /* glsl */ `
      reflectedLight.directDiffuse*=gSun*sunBack;reflectedLight.indirectDiffuse*=gOpen;
      // what the walls and the torches give back once the sun's low
      if(gLaid>0.){reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(2.9,1.75,1.15),gLaid*smoothstep(.42,.1,toSun.y));${mirror ? '' : 'reflectedLight.directDiffuse+=diffuseColor.rgb*firelight(vWorld)*gLaid;'}}
      if(gWet>0.){vec3 v=normalize(vViewPosition),h=normalize(v+directionalLights[0].direction);
        reflectedLight.directDiffuse+=directionalLights[0].color*pow(max(dot(normal,h),0.),34.)*gWet*.12*gSun*sunBack;
        reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*gWet*.06*pow(1.-max(dot(normal,v),0.),3.);}`,
  })
