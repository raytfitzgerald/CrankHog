// Paints a Hoggeymon's shapes as one body. The shapes alone read as cut paper: each filled flat, each with its own hard
// edge. So they're laid down first as a plain colour map and a map of which part is which, and a shader works from the two:
// parts of one colour melt together, others meet in a soft crease with shade under whatever stands in front, light runs over
// the whole body rather than part by part, and the hide has a grain (fur, feathers, scales, stone) that follows the form.
// Eyes and the like go on last, sharp. Where there's no WebGL 2 the shapes are drawn as they were (ink.ts).

/** What a Hoggeymon is covered in. */
export type Hide = 'plain' | 'skin' | 'fur' | 'feather' | 'scale' | 'stone' | 'wood' | 'shell' | 'glass' | 'cloth' | 'metal' | 'water' | 'flame'
export const HIDES: readonly Hide[] = ['plain', 'skin', 'fur', 'feather', 'scale', 'stone', 'wood', 'shell', 'glass', 'cloth', 'metal', 'water', 'flame']

const VERT = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.,1.); }`

const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uSize; uniform float uK; // pixels, and how many of them to one unit of the drawing
uniform vec4 uTurn; uniform vec2 uZero; // from pixels back to the drawing's own units
uniform vec2 uLight; int uHide; float hideOf(vec4 p){ return floor(p.b*255./20.+.01)-1.; } // -1 is plain, 0 skin, 1 fur, ...

float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+5.)*.28+noise(p*4.3+9.)*.17; }
vec2 local(vec2 px){ vec2 d=px-uZero; return vec2(dot(d,uTurn.xy),dot(d,uTurn.zw)); }
`

// First: the edges loosened a little (tufts on fur, a wobble on everything), and which way each point of the skin faces.
const FORM = `${COMMON}
uniform sampler2D uCol, uPart; layout(location=0) out vec4 oCol; layout(location=1) out vec4 oPart; 
vec2 loosen(vec2 px){
  vec2 u=local(px); vec2 w=(vec2(fbm(u*.17),fbm(u*.17+40.))-.5)*(uHide<0?.6:1.3);
  if(uHide==1){ float a=noise(vec2(u.x*1.15+u.y*.55,(u.y-u.x*.4)*.16)); float b=noise(vec2(u.x*2.4+u.y*1.1+7.,(u.y-u.x*.4)*.3)); w+=vec2(.55,-1.)*(a*.6+b*.4-.42)*2.9; }
  else if(uHide==2){ float a=noise(vec2(u.y*.85+u.x*.3,u.x*.2)); w+=vec2(.9,-.35)*(a-.5)*1.7; }
  else if(uHide==4||uHide==5) w*=1.6;
  // back into pixels
  mat2 M=mat2(uTurn.xz,uTurn.yw); vec2 d=inverse(M)*w; 
  return px+d*clamp((uK-.5)*.9,0.,1.);
}
void main(){ vec2 px=gl_FragCoord.xy; 
  // whose edge this is: the part here, or the nearest one just inside
  // (a texel where two parts blend is neither, so it has to match the one beside it)
  vec4 own=vec4(0.); for(int i=0;i<17;i++){ float a=float(i)*2.39996, r=i==0?0.:(1.+float(i)*.32)*uK; vec2 q=px+vec2(cos(a),sin(a))*r; vec4 t=texelFetch(uPart,ivec2(clamp(q,vec2(0.),uSize-1.)),0); if(t.a<.99) continue;
    vec4 x=texelFetch(uPart,ivec2(clamp(q+vec2(1.,0.),vec2(0.),uSize-1.)),0), y=texelFetch(uPart,ivec2(clamp(q-vec2(0.,1.),vec2(0.),uSize-1.)),0), z=texelFetch(uPart,ivec2(clamp(q-vec2(1.,0.),vec2(0.),uSize-1.)),0); if(length(t-x)<.004||length(t-y)<.004||length(t-z)<.004){ own=t; break; } }
  uHide=own.a<.5?-1:int(hideOf(own)); vec2 q=loosen(px); 
  oCol=texture(uCol,q/uSize);
  // the part here: the one most of the texels round it agree on, so a soft edge never counts as a part of its own
  vec4 best=texture(uPart,q/uSize); float top=-1.; vec4 t[5]; t[0]=best; t[1]=texture(uPart,(q+vec2(1.5,0))/uSize); t[2]=texture(uPart,(q-vec2(1.5,0))/uSize); t[3]=texture(uPart,(q+vec2(0,1.5))/uSize); t[4]=texture(uPart,(q-vec2(0,1.5))/uSize);
  for(int i=0;i<5;i++){ float n=0.; for(int j=0;j<5;j++) n+=step(length(t[i]-t[j]),.004); if(n>top+.5){ top=n; best=t[i]; } }
  oPart=vec4(best.rgb,step(.5,best.a)); }`

