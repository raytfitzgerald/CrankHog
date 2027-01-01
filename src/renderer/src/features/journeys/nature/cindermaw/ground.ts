import type * as THREE from 'three'
import { CONE, EYE, LAVA_LAKE, RIM_M } from '@core/nature/cindermaw-shape'
import { POOL } from '@core/nature/cindermaw'
import { countryMaterial, COUNTRY_PLACE, type CountryUniforms } from '../country-shaders'
import { MIRROR_REACH, type GroundUniforms } from '../ground-material'
import { CELLS } from './cells'

// The island's ground: black sand, wet where the sea has just been, a jungle's
// floor and its roof from far off, old lava in ropes and plates, ash and cinder
// up the cone, and the lava that's still alive. As on any country it's most of
// a frame's work, so nothing is looked up where it wouldn't show.

const f = (n: number) => n.toFixed(2)

/** Where lava glows, and how much: also asked by what stands near it. `P` metres east and north, `q3` a small wobble 0 to 1. */
const LIVE = /* glsl */ `
const vec2 CONE=vec2(${f(CONE.x)},${f(CONE.y)}),LAKE=vec2(${f(LAVA_LAKE.x)},${f(LAVA_LAKE.y)});
// how far from the lava lake's shore, and from the middle of the river that leaves it (999 where there's none)
float lakeOff(vec2 P){vec2 d=P-LAKE;return length(d)-${f(LAVA_LAKE.r)};}
vec2 riverOff(vec2 P){vec2 d=P-CONE;float R=length(d);if(R<215.||R>1420.||d.x<0.)return vec2(999.,R);
  float t=(93.-3.*smoothstep(650.,900.,R)+1.4*sin(R/60.))/57.2958;return vec2((atan(d.x,d.y)-t)*R,R);}
`

export interface IslandUniforms {
  [name: string]: { value: unknown }
  cover: { value: THREE.Texture | null }
  cells: { value: THREE.Texture | null }
  /** How bright live lava is in this light. */
  glow: { value: number }
  /** Stops under Reduce Motion. */
  seconds: { value: number }
}

