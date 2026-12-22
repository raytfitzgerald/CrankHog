// What an arena's backdrop is drawn with (arenas.js): shapes in the arena's 320 x 180 space, put down at the screen's
// own resolution. Nothing here speckles: a surface gets its texture from a few clean marks that shrink with distance.
/* eslint-disable */
const AW = 320, AH = 180
/** The ring on the floor: its middle, and how wide and deep it is. */
export const RING = { x: 160, y: 140, rx: 138, ry: 40 }
/** The app's display face, `px` tall. */
export const DISPLAY = (px, weight = 700) => `${weight} semi-condensed ${px}px "Saira Variable", sans-serif`
const HAIR = ['#1a1412', '#2e1f17', '#4a3222', '#7a5a34', '#22242c']

export function backdropKit(g, S, crowd, TC) {
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const px = (v) => Math.round(v * S)
  const shape = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S))); g.closePath() }
  const H = {
    rnd,
    a: (v) => { g.globalAlpha = v },
    /** A box on whole device pixels, so two that meet never show a seam. */
    r: (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(px(x), px(y), Math.max(1, px(x + w) - px(x)), Math.max(1, px(y + h) - px(y))) },
    box: (x, y, w, h, rad, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x * S, y * S, w * S, h * S, rad * S); g.fill() },
    ell: (x, y, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x * S, y * S, rx * S, ry * S, 0, 0, 7); g.fill() },
    poly: (pts, f) => { g.fillStyle = f; shape(pts); g.fill() },
    path: (d, f) => { g.save(); g.scale(S, S); g.fillStyle = f; g.fill(new Path2D(d)); g.restore() },
    /** Draws `fn` only inside the shape `d`. */
    clip: (d, fn) => { g.save(); const m = new Path2D(); m.addPath(new Path2D(d), new DOMMatrix([S, 0, 0, S, 0, 0])); g.clip(m); fn(); g.restore() },
    words: (t, x, y, size, c) => { g.fillStyle = c; g.font = DISPLAY(size * S); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x * S, y * S) },
    line: (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w * S; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S))); g.stroke() },
    /** Top to bottom through `cols`, evenly. */
    grad: (y0, y1, cols) => { const l = g.createLinearGradient(0, y0 * S, 0, y1 * S); cols.forEach((c, i) => l.addColorStop(i / Math.max(1, cols.length - 1), c)); return l },
    sky: (cols, y0, y1) => { g.fillStyle = H.grad(y0, y1, cols); g.fillRect(0, px(y0), px(AW) + 1, px(y1) - px(y0)) },
    glow: (x, y, r, c, a = 1, flat = 1) => { g.save(); g.globalAlpha = a; g.translate(x * S, y * S); g.scale(1, flat); const l = g.createRadialGradient(0, 0, 0, 0, 0, r * S); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(-r * S, -r * S, 2 * r * S, 2 * r * S); g.restore() },
    stars: (n, ymax, cols = ['#dfe9ff', '#7f92bd']) => { for (let i = 0; i < n; i++) { const x = rnd() * AW, y = rnd() * ymax, big = rnd() < 0.16; g.globalAlpha = 0.45 + rnd() * 0.55; H.ell(x, y, big ? 0.55 : 0.32, big ? 0.55 : 0.32, big ? cols[0] : cols[1]) } g.globalAlpha = 1 },
    /** Hills across the whole width: a rolling line (`sharp`: peaks), lit along its top. */
    ridge: (base, amp, step, col, { sharp = false, lit = null } = {}) => { const pts = []; for (let x = -step; x <= AW + step; x += step) pts.push([x + (rnd() - 0.5) * step * 0.5, base + (rnd() - 0.6) * amp * 2])
      const top = () => { g.moveTo(pts[0][0] * S, pts[0][1] * S); for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; if (sharp) g.lineTo(bx * S, by * S); else g.bezierCurveTo((ax + bx) / 2 * S, ay * S, (ax + bx) / 2 * S, by * S, bx * S, by * S) } }
      g.fillStyle = col; g.beginPath(); top(); g.lineTo((AW + step) * S, AH * S); g.lineTo(-step * S, AH * S); g.fill()
      if (lit) { g.strokeStyle = lit; g.lineWidth = 0.7 * S; g.lineJoin = 'round'; g.beginPath(); top(); g.stroke() } },
    /** The floor from the back wall to the front. */
    ground: (y0, cols) => { g.fillStyle = H.grad(y0, AH, cols); g.fillRect(0, px(y0), px(AW) + 1, px(AH) - px(y0) + 1) },
    /** The ring at `k` times its size. */
    ring: (k, f) => H.ell(RING.x, RING.y, RING.rx * k, RING.ry * k, f),
    ringLine: (k, c, w) => { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.ellipse(RING.x * S, RING.y * S, RING.rx * k * S, RING.ry * k * S, 0, 0, 7); g.stroke() },
    /** Draws `fn` only inside the ring (or, `out`, only outside it, below y0). */
    inRing: (k, fn, out = null) => { g.save(); g.beginPath(); if (out !== null) g.rect(0, out * S, AW * S + 1, AH * S); g.ellipse(RING.x * S, RING.y * S, RING.rx * k * S, RING.ry * k * S, 0, 0, 7); g.clip(out !== null ? 'evenodd' : 'nonzero'); fn(); g.restore() },
    /** Stripes running away to a point behind the back wall. */
    fan: (n, f, vy = 20) => { for (let i = 0; i < n; i += 2) { const x0 = -260 + (i / n) * 840, x1 = -260 + ((i + 1) / n) * 840; H.poly([[160, vy], [x1, 190], [x0, 190]], f) } },
    /** Boards or courses across the floor, closer together the further off they are. */
    rows: (y0, n, c, w = 0.5) => { for (let i = 1; i <= n; i++) { const y = y0 + (AH + 6 - y0) * (i / n) ** 1.9; H.line([[0, y], [AW, y]], c, w * (0.35 + 0.65 * (i / n))) } },
    /** `n` flat marks scattered on the floor, sized by how near they are: fn(x, y, size, i). */
    scatter: (n, y0, fn, where = null) => { for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) { const y = y0 + (AH - y0) * rnd() ** 0.8, x = rnd() * AW, d = Math.hypot((x - RING.x) / RING.rx, (y - RING.y) / RING.ry); if (where && !where(d, x, y)) continue; fn(x, y, 0.35 + 0.65 * ((y - y0) / (AH - y0)), i++) } },
    crowd: (x, y, shirt, skin) => crowd.push({ x, y, shirt, skin, hair: HAIR[Math.floor(rnd() * HAIR.length)], ph: rnd() * 6.28, hype: rnd() }),
    /** Rows of seats full of people; `skip(x, y)` leaves a place empty. */
    tiers: (tiers, shirts, skins, skip = () => false) => tiers.forEach(([y, h, f], t) => { H.r(0, y, AW, h, H.grad(y, y + h, [f, '#0a1020'])); H.r(0, y + h - 0.8, AW, 0.8, '#070b16'); H.r(0, y + h - 0.3, AW, 0.3, '#3a4766')
      for (let x = 1.5 + (t % 2) * 2.2; x < AW - 2; x += 4.4) { if (rnd() < 0.07) continue; const jx = x + (rnd() - 0.5) * 0.9
        const set = rnd() < 0.2 ? shirts[0] : shirts[1], shirt = set[Math.floor(rnd() * set.length)], skin = skins[Math.floor(rnd() * skins.length)]; if (!skip(jx, y)) H.crowd(jx, y + 3.4, shirt, skin) } }),
    /** The wheel in the middle: the four types' colours round the arena's name. */
    wheel: (bg, fg, label) => { const { x, y } = RING, cy = y - 8, cols = Object.values(TC)
      for (let k = 0; k < 4; k++) { g.globalAlpha = 0.4; g.fillStyle = cols[k]; g.beginPath(); g.moveTo(x * S, cy * S); g.ellipse(x * S, cy * S, 46 * S, 13 * S, 0, (k * Math.PI) / 2 + 0.03, ((k + 1) * Math.PI) / 2 - 0.03); g.fill() }
      g.globalAlpha = 1; H.ell(x, cy, 37, 10.2, bg); g.strokeStyle = fg; g.globalAlpha = 0.45; g.lineWidth = 0.5 * S; g.beginPath(); g.ellipse(x * S, cy * S, 47.6 * S, 13.6 * S, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x * S, cy * S, 35 * S, 9.4 * S, 0, 0, 7); g.stroke()
      // lying flat on the floor
      g.save(); g.globalAlpha = 0.85; g.translate(x * S, cy * S); g.scale(1, 0.62); g.fillStyle = fg; g.font = DISPLAY((label.length > 10 ? 9 : label.length > 8 ? 10.5 : 13) * S); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 0.4 * S); g.restore(); g.globalAlpha = 1 },
    /** A cage or a glass dome's ribs, over everything behind the ring. */
    dome: (col, w = 0.7) => { g.strokeStyle = col; g.globalAlpha = 0.55; g.lineWidth = w * S; for (let i = 0; i <= 10; i++) { const x = (i / 10) * AW; g.beginPath(); g.moveTo(x * S, 86 * S); g.quadraticCurveTo((160 + (x - 160) * 0.3) * S, -30 * S, 160 * S, -10 * S); g.stroke() }
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(160 * S, 86 * S, (170 - j * 30) * S, (70 - j * 22 + 0.01) * S, 0, Math.PI, 2 * Math.PI); g.stroke() } g.globalAlpha = 1 },
    /** The big screen over the stands (the arena writes on it). */
    board: () => { for (const x of [116, 200]) { H.r(x, 30, 4, 44, H.grad(30, 74, ['#3a4668', '#1c2338'])); H.r(x, 30, 0.8, 44, '#5a688c') } H.box(110, 1.5, 100, 31, 2.5, '#05070f'); H.box(110.8, 2.3, 98.4, 29.4, 2, '#2b3654'); H.box(112.4, 3.4, 95.2, 27.2, 1.2, '#0b1430') },
    /** Darkens the picture's edges, so the eye goes to the ring. */
    vignette: (a = 0.5) => { const l = g.createRadialGradient(160 * S, 112 * S, 90 * S, 160 * S, 104 * S, 215 * S); l.addColorStop(0, 'rgba(3,5,14,0)'); l.addColorStop(1, `rgba(3,5,14,${a})`); g.fillStyle = l; g.fillRect(0, 0, px(AW) + 1, px(AH) + 1) },
    /** The pads the pets stand on. `pad`: top, inner, side, under. */
    pads: (list, pad) => { for (const [p, k] of list) { const d = 6.5 * k, x0 = p.x - p.rx, x1 = p.x + p.rx
      const side = g.createLinearGradient(x0 * S, 0, x1 * S, 0); side.addColorStop(0, pad[3]); side.addColorStop(0.3, pad[2]); side.addColorStop(0.55, pad[1]); side.addColorStop(1, pad[3])
      H.glow(p.x, p.y + d, p.rx * 1.35, 'rgba(0,0,0,.75)', 0.8, 0.3)
      g.fillStyle = side; g.beginPath(); g.ellipse(p.x * S, (p.y + d) * S, p.rx * S, p.ry * S, 0, 0, Math.PI); g.lineTo(x0 * S, p.y * S); g.ellipse(p.x * S, p.y * S, p.rx * S, p.ry * S, 0, Math.PI, 0, true); g.lineTo(x1 * S, (p.y + d) * S); g.fill()
      g.strokeStyle = pad[3]; g.lineWidth = 0.5 * S; g.globalAlpha = 0.6; for (let i = 1; i < 14; i++) { const a = (i / 14) * Math.PI, x = p.x + Math.cos(a) * p.rx, y = p.y + Math.sin(a) * p.ry; g.beginPath(); g.moveTo(x * S, y * S); g.lineTo(x * S, (y + d) * S); g.stroke() } g.globalAlpha = 1
      H.ell(p.x, p.y, p.rx, p.ry, pad[0]); g.fillStyle = H.grad(p.y - p.ry, p.y + p.ry, [pad[2], pad[1]]); g.beginPath(); g.ellipse(p.x * S, (p.y + 0.2) * S, (p.rx - 3 * k) * S, (p.ry - 1.1 * k) * S, 0, 0, 7); g.fill()
      g.strokeStyle = pad[0]; g.globalAlpha = 0.5; g.lineWidth = 0.4 * S; g.beginPath(); g.ellipse(p.x * S, p.y * S, p.rx * 0.6 * S, p.ry * 0.6 * S, 0, 0, 7); g.stroke(); g.globalAlpha = 1 } },
  }
  return H
}
