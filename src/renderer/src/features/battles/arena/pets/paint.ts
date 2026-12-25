// Turns a Hoggeymon's shapes into pixel art, to go with the world they roam and the Pixel Road (Ray's pick, December 2026).
// The shapes alone read as cut paper, so they're laid down first as a plain colour map and a map of which part is which,
// CELL times finer than the pixels wanted, and a shader works from the two: each pixel takes one part and its colour, the
// light runs over the whole body rather than part by part, and what's lit is one of a few steps of that part's own colours,
// dithered where they meet. A dark line one pixel wide goes round it all, and a softer one where a part stands in front of
// another. Eyes and the like go on last. Where there's no WebGL 2 the shapes are drawn as they are, as small (ink.ts).
/** What a Hoggeymon is covered in. */
export type Hide = 'plain' | 'skin' | 'fur' | 'feather' | 'scale' | 'stone' | 'wood' | 'shell' | 'glass' | 'cloth' | 'metal' | 'water' | 'flame'
export const HIDES: readonly Hide[] = ['plain', 'skin', 'fur', 'feather', 'scale', 'stone', 'wood', 'shell', 'glass', 'cloth', 'metal', 'water', 'flame']

/** How much finer than the finished pixels the maps are drawn, each way. */
export const CELL = 4

const VERT = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.,1.); }`

const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uSize; // the maps' size, in their own texels
uniform float uK; // finished pixels to one unit of the drawing
uniform vec4 uTurn; uniform vec2 uZero; // from finished pixels back to the drawing's own units
uniform vec2 uLight; const int CELL=${CELL};
vec4 map(sampler2D t, ivec2 p){ return texelFetch(t,clamp(p,ivec2(0),ivec2(uSize)-1),0); }
bool same(vec4 a, vec4 b){ return abs(a.r-b.r)+abs(a.g-b.g)<.003; }
bool kin(vec4 a, vec4 b){ return abs(a.g-b.g)<.003&&abs(a.b-b.b)<.01; }
`

// First, for each finished pixel: the part most of it is, that part's colour there, and which way the skin faces.
const FORM = `${COMMON}
uniform sampler2D uCol, uPart; layout(location=0) out vec4 oTurn; layout(location=1) out vec4 oPart; layout(location=2) out vec4 oCol;
void main(){ ivec2 px=ivec2(gl_FragCoord.xy), at=px*CELL; vec4 t[CELL*CELL]; float n=0.;
  for(int i=0;i<CELL*CELL;i++){ t[i]=map(uPart,at+ivec2(i%CELL,i/CELL)); n+=step(.99,t[i].a); }
  oTurn=vec4(.5,.5,0.,0.); oPart=vec4(0.); oCol=vec4(0.); if(n<float(CELL*CELL)*.4) return;
  vec4 me=vec4(0.); float top=0.; for(int i=0;i<CELL*CELL;i++){ if(t[i].a<.99) continue; float k=0.; for(int j=0;j<CELL*CELL;j++) if(t[j].a>.99&&same(t[i],t[j])) k++; if(k>top){ top=k; me=t[i]; } }
  vec4 c=vec4(0.); for(int i=0;i<CELL*CELL;i++) if(t[i].a>.99&&same(t[i],me)) c+=map(uCol,at+ivec2(i%CELL,i/CELL)); oCol=vec4(c.rgb/max(c.a,.01),1.); oPart=me;
  // the skin turns away from what isn't it: near, further, and right across the body
  vec2 turn=vec2(0.), mid=vec2(at)+float(CELL)*.5; float shade=0.; float rs[3]=float[3](4.,11.,27.); float gs[3]=float[3](.42,.95,1.05);
  for(int r=0;r<3;r++){ vec2 v=vec2(0.); float all=0., thrown=0.;
    for(int i=0;i<48;i++){ float f=(float(i)+.5)/48.; float a=float(i)*2.39996; vec2 d=vec2(cos(a),sin(a))*sqrt(f); vec4 s=map(uPart,ivec2(mid+d*rs[r]*uK*float(CELL))); float w=(1.-f)*(1.-f)+.05; all+=w*.62;
      float away=s.a<.5?1.:!kin(s,me)?(r==0?.8:r==1?.4:.05):!same(s,me)?(r==0?.22:r==1?.12:0.):0.; v+=d*w*away;
      // whatever's in front and nearer the light throws a little shade
      if(r<2&&s.a>.5&&s.r>me.r+.002&&!kin(s,me)) thrown+=w*max(0.,.35+.8*dot(d,uLight)); }
    turn+=v/all*gs[r]; shade+=thrown/all; }
  float l=length(turn); turn*=min(l*1.2,.97)/max(l,1e-4); oTurn=vec4(turn*.5+.5,clamp(shade,0.,1.),1.); }`

