import type { BeastKind } from '@core/nature/cindermaw-herds'

// What bends on each animal, worked out in the vertex shader: `p` is the point
// as sculpted (facing +z, y up), `n` its normal, `ph` where in its stride or
// stroke it is and `go` how much it's at it.

/** Wings, bent up by one angle at the shoulder (sh from the middle) and another toward the tip (over len m). */
const wings = (sh: number, len: number, held: string, beat: string) => /* glsl */ `
  float X=abs(p.x)-${sh};
  if(X>0.){
    float s=sign(p.x),k=smoothstep(.05,.95,X/${len});
    float a=${held}+sin(ph)*${beat}*go,b=a+(${held}*-1.3+sin(ph-1.1)*${beat}*.9*go)*k,m=mix(a,b,.55);
    float y=p.y-.03;
    p.x=s*(${sh}+X*cos(m)-y*sin(b));p.y=.03+X*sin(m)+y*cos(b);
    float c=cos(b),q=sin(b)*s;n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c);
  }`

export const MOTION: Readonly<Record<BeastKind, string>> = {
  crab: /* glsl */ `
  float leg=smoothstep(.095,.15,abs(p.x))*step(p.z,.1);
  float w=ph+p.z*70.+step(0.,p.x)*3.1;
  p.y+=leg*max(0.,sin(w))*.028*go;p.z+=leg*cos(w)*.016*go;p.y+=.005*sin(ph*2.)*go;`,
  // it raises its front flippers together and heaves; its head comes up for the breather
  turtle: /* glsl */ `
  float f=smoothstep(.3,.75,abs(p.x))*step(0.,p.z);
  p.z+=f*sin(ph)*.20*go;p.y+=f*(max(0.,cos(ph))*.16*go);
  float h=smoothstep(.45,.7,p.z)*(1.-smoothstep(.12,.3,abs(p.x)));p.y+=h*(.06*(1.-go)+.02*sin(ph)*go);`,
  iguana: /* glsl */ `
  float h=smoothstep(.16,.34,p.z);p.y+=h*(.035*abs(sin(ph))*go);
  float t=smoothstep(-.2,-.92,p.z);p.x+=t*(lean*.22+.05*sin(ph*.3+p.z*4.)*go)+t*t*lean*.16;p.x+=h*lean*.05;`,
  boar: /* glsl */ `
  float l=smoothstep(.46,.1,p.y)*step(p.z,.42);
  float w=ph+(p.x*p.z>0.?0.:3.1416);
  p.z+=l*sin(w)*.15*go;p.y+=l*max(0.,cos(w))*.05*go;
  float h=smoothstep(.3,.72,p.z);p.y-=h*(1.-go)*(.13+.03*sin(ph*1.6));p.y+=.012*sin(ph*2.)*go;`,
  piglet: /* glsl */ `
  float l=smoothstep(.17,.04,p.y)*step(p.z,.16);
  float w=ph+(p.x*p.z>0.?0.:3.1416);
  p.z+=l*sin(w)*.06*go;p.y+=l*max(0.,cos(w))*.022*go;
  float h=smoothstep(.12,.28,p.z);p.y-=h*(1.-go)*(.045+.012*sin(ph));p.y+=.008*sin(ph*2.)*go;`,
  macaw: wings(0.045, 0.52, '.16', '.62'),
  frigate: wings(0.05, 1.14, '.13', '.42'),
  // it arches over as it leaps, and its tail beats
  dolphin: /* glsl */ `
  float b=.16*sin(ph)+.10,t=smoothstep(-.2,-1.2,p.z);
  p.y-=b*p.z*p.z*.5;p.y+=t*.12*sin(ph*3.);n.yz=vec2(n.y+n.z*b*p.z,n.z-n.y*b*p.z*-1.);`,
}