const GATHER = `${COMMON}
uniform sampler2D uPart; out vec4 o;
void main(){ vec2 px=gl_FragCoord.xy; vec4 me=texelFetch(uPart,ivec2(px),0); vec2 turn=vec2(0.); float shade=0., crease=0.;
  if(me.a<.5){ o=vec4(.5,.5,0.,0.); return; }
  float rs[3]=float[3](3.4,9.5,26.); float gs[3]=float[3](.62,.95,.9);
  for(int r=0;r<3;r++){ vec2 v=vec2(0.); float all=0., thrown=0., thrownN=0.;
    for(int i=0;i<44;i++){ float f=(float(i)+.5)/44.; float a=float(i)*2.39996; vec2 d=vec2(cos(a),sin(a))*sqrt(f); vec4 s=texelFetch(uPart,ivec2(clamp(px+d*rs[r]*uK,vec2(0.),uSize-1.)),0);
      float w=(1.-f)*(1.-f)+.05; all+=w*.62; float out1=0.;
      if(s.a<.5) out1=1.; else if(abs(s.g-me.g)>.003||abs(s.b-me.b)>.01) out1=r==0?.8:r==1?.42:.05; else if(abs(s.r-me.r)>.002) out1=r==0?.06:.03;
      v+=d*w*out1;
      // whatever's in front and nearer the light throws a little shade
      if(r<2){ float l=.55+.6*dot(d,uLight); thrownN+=w; if(s.a>.5&&s.r>me.r+.002&&(abs(s.g-me.g)>.003||abs(s.b-me.b)>.01)) thrown+=w*l*(r==0?.8:1.35); }
      if(r==0&&f<.4&&s.a>.5&&(abs(s.g-me.g)>.003||abs(s.b-me.b)>.01)) crease+=1./17.; }
    turn+=v/all*gs[r]; shade+=thrownN>0.?thrown/thrownN:0.; }
  float l=length(turn); turn*=min(l*1.25,.97)/max(l,1e-4);
  o=vec4(turn*.5+.5,clamp(shade*.62,0.,1.),clamp(crease,0.,1.)); }`

