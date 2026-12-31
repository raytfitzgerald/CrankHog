// The cliffs' rock, for the ground, the stacks and the arch alike: dark beds a
// little on the tilt, cracked upright, with lichen on top, and wet and weedy
// where the sea reaches. `w` is metres east, up and north, `n` the way it faces.

export const ROCK = /* glsl */ `
vec3 coastRock(vec3 w,vec3 n,float dist,out float ht){
  vec2 Q=abs(n.x)>abs(n.z)?vec2(w.z,w.y):vec2(w.x,w.y);if(abs(n.y)>.8)Q=w.xz;
  float n1=fb(w.xz/90.+w.y/140.),n2=fb(Q/vec2(23.,31.)),near=exp(-dist/220.);
  float tl=w.y*.9+w.x*.13+w.z*.08+n2*5.;
  float band=ns(vec2(tl/9.,n1*3.))*.5+ns(vec2(tl/3.1,n2*3.))*.32+ns(vec2(tl/.8,n2*9.))*.14*near;
  float col=mix(fb(Q/vec2(11.,46.)+3.),fb(vec2(Q.x/4.4,Q.y/33.)+n1),.6),jn=fb(Q/vec2(1.5,7.)+n1*2.),fin=mix(.5,fb(Q*1.6),near);
  vec3 c=mix(vec3(.045,.05,.055),vec3(.205,.20,.185),smoothstep(.22,.78,band*.55+n2*.25+col*.25));
  c=mix(c,c*vec3(1.25,1.,.78),smoothstep(.45,.7,n1));
  c*=.5+.5*col+.42*jn+.35*fin;
  c*=1.-.6*(smoothstep(.5,.34,col)*.8+smoothstep(.42,.30,jn)*.5*exp(-dist/500.));
  c=mix(c,vec3(.36,.35,.27)*(.6+.7*fin),smoothstep(.6,.72,fb(Q/2.3+5.))*.4*smoothstep(8.,22.,w.y));
  c=mix(c,vec3(.42,.42,.38),smoothstep(.63,.76,fb(vec2(Q.x/3.,Q.y/11.)+3.))*.35*smoothstep(12.,30.,w.y));
  float wet=1.-smoothstep(2.,7.5+n2*5.,w.y);c*=1.-.55*wet;
  c=mix(c,vec3(.035,.05,.022),wet*smoothstep(.4,.6,fb(Q/1.8+2.))*.7);
  ht=col*1.6+jn*.7+band*1.1+fin*.35;return c;
}`
