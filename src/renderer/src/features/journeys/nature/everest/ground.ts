import { CREVASSES } from '@core/nature/everest'
import type * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import { MIRROR_REACH, type GroundUniforms } from '../ground-material'
import { ICE } from './ice'

// Everest's ground: where there's snow and where there's rock is as it's seen
// from above (the picture after the heights in its file, core/nature/everest),
// broken up finer by how steep it is. Wind-packed snow, fluted faces, hard blue
// ice where the glacier's steep or cut open, grey rubble on the ice at Base
// Camp, and dark rock in beds with the Yellow Band through them.

export interface EverestOwn {
  [name: string]: { value: unknown }
  cover: { value: THREE.Texture | null }
  seconds: { value: number }
}

/**
 * Snow blowing over the ground, 0 to about half: long soft streamers going east with the wind, in gusts. Most at the South Col
 * and over it, some in the Western Cwm and on the Lhotse Face, none down in the icefall.
 */
const DRIFT = /* glsl */ `
      float drifting(vec3 at,float t){
        float where=smoothstep(6050.,6250.,at.z)*.55+smoothstep(7000.,7900.,at.z)*.45;
        if(where<=0.)return 0.;
        vec2 p=at.xy+vec2(0.,at.z*.6);
        float gust=smoothstep(.40,.62,texture2D(noise,vec2(p.x-t*7.,p.y)/1900.).b);
        float a=texture2D(noise,vec2((p.x-t*5.5)/9.,p.y/1.5)/32.).b,b=texture2D(noise,vec2((p.x-t*8.)/4.,p.y/.7)/32.).a;
        return where*gust*smoothstep(.46,.78,a*.65+b*.4)*.5*exp(-length(vWorld-eye)/120.);
      }`