const LIGHT = `${COMMON}
uniform sampler2D uCol, uPart, uForm; out vec4 o;
vec4 form(vec2 px){ vec4 s=vec4(0.); float n=0.; float me=texelFetch(uPart,ivec2(px),0).g; float r=clamp(uK*.42,.6,3.); for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){ vec2 q=clamp(px+vec2(i,j)*r,vec2(0.),uSize-1.); vec4 p=texelFetch(uPart,ivec2(q),0); if(p.a<.5) continue; float w=abs(p.g-me)<.003?1.:.12; s+=texelFetch(uForm,ivec2(q),0)*w; n+=w; } return n>0.?s/n:vec4(.5,.5,0.,0.); }
vec4 shingles(vec2 g, float lengthen){ vec4 best=vec4(0.); for(int r=0;r<=2;r++){ float row=floor(g.x)-float(r)+1.; float off=mod(row,2.)*.5; float col=floor(g.y-off+.5); vec2 c=vec2(row,col+off); vec2 l=vec2((g.x-c.x)/lengthen,(g.y-c.y)*2.); if(l.x<0.) continue; float e=l.x*l.x+l.y*l.y; if(e<1.) best=vec4(1.-e,hash(c+3.7),l.x,l.y); } return best; }
vec3 cell(vec2 x){ vec2 n=floor(x), f=fract(x); float a=9., b=9., id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 h=vec2(hash(n+g),hash(n+g+31.)); vec2 r=g+.15+.7*h-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h.x; } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),id); }
// how high the grain stands at a point, and how it tints the colour
vec2 grain(vec2 u, vec2 n, vec2 flow){
  vec2 q=u+n*vec2(3.2,3.2); // drawn in toward the edges, as it would be on something round
  if(uHide==-1) return vec2(fbm(q*.2)*.5,(fbm(q*.25)-.5)*.3);
  if(uHide==10){ float w=sin(u.y*.95+fbm(u*vec2(.09,.2))*9.); float s=smoothstep(.5,1.,w)*smoothstep(.35,.7,noise(u*vec2(.11,.3)+4.)); return vec2(w*.35,s*1.1-.12); }
  if(uHide==11) return vec2(0.,(fbm(u*vec2(.3,.14))-.5)*.5);
  if(uHide==1){ float a=0., b=0.; vec2 s=q; for(int i=0;i<9;i++){ a+=noise(s*vec2(2.1)); b+=noise(s*.75+20.); s-=flow*.62; } a=(a/9.-.5)*3.1; b=(b/9.-.5)*2.4; return vec2(a*.6+b*.5, a*.24+b*.2); }
  if(uHide==2){ vec4 c=shingles(vec2(dot(q,vec2(-.9,.43))/3.6,dot(q,vec2(.43,.9))/5.+fbm(q*.08)*.5),2.1); float barb=sin((c.z*7.+abs(c.w)*4.)*5.); float quill=1.-smoothstep(.0,.12,abs(c.w)); return vec2((c.x-.4)*.9+(1.-c.z)*.5+barb*.05, (smoothstep(0.,.4,c.x)-.8)*.4+(c.y-.5)*.3+barb*.05-quill*.12); }
  if(uHide==3){ vec4 c=shingles(vec2(-q.x/1.9,q.y/3.1+fbm(q*.07)*.6),1.75); float on=.45+.55*smoothstep(.3,.6,fbm(u*.07+2.)); return vec2(((c.x-.4)*.9+(1.-c.z)*.5)*on+fbm(q*.3)*.4, ((smoothstep(0.,.3,c.x)-.8)*.42+(c.y-.5)*.2)*on); }
  if(uHide==4){ vec3 c=cell(q*.14+fbm(q*.2)*.5); float crack=smoothstep(.0,.09,c.y-c.x); float g=fbm(q*.8); return vec2((c.z-.5)*1.2+g*1.6+crack*.9, (crack-1.)*.38+(c.z-.5)*.2+(g-.5)*.4); }
  if(uHide==5){ float w=noise(vec2(q.x*.75+fbm(q*.12)*4.,q.y*.11)); float g=noise(vec2(q.x*2.2,q.y*.3)); return vec2(w*1.8+g*.7,(w-.5)*.55+(g-.5)*.25); }
  if(uHide==6){ float w=fbm(q*.25); float p=cell(q*.42).x; return vec2(w*1.1+smoothstep(.1,.5,p)*.35,(w-.5)*.42+(smoothstep(.06,.3,p)-1.)*.16); }
  if(uHide==7) return vec2(fbm(q*.16)*.7,(fbm(q*.14)-.5)*.34);
  if(uHide==8){ float a=sin(q.x*3.4+q.y*1.2), b=sin(q.y*3.4-q.x*1.2); return vec2((a*b)*.16+fbm(q*.25)*.8,(fbm(q*.3)-.5)*.26+a*b*.05); }
  if(uHide==9){ float a=noise(vec2(q.x*.25,q.y*3.2)); return vec2(a*.22+fbm(q*.2)*.3,(a-.5)*.14+(fbm(q*.3)-.5)*.3); }
  float p=cell(q*.5).x; return vec2(fbm(q*.35)*.8+smoothstep(.15,.6,p)*.28,(fbm(q*.22)-.5)*.36+(smoothstep(.1,.5,p)-.7)*.1);
}
void main(){ vec2 px=gl_FragCoord.xy; vec4 c=texelFetch(uCol,ivec2(px),0); vec4 me=texelFetch(uPart,ivec2(px),0);
  if(me.a<.5||c.a<.004){ o=c; return; }
  uHide=int(hideOf(me)); float uGloss=float[13](.5,.55,.12,.2,.6,.1,.12,.62,.95,.05,.85,.9,.0)[uHide+1];
  vec3 base=c.rgb/c.a; vec4 f=form(px); vec2 nn=(f.xy-.5)*2.; float l=min(length(nn),.985);
  vec2 u=local(px); vec2 ln=vec2(dot(nn,uTurn.xy),dot(nn,uTurn.zw))*uK;
  // where two colours meet they run into each other a little
  { vec3 s=vec3(0.); float n=0.; for(int i=0;i<16;i++){ float g=(float(i)+.5)/16.; float a=float(i)*2.39996; vec2 q=px+vec2(cos(a),sin(a))*sqrt(g)*1.5*uK; vec4 k=texture(uCol,q/uSize); vec4 p=texelFetch(uPart,ivec2(clamp(q,vec2(0.),uSize-1.)),0); if(p.a>.5&&k.a>.5&&abs(p.g-me.g)>.003){ s+=k.rgb/k.a; n+=1.; } } if(n>0.) base=mix(base,s/n,n/16.*.5); }
  vec2 rest=normalize(vec2(-.62,.78)); vec2 side=vec2(-ln.y,ln.x); if(dot(side,rest)<0.) side=-side; vec2 flow=normalize(rest+side*1.5+(vec2(noise(u*.12),noise(u*.12+9.))-.5)*.9);
  float crisp=clamp((uK-.55)/1.1,0.,1.); vec2 g=grain(u,ln,flow); float e=max(.35,.8/uK); vec2 gx=grain(u+vec2(e,0.),ln,flow), gy=grain(u+vec2(0.,e),ln,flow); vec2 tilt=vec2(gx.x-g.x,gy.x-g.x)/e; tilt=clamp(tilt,-1.6,1.6);
  vec2 tp=(uTurn.xy*tilt.x+uTurn.zw*tilt.y)*uK; // back into the picture's own directions
  vec3 N=normalize(vec3(nn,sqrt(max(.03,1.-l*l)))); vec3 B=normalize(N-vec3(tp*.34*crisp*(1.-c.a*0.),0.));
  vec3 K=normalize(vec3(uLight*.82,.62)); vec3 lin=pow(max(base,vec3(0.)),vec3(2.2)); lin*=1.+g.y*crisp*1.5;
  // a little richer and darker along the back, warmer and paler beneath, patchy as living things are
  float patchy=fbm(u*.09+3.)-.5; lin*=1.+patchy*.5; lin=mix(lin,lin*vec3(1.1,1.,.86)*1.1,smoothstep(.1,-.8,dot(nn,uLight))*.4);
  float d=dot(B,K); float shaded=1.-f.z*.85; float lit=mix(clamp(d*.72+.3,0.,1.),smoothstep(-.12,.78,d),.6)*mix(1.,shaded,.85);
  float up=dot(N.xy,uLight); vec3 amb=mix(vec3(.26,.30,.50),vec3(.46,.58,.84),up*.5+.5)*(.35+.65*shaded)+vec3(.30,.19,.10)*max(0.,-up)*.8;
  vec3 col=lin*(vec3(1.62,1.46,1.2)*lit+amb*.62);
  vec3 H=normalize(K+vec3(0.,0.,1.)); float nh=max(0.,dot(B,H)); float gl=uGloss; col+=vec3(1.,.96,.88)*(pow(nh,mix(9.,90.,gl))*mix(.05,.85,gl*gl)+pow(nh,mix(5.,14.,gl))*.07)*shaded*(uHide==9?lin*3.+.3:vec3(1.));
  if(uHide==7){ col+=lin*pow(l,2.)*.9+vec3(.2,.26,.3)*pow(l,5.); }
  if(uHide==11) col=mix(vec3(1.5,.95,.3),lin*1.7,smoothstep(.0,.9,l));
  float rim=pow(l,6.)*smoothstep(.15,.9,up); col+=(lin*1.3+vec3(.10,.15,.22))*rim*.75;
  // the under edges go dark, and the creases between parts are drawn unevenly, as a brush would
  float under=smoothstep(.1,-.9,up)*pow(l,4.); col*=1.-under*.5; float hand=smoothstep(.2,.75,noise(u*.22+11.)); col*=1.-f.w*mix(.28,.72,hand)*(.55+.45*smoothstep(.5,-.5,up));
  col=mix(col,vec3(dot(col,vec3(.3,.6,.1))),-.10); col=col/pow(1.+pow(col*.96,vec3(3.)),vec3(.3333)); o=vec4(pow(clamp(col,0.,1.),vec3(.4545))*c.a,c.a); }`

