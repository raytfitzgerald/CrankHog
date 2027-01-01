import * as THREE from 'three'
import { COUNTRY_PLACE, HAZE, NOISE, type CountryUniforms } from '../country-shaders'
import type { SkyUniforms } from '../sky-and-water'
import type { Strata } from './strata'

/**
 * The canyon's river, slow and green. What it shows is worked out rather than drawn a second time: sky above the skyline
 * the worker measured on either bank, sunlit rock and cottonwoods below it (core/nature/rustback/river.ts).
 */
export const riverMaterial = (shared: CountryUniforms, sky: SkyUniforms, s: Strata, seconds: { value: number }): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...sky, bounce: s.bounce, seconds },
    vertexShader: /* glsl */ `
      attribute vec4 about;attribute float along;varying vec4 vAbout;varying float vAlong;varying vec3 vWorld,vFlow;
      void main(){vAbout=about;vAlong=along;vFlow=normal;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader: /* glsl */ `
      ${NOISE}${HAZE}${COUNTRY_PLACE}
      varying vec4 vAbout;varying float vAlong;varying vec3 vWorld,vFlow;
      uniform float seconds;uniform vec3 top,mid,horizon,bounce,sunCol,deep;
      void main(){
        vec3 v=eye-vWorld;float d=length(v);v/=d;
        vec2 f=normalize(vFlow.xz+1e-5),P=placeOf(vWorld).xy;
        // carried along by the stream, smooth in places and ruffled in others
        vec2 q=vec2(dot(vWorld.xz-frame.xz,vec2(-f.y,f.x)),vAlong-seconds*.7);
        float ruffle=(.25+.75*smoothstep(.42,.68,fb(P/47.)))*exp(-d/420.);
        vec2 w=vec2(ns(q*vec2(1.1,.55))-.5+(ns2(q*vec2(2.9,1.7)+seconds*.2)-.5)*.6,ns(q*vec2(.8,1.2)+9.)-.5+(ns2(q*vec2(3.7,2.3)-seconds*.25)-.5)*.6)*ruffle;
        vec3 N=normalize(vec3(w.x*.085,1.,w.y*.12));
        vec3 r=reflect(-v,N);r.y=abs(r.y);
        vec2 h=normalize(r.xz+1e-5);float side=dot(h,vec2(f.y,-f.x));
        float up=atan(r.y,length(r.xz))/1.5708,line=mix(min(vAbout.x,vAbout.y)*.55,side>0.?vAbout.x:vAbout.y,abs(side));
        // the bank's own shape, broken up
        vec2 b=P+h*70.;
        line*=.78+.5*fb(b/61.);
        vec3 skies=mix(mix(horizon,mid,smoothstep(0.,.25,up)),top,smoothstep(.2,.8,up));
        float t=clamp(up/max(line,.001),0.,1.);
        vec3 rock=bounce*(.5+.75*fb(vec2(b.x+b.y,up*260.)/9.))*mix(.7,1.15,t)*1.5;
        rock=mix(rock,vec3(.115,.135,.035)*(.5+1.1*ns2(b/5.)),smoothstep(.34,.12,t+(fb(b/23.)-.5)*.5)*.85);
        vec3 R=mix(rock,skies,smoothstep(line-.012,line+.03,up));
        float fr=clamp((.03+.97*pow(1.-max(dot(N,v),0.),4.2))*1.12,0.,.95);
        float depth=vAbout.w;
        vec3 body=mix(vec3(.40,.235,.115),vec3(.070,.165,.120),smoothstep(.05,.7,depth))*(.38+.75*vAbout.z*deep);
        vec3 c=mix(body,R,fr);
        c+=sunCol*pow(max(dot(r,toSun),0.),380.)*2.2*vAbout.z;
        gl_FragColor=vec4(hazed(c,vWorld),clamp(max(smoothstep(.0,.42,depth)*.94,fr*smoothstep(0.,.08,depth)),0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