const LIGHT = `${COMMON}
uniform sampler2D uTurns, uPart, uCol, uTop; out vec4 o;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float shingle(vec2 g){ float best=0.; for(int r=2;r>=0;r--){ float row=floor(g.x)-float(r)+1., off=mod(row,2.)*.5; vec2 l=vec2((g.x-row)/2.1,(g.y-floor(g.y-off+.5)-off)*2.); float e=1.-dot(l,l); if(l.x>=0.&&e>0.) best=e; } return best; }
vec3 hue(vec3 c, float s, float v){ float m=max(c.r,max(c.g,c.b)); return clamp(mix(vec3(m),c,s)*v,0.,1.); }
vec4 part(ivec2 p){ return texelFetch(uPart,clamp(p,ivec2(0),ivec2(uSize)/CELL-1),0); }
/** What a hide does to the edge of a shadow, from -1 to 1. */
float grain(int hide, vec2 u){
  if(hide==1) return (noise(vec2(u.x*.7+u.y*.45,(u.y-u.x*.6)*.15))-.5)*2.4;
  if(hide==2) return .5-sqrt(shingle(vec2(dot(u,vec2(-.9,.43))/5.,dot(u,vec2(.43,.9))/6.5)));
  if(hide==3) return .5-sqrt(shingle(vec2(-u.x/3.4,u.y/4.6)));
  if(hide==4||hide==5) return (noise(hide==4?u*.32:vec2(u.x*.5,u.y*.09))-.5)*2.2;
  if(hide==10) return sin(u.y*.8+noise(u*vec2(.09,.2))*8.)*.9;
  return 0.; }
vec3 steps(vec3 c, int i, bool flame){
  if(flame) return i<2?hue(c,1.1,.9):i<4?hue(c,1.05,1.1):mix(hue(c,.9,1.25),vec3(1.,.95,.6),.5);
  if(i<=0) return mix(hue(c,1.12,.40),vec3(.12,.08,.32),.32); if(i==1) return mix(hue(c,1.12,.62),vec3(.18,.13,.46),.2); if(i==2) return hue(c,1.08,.86);
  if(i==3) return hue(c,1.08,1.06); if(i==4) return mix(hue(c,.95,1.2),vec3(1.,.95,.75),.24); return mix(c,vec3(1.,1.,.93),.66); }
void main(){ ivec2 px=ivec2(gl_FragCoord.xy); vec4 me=part(px); vec4 near[4]; near[0]=part(px+ivec2(0,1)); near[1]=part(px-ivec2(0,1)); near[2]=part(px+ivec2(1,0)); near[3]=part(px-ivec2(1,0));
  o=vec4(0.);
  if(me.a>.5){
    // the turn of the skin, evened out over the pixels round it that are the same part
    vec4 f=vec4(0.); float n=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ ivec2 q=clamp(px+ivec2(i,j),ivec2(0),ivec2(uSize)/CELL-1); vec4 p=part(q); if(p.a<.5) continue; float w=kin(p,me)?1.:.1; f+=texelFetch(uTurns,q,0)*w; n+=w; } f/=n;
    vec2 t=(f.xy-.5)*2.; vec3 N=vec3(t,sqrt(max(.03,1.-dot(t,t)))); float lit=dot(N,normalize(vec3(uLight*.82,.66)))-f.z*.55;
    int hide=int(floor(me.b*255./20.+.01))-1; vec2 d=vec2(px)+.5-uZero; vec2 u=vec2(dot(d,uTurn.xy),dot(d,uTurn.zw));
    float crisp=clamp((uK-.7)/.8,0.,1.); lit+=grain(hide,u)*.075*crisp;
    int bayer[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); lit+=(float(bayer[(px.x&3)+(px.y&3)*4])/16.-.47)*.055;
    bool glossy=hide==0||hide==3||hide==6||hide==7||hide==9||hide==10; float shine=glossy?.955:.985;
    int s=lit<-.12?0:lit<.22?1:lit<.50?2:lit<.80?3:lit<shine?4:5; vec3 c=texelFetch(uCol,px,0).rgb;
    // a line where something else stands in front of it, and in the shade where its own parts meet
    bool edge=false; for(int i=0;i<4;i++) if(near[i].a>.5&&near[i].r>me.r+.002&&(!kin(near[i],me)||lit<.45)) edge=true;
    o=vec4(steps(c,edge?0:s,hide==11),1.);
  } else {
    // the line round it, in the dark of whatever it goes round
    for(int i=0;i<4;i++) if(near[i].a>.5){ ivec2 q=px+(i==0?ivec2(0,1):i==1?ivec2(0,-1):i==2?ivec2(1,0):ivec2(-1,0)); o=vec4(mix(hue(texelFetch(uCol,q,0).rgb,1.1,.2),vec3(.043,.06,.14),.6),1.); }
  }
  // eyes, teeth and lights, on top
  vec4 t=vec4(0.); for(int i=0;i<CELL*CELL;i++) t+=map(uTop,px*CELL+ivec2(i%CELL,i/CELL)); t/=float(CELL*CELL);
  if(t.a>.14){ vec3 c=t.rgb/t.a; float a=t.a>.45?1.:t.a>.26?.55:.28; o=vec4(c*a,a)+o*(1.-a); }
}`