interface Painter {
  readonly gl: WebGL2RenderingContext
  readonly canvas: HTMLCanvasElement
  readonly run: Record<'form' | 'gather' | 'light', { program: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>
  size: readonly [number, number]
  tex: Record<'inCol' | 'inPart' | 'col' | 'part' | 'face', WebGLTexture>
  fb: { form: WebGLFramebuffer; face: WebGLFramebuffer }
}

/** undefined until it's first asked for, null where it can't be had. */
let painter: Painter | null | undefined

function build(): Painter | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = (frag: string) => {
    const p = gl.createProgram()
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(kind)
      if (!s) throw new Error('no shader')
      gl.shaderSource(s, text)
      gl.compileShader(s)
      gl.attachShader(p, s)
    }
    gl.bindAttribLocation(p, 0, 'at')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s))].join(' '))
    return { program: p, at: new Map<string, WebGLUniformLocation | null>() }
  }
  const run = { form: program(FORM), gather: program(GATHER), light: program(LIGHT) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const tex = () => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  return {
    gl,
    canvas,
    run,
    size: [0, 0],
    tex: { inCol: tex(), inPart: tex(), col: tex(), part: tex(), face: tex() },
    fb: { form: gl.createFramebuffer(), face: gl.createFramebuffer() },
  }
}