export const islandGround = (shared: CountryUniforms, u: GroundUniforms, own: IslandUniforms, mirror: boolean): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: mirror ? 'island-mirror' : 'island',
    uniforms: { ...u, ...own },
    vertexHead: 'attribute vec4 about;varying vec2 vAbout;varying vec3 vFace;',
    vertex: `
      vAbout=about.xy;vFace=normal;
      {vec4 w0=modelMatrix*vec4(position,1.);transformed.y+=about.z*smoothstep(.75,1.,length(w0.xz-eye.xz)/(about.w*${mirror ? MIRROR_REACH.toFixed(3) : '1.'}));}`,
    head: /* glsl */ `
      varying vec2 vAbout;varying vec3 vFace;
      uniform sampler2D shade,hollows,plain,cover;uniform float boxM,sunBack,bare,glow,seconds;uniform vec3 deep;
      float gSun=1.,gOpen=1.,gWet=0.;vec3 gHot=vec3(0.);
      ${COUNTRY_PLACE}${CELLS}${LIVE}
      const float WALL=${f(RIM_M * 1.05)},ROUND=${f(RIM_M * 0.85)};
      const bool FINE=${String(!mirror)};
      vec2 dX,dY,pX,pY;
      vec4 face(vec2 p,vec2 by){return textureGrad(plain,p/by/32.,dX/by/32.,dY/by/32.);}
      vec4 near(vec2 p,float k){return textureGrad(noise,p*k/32.,pX*k/32.,pY*k/32.);}
      // on a slope that isn't a wall, a wall's pattern would run into streaks
      vec2 grain(vec2 F,vec2 by,vec2 P,float k){vec2 a=vec2(0.),b=a;if(k<1.)a=textureGrad(plain,P/by.x/32.,pX/by.x/32.,pY/by.x/32.).ba;if(k>0.)b=face(F,by).ba;return mix(a,b,k);}
      vec4 above(vec2 p,float k){return textureGrad(plain,p*k/32.,pX*k/32.,pY*k/32.);}
      vec2 aslant(vec3 p,bool ew,float s){float a=ew?p.y:p.x,b=(ew?p.x:p.y)*s;return vec2(a+.25*(p.z-b),.72*(p.z+b));}
      vec4 cel(vec2 p,float k){return cellAt(p*k,pX*k,pY*k);}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec2 P=at.xy;float H=at.z;
      vec3 aX=dFdx(at),aY=dFdy(at);pX=aX.xy;pY=aY.xy;
      float dist=length(vWorld-eye);
      vec4 A=texture2D(shade,P/boxM+.5),M=texture2D(cover,P/boxM+.5);
      vec2 gn=A.ba*2.-1.;
      vec3 broad=vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y);
      vec3 N=normalize(mix(normalize(vFace),broad,smoothstep(260.,800.,dist)));
      if(H<-2.2){diffuseColor.rgb=vec3(.02);normal=normalize((viewMatrix*vec4(N,0.)).xyz);}
      else{
      float slope=1.-N.y,gully=clamp((A.g*255.-128.)/127.,-1.,1.);
      float hollow=clamp((texture2D(hollows,P/boxM+.5).r*255.-128.)/127.,-1.,1.);
      float n1=above(P,1./210.).b,n2=above(P+vec2(259.,31.),1./37.).b;
      vec4 q3=near(P,1./5.1);float n3=q3.b,n3b=q3.a;
      float fine=exp(-dist/160.),mid=exp(-dist/900.);
      float n4=FINE&&dist<500.?near(P,1./.55).r:.5;
      float cr=length(P-CONE);
      vec2 F;float steep=smoothstep(.16,.42,slope);bool ew;vec3 across;
      if(cr<1900.&&H>480.){
        // the volcano's rock faces every way within a step, so its patterns lie on the whole slope, aslant, which no face of it stretches
        // which way the hillside faces over some forty metres, not here
        vec2 e=textureLod(shade,P/boxM+.5,3.3).ba*2.-1.;ew=abs(e.x)+(n2+n3*.5-.75)*.2>abs(e.y);steep=1.;
        if(cr<WALL&&dot(e,e)>.42+(n2+n3*.5-.75)*.2){
          // the crater's wall is nearly upright, and any step in it would drag a pattern laid aslant out into streaks and stairs:
          // here it goes straight up and round the crater, or in and out of it on the sides of the buttresses
          vec2 d=(P-CONE)/cr,t=vec2(d.y,-d.x);
          bool side=abs(dot(e,t))+(n2+n3*.5-.75)*.2>abs(dot(e,d));
          vec2 u=side?d:t*ROUND/cr;
          F=vec2(side?cr:atan(d.x,d.y)*ROUND,H*.9);dX=vec2(dot(u,aX.xy),aX.z*.9);dY=vec2(dot(u,aY.xy),aY.z*.9);
          across=side?vec3(d.x,0.,-d.y):vec3(t.x,0.,-t.y);
        }else{
          float s=-sign(ew?e.x:e.y);
          F=aslant(at,ew,s);dX=aslant(aX,ew,s);dY=aslant(aY,ew,s);across=ew?vec3(0.,0.,-1.):vec3(1.,0.,0.);
        }
      }else{
        ew=abs(N.x)>abs(N.z);
        F=ew?vec2(P.y,H):vec2(P.x,H);dX=ew?aX.yz:aX.xz;dY=ew?aY.yz:aY.xz;across=ew?vec3(0.,0.,-1.):vec3(1.,0.,0.);
      }
      float shore=smoothstep(4.2,9.5,H+(n2-.5)*5.+(n3-.5)*2.);
      float rocky=smoothstep(.26,.42,slope+(n2-.5)*.2);
      float lv=smoothstep(.35,.65,M.r+(n3-.5)*.3)*smoothstep(1.2,2.5,H);
      float jung=M.g,ins=smoothstep(${f(RIM_M * 1.02)},${f(RIM_M * 0.88)},cr);
      float high=smoothstep(430.,640.,H+(n1-.5)*340.+(n2-.5)*90.);
      float wet=0.;vec3 g=vec3(0.);
      // bare rock on the walls, in beds of old lava
      vec3 rock=vec3(.09);float w3=.5;
      if(rocky>0.||lv>0.||ins>0.){
        vec2 wa=grain(F,vec2(6.,9.),P,steep),wb=grain(F,vec2(1.6,2.6),P,steep);w3=wb.x;
        float bed=textureGrad(plain,vec2(H/5.5+n2*3.,n1*2.)/32.,vec2(aX.z/5.5,0.)/32.,vec2(aY.z/5.5,0.)/32.).r;
        rock=mix(vec3(.040,.037,.039),vec3(.165,.145,.13),smoothstep(.25,.75,bed*.55+wa.x*.5));
        rock=mix(rock,vec3(.24,.10,.055),smoothstep(.6,.75,above(P+vec2(H*2.,90.),1./60.).b)*.5);
        rock*=.5+.9*wb.x;
      }
      if(shore<1.){
        vec3 sand=mix(vec3(.030,.029,.031),vec3(.080,.076,.076),n3*.7+.3*n2)*(.75+.5*(FINE&&dist<200.?mix(.5,near(P,17.).r,fine):.5));
        sand=mix(sand,vec3(.15,.135,.115),smoothstep(.60,.76,near(P+7.,1./1.7).b)*.3*fine);
        wet=smoothstep(2.6,.9,H+(n2-.5)*1.2);sand*=mix(1.,.36,wet);
        g=mix(sand,rock*.8,rocky);
      }
      if(shore>0.){
        vec3 up=vec3(0.);
        if(high>0.){
          // ash and cinder, in the bands the eruptions laid
          float tl=H*.9+n1*150.+n2*26.;vec2 b2=vec2(tl/19.,n1*3.)/32.;
          float band=textureGrad(plain,b2,vec2(aX.z*.9/19.,0.)/32.,vec2(aY.z*.9/19.,0.)/32.).r;
          up=mix(vec3(.095,.088,.088),vec3(.235,.21,.19),band*.6+n3*.4);
          up=mix(up,mix(vec3(.150,.098,.062),vec3(.185,.088,.042),mid),smoothstep(.48,.66,above(P+vec2(13.,900.),1./130.).b+(band-.5)*.3)*.85);
          up=mix(up,vec3(.36,.29,.15),smoothstep(.60,.74,above(P+vec2(700.,29.),1./60.).b)*.32*smoothstep(1250.,700.,cr));
          up*=(.55+.6*grain(F,vec2(4.,9.),P,steep).x+.25*n4*fine)*(1.-.35*max(gully,0.));
          up=mix(up,rock,rocky*.75);
        }
        vec3 low=rock;
        if(high<1.){
          float far=smoothstep(60.,420.,dist);
          float veg=1.-smoothstep(.40,.62,slope+(n3-.5)*.15);
          vec3 grass=mix(vec3(.036,.074,.015),vec3(.115,.150,.034),smoothstep(.3,.7,n2*.6+n3*.4))*(.5+.8*n3);
          grass=mix(grass,grass*(.55+.9*n4),fine);
          // dry on the lee side, where the rain doesn't get to
          grass=mix(grass,vec3(.17,.145,.055)*(.6+.8*n3),smoothstep(.5,.66,n1)*.55*(1.-jung));
          vec3 green=grass;
          if(jung>0.){
            if(far>0.){
              vec4 cc=cel(P+(n3-.5)*2.,1./8.5);float roof=smoothstep(.75,.05,cc.r);
              vec3 can=mix(vec3(.010,.026,.008),vec3(.070,.122,.026),roof*(.5+.5*cc.b))*(.65+.8*above(P,1./70.).b);
              can=mix(can,can*vec3(1.6,1.25,.6),step(.8,cc.a)*.8);
              green=mix(green,can,jung*far);
              // the crowns' own round shapes
              vec4 cx=cel(P+(n3-.5)*2.+vec2(1.6,0.),1./8.5),cy=cel(P+(n3-.5)*2.+vec2(0.,1.6),1./8.5);
              N=normalize(N+vec3(cx.r-cc.r,0.,cc.r-cy.r)*3.*jung*far*veg*(1.-high)*(1.-lv)*shore*exp(-dist/5200.));
            }
            green=mix(green,mix(vec3(.030,.026,.014),vec3(.030,.045,.014),n2)*(.55+n3),jung*(1.-far)*.75);
          }
          low=mix(rock,green,max(veg,step(rocky,0.)));
        }
        g=mix(g,mix(low,up,high),shore);
      }
      float bs=mix(1.5,2.4,rocky);
      vec3 lit=vec3(0.);
      if(lv>0.||ins>0.){
        // cooled lava: ropes and plates, silver-black, with moss on the oldest
        vec2 w=vec2(above(P,1./9.).b,above(P+44.,1./9.).b)*9.;vec2 q=P+w;
        float a0=(q.x*.8+q.y*.6)*2.6+n3b*9.,rope=sin(a0)*.5+.5;
        float ropes=exp(-dist/70.);
        vec4 pl=cel(q,1./3.6);float seam=smoothstep(.12,.0,pl.g)*exp(-dist/260.);
        vec3 crust=mix(vec3(.016,.0155,.018),vec3(.072,.070,.077),n3*.6+.4*mix(.5,rope,ropes));
        crust*=.8+.5*pl.b*mid;
        crust=mix(crust,vec3(.105,.062,.045),smoothstep(.5,.68,above(P+17.,1./26.).b)*.6);
        crust*=1.-.7*seam;
        crust=mix(crust,vec3(.075,.095,.025),smoothstep(.55,.70,above(P+2.,1./12.).b+.12*(1.-M.b))*(1.-M.b)*.8);
        crust=mix(crust,rock,rocky*.6);
        g=mix(g,crust,lv);
        bs=max(bs,lv*2.4);wet=max(wet,lv*.4*fine);
        if(FINE)N=normalize(N-vec3(.8,0.,-.6)*cos(a0)*.33*lv*ropes);
        if(ins>0.){
          vec3 wall=mix(rock,vec3(.15,.12,.10)*(.5+w3),.4);
          wall=mix(wall,vec3(.42,.345,.12),smoothstep(.56,.74,above(P+vec2(H*.8,H*.5+31.),1./44.).b)*.5);
          float floorZ=smoothstep(706.,722.,H+(n2-.5)*14.);
          g=mix(g,mix(crust,wall,floorZ),ins);bs=max(bs,2.4*ins);
        }
        float lo=lakeOff(P)+(n2-.5)*30.;
        if(ins>0.&&lo<190.){
          // the lake: plates of crust on it, red where they've parted and yellow at the shore
          vec2 dr=vec2(seconds*.35,seconds*.12);vec2 lp=P+dr+(above(P,1./20.).ba-.5)*24.;
          vec4 kk=cel(lp,1./17.),k3=cel(lp+31.,1./6.);
          float ck=max(smoothstep(.13,.0,kk.g),.5*smoothstep(.12,.0,k3.g));
          float edge=smoothstep(-26.,-3.,lo);
          float hot=max(max(ck,edge*edge*(.35+.65*n3)),smoothstep(.62,.72,above(P+dr*2.,1./48.).b));
          float on=smoothstep(3.,-3.,lo),by5=smoothstep(75.,12.,dist);
          // under the wheels: thin skins of crust adrift on it, thicker toward their middles, and bright between them
          if(by5>0.){vec4 k5=cel(lp*1.+(n3b-.5)*1.4,1./2.6);float skin=smoothstep(.02,.30,k5.g)*smoothstep(.12,.5,k5.b+.35*(1.-hot));
            hot=mix(hot,hot*(1.-.86*skin)+.5*(1.-hot)*smoothstep(.05,.0,k5.g),by5);}
          g=mix(g,vec3(.075,.068,.066)*(.5+n3)*(.5+.9*kk.b)*(1.-.6*by5),on*(1.-hot));
          gHot+=on*mix(vec3(.030,.004,.001),vec3(3.4,.80,.09),hot*hot);
          // and its light on the rocks round it
          float by=ins*exp(-max(0.,lo)/60.)*exp(-max(0.,H-700.)/70.)*(1.-on);
          lit=vec3(5.,1.1,.18)*by*.7+vec3(1.05,.72,.5)*ins*(1.-on)*.22*exp(-max(0.,lo)/260.);
        }
      }
      vec2 ri=riverOff(P);
      if(ri.x<998.&&abs(ri.x)<70.){
        float v=abs(ri.x)+(n3-.5)*3.,run=smoothstep(1420.,1180.,ri.y),on=smoothstep(8.5,6.5,v)*run;
        if(on>0.){
          vec2 fl=vec2((ri.y-seconds*1.6)/7.,ri.x/3.2)+n3b*1.3;
          vec4 kk=textureLod(cells,fl/32.,clamp(log2(max(dist,1.)/45.),0.,6.));
          float ck=smoothstep(.35,.02,kk.g*.797),core=smoothstep(6.,1.5,v+(n2-.5)*4.);
          float ht=max(ck*.8,core*(.55+.45*n3))*(.55+.45*smoothstep(1400.,700.,ri.y));
          float by5=smoothstep(75.,12.,dist);
          if(by5>0.){vec4 k5=cel(vec2(ri.y-seconds*1.6,ri.x*1.7)+(n3b-.5)*1.6,1./2.4);ht=mix(ht,max(ht,.35)*(1.-.93*smoothstep(.03,.30,k5.g)*smoothstep(.2,.55,k5.b+.12)),by5);}
          g=mix(g,vec3(.02),on);gHot=gHot*(1.-on)+on*mix(vec3(.12,.012,.002)*mix(1.,.12+.6*n3*n3,by5),vec3(3.6,.92,.11),ht*ht);
        }
        gHot+=g*vec3(5.,1.1,.18)*exp(-max(0.,v-7.)/13.)*run*(1.-on)*.9;
      }
      // the volcano's own rock is broken: blocks, each with a face and a shade of its own, and cracks between them
      float cg=smoothstep(480.,640.,H+(n2-.5)*60.)*smoothstep(1900.,1250.,cr)*smoothstep(.07,.24,slope)*(1.-lv*.35);
      if(cg>.01&&dist<3200.){
        vec4 wf=face(F,vec2(4.6));vec2 fw=F+(wf.ba-.5)*2.4+(vec2(n3,n3b)-.5)*.5+vec2(n2,n1)*9.,sq=vec2(1.,1.45);
        float open=smoothstep(.42,.66,wf.r*.6+n2*.4);
        // a wander of its own hides the picture's squares close up
        if(FINE&&dist<90.){vec4 wg=face(F,vec2(1.3));fw+=(wg.ba-.5)*1.7*smoothstep(90.,45.,dist);}
        vec4 k1=cellAt(fw*sq/8.3,dX*sq/8.3,dY*sq/8.3);
        float f1=exp(-dist/1300.),f2=FINE?exp(-dist/330.):0.,f3=FINE?exp(-dist/75.):0.;
        vec2 tilt=(k1.ba-.5)*1.7*f1;float light=mix(1.,.55+.9*k1.b,f1),crack=smoothstep(.09,.0,k1.g)*f1*.75*open;
        if(f2>.02){vec4 k2=cellAt(fw*sq.yx/2.6+.37,dX*sq.yx/2.6,dY*sq.yx/2.6);tilt+=(k2.ab-.5)*1.4*f2;light*=mix(1.,.7+.6*k2.a,f2);crack=max(crack,smoothstep(.10,.0,k2.g)*f2*.65*open);}
        if(f3>.02){vec4 k3=cellAt(fw*sq/.74+.71,dX*sq/.74,dY*sq/.74);tilt+=(k3.ba-.5)*.9*f3;light*=mix(1.,.78+.44*k3.b,f3);crack=max(crack,smoothstep(.10,.0,k3.g)*f3*.4*open);}
        N=normalize(N+(across*tilt.x+vec3(0.,1.,0.)*tilt.y)*cg);
        g*=mix(1.,light*(1.-crack),cg);
      }
      // the lake lights what faces it
      if(lit.r>0.)gHot+=g*lit*mix(1.,.3+1.3*max(0.,dot(N,normalize(vec3(CONE.x-P.x,712.-H,P.y-CONE.y)))),cg);
      // the flooded crater's bed, and moss about the falls
      if(H<160.){
        float ey=length(P-vec2(${f(EYE.x)},${f(EYE.y)}));
        if(ey<${f(EYE.r + 40)}&&H<146.5)g=mix(g,vec3(.22,.23,.15)*(.7+.6*n3),.7*smoothstep(146.2,143.4,H));
        float mos=smoothstep(95.,30.,length(P-vec2(${f(POOL.x)},${f(POOL.y)})));
        if(mos>0.){g=mix(g,mix(vec3(.020,.022,.020),vec3(.045,.085,.018),smoothstep(.40,.60,face(F,vec2(2.1)).b+.25*N.y))*(.6+.8*w3),mos*.85);wet=max(wet,mos*.35);}
      }
      // the road's shoulder: cinder, pressed flat
      float sho=smoothstep(4.6,2.9,vAbout.x+(n3-.5)*1.6);
      g=mix(g,mix(vec3(.050,.047,.047),vec3(.125,.115,.105),n4),sho*.8);
      diffuseColor.rgb=mix(g*1.1,vec3(.30,.30,.31)*(.45+.7*n3),bare);
      gSun=A.r;gWet=wet;
      gOpen=(1.-clamp(hollow,0.,1.)*.35)*(1.-clamp(gully*1.3,0.,1.)*.4)*(1.+max(-gully,0.)*.2)*mix(1.,.8,smoothstep(.02,.2,slope));
      // thin light under the trees
      gOpen*=mix(1.,.6,jung*shore*smoothstep(200.,40.,dist)*smoothstep(6.,16.,vAbout.x));
      if(FINE){
        if(dist<2600.){vec2 g1=vec2(above(P+vec2(1.3,0.),1./3.9).b,above(P+vec2(0.,1.3),1./3.9).b)-above(P,1./3.9).b;N=normalize(N+vec3(-g1.x,0.,g1.y)*bs*(1.-.6*wet*(1.-shore))*exp(-dist/900.)*(1.-smoothstep(2000.,2600.,dist)));}
        if(rocky>0.&&dist<2400.){
          vec2 by=vec2(3.4,2.4);float f0=face(F,by).b;
          vec2 g2=vec2(face(F+vec2(.8,0.),by).b-f0,face(F+vec2(0.,.8),by).b-f0)*exp(-dist/700.)*(1.-smoothstep(1800.,2400.,dist));
          N=normalize(N-(across*g2.x+vec3(0.,g2.y,0.))*rocky*3.4);
        }
        if(dist<80.){
          // pebbles and crumbs at the rider's feet
          float k=exp(-dist/22.)*(1.-smoothstep(60.,80.,dist));vec4 pb=cel(P,2.9);float st=smoothstep(.42,.12,pb.r)*step(.45,pb.b);
          vec2 g3=vec2(near(P+vec2(.05,0.),2.).b,near(P+vec2(0.,.05),2.).b)-near(P,2.).b;
          vec2 g4=(vec2(cel(P+vec2(.05,0.),2.9).r,cel(P+vec2(0.,.05),2.9).r)-pb.r)*step(.45,pb.b);
          N=normalize(N+(vec3(-g3.x,0.,g3.y)*3.2+vec3(g4.x,0.,-g4.y)*1.5)*k);
          diffuseColor.rgb*=1.+k*(.75*(near(P,3.6).b-.5)+.55*st*(pb.a-.25));
        }
      }
      normal=normalize((viewMatrix*vec4(N,0.)).xyz);
      }`,
    light: /* glsl */ `
      reflectedLight.directDiffuse*=gSun*sunBack*mix(deep,vec3(1.),smoothstep(60.,900.,H));reflectedLight.indirectDiffuse*=gOpen;
      // wet sand and glassy lava shine
      if(gWet>0.){vec3 v=normalize(vViewPosition),h=normalize(v+directionalLights[0].direction);
        reflectedLight.directDiffuse+=directionalLights[0].color*pow(max(dot(normal,h),0.),34.)*gWet*.2*gSun*sunBack;
        reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*gWet*.06*pow(1.-max(dot(normal,v),0.),3.);}
      totalEmissiveRadiance+=gHot*glow*(1.-bare*.4);`,
  })