interface Pass {
  program: WebGLProgram
  at: Map<string, WebGLUniformLocation | null>
}
interface Painter {
  readonly gl: WebGL2RenderingContext
  readonly canvas: HTMLCanvasElement
  readonly form: Pass
  readonly light: Pass
  size: readonly [number, number]
  /** The maps as they're given, then what the first pass makes of them. */
  readonly given: { col: WebGLTexture; part: WebGLTexture; top: WebGLTexture }
  readonly made: readonly [turn: WebGLTexture, part: WebGLTexture, col: WebGLTexture]
  readonly fb: WebGLFramebuffer
}

/** undefined until it's first asked for, null where it can't be had. */
let painter: Painter | null | undefined

function build(): Painter | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = (frag: string): Pass => {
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
    return { program: p, at: new Map() }
  }
  const [form, light] = [program(FORM), program(LIGHT)]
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
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  return { gl, canvas, form, light, size: [0, 0], given: { col: tex(), part: tex(), top: tex() }, made: [tex(), tex(), tex()], fb: gl.createFramebuffer() }
}

function ready(): Painter | null {
  if (painter?.gl.isContextLost()) painter = undefined
  if (painter === undefined)
    try {
      painter = build()
    } catch (e) {
      console.warn('[hoggeymon] drawing without the shader', e)
      painter = null
    }
  return painter
}

/** Whether there's a shader to paint with here. */
export const canPaint = (): boolean => ready() !== null

/**
 * The finished pixels, `wide` by `high` of them from the top left, from three maps CELL times as big: its colours, which
 * part is which (red: how far forward the part is, green: which colour family it's of, blue: what it's covered in, and
 * whether it's kept apart from its own kind), and what goes on last. `m` is the transform from the drawing's units to
 * finished pixels. The canvas it gives back is the painter's own, good until the next call.
 */
export function paint(col: HTMLCanvasElement, part: HTMLCanvasElement, top: HTMLCanvasElement, m: DOMMatrix, wide: number, high: number): HTMLCanvasElement | null {
  const p = ready()
  if (!p) return null
  const { gl, canvas, given, made, fb } = p
  const [w, h] = [col.width / CELL, col.height / CELL]
  if (p.size[0] !== w || p.size[1] !== h) {
    canvas.width = w
    canvas.height = h
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    made.forEach((t, i) => {
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)
    })
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2])
    p.size = [w, h]
  }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  for (const [t, c] of [
    [given.col, col],
    [given.part, part],
    [given.top, top],
  ] as const) {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  }
  gl.viewport(0, 0, w, h)
  gl.disable(gl.BLEND)
  gl.enable(gl.SCISSOR_TEST)
  const det = m.a * m.d - m.b * m.c
  const pass = (r: Pass, to: WebGLFramebuffer | null, using: Record<string, WebGLTexture>, past: number) => {
    gl.scissor(0, Math.max(0, h - high - past), wide + past, Math.min(h, high + past))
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
    gl.uniform2f(at('uSize'), col.width, col.height)
    gl.uniform1f(at('uK'), Math.sqrt(Math.abs(det)) || 1)
    // the shader's pixels count up from the bottom
    gl.uniform4f(at('uTurn'), m.d / det, m.c / det, -m.b / det, -m.a / det)
    gl.uniform2f(at('uZero'), m.e, h - m.f)
    gl.uniform2f(at('uLight'), -0.42, 0.907)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
  }
  // the second looks at the pixels beside each one, so the first goes a little further, or finds the last one's there
  pass(p.form, fb, { uCol: given.col, uPart: given.part }, 2)
  pass(p.light, null, { uTurns: made[0], uPart: made[1], uCol: made[2], uTop: given.top }, 0)
  return canvas
}
