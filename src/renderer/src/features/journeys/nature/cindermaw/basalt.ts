// Black rock: what a boulder on the island, or the arch in the sea, is painted with. Wants `vTone`.

export const BASALT = /* glsl */ `
  {vec3 q3=vWorld-frame.xyz;vec3 wn=normalize(vNormal);vec2 q=abs(wn.y)>.6?q3.xz:(abs(wn.x)>abs(wn.z)?q3.zy:q3.xy);
  float a=fb(q*1.7),b=fb(q*8.);
  vec3 rock=mix(vec3(.030,.029,.031),vec3(.095,.082,.076),a*.7+b*.45);
  rock=mix(rock,vec3(.16,.075,.04),smoothstep(.56,.75,fb2(q*1.3+7.))*.55);
  rock=mix(rock,vec3(.07,.105,.025),smoothstep(.5,.68,fb2(q*2.3))*smoothstep(.2,.8,wn.y)*.65*step(vTone.r,vTone.g*1.02));
  diffuseColor.rgb=rock*1.25*vTone;
  vec2 g=vec2(fb((q+vec2(.04,0.))*8.),fb((q+vec2(0.,.04))*8.))-b;
  normal=normalize(wn-(abs(wn.y)>.6?vec3(g.x,0.,g.y):(abs(wn.x)>abs(wn.z)?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.)))*2.6);}`
