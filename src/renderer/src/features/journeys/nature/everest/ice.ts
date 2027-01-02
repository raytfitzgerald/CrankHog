// The glacier's ice, for the ground's cracks and the broken blocks alike: blue
// where it's been cut open, in the layers each winter laid down, crazed with
// fine cracks, frosted where the air has been at it. `Q` is metres along a face
// and up it, `w` metres east, up and north.

export const ICE = /* glsl */ `
vec3 glacierIce(vec3 w,vec2 Q,float dist,float deep,out float ht){
  float near=exp(-dist/90.),mid=exp(-dist/420.);
  float n1=fb(w.xz/37.+w.y/61.),n2=fb2(Q/vec2(5.3,3.1)+n1*4.);
  // a dirty line for every summer
  float l=w.y*1.15+(w.x*.21-w.z*.13)+n1*9.+n2*.9;
  // (here and there, and never as far along: all over, they're a zebra's)
  float some=smoothstep(.42,.66,fb2(Q/vec2(13.,8.)+n1*5.+2.));
  float year=mix(.5,ns(vec2(l/1.9+n2*1.7,n1*9.+Q.x/23.)),.35+.65*some),thin=ns2(vec2(l/.42+n2*3.,n1*7.+Q.x/6.));
  float facet=fb(Q/vec2(2.3,3.7)+n1*3.),chip=mix(.5,fb2(Q*1.9),near);
  vec3 c=mix(vec3(.13,.34,.48),vec3(.47,.68,.77),smoothstep(.22,.74,facet*.55+n2*.3+year*.18));
  c=mix(c,vec3(.80,.89,.93),smoothstep(.52,.72,year*.3+n2*.5+chip*.3)*.8);
  c=mix(c,c*vec3(.66,.72,.74),smoothstep(.62,.76,thin)*.42*mid*some);
  // crazed all over, and split right through here and there
  float a=abs(fb(Q/vec2(1.1,1.7)+n2)-.5),b=abs(fb2(Q/vec2(.37,.55))-.5),s=abs(fb(Q/vec2(7.,15.)+3.)-.5);
  float crack=smoothstep(.030,.0,a)*.6*mid+smoothstep(.035,.0,b)*.38*near+smoothstep(.016,.0,s)*.85*mid;
  c=mix(c,vec3(.05,.24,.38),min(crack,.9));
  // bubbles and frost
  c=mix(c,vec3(.90,.94,.96),smoothstep(.60,.78,fb2(Q*vec2(.8,1.1)+9.))*.55);
  c*=mix(.82,1.12,chip);
  c=mix(c,vec3(.02,.13,.26),deep);
  ht=facet*1.5+year*.5+chip*.3-crack*.7;
  return c;
}`