export const everestGround = (shared: CountryUniforms, _: GroundUniforms, own: EverestOwn, mirror: boolean): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: mirror ? 'everest-ground-mirror' : 'everest-ground',
    uniforms: { cover: own.cover, seconds: own.seconds },
    vertexHead: 'attribute vec4 about;varying vec2 vAbout;varying vec3 vFace;',
    vertex: `
      vAbout=about.xy;vFace=normal;
      {vec4 w0=modelMatrix*vec4(position,1.);transformed.y+=about.z*smoothstep(.75,1.,length(w0.xz-eye.xz)/(about.w*${mirror ? MIRROR_REACH.toFixed(3) : '1.'}));}`,
    head: /* glsl */ `
      varying vec2 vAbout;varying vec3 vFace;
      uniform sampler2D shade,hollows,plain,cover;uniform float seconds;uniform float boxM,sunBack,bare;uniform vec3 deep;
      float gLeaf=0.,gDrift=0.,gSun=1.,gOpen=1.,gSnow=0.,gIce=0.,gDist=0.;
      ${COUNTRY_PLACE}${ICE}${DRIFT}
      vec2 dX,dY,pX,pY;
      vec4 face(vec2 p,vec2 by){return textureGrad(plain,p/by/32.,dX/by/32.,dY/by/32.);}
      vec4 near(vec2 p,float k){return textureGrad(noise,p*k/32.,pX*k/32.,pY*k/32.);}
      vec4 nearFace(vec2 p,vec2 by){return textureGrad(noise,p/by/32.,dX/by/32.,dY/by/32.);}
      // loose stones, each of its own shade and standing proud of the next: which way it faces, and how far in from its edge
      vec2 pick2(vec2 i){vec3 q=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
      vec4 stones(vec2 p){
        vec2 i=floor(p),f=p-i,o1=vec2(0.),id=i;float d1=9.,d2=9.;
        for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec2 c=vec2(float(a),float(b)),r=pick2(i+c),v=c+.15+.7*r-f;
          float an=r.x*6.3,l=max(abs(dot(v,vec2(cos(an),sin(an)))),abs(dot(v,vec2(-sin(an),cos(an))))*(.7+.5*r.y))*.75+length(v)*.3;
          if(l<d1){d2=d1;d1=l;o1=v;id=i+c;}else if(l<d2)d2=l;}
        vec2 k=pick2(id+7.);
        return vec4(-o1*(.5+k.x)+(k-.5)*.9,smoothstep(0.,.16,d2-d1),k.y);
      }
      vec2 gStone=vec2(0.);
      vec4 above(vec2 p,float k){return textureGrad(plain,p*k/32.,pX*k/32.,pY*k/32.);}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec2 P=at.xy;float H=at.z;
      pX=dFdx(P);pY=dFdy(P);
      float dist=length(vWorld-eye);gDist=dist;
      vec4 A=texture2D(shade,P/boxM+.5),C=texture2D(cover,P/boxM+.5);
      vec2 gn=A.ba*2.-1.;vec3 broad=vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y);
      // beside the way the snow's shape is the slope's own: lit by the small squares it's drawn in, its edge came out in teeth
      float bank=smoothstep(.5,2.2,vAbout.x)*smoothstep(42.,20.,vAbout.x)*smoothstep(6250.,6500.,H)*.72;
      vec3 N=normalize(mix(normalize(vFace),broad,max(bank,smoothstep(300.,1100.,dist))));
      float slope=1.-N.y;
      float gully=(A.g*255.-128.)/127.;
      float hollow=(texture2D(hollows,P/boxM+.5).r*255.-128.)/127.;
      float n1=texture2D(plain,P/9920.).b,n2=texture2D(plain,P/1504.+.21875).b;
      // (where one way of laying it over the rock meets the other the rock's split, one face from the next: grain by grain it looked like crumbs)
      vec3 lie=normalize(N+broad*1.5);float turned=abs(lie.x)*(1.+(texture2D(noise,vec2(P.x+P.y*.6,H)/61.).b-.5)*.5)-abs(lie.z);
      bool ew=turned>0.;float split=dist<400.?smoothstep(.022+1.5*fwidth(turned),0.,abs(turned)):0.;
      vec2 F=ew?vec2(P.y,H):vec2(P.x,H);
      {vec3 a=dFdx(vWorld),b=dFdy(vWorld);dX=ew?vec2(-a.z,a.y):vec2(a.x,a.y);dY=ew?vec2(-b.z,b.y):vec2(b.x,b.y);}
      float wall=smoothstep(.20,.40,slope);
      float n3=mix(dist<700.?near(P,1./6.3).b:above(P,1./6.3).b,face(F,vec2(4.9,2.9)).b,wall);
      float fine=1.-smoothstep(500.,900.,dist),close=exp(-dist/260.);
      float n4=fine>0.?mix(.5,mix(near(P,1./.9).r,nearFace(F,vec2(.45)).r,wall),fine):.5;

      // beds of rock, dipping north, broken by joints
      float tl=H*.86+.34*P.y-.12*P.x+n1*150.+n2*70.;
      vec3 tX=dFdx(vec3(tl,n1,n2)),tY=dFdy(vec3(tl,n1,n2));
      float band=textureGrad(plain,vec2(tl/83.,n1*3.)/32.,vec2(tX.x/83.,tX.y*3.)/32.,vec2(tY.x/83.,tY.y*3.)/32.).r*.55
        +textureGrad(plain,vec2(tl/29.,n2*4.)/32.,vec2(tX.x/29.,tX.z*4.)/32.,vec2(tY.x/29.,tY.z*4.)/32.).r*.33;
      if(dist<1100.)band+=(textureGrad(plain,vec2(tl/3.3,1.)/32.,vec2(tX.x/105.6,0.),vec2(tY.x/105.6,0.)).r-.5)*.3*exp(-dist/300.);
      float joint=face(F,vec2(11.,37.)).a;

      // what the sky sees from above says snow or rock, the slope and the joints say just where the line goes
      // (and what's trodden keeps its snow)
      // the icefall is ice to its walls, whatever lay on it the day the picture was taken
      float fall=smoothstep(190.,110.,vAbout.x)*smoothstep(5440.,5490.,H)*smoothstep(6150.,6060.,H);
      C.g=max(C.g,fall);C.r=max(C.r,fall*.78);C.a*=1.-fall;
      // (but over the bands of bare rock the way is over the rock)
      float crossing=max(smoothstep(7592.,7606.,H)*smoothstep(7738.,7724.,H),smoothstep(7784.,7796.,H)*smoothstep(7878.,7866.,H))*smoothstep(90.,40.,vAbout.x);
      float seen=C.r-C.a*.52+smoothstep(4.5,1.2,vAbout.x)*.5*(1.-C.a)*(1.-crossing)-crossing*.34;
      vec2 fl=vec2(F.x/21.+n2*1.4,F.y/390.+n1*4.),flX=vec2(dX.x/21.+tX.z*1.4,dX.y/390.+tX.y*4.)/32.,flY=vec2(dY.x/21.+tY.z*1.4,dY.y/390.+tY.y*4.)/32.;
      float flute=textureGrad(plain,fl/32.,flX,flY).r*.6+textureGrad(plain,vec2(F.x/8.+n2,F.y/150.)/32.,vec2(dX.x/8.+tX.z,dX.y/150.)/32.,vec2(dY.x/8.+tY.z,dY.y/150.)/32.).g*.4;
      float hold=(seen-.43)*2.3+(.34-slope)*1.25+hollow*.25+gully*.55+(flute-.5)*.55*wall-(band-.45)*.5*wall-(joint-.5)*.45*wall+(n3-.5)*.5+(n4-.5)*.28+(mix(near(P,2.7).a,nearFace(F,vec2(.37)).a,wall)-.5)*.5*fine*exp(-dist/120.);
      // further off the same broken edge, at a size that can be seen from there
      if(dist>500.){float w1=face(F,vec2(64.,150.)).a,w2=face(F,vec2(170.,90.)).b;hold+=((w1-.5)*.9+(w2-.5)*.4)*smoothstep(500.,2600.,dist)*smoothstep(.06,.24,slope);
        hold+=smoothstep(900.,4000.,dist)*(.17-slope)*.9*smoothstep(5600.,6400.,H);}
      // what was dug out for Camp Three is snow all the way in
      hold+=smoothstep(26.,14.,vAbout.x)*smoothstep(7188.,7204.,H)*smoothstep(7290.,7270.,H)*1.1;
      float snow=smoothstep(mix(-.07,-.015,exp(-dist/90.)),mix(.10,.035,exp(-dist/90.)),hold);
      // ledges: every bed that's out of the wall keeps a line of it
      snow=max(snow,smoothstep(.57,.70,band*.62+(1.-joint)*.25+gully*.3+(n3-.5)*.3+seen*.18)*wall*smoothstep(.72,.5,slope)*.9);
      float flows=C.g*(1.-smoothstep(.07,.17,1.-broad.y)*(1.-fall)),falls=C.b;
      // hard ice: the steep of the glacier with the snow blown off it, and every wall that's been cut
      float cut=flows*smoothstep(.16,.36,slope+(n3-.5)*.1)*(1.-smoothstep(500.,1300.,dist)*.85);
      float glaze=smoothstep(6700.,6900.,H)*smoothstep(7560.,7400.,H)*smoothstep(.06,.14,slope)*smoothstep(.38,.52,face(F,vec2(46.,120.)).b*.6+above(P,1./150.).b*.4)*smoothstep(.3,.5,seen);
      float ice=max(cut,glaze*.42*exp(-dist/420.))*smoothstep(.2,.45,seen+falls*.6);

      vec3 all=vec3(0.);float rockHt=0.;
      float stone=1.-max(snow,ice);
      if(stone>.003){
        float slab=face(F,vec2(61.,97.)).a,r1=face(F,vec2(21.,13.)).b;
        // schist below, limestone over it, black where it's wet or overhung
        vec3 rock=mix(vec3(.050,.046,.046),vec3(.225,.195,.165),smoothstep(.22,.78,band*.42+slab*.36+n2*.2-gully*.2));
        rock=mix(rock,rock*vec3(1.16,.96,.80),smoothstep(.4,.7,face(F,vec2(50.,90.)).b)*.7);
        // the Yellow Band: over the Lhotse Face, and higher up round the top itself
        float crown=smoothstep(1500.,900.,length(P-vec2(3140.,-1690.)));
        float yh=mix(7662.,8330.,crown)+(n2-.5)*120.,yd=abs(H-yh+(band-.5)*70.);
        float yellow=smoothstep(mix(165.,90.,crown),mix(118.,60.,crown),yd)*smoothstep(7200.,7350.,H)*mix(1.,.55,crown);
        vec3 lime=mix(vec3(.40,.25,.085),vec3(.78,.56,.27),smoothstep(.25,.75,band*.6+r1*.45));
        rock=mix(rock,lime,yellow*mix(.96,.45,crown));
        rock*=mix(1.,.5,smoothstep(7700.,7790.,H)*smoothstep(8150.,7990.,H)*(1.-crown));
        // the grey limestone the top's made of
        rock=mix(rock,mix(vec3(.10,.10,.105),vec3(.27,.265,.26),smoothstep(.25,.75,band*.6+slab*.4)),smoothstep(8450.,8560.,H)*.9);
        rock*=.58+.55*joint+.4*(r1-.45)+.55*(n3-.45)*exp(-dist/1000.);
        float some=smoothstep(.35,.65,n4*.5+r1*.5);
        float crack=smoothstep(.030,.0,abs(joint-.47))*.6*some+smoothstep(.025,.0,abs(r1-.5))*.35*some+smoothstep(.05,.0,abs(n3-.47))*.3*exp(-dist/320.)*some;
        rock*=mix(1.,.62+.8*mix(near(P,2.3).b,face(F,vec2(.21,.34)).b,wall),close);rock*=.72+.56*n4;
        rock*=1.-min(crack+split,1.)*.68*smoothstep(.08,.24,slope);
        // loose stones on what's flat: the rubble Base Camp stands on
        float st=near(P,1./1.7).a,st2=near(P,1./.5).b;
        vec3 rubble=mix(vec3(.13,.12,.112),vec3(.42,.395,.365),smoothstep(.25,.75,n3*.4+st*.35+st2*.3))*(1.-.55*smoothstep(.07,.0,abs(st-.48))*close*.4)*(1.-.45*smoothstep(.07,.0,abs(st2-.5))*close*.4);
        if(dist<90.&&slope<.3){
          float k=1.-smoothstep(45.,90.,dist);vec4 s1=stones(P/.85),s2=stones(P*3.1+4.);
          float big=step(.74,s1.w)*smoothstep(.45,.8,s1.z);vec4 s=mix(s2,s1,big);float lone=max(big,step(.38,s2.w)*smoothstep(.35,.75,s2.z));
          vec3 sc=mix(vec3(.12,.11,.105),vec3(.44,.41,.375),s.w*.75+.25*n4)*mix(.72,1.,s.z)*(.75+.5*near(P,9.).b);
          float gr=smoothstep(.40,.56,near(P,1./4.3).b*.6+near(P,1./1.1).a*.4);rubble=mix(rubble*(.55+.9*near(P,7.).a),sc,k*gr*lone);gStone=s.xy*s.z*k*gr*lone;}
        rubble=mix(rubble,vec3(.33,.47,.53),smoothstep(.60,.70,near(P,1./19.).b*.75+near(P,1./2.7).a*.25)*.6*max(flows,C.a*.8));
        rock=mix(rubble,rock,max(smoothstep(.10,.22,slope),smoothstep(5900.,6300.,H)*.72));gStone*=1.-smoothstep(5900.,6300.,H)*.6;
        if(dist<140.){float q1=mix(near(P,1./1.3).a,nearFace(F,vec2(1.3,1.)).a,wall),q2=mix(near(P,1./.31).b,nearFace(F,vec2(.31,.24)).b,wall),q3=mix(near(P,1./.09).r,nearFace(F,vec2(.09)).r,wall);rock*=mix(1.,(.5+smoothstep(.3,.7,q1))*(.45+1.1*smoothstep(.25,.75,q2))*(.45+1.1*smoothstep(.25,.75,q3))*(1.-.5*smoothstep(.05,0.,abs(q1-.5))),exp(-dist/60.)*smoothstep(.03,.1,slope));
          // grit, a hand's width across
          if(dist<30.){float k=exp(-dist/9.)*smoothstep(.03,.1,slope),q4=mix(near(P,1./.032).b,nearFace(F,vec2(.032,.026)).b,wall);rock*=mix(1.,.5+1.*smoothstep(.25,.75,q4),k);gLeaf+=(q4-.5)*.35*k+(q3-.5)*.4*k;}}
        // thin beds, one standing out over the next: what there is to see of a wall from as near as a hand
        if(dist<150.&&wall>0.){vec2 by=vec2(F.y/.46+n3*2.4+F.x*.11,F.x/8.5);vec2 bx=vec2(dX.y/.46+dX.x*.11,dX.x/8.5)/32.,bz=vec2(dY.y/.46+dY.x*.11,dY.x/8.5)/32.;
          float leaf=textureGrad(noise,by/32.,bx,bz).b,l2=textureGrad(noise,(by+vec2(.22,0.))/32.,bx,bz).b,k=wall*exp(-dist/55.);
          rock*=mix(1.,.55+.95*smoothstep(.32,.66,leaf),k*.85);gLeaf=(l2-leaf)*k;}
        rockHt=joint*1.2+r1*.6+n3*.5;
        all=rock;
      }
      if(snow>0.){
        float drift=near(P,1./14.).b;
        vec3 sn=mix(vec3(.765,.815,.885),vec3(.905,.92,.935),smoothstep(.28,.68,mix(drift,flute*.6+face(F,vec2(34.,58.)).a*.4,wall)));
        // old hard snow is bluer, and the steep shows it
        sn=mix(sn,vec3(.50,.66,.80),smoothstep(.56,.70,face(F,vec2(57.,19.)).b)*smoothstep(.10,.26,slope)*smoothstep(.70,.45,slope)*.22);
        sn*=mix(1.,.86+.2*near(P,1./3.7).b+.1*(near(P,1./.8).r-.5),exp(-dist/90.)*(1.-wall));
        // dust off the walls lies on the glacier below
        sn*=mix(vec3(1.),vec3(.86,.845,.82),smoothstep(.62,.38,seen)*.8*(1.-wall));
        all=mix(all,sn,snow);
      }
      if(ice>0.){float ih;vec3 ic=glacierIce(vec3(P.x,H,P.y),mix(P,F,step(.12,slope)),dist,0.,ih);ic=mix(ic,vec3(.84,.88,.91),snow*.25);all=mix(all,ic,ice);rockHt=mix(rockHt,ih*.6,ice);}
      all=mix(all,vec3(.30,.30,.31)*(.45+.7*n3)*(.8+.3*band),bare);
      diffuseColor.rgb=all;gSnow=snow*(1.-ice)*(1.-bare);gIce=ice*(1.-bare);gDrift=smoothstep(.40,.12,slope)*(1.-stone*.6);
      vec2 off=vec2(8.5,3.5)/boxM;vec2 uv0=P/boxM+.5;
      float soft=(A.r*2.+texture2D(shade,uv0+off).r+texture2D(shade,uv0-off).r+texture2D(shade,uv0+vec2(-off.y,off.x)).r+texture2D(shade,uv0+vec2(off.y,-off.x)).r)/6.;
      gSun=smoothstep(.04,.96,soft)*(1.-max(gully,0.)*.2);
      gOpen=(1.-clamp(hollow,0.,1.)*.34)*(1.-clamp(gully*1.3,0.,1.)*.40)*(1.+max(-gully,0.)*.2)*mix(1.,mix(.74,.86,snow),smoothstep(.02,.2,slope));
      // the small shapes, lit
      float bs=mix(1.,.34,gSnow);
      if(dist<4500.&&wall<1.){
        vec2 g1=(vec2(above(P+vec2(2.2,0.),1./6.6).b,above(P+vec2(0.,2.2),1./6.6).b)-above(P,1./6.6).b)*exp(-dist/1500.)*(1.-smoothstep(3500.,4500.,dist))*mix(1.,.45,gSnow*exp(-dist/90.));
        // what the wind has carved: long low ridges lying east and west
        if(dist<420.){vec2 S=vec2(P.x/3.4+P.y/21.,P.y/.62);vec2 sX=vec2(pX.x/3.4+pX.y/21.,pX.y/.62)/32.,sY=vec2(pY.x/3.4+pY.y/21.,pY.y/.62)/32.;
          float s0=textureGrad(noise,S/32.,sX,sY).b;g1.y+=(textureGrad(noise,(S+vec2(0.,.35))/32.,sX,sY).b-s0)*1.9*gSnow*exp(-dist/130.)*smoothstep(.35,.6,n2);
          g1+=(vec2(near(P+vec2(.16,0.),2.1).r,near(P+vec2(0.,.16),2.1).r)-near(P,2.1).r)*.5*exp(-dist/45.)*mix(1.,.28,gSnow);}
        N=normalize(N+vec3(-g1.x,0.,g1.y)*mix(1.,.62,gSnow)*(1.-wall)*2.2);
      }
      N=normalize(N+vec3(gStone.x,0.,-gStone.y)*stone*.9*(1.-smoothstep(.1,.24,slope)));
      if(wall>0.){
        vec2 by=vec2(17.,43.);float f0=face(F,by).a;
        vec2 g2=vec2(face(F+vec2(4.3,0.),by).a-f0,(face(F+vec2(0.,11.),by).a-f0)*.45);
        if(dist<2600.){
          by=vec2(5.1,12.);f0=face(F,by).b;
          g2+=vec2(face(F+vec2(1.3,0.),by).b-f0,(face(F+vec2(0.,3.2),by).b-f0)*.5)*exp(-dist/750.)*(1.-smoothstep(1700.,2600.,dist));
        }
        if(dist<120.){by=vec2(1.9,.55);f0=nearFace(F,by).a;g2+=vec2(nearFace(F+vec2(.12,0.),by).a-f0,nearFace(F+vec2(0.,.06),by).a-f0)*exp(-dist/40.)*(1.-gSnow)*1.6;}
        if(dist<500.){by=vec2(1.3,2.4);f0=face(F,by).b;g2+=vec2(face(F+vec2(.33,0.),by).b-f0,(face(F+vec2(0.,.6),by).b-f0)*.6)*exp(-dist/130.)*.8;}
        N=normalize(N+(ew?vec3(0.,-g2.y,g2.x):vec3(-g2.x,-g2.y,0.))*wall*bs*mix(2.7,1.7,exp(-dist/60.)*stone));
        N=normalize(N-vec3(0.,gLeaf*stone*2.6,0.));
        if(snow>0.)N=normalize(N+(ew?vec3(0.,0.,1.):vec3(1.,0.,0.))*(textureGrad(plain,(fl+vec2(.12,0.))/32.,flX,flY).r-textureGrad(plain,(fl-vec2(.12,0.))/32.,flX,flY).r)*snow*wall*1.25);
      }
      normal=N;`,
    light: /* glsl */ `
      reflectedLight.directDiffuse*=gSun*sunBack*mix(deep,vec3(1.),smoothstep(5400.,7800.,H));reflectedLight.indirectDiffuse*=gOpen;
      #if NUM_DIR_LIGHTS>0
      if(gSnow+gIce>.01&&gDist<1800.){
        vec3 v=normalize(eye-vWorld),l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
        float on=min(1.,dot(reflectedLight.directDiffuse,vec3(.333))/max(.001,dot(diffuseColor.rgb,vec3(.333))));
        vec3 h=normalize(v+l);
        reflectedLight.directDiffuse+=directionalLights[0].color*on*gIce*(pow(max(dot(normal,h),0.),44.)*.42+pow(max(dot(normal,h),0.),9.)*.05);
        // a grain here and there catching the sun
        if(gDist<22.){float g=near(P,331.).r*near(P,213.).g;reflectedLight.directDiffuse+=directionalLights[0].color*on*gSnow*smoothstep(.52,.60,g)*.16*exp(-gDist/4.5);}
      }
      // snow on the wind, low and soft over the ground and always going the same way
      if(gDist<220.){float d=drifting(placeOf(vWorld),seconds)*(1.-bare)*gDrift;
        reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,directionalLights[0].color*.30*gSun*sunBack,d);reflectedLight.indirectDiffuse*=1.+d*.25;}
      // light that's gone into the ice comes out blue
      reflectedLight.indirectDiffuse+=vec3(.010,.085,.14)*gIce*gOpen;
      #endif`,
  })