function ready(): Painter | null {
  if (painter?.gl.isContextLost()) painter = undefined
  if (painter === undefined)
    try {
      painter = build()
    } catch (e) {
      console.warn('[hoggeymon] painting without the shader', e)
      painter = null
    }
  return painter
}

/** Whether there's a shader to paint with here. */
export const canPaint = (): boolean => ready() !== null

/**
 * The finished body from its colour map and its part map (red: how far forward the part is, green: which colour family it's
 * of, blue: what it's covered in, and whether it's kept apart from its own kind). `m` is the canvas transform the shapes were drawn with. Only
 * the top left, `wide` by `high`, is painted. The canvas it gives back is the painter's own, good until the next call.
 */
export function paint(col: HTMLCanvasElement, part: HTMLCanvasElement, m: DOMMatrix, wide: number, high: number): HTMLCanvasElement | null {
  const p = ready()
  if (!p) return null
  const { gl, canvas, run, tex, fb } = p
  const [w, h] = [col.width, col.height]
  if (p.size[0] !== w || p.size[1] !== h) {
    canvas.width = w
    canvas.height = h
    for (const t of [tex.col, tex.part, tex.face]) {
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      if (t !== tex.col) for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.form)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.col, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex.part, 0)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.face)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.face, 0)
    p.size = [w, h]
  }
  gl.viewport(0, 0, w, h)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  for (const [t, c] of [
    [tex.inCol, col],
    [tex.inPart, part],
  ] as const) {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  }
  // the shader's pixels count up from the bottom
  const det = m.a * m.d - m.b * m.c
  const k = Math.sqrt(Math.abs(det)) || 1
  const pass = (which: keyof Painter['run'], to: WebGLFramebuffer | null, using: Record<string, WebGLTexture>, past: number) => {
    const r = run[which]
    const at = (n: string) => {
      if (!r.at.has(n)) r.at.set(n, gl.getUniformLocation(r.program, n))
      return r.at.get(n) ?? null
    }
    gl.useProgram(r.program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, to)
    Object.entries(using).forEach(([n, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.uniform1i(at(n), i)
    })
    gl.uniform2f(at('uSize'), w, h)
    gl.uniform1f(at('uK'), k)
    gl.uniform4f(at('uTurn'), m.d / det, m.c / det, -m.b / det, -m.a / det)
    gl.uniform2f(at('uZero'), m.e, h - m.f)
    gl.uniform2f(at('uLight'), 0.42, 0.907)
    gl.scissor(0, Math.max(0, h - high - past), wide + past, Math.min(h, high + past))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
  }
  gl.disable(gl.BLEND)
  gl.enable(gl.SCISSOR_TEST)
  // each pass looks a little way round a pixel at what the one before it made, so the earlier ones go further
  const reach = Math.ceil(27 * k)
  pass('form', fb.form, { uCol: tex.inCol, uPart: tex.inPart }, reach + 8)
  pass('gather', fb.face, { uPart: tex.part }, 8)
  pass('light', null, { uCol: tex.col, uPart: tex.part, uForm: tex.face }, 0)
  return canvas
}