/** The way up: trodden into the snow by everyone before, print over print, and no ground at all where a ladder goes over. */
export const everestTrack = (shared: CountryUniforms, topM: number): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'everest-track',
    vertexHead: 'varying vec2 vRoad;',
    vertex: 'vRoad=uv;transformed.y+=.03;',
    vertexEnd: 'gl_Position.z-=.02*max(0.,1.-9./max(gl_Position.w,.01));',
    head: /* glsl */ `
      varying vec2 vRoad;uniform sampler2D shade;uniform float boxM,sunBack,bare;${COUNTRY_PLACE}
      float press(vec2 p){
        // a boot each side, a stride apart
        vec2 q=vec2(abs(p.x)-.15,mod(p.y+step(0.,p.x)*.36,.72)-.36);
        float worn=ns(vec2(p.y/3.,2.));
        float b=smoothstep(1.,.62,length(q*vec2(8.3,5.2)+(ns2(p*3.)-.5)*.3));
        vec2 r=vec2(p.x+.07-(ns(vec2(p.y/5.,7.))-.5)*.25,mod(p.y+.2,.61)-.3);
        return max(b*(.45+.55*worn),smoothstep(1.,.5,length(r*vec2(7.,4.6)))*.5*(1.-worn));
      }`,
    colour: /* glsl */ `
      if(vRoad.y>${(topM + 1).toFixed(1)})discard;
      ${CREVASSES.map((c) => `if(abs(vRoad.y-${c.m.toFixed(1)})<${(c.wide / 2 + 0.25).toFixed(2)})discard;`).join('')}
      float e=abs(vRoad.x+(fb(vec2(vRoad.y/9.,1.))-.5)*.14)+(fb2(vRoad*vec2(2.1,1.3))-.5)*.26;
      diffuseColor.a=smoothstep(.56,.26,e);
      // over bare rock there's only what's caught in the cracks of it
      float over=max(smoothstep(9478.,9500.,vRoad.y)*smoothstep(9768.,9745.,vRoad.y),smoothstep(10085.,10105.,vRoad.y)*smoothstep(10395.,10375.,vRoad.y));
      over=max(over,smoothstep(12496.,12498.5,vRoad.y)*smoothstep(12511.,12508.,vRoad.y));
      diffuseColor.a*=1.-over*smoothstep(.34,.52,fb(vRoad*vec2(1.3,.45)+3.)*.7+ns(vRoad*3.)*.3);
      if(diffuseColor.a<.02)discard;
      float pr=press(vRoad);
      float stony=smoothstep(600.,520.,vRoad.y+(ns(vRoad*.7)-.5)*120.);
      vec3 c=mix(vec3(.80,.845,.90),vec3(.66,.735,.83),smoothstep(.5,.15,e));
      c*=1.-pr*.2;c*=.93+.14*ns2(vRoad*19.);
      c=mix(c,vec3(.29,.265,.24)*(.7+.6*ns2(vRoad*13.)),stony);
      diffuseColor.rgb=mix(c,vec3(.2),bare*.6);`,
    facing: /* glsl */ `
      {float h0=press(vRoad);vec2 g=vec2(press(vRoad+vec2(.03,0.))-h0,press(vRoad+vec2(0.,.03))-h0)*exp(-length(vWorld-eye)/16.);
      vec3 al=normalize(dFdx(vWorld)*dFdy(vRoad.x)-dFdy(vWorld)*dFdx(vRoad.x)+1e-6);vec3 ac=normalize(cross(al,normal));
      normal=normalize(normal+(ac*g.x+al*g.y)*.55);}`,
    light: 'reflectedLight.directDiffuse*=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r*sunBack;',
  }, { transparent: true, depthWrite: false })
