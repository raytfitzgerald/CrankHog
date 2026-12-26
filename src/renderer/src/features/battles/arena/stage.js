// The bout arena: a night stadium (or one of eleven others) with every move animated, playing a round's beats
// (core/battles/arena-script.ts). It began as crankhog.app/draftwork/pet-battles' arena.js. Places are in a 320 x 180
// space (S pixels to a unit). The fight itself, the arena, the pets and the moves, is pixel art: it's drawn on a small
// canvas, Q pixels to a unit, and shown a whole number of times bigger. The names, numbers and words over it are drawn
// after, at the screen's own resolution, so they stay sharp. It stays plain JavaScript (typed by
// stage.d.ts) while the art is still changing.
/* eslint-disable */
import { ARENA_THEMES } from './arenas.js'
import { backdropKit, DISPLAY } from './backdrop.js'
import { frameOf, Ink } from './pets'

  const AW = 320, AH = 180
  const TC = { sprint: '#e88826', climb: '#37b858', diesel: '#2997fe', spin: '#a26ad5' }
  const TL = { sprint: '#ffd08a', climb: '#a8f0b8', diesel: '#9fd2ff', spin: '#dcb8ff' }
  const ME = { x: 92, y: 158, rx: 38, ry: 10 }, FOE = { x: 234, y: 112, rx: 27, ry: 7 }
  /** Art pixels to a unit: the fight is 640 x 360 of them, about as fine as the world the pets roam. */
  const Q = 2
  /** A pet's drawing moves this many times a second, as a sprite's frames would, so its pixels don't crawl. */
  const FPS = 10
  /** Takes a smooth picture down to steps of light, dithered where they meet. */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  function dither(g) {
    const { width: w, height: h } = g.canvas, im = g.getImageData(0, 0, w, h), d = im.data, step = 9
    // the steps are even to the eye, so closer together in the dark
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const v = Math.max(d[i], d[i + 1], d[i + 2]); if (!v) continue
      const to = Math.floor(Math.sqrt(v * 255) / step + (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16) * step, k = (to * to) / 255 / v; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k }
    g.putImageData(im, 0, 0)
  }
  /** A pet across the ring is this much smaller. */
  const FAR = 0.72

  /* ---------- an arena's backdrop, drawn once for the size it's shown at ---------- */
  const PAD = ['#5d6a86', '#46516b', '#39435c', '#0d1120']
  const BUILT = {}
  function stadium(id, S, me = ME) {
    const key = `${id}:${me.y}`
    if (BUILT[key]?.S === S) return BUILT[key]
    const th = ARENA_THEMES.find((t) => t.id === id) || ARENA_THEMES[0]
    const c = document.createElement('canvas'); c.width = Math.round(AW * S); c.height = Math.round(AH * S)
    const g = c.getContext('2d', { willReadFrequently: true }), crowd = [], H = backdropKit(g, S, crowd, TC)
    th.bg(H)
    H.pads([[me, 1], [FOE, FAR]], th.pad || PAD)
    dither(g)
    return (BUILT[key] = { S, c, crowd, th })
  }

  /** The LED ribbon's words, `S` pixels to a unit, w units wide. */
  const ribbon = (txt, S) => { const c = document.createElement('canvas'), g = c.getContext('2d'), font = DISPLAY(7.4 * S); g.font = font; const w = g.measureText(txt).width / S + 40; c.width = Math.ceil(w * S); c.height = Math.ceil(10 * S)
    g.font = font; g.textBaseline = 'middle'; g.fillStyle = '#f2c23a'; g.shadowColor = 'rgba(242,194,58,.7)'; g.shadowBlur = 2 * S; g.fillText(txt, 0, 5.4 * S); return { c, w } }

  /* ---------- the live arena ---------- */
  export function createArena(cv, opts = {}) {
    const sharp = cv.getContext('2d'), scene = document.createElement('canvas'), art = scene.getContext('2d')
    scene.width = AW * Q; scene.height = AH * Q
    // device pixels to a unit where it's shown: always a whole number to an art pixel, so they're all one size, and 8 (2,560 across) at most
    const fit = () => Q * Math.min(4, Math.max(1, Math.ceil(((cv.clientWidth || 960) * (window.devicePixelRatio || 1)) / (AW * Q) - 0.05)))
    let shown = fit(); cv.width = AW * shown; cv.height = AH * shown
    // what's being drawn on now, and its pixels to a unit: the art first, then the words over it
    let ctx = art, S = Q
    // `lift` raises your pet and its plate, for a box drawn over the arena's foot
    const lift = opts.lift || 0
    const MEh = lift ? { ...ME, y: ME.y - lift } : ME
    let themeId = opts.theme || 'pen', ARN = stadium(themeId, Q, MEh), th = ARN.th
    let visible = true, stopped = false
    const reduce = opts.reduce ?? matchMedia('(prefers-reduced-motion: reduce)').matches
    const BEATS = { sprint: 'diesel', diesel: 'climb', climb: 'spin', spin: 'sprint' }
    const mk = (v, base, side) => { const u = v.art.size * (side > 0 ? 1 : FAR)
      // how far it reaches from its middle, whatever sticks out of it, so its layer always holds the whole of it at any turn
      const [fx0, fy0, fx1, fy1] = frameOf(v.art), mid = v.art.h / 2, reach = Math.hypot(Math.max(-fx0, fx1), Math.max(Math.abs(fy0 + mid), Math.abs(fy1 + mid))) * u
      return { reach, painted: -9, k: v.id, art: v.art, u, layer: document.createElement('canvas'), hurtT: -9, at: { ...base, h: v.art.h * u }, lift: v.art.flies ? (side > 0 ? 9 : 7) : 0, side, ox: 0, oy: 0, rot: 0, sc: 1, flash: 0, alpha: 1, legs: v.pct, shown: v.pct, lag: v.pct, n: v.name, sp: v.kind, t: v.type, lv: v.level, max: v.max || 0, guard: 0, pending: [], clean: 1 } }
    let me = null, foe = null
    // clock and tweens
    let clock = 0, speed = 1; const waits = [], tws = []
    const wait = (ms) => new Promise((res) => waits.push([clock + ms / 1000, res]))
    const tween = (o, k, to, ms, ease = (t) => 1 - (1 - t) ** 3) => new Promise((res) => tws.push({ o, k, from: o[k], to, t0: clock, d: ms / 1000, ease, res }))
    const both = (...p) => Promise.all(p)
    // effects
    const parts = [], fx = [], texts = []
    let shake = 0, flashA = 0, flashC = '#fff', dark = 0, bars = 0, banner = null, hype = 0, pyroT = -9, ribbonX = 0
    const bump = (a) => { if (!reduce) shake = Math.max(shake, a) }
    const flash = (c, a) => { if (!reduce) { flashC = c; flashA = Math.min(0.22, a) } }
    const P = (x, y, o = {}) => parts.push({ x, y, vx: o.vx || 0, vy: o.vy || 0, g: (o.g || 0) * (th.lowg ? 0.3 : 1), life: o.life || 0.6, t: 0, s: o.s || 2, c: o.c || '#fff', drag: o.drag || 0.96, glow: o.glow, shrink: o.shrink !== false })
    const burst = (x, y, n, col, sp = 80, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random()); P(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || 1) - (o.up || 0), g: o.g || 0, life: 0.3 + Math.random() * (o.life || 0.6), s: o.s || 1 + Math.floor(Math.random() * 3), c: Array.isArray(col) ? col[i % col.length] : col, glow: o.glow }) } }
    const FX = (dur, draw, front = true) => new Promise((res) => fx.push({ t0: clock, dur, draw, front, res }))
    const say = (txt, x, y, col = '#fff', size = 12, o = {}) => texts.push({ txt, x, y, col, size, t0: clock, dur: o.dur || 1.1, rise: o.rise ?? 14, pop: o.pop ?? true, stroke: o.stroke || '#05070f' })
    const centre = (p) => [p.at.x + p.ox, p.at.y - p.lift - p.at.h * 0.45 * p.sc + p.oy]


    /* ---------- hits: the round's real numbers, in the order the move lands them ---------- */
    async function hit(att, def, _power, type, o = {}) {
      const h = att.pending.shift(); if (!h) return
      const d = h.damage, eff = h.eff, [cx, cy] = centre(def)
      def.flash = 1; def.legs = h.pct; hype = Math.min(1, hype + 0.25 + d / 100)
      bump(o.big ? 7 : 3 + Math.min(d, 60) / 15); flash(o.big ? TL[type] : '#ffffff', o.big ? 0.35 : 0.12 + Math.min(d, 60) / 250)
      burst(cx, cy, o.big ? 70 : 26, ['#fff', TL[type], TC[type]], o.big ? 160 : 100, { glow: true })
      FX(0.35, (g, t) => { g.globalCompositeOperation = 'lighter'; ring(g, cx, cy, 6 + t * (o.big ? 70 : 34), 1 - t, TL[type], 3) })
      tween(def, 'ox', -def.side * -(o.big ? 14 : 7), 70).then(() => tween(def, 'ox', 0, 380))
      say(`${d}`, cx + (def.side > 0 ? 14 : -14), cy - 18, h.crit ? '#f2c23a' : '#fff', o.big || h.crit ? 22 : 16)
      // a critical hit says so in gold words that rise and fade (no flash: the hit's own flash is as for any hit)
      if (h.crit) await wait(140), say('Critical hit', cx, cy - 46, '#f2c23a', 10, { dur: 1.4 })
      if (h.blocked) await wait(120), say(d ? 'Blocked half' : 'Blocked', cx, cy - 34, '#a8f0b8', 9, { dur: 1.2 })
      else if (eff > 1) await wait(160), say('It hits hard', cx, cy - 34, TL[type], 9, { dur: 1.3 })
      else if (eff < 1) await wait(160), say('It glances off', cx, cy - 34, '#9aadc4', 8, { dur: 1.2 })
      if (att.clean !== 1) say(`Clean ${att.clean.toFixed(2)}`, att.at.x, att.at.y - att.at.h - 8, '#77c3ff', 8, { dur: 1.2 })
      await wait(80); def.flash = 0.6; await wait(60); def.flash = 1; await wait(60); def.flash = 0
    }
    async function bonk(p) {
      say('BONKED', p.at.x + p.ox, p.at.y - p.at.h - 18, '#ff8a88', 22, { dur: 1.8, rise: 4 })
      pyroT = clock; hype = 1; flash('#fff', 0.4); bump(8)
      await both(tween(p, 'rot', p.side * 1.4, 600), tween(p, 'oy', 10, 600), tween(p, 'alpha', 0, 900))
      await wait(700)
    }
    const ring = (g, x, y, r, a, col, w = 2) => { g.globalAlpha = Math.max(0, a); g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); g.ellipse(x * S, y * S, r * S, r * 0.42 * S, 0, 0, 7); g.stroke(); g.globalAlpha = 1 }
    const glow = (g, x, y, r, col, a = 1) => { const gr = g.createRadialGradient(x * S, y * S, 0, x * S, y * S, r * S); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect((x - r) * S, (y - r) * S, 2 * r * S, 2 * r * S); g.globalAlpha = 1 }
    const bolt = (g, x1, y1, x2, y2, col, w = 2, jit = 8) => { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); g.moveTo(x1 * S, y1 * S); const n = 7
      for (let i = 1; i < n; i++) { const t = i / n; g.lineTo((x1 + (x2 - x1) * t + (Math.random() - 0.5) * jit) * S, (y1 + (y2 - y1) * t + (Math.random() - 0.5) * jit) * S) } g.lineTo(x2 * S, y2 * S); g.stroke() }

    /** A tumbling rock, `r` units across its middle. */
    const rock = (x, y, r, rot) => { const p = [1, 0.86, 1.04, 0.9, 1.06, 0.84, 0.98, 0.9].map((k, i) => { const a = rot + (i / 8) * 6.283; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k] }); D.poly(p, '#6a5a44'); D.line([...p, p[0]], '#0b1428', Math.min(1, r * 0.14))
      D.poly([p[0], p[1], p[2], [x, y]], '#8a7656'); D.poly([p[4], p[5], p[6], [x, y]], '#4a3d2e') }

    /** The wall a guard puts up just in front of a pet, `k` of its height: stone blocks, or (`hex`) a shield of light. */
    const drawWall = (p, k, hex) => { const u = p.side > 0 ? 1 : FAR, x = p.at.x + p.side * (p.art.w * p.u * 0.5 + 7 * u), y0 = p.at.y + 3 * u
      if (hex) { D.lighter(); for (let j = 0; j < 7; j++) for (let i = 0; i < 2 + (j % 2); i++) { if (j / 7 > k) continue; const cx = x + (i - 0.5 - (j % 2) * 0.5) * 8 * u, cy = y0 - (5 + j * 6.9) * u, pts = Array.from({ length: 7 }, (_, n) => [cx + Math.sin(n * 1.0472) * 4.2 * u, cy - Math.cos(n * 1.0472) * 4.2 * u]); D.a(0.22 + 0.1 * Math.sin(T * 2 + i + j)); D.poly(pts, '#2997fe'); D.a(0.9); D.line(pts, '#9fd2ff', 0.7 * u) } D.a(1); D.normal(); return }
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, AW * S, (y0 + 2) * S); ctx.clip(); const drop = (1 - k) * 46 * u
      for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { const w = (j + i) % 2 ? 8.4 : 5.6, bx = x + (i ? (j % 2 ? -1.4 : 1.4) : -7) * u, by = y0 - (j + 1) * 7 * u + drop; ctx.beginPath(); ctx.roundRect(bx * S, by * S, w * u * S, 7 * u * S, 1.2 * u * S); ctx.fillStyle = ['#7a6950', '#6a5a44', '#857459'][(i + j * 2) % 3]; ctx.fill(); ctx.strokeStyle = '#0b1428'; ctx.lineWidth = 0.9 * u * S; ctx.stroke(); D.line([[bx + 1.3 * u, by + 1.3 * u], [bx + (w - 1.6) * u, by + 1.3 * u]], '#a8967a', 0.6 * u) } ctx.restore() }

    /* ---------- the moves ---------- */
    const dash = async (a, d, type) => { const [tx] = centre(d), dx = tx - a.at.x - a.side * 26, ty = d.at.y - a.at.y - (d.at.h - a.at.h) * 0.2
      let trail = true; const ghosts = []
      const keep = async () => { while (trail) { ghosts.push([a.ox, a.oy, clock]); await wait(16) } }
      keep(); FX(0.4, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const y = a.at.y - a.at.h * Math.random() + a.oy; g.globalAlpha = (1 - t) * 0.6; g.fillStyle = TL[type]; g.fillRect((a.at.x + a.ox - a.side * (10 + Math.random() * 60)) * S, y * S, (20 + Math.random() * 40) * S, S) } g.globalAlpha = 1 }, false)
      a.ghosts = ghosts
      await both(tween(a, 'ox', dx, 170, (t) => t * t), tween(a, 'oy', ty, 170, (t) => t * t), tween(a, 'sc', 1 - (a === me ? 0.25 : -0.3), 170))
      trail = false; return async () => { await both(tween(a, 'ox', 0, 320), tween(a, 'oy', 0, 320), tween(a, 'sc', 1, 320)); a.ghosts = null } }
    const charge = (a, col, ms = 600) => FX(ms / 1000, (g, t) => { const [x, y] = centre(a); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 20 + 20 * t, col, 0.6 * t)
      for (let i = 0; i < 4; i++) { const an = Math.random() * 6.28, r = 40 * (1 - t) + Math.random() * 10; P(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.6, { vx: -Math.cos(an) * 60, vy: -Math.sin(an) * 40, life: 0.25, c: col, s: 2, glow: true }) } }, false)

    const MOVESET = {
      Snap: async (a, d) => { const back = await dash(a, d, 'sprint'); await hit(a, d, 40, 'sprint'); await back() },
      Jump: async (a, d) => { const [tx] = centre(d); a.ghosts = []
        await both(tween(a, 'oy', -70, 260, (t) => 1 - (1 - t) ** 2), tween(a, 'ox', (tx - a.at.x) * 0.55, 260))
        await both(tween(a, 'oy', d.at.y - a.at.y - 6, 140, (t) => t * t), tween(a, 'ox', tx - a.at.x - a.side * 18, 140))
        FX(0.5, (g, t) => { g.globalCompositeOperation = 'lighter'; ring(g, d.at.x, d.at.y, 10 + t * 50, 1 - t, '#ffd08a', 3) }); burst(d.at.x, d.at.y, 30, ['#9a8f7a', '#c9b48a'], 90, { flat: 0.4, up: 40, g: 200 })
        await hit(a, d, 65, 'sprint'); await both(tween(a, 'ox', 0, 360), tween(a, 'oy', 0, 360)); a.ghosts = null },
      'Double kick': async (a, d) => { let back = await dash(a, d, 'sprint'); await hit(a, d, 45, 'sprint'); await back(); await wait(80); back = await dash(a, d, 'sprint'); await hit(a, d, 45, 'sprint'); await back() },
      Rattle: async (a, d) => { const [x, y] = centre(d); await charge(a, '#ffd08a', 400)
        await FX(0.9, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const an = Math.random() * 6.28; bolt(g, x + Math.cos(an) * 30, y + Math.sin(an) * 20 - 10, x, y, Math.random() < 0.5 ? '#ffd08a' : '#fff', 1.5, 10) } d.flash = Math.random() < 0.3 ? 1 : 0 })
        d.flash = 0; bump(3); say('Grit cost up', x, y - 30, '#ffd08a', 9) },
      Root: async (a, d) => { await charge(a, '#a8f0b8', 500); bump(4)
        const crack = FX(1.1, (g, t) => { for (let i = 0; i < 6; i++) { const an = i * 1.05 + 0.3, r = Math.min(1, t * 3), q = (k, w) => [d.at.x + Math.cos(an + w) * k * r * d.at.rx, d.at.y + Math.sin(an + w) * k * r * d.at.ry]; D.line([q(0.1, 0), q(0.4, 0.16), q(0.65, -0.1), q(0.95, 0.06)], '#0a0f0c', 1) } }, false)
        for (let i = 0; i < 5; i++) { const sx = d.at.x - 18 + i * 9, h = 18 + (i % 2) * 12
          FX(0.9, (g, t) => { const k = t < 0.2 ? t / 0.2 : t > 0.75 ? (1 - t) / 0.25 : 1; g.fillStyle = '#5b4a36'; g.beginPath(); g.moveTo((sx - 5) * S, d.at.y * S); g.lineTo(sx * S, (d.at.y - h * k) * S); g.lineTo((sx + 5) * S, d.at.y * S); g.fill(); g.fillStyle = '#8a7656'; g.beginPath(); g.moveTo((sx - 1) * S, d.at.y * S); g.lineTo(sx * S, (d.at.y - h * k) * S); g.lineTo((sx + 2) * S, d.at.y * S); g.fill() })
          burst(sx, d.at.y, 6, ['#8a7656', '#5b4a36'], 70, { up: 60, g: 260 }); await wait(50) }
        await hit(a, d, 55, 'climb'); await crack },
      'Grind down': async (a, d) => { await charge(a, '#a8f0b8', 500); const ball = { x: a.at.x + a.side * 20, y: a.at.y - 10, r: 0 }
        FX(1.0, (g, t) => { const k = Math.min(1, t * 1.6), x = ball.x + (d.at.x - ball.x) * k, y = ball.y + (d.at.y - 12 - ball.y) * k, R = 12 - 4 * k; ball.r += 0.4
          rock(x, y, R, ball.r)
          if (k < 1) P(x, y + R, { vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, g: 120, c: '#9a8f7a', life: 0.5 }) })
        await wait(620); await hit(a, d, 80, 'climb', { big: false }); say('Guard down', d.at.x, d.at.y - d.at.h - 26, '#ff8a88', 9) },
      'Dig in': async (a) => { a.guard = 1; bump(3)
        await FX(0.7, (g, t) => drawWall(a, Math.min(1, t * 2.5), false))
        say('Guard up', a.at.x, a.at.y - a.at.h - 12, '#a8f0b8', 10); a.wall = true },
      Switchback: async (a, d) => { for (let i = 0; i < 3; i++) { const [x, y] = centre(d), sx = a.at.x + a.side * 20, sy = a.at.y - 30
          await FX(0.22, (g, t) => { const zx = sx + (x - sx) * t, zy = sy + (y - sy) * t + Math.sin(t * 9) * 12; rock(zx, zy, 4.2, t * 12); P(zx, zy, { c: '#a8f0b8', life: 0.25, s: 2, glow: true }) }); bump(2); burst(x, y, 10, ['#a8f0b8', '#8a7656'], 70) }
        d.flash = 1; await wait(100); d.flash = 0; say('Snap down', d.at.x, d.at.y - d.at.h - 20, '#ff8a88', 9) },
      'Steady drip': async (a, d) => { const [x, y] = centre(d), [sx, sy] = centre(a)
        for (let i = 0; i < 6; i++) { FX(0.4, (g, t) => { const k = t, px = sx + (x - sx) * k, py = sy + (y - sy) * k - Math.sin(k * 3.14) * 30; D.path(`M${px},${py - 5}C${px + 1},${py - 2.6} ${px + 3},${py - 1} ${px + 3},${py + 0.8}A3,3 0 0 1 ${px - 3},${py + 0.8}C${px - 3},${py - 1} ${px - 1},${py - 2.6} ${px},${py - 5}Z`, '#6db9ff'); D.dot(px - 1, py + 0.6, 0.9, '#eaf6ff') }); await wait(70) }
        await wait(260); burst(x, y, 20, ['#9fd2ff', '#2997fe'], 70, { g: 200 }); await hit(a, d, 35, 'diesel'); say('Grit +1', a.at.x, a.at.y - a.at.h - 20, '#9fd2ff', 9) },
      'Long pull': async (a, d) => { await charge(a, '#9fd2ff', 900); const [sx, sy] = centre(a), [x, y] = centre(d)
        for (let i = 0; i < 12; i++) P(a.at.x - a.side * 10, a.at.y - 10, { vx: -a.side * 30, vy: -40 - Math.random() * 30, c: '#c9d6e6', life: 1, s: 4, drag: 0.98 })
        await FX(0.7, (g, t) => { const k = Math.min(1, t * 3); g.globalCompositeOperation = 'lighter'; const ex = sx + (x - sx) * k, ey = sy + (y - sy) * k
          for (let w = 10; w > 0; w -= 3) { g.lineCap = 'round'; g.strokeStyle = w > 6 ? '#2997fe' : w > 3 ? '#9fd2ff' : '#fff'; g.lineWidth = w * S * (1 - t * 0.6); g.beginPath(); g.moveTo(sx * S, sy * S); g.lineTo(ex * S, ey * S); g.stroke() }
          for (let i = 0; i < 3; i++) ring(g, sx + (x - sx) * ((t * 3 + i / 3) % 1), sy + (y - sy) * ((t * 3 + i / 3) % 1), 8, 0.8, '#9fd2ff', 1.5) })
        await hit(a, d, 75, 'diesel') },
      Draft: async (a) => { a.guard = 1; await FX(1.0, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const y = a.at.y - Math.random() * a.at.h, x = a.at.x + a.side * (40 - ((t * 200 + i * 23) % 90)); g.globalAlpha = 0.5; g.fillStyle = '#9fd2ff'; g.fillRect(x * S, y * S, 16 * S, S) } g.globalAlpha = 1; glow(g, a.at.x, a.at.y - a.at.h / 2, 40, 'rgba(41,151,254,.5)', 0.6) })
        say('Half damage · Grit +2', a.at.x, a.at.y - a.at.h - 12, '#9fd2ff', 9) },
      'Tempo wall': async (a) => { a.guard = 1; await FX(0.9, (g, t) => drawWall(a, Math.min(1, t * 2), true))
        say('Sends back a quarter', a.at.x, a.at.y - a.at.h - 12, '#9fd2ff', 9); a.wall = 'hex' },
      Whirl: async (a, d) => { const [sx, sy] = centre(a), [x, y] = centre(d)
        for (let i = 0; i < 3; i++) { FX(0.45, (g, t) => { const px = sx + (x - sx) * t, py = sy + (y - sy) * t; g.globalCompositeOperation = 'lighter'; g.save(); g.translate(px * S, py * S); g.rotate(t * 20); g.strokeStyle = '#dcb8ff'; g.lineWidth = 2 * S; g.beginPath(); g.arc(0, 0, 7 * S, 0, 4.5); g.stroke(); g.restore() }); await wait(90) }
        await wait(300); await hit(a, d, 45, 'spin') },
      Cyclone: async (a, d) => { await charge(a, '#dcb8ff', 400); const [sx] = centre(a), base = { x: sx, y: a.at.y }
        const tw = FX(1.6, (g, t) => { const k = Math.min(1, t * 1.8), x = base.x + (d.at.x - base.x) * k, y = base.y + (d.at.y - base.y) * k; g.globalCompositeOperation = 'lighter'
          for (let i = 0; i < 16; i++) { const h = i * 4, w = 4 + i * 1.6, ph = clock * 18 + i * 0.7; g.globalAlpha = 0.55; g.strokeStyle = i % 2 ? '#a26ad5' : '#dcb8ff'; g.lineCap = 'round'; g.lineWidth = 2 * S; g.beginPath(); g.ellipse((x + Math.sin(clock * 5 + i * 0.4) * 2) * S, (y - h) * S, w * S, w * 0.28 * S, 0, ph, ph + 3.6); g.stroke() }
          g.globalAlpha = 1; if (Math.random() < 0.6) P(x + (Math.random() - 0.5) * 30, y - Math.random() * 60, { vx: (Math.random() - 0.5) * 80, vy: -30, c: '#dcb8ff', life: 0.4, glow: true }) })
        await wait(560); await both(tween(d, 'oy', -36, 400), tween(d, 'rot', 6.28 * 2, 900, (t) => t)); await hit(a, d, 75, 'spin'); await both(tween(d, 'oy', 0, 260, (t) => t * t)); d.rot = 0; bump(4); await tw },
      'Spin-up': async (a) => { await FX(1.0, (g, t) => { const [x, y] = centre(a); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) ring(g, x, y + 10 - i * 14, 20 + i * 3, 0.9 - t * 0.5, '#dcb8ff', 1.5); for (let i = 0; i < 6; i++) { const an = clock * 10 + i; P(x + Math.cos(an) * 24, y + Math.sin(an) * 9, { c: '#dcb8ff', life: 0.2, glow: true }) } })
        say('Snap up', a.at.x, a.at.y - a.at.h - 12, '#dcb8ff', 10) },
      'Smooth operator': async (a) => { a.guard = 1; await FX(1.1, (g, t) => { const [x, y] = centre(a); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const an = clock * 4 + (i * 6.28) / 10; glow(g, x + Math.cos(an) * 30, y + Math.sin(an) * 12, 6, 'rgba(162,106,213,.9)', 0.7); D.dot(x + Math.cos(an) * 30, y + Math.sin(an) * 12, 1.8, '#f0dcff') } glow(g, x, y, 36, 'rgba(162,106,213,.5)', 0.5) })
        say('Guard up', a.at.x, a.at.y - a.at.h - 12, '#dcb8ff', 10) },
    }

    /* ---------- power skills: the full show ---------- */
    async function cinema(a, d, name, type, body) {
      await both(tween(api, 'bars', 1, 300), tween(api, 'dark', 0.75, 400)); banner = { txt: name, t0: clock, type }; hype = 1
      await wait(900); await body(); await wait(500); banner = null; await both(tween(api, 'bars', 0, 400), tween(api, 'dark', 0, 500))
    }
    const SKILLMOVES = {
      'Threshold blast': (a, d) => cinema(a, d, 'Threshold blast', 'climb', async () => { const [sx, sy] = centre(a), [x, y] = centre(d)
        await FX(1.2, (g, t) => { g.globalCompositeOperation = 'lighter'; glow(g, sx, sy, 30 + 50 * t, 'rgba(242,194,58,.9)', t); for (let i = 0; i < 6; i++) { const an = Math.random() * 6.28, r = 70 * (1 - t) + 10; P(sx + Math.cos(an) * r, sy + Math.sin(an) * r * 0.6, { vx: -Math.cos(an) * 90, vy: -Math.sin(an) * 54, c: i % 2 ? '#f2c23a' : '#fff', life: 0.3, s: 2, glow: true }) } bump(1.5) })
        bump(9); flash('#ffe08a', 0.4)
        FX(1.1, (g, t) => { g.globalCompositeOperation = 'lighter'; const w = 26 * (1 - t) ** 0.5; for (let k = w; k > 0; k -= 5) { g.lineCap = 'round'; g.strokeStyle = k > 18 ? '#a8770f' : k > 9 ? '#f2c23a' : '#fff'; g.lineWidth = k * S; g.beginPath(); g.moveTo(sx * S, sy * S); g.lineTo((x + (x - sx) * 0.4) * S, (y + (y - sy) * 0.4) * S); g.stroke() } glow(g, x, y, 60, 'rgba(255,224,138,.9)', 1 - t) })
        for (let i = 0; i < 3; i++) { await wait(120); burst(x, y, 40, ['#f2c23a', '#fff', '#a8f0b8'], 180, { glow: true, life: 0.8 }); bump(6) }
        pyroT = clock; await hit(a, d, 150, 'climb', { big: true, clean: 1.08 }) }),
      Breakaway: (a, d) => cinema(a, d, 'Breakaway', 'sprint', async () => { for (let i = 0; i < 4; i++) { const back = await dash(a, d, 'sprint'); bump(4); burst(...centre(d), 20, ['#ffd08a', '#fff'], 140, { glow: true }); d.flash = 1; await wait(50); d.flash = 0; await back() }
        const [x, y] = centre(d); await FX(0.5, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) bolt(g, x, 0, x + (Math.random() - 0.5) * 20, y, '#fff', 3, 24); glow(g, x, y, 50, 'rgba(255,208,138,.9)', 1 - t) })
        pyroT = clock; await hit(a, d, 130, 'sprint', { big: true, clean: 1.12 }) }),
      'Second wind': (a) => cinema(a, a, 'Second wind', 'diesel', async () => { await FX(1.6, (g, t) => { g.globalCompositeOperation = 'lighter'; const [x, y] = centre(a); glow(g, x, y, 60, 'rgba(106,221,136,.7)', Math.sin(t * 3.14))
          for (let i = 0; i < 5; i++) P(a.at.x + (Math.random() - 0.5) * 60, a.at.y, { vy: -60 - Math.random() * 60, c: i % 2 ? '#6add88' : '#9fd2ff', life: 0.8, s: 2, glow: true, drag: 1 }) })
        a.legs = a.heal ?? a.legs; say('+40 % Legs, whole team', a.at.x, a.at.y - a.at.h - 16, '#6add88', 12, { dur: 1.6 }) }),
      'Cadence storm': (a, d) => cinema(a, d, 'Cadence storm', 'spin', async () => { const [x, y] = centre(d)
        for (let i = 0; i < 3; i++) { await FX(0.5, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let r = 0; r < 4; r++) { const rr = 50 * (1 - t) + r * 6; g.strokeStyle = r % 2 ? '#a26ad5' : '#dcb8ff'; g.lineWidth = 2 * S; g.beginPath(); g.arc(x * S, y * S, rr * S, clock * 12 + r, clock * 12 + r + 3.5); g.stroke() } })
          await hit(a, d, 40, 'spin', { clean: 1.04 }) } pyroT = clock }),
    }

    /* ---------- moves the draftwork page didn't have ---------- */
    Object.assign(MOVESET, {
      'Push on': async (a, d) => { const [sx, sy] = centre(a), [x, y] = centre(d)
        await FX(0.35, (g, t) => { g.globalCompositeOperation = 'lighter'; const px = sx + (x - sx) * t, py = sy + (y - sy) * t; glow(g, px, py, 10, 'rgba(159,210,255,.9)', 1); ring(g, px, py, 6, 1 - t * 0.5, '#9fd2ff', 1.5) })
        await hit(a, d, 25, 'diesel') },
    })
    Object.assign(SKILLMOVES, {
      Breakthrough: (a) => cinema(a, a, 'Breakthrough', 'sprint', async () => { const [x, y] = centre(a)
        await FX(1.2, (g, t) => { g.globalCompositeOperation = 'lighter'; glow(g, x, y, 24 + 30 * t, 'rgba(255,208,138,.9)', 0.8); for (let i = 0; i < 2; i++) bolt(g, x + (Math.random() - 0.5) * 50, y - 50, x, y, '#ffd08a', 1.5, 12) })
        bump(5); say('Next two hits count double', a.at.x, a.at.y - a.at.h - 16, '#ffd08a', 11, { dur: 1.6 }) }),
      'Wall of legs': (a) => cinema(a, a, 'Wall of legs', 'climb', async () => { a.wall = true; bump(6)
        await FX(1.0, (g, t) => { g.globalCompositeOperation = 'lighter'; const [x, y] = centre(a); glow(g, x, y, 40, 'rgba(168,240,184,.8)', Math.sin(t * 3.14)) })
        say('Blocks every hit for two rounds', a.at.x, a.at.y - a.at.h - 16, '#a8f0b8', 10, { dur: 1.6 }) }),
    })
    const NAME = { snap: 'Snap', jump: 'Jump', 'double-kick': 'Double kick', rattle: 'Rattle', root: 'Root', 'grind-down': 'Grind down', 'dig-in': 'Dig in', switchback: 'Switchback',
      'steady-drip': 'Steady drip', 'long-pull': 'Long pull', draft: 'Draft', 'tempo-wall': 'Tempo wall', whirl: 'Whirl', cyclone: 'Cyclone', 'spin-up': 'Spin-up', 'smooth-operator': 'Smooth operator',
      'push-on': 'Push on', 'threshold-blast': 'Threshold blast', breakaway: 'Breakaway', breakthrough: 'Breakthrough', 'second-wind': 'Second wind', 'wall-of-legs': 'Wall of legs' }
    const GENERIC = { sprint: 'Snap', climb: 'Root', diesel: 'Steady drip', spin: 'Whirl' }

    async function moveBeat(b, a, d) {
      a.pending = b.hits.slice(); a.clean = b.clean; a.heal = b.heal ? b.heal.pct : null
      const name = NAME[b.move] || opts.moveName?.(b.move) || b.move
      say(`${a.n} used ${name}`, 160, 60, '#eff4fa', 10, { rise: 0, dur: 1.2 }); await wait(reduce ? 250 : 450)
      const fn = SKILLMOVES[NAME[b.move]] || MOVESET[NAME[b.move]] || (b.hits.length ? MOVESET[GENERIC[a.t]] : null)
      if (fn) await fn(a, d)
      while (a.pending.length) await MOVESET['Push on'](a, d) // anything the animation didn't land
      if (b.reflect) { const [x, y] = centre(a); FX(0.4, (g, t) => { g.globalCompositeOperation = 'lighter'; ring(g, x, y, 8 + t * 30, 1 - t, '#9fd2ff', 2) })
        a.flash = 1; a.legs = b.reflect.pct; say(`${b.reflect.damage} sent back`, x, y - 20, '#9fd2ff', 10); await wait(300); a.flash = 0 }
      if (b.heal) {
        // a heal the move's own scene didn't show: a green lift and the Legs it gave back
        if (a.legs !== b.heal.pct && !SKILLMOVES[NAME[b.move]]) {
          const [x, y] = centre(a)
          FX(0.9, (g, t) => { g.globalCompositeOperation = 'lighter'; glow(g, x, y, 34, 'rgba(106,221,136,.7)', Math.sin(t * 3.14)) })
          for (let i = 0; i < 6; i++) P(a.at.x + (Math.random() - 0.5) * 40, a.at.y, { vy: -50 - Math.random() * 40, c: '#6add88', life: 0.7, s: 2, glow: true, drag: 1 })
          say(`+${b.heal.amount} Legs`, x, y - 26, '#6add88', 11, { dur: 1.3 })
          await wait(reduce ? 200 : 600)
        }
        a.legs = b.heal.pct
      }
      a.heal = null
      // what else it did, said over whoever it was done to
      for (const e of b.effects || []) {
        const w = EFFECT_SAY[e]
        if (!w) continue
        const on = w[1] === 'foe' ? d : a
        say(w[0], on.at.x, on.at.y - on.at.h - 14, w[2], 10, { dur: 1.3 })
        await wait(reduce ? 150 : 450)
      }
    }
    const EFFECT_SAY = {
      foeGuardDown: ['Guard down', 'foe', '#ff9f8a'], foeSnapDown: ['Slowed', 'foe', '#ff9f8a'], foePunchDown: ['Hits softer', 'foe', '#ff9f8a'],
      foeGritUp2: ['Moves cost more', 'foe', '#ff9f8a'], snapUp: ['Quicker', 'me', '#9fd2ff'], punchUp: ['Hits harder', 'me', '#ffd08a'],
      guardUp: ['Guard up', 'me', '#9fd2ff'], gritBack1: ['+1 Grit', 'me', '#f2c23a'], gritBack2: ['+2 Grit', 'me', '#f2c23a'],
    }
    async function restBeat(a, why) {
      const [x, y] = centre(a)
      FX(0.9, (g, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) ring(g, a.at.x, a.at.y - 2, 8 + ((t + i / 3) % 1) * 24, 1 - ((t + i / 3) % 1), '#9aadc4', 1) })
      say(why === 'grit' ? 'Out of Grit: rests' : 'Rests · Grit back', x, y - 26, '#9aadc4', 9, { dur: 1.2 }); await wait(900)
    }
    async function comeIn(side, v) {
      const old = side > 0 ? me : foe
      if (old && old.alpha > 0.05) await both(tween(old, 'ox', -side * 40, 300), tween(old, 'alpha', 0, 300))
      const p = mk(v, side > 0 ? MEh : FOE, side); p.alpha = 0; p.ox = -side * 40
      if (side > 0) me = p; else foe = p
      FX(0.5, (g, t) => { g.globalCompositeOperation = 'lighter'; ring(g, p.at.x, p.at.y, 6 + t * p.at.rx, 1 - t, TC[p.t], 3) })
      say(`Go, ${p.n}`, p.at.x, p.at.y - p.at.h - 18, '#eff4fa', 11, { dur: 1.2 })
      await both(tween(p, 'alpha', 1, 350), tween(p, 'ox', 0, 350))
    }
    async function winBeat(side) {
      const w = side > 0 ? me : foe
      pyroT = clock; hype = 1; flash('#fff', 0.3)
      say(side > 0 ? 'You win' : 'You lose', 160, 92, side > 0 ? '#f2c23a' : '#ff8a88', 22, { dur: 2.6, rise: 0 })
      if (w && w.alpha > 0.5) for (let i = 0; i < 3; i++) { await tween(w, 'oy', -10, 160); await tween(w, 'oy', 0, 160) }
      await wait(1200)
    }

    const short = (n) => { const w = n.replace(/^the /i, '').split(' ')[0].toUpperCase(); return w.length > 9 ? w.slice(0, 8) : w }
    let busy = Promise.resolve()
    /** Plays one round's beats (arena-script.ts) for the side shown at the front. */
    function play(beats, mine) {
      busy = busy.then(async () => {
        if (stopped) return
        for (const b of beats) {
          if (stopped) return
          const side = b.side === mine ? 1 : -1, a = side > 0 ? me : foe, d = side > 0 ? foe : me
          if (b.k === 'move' && a && d) await moveBeat(b, a, d)
          else if (b.k === 'rest' && a) await restBeat(a, b.why)
          else if (b.k === 'bonk' && a) await bonk(a)
          else if (b.k === 'in') await comeIn(side, opts.petView(b.pet))
          else if (b.k === 'extra' && d) { say(b.name, 160, 60, '#eff4fa', 10, { rise: 0, dur: 1.2 }); a && (a.pending = [{ damage: b.damage, eff: b.eff, blocked: false, pct: b.pct }]); await wait(400)
            if (a) await MOVESET[GENERIC[a.t]](a, d); else { d.legs = b.pct; d.flash = 1; bump(4); await wait(300); d.flash = 0 } }
          else if (b.k === 'win') await winBeat(side)
          await wait(reduce ? 150 : 300)
        }
        if (me) { me.guard = 0; me.wall = null } if (foe) { foe.guard = 0; foe.wall = null }
      })
      return busy
    }
    /** Puts both pets in the ring at once, as the bout stands (no show). */
    function setPets(mine, theirs) { me = mk(mine, MEh, 1); foe = mk(theirs, FOE, -1) }
    /** Each side's Grit, shown on its plate; null hides it. */
    let grit = { me: null, foe: null }
    function setGrit(mine, theirs, max) { grit = { me: mine == null ? null : { n: mine, max }, foe: theirs == null ? null : { n: theirs, max } } }
    /** Sets the bars to the bout as it stands, once a round has played. */
    function sync(mine, theirs) { for (const [p, v] of [[me, mine], [foe, theirs]]) if (p && v && p.k === v.id) { p.legs = v.pct; if (v.name) p.n = v.name; p.alpha = v.pct > 0 ? 1 : p.alpha; p.rot = 0; p.oy = 0 } }

    /* ---------- drawing ---------- */
    let ribText = opts.ribbon || 'CRANKHOG PEN  ·  CLEAN WINS  ·  ', rib = ribbon(ribText, Q)
    /** A pet, drawn on a layer of its own, so a flash or the arena's light only falls on the pet. */
    // a drawing that fails leaves that one out, said once, and never the whole fight black
    let failed = false
    const oops = (e) => { if (!failed) { failed = true; console.error(`battle arena: a drawing failed (arena ${themeId}, ${me?.sp ?? '?'} against ${foe?.sp ?? '?'}${opts.what ? `, ${opts.what}` : ''})`, e) } }
    const drawPet = (p) => { try { drawPetNow(p) } catch (e) { oops(e); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' } }
    const drawPetNow = (p) => {
      const cx = p.at.x + p.ox, cy = p.at.y - p.lift + p.oy, half = p.reach, px = Math.ceil(half * S * Math.max(1, p.sc)) * 2, up = p.at.h * 0.5
      const at = Math.floor(T * FPS) / FPS, still = p.layer.height === px && !p.flash && !p.flashed && !p.rot && p.sc === 1 && at === p.painted
      if (!still) {
        p.painted = at; p.flashed = p.flash > 0 || p.rot !== 0 || p.sc !== 1
        if (p.layer.width !== px || p.layer.height !== px) p.layer.width = p.layer.height = px
        const L = p.layer.getContext('2d'); L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1; L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, px, px)
        if (p.flash > 0) p.hurtT = T
        const ink = new Ink(); p.art.draw(ink, { t: reduce ? 0 : at + (p.side > 0 ? 0 : 1.3), hurt: T - p.hurtT < 0.4, tired: p.shown < 25 })
        L.translate(px / 2, px / 2); L.rotate(p.rot); L.scale(p.side * p.u * p.sc * S, p.u * p.sc * S); L.translate(0, up / p.u); ink.draw(L)
        // the arena's light: from above, and the ground's shade below
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-atop'
        const lit = L.createLinearGradient(0, px * 0.2, 0, px * 0.8); lit.addColorStop(0, th.lit || 'rgba(255,246,214,.12)'); lit.addColorStop(0.5, 'rgba(255,246,214,0)'); lit.addColorStop(1, th.shade || 'rgba(9,14,34,.3)'); L.fillStyle = lit; L.fillRect(0, 0, px, px)
        if (p.flash > 0) { L.globalAlpha = p.flash * 0.8; L.fillStyle = '#fff'; L.fillRect(0, 0, px, px) }
      }
      const put = (x, y, a) => { ctx.globalAlpha = a; ctx.drawImage(p.layer, Math.round(x * S) - px / 2, Math.round((y - up) * S) - px / 2) }
      if (p.ghosts) p.ghosts.slice(-6).forEach(([gx, gy], i) => put(p.at.x + gx, p.at.y - p.lift + gy, (0.12 + i * 0.05) * p.alpha))
      // its shadow, softer and smaller the higher it is
      const air = Math.min(1, (p.lift - p.oy) / 60), sw = p.art.w * p.u * 0.42 * (1 - air * 0.35), sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); sg.addColorStop(0, 'rgba(3,6,16,.62)'); sg.addColorStop(0.6, 'rgba(3,6,16,.4)'); sg.addColorStop(1, 'rgba(3,6,16,0)')
      ctx.save(); ctx.globalAlpha = p.alpha * (1 - Math.max(0, air) * 0.5); ctx.translate(cx * S, (p.at.y - 0.5) * S); ctx.scale(sw * S, sw * 0.2 * S); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore()
      put(cx, cy, p.alpha); ctx.globalAlpha = 1 }
    const disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x * S, y * S, r * S, 0, 7); ctx.fill() }
    const pill = (x, y, w, h, c) => { if (w <= 0) return; ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x * S, y * S, w * S, h * S, Math.min(w, h) * S / 2); ctx.fill() }
    const plateAt = (p, x, y, w, alignR) => { ctx.save(); ctx.fillStyle = 'rgba(11,20,40,.9)'; ctx.strokeStyle = '#3d4f6b'; ctx.lineWidth = 0.6 * S; ctx.beginPath(); ctx.roundRect(x * S, y * S, w * S, 27 * S, 3 * S); ctx.fill(); ctx.save(); ctx.clip()
      ctx.fillStyle = TC[p.t]; ctx.fillRect((alignR ? x + w - 2.5 : x) * S, y * S, 2.5 * S, 27 * S); ctx.restore(); ctx.stroke()
      const bx = x + (alignR ? 6 : 8), bw = w - 14
      // the level (and kind, under a name of the rider's own) on the right; the name fits what's left, smaller or cut short
      const lvText = p.sp && p.sp !== p.n ? `${p.sp} · Lv ${p.lv}` : `Lv ${p.lv}`
      ctx.font = `600 ${5 * S}px "Atkinson Hyperlegible Next Variable", sans-serif`; const lvW = ctx.measureText(lvText).width / S
      const room = Math.max(10, bw - lvW - 3); let size = 9; ctx.font = DISPLAY(size * S)
      while (size > 6 && ctx.measureText(p.n).width / S > room) { size -= 0.5; ctx.font = DISPLAY(size * S) }
      let name = p.n; if (ctx.measureText(name).width / S > room) { while (name.length > 1 && ctx.measureText(name + '…').width / S > room) name = name.slice(0, -1); name += '…' }
      ctx.fillStyle = '#eff4fa'; ctx.textBaseline = 'alphabetic'; ctx.fillText(name, bx * S, (y + 10.6) * S)
      ctx.font = `600 ${5 * S}px "Atkinson Hyperlegible Next Variable", sans-serif`; ctx.fillStyle = '#b3c2d6'; ctx.textAlign = 'right'; ctx.fillText(lvText, (bx + bw) * S, (y + 10.4) * S); ctx.textAlign = 'left'
      pill(bx, y + 14, bw, 4, '#050a16'); pill(bx, y + 14, bw * p.lag / 100, 4, '#ff8a88')
      const c = p.shown < 25 ? '#ff8a88' : p.shown < 50 ? '#fdc357' : '#6add88'; pill(bx, y + 14, bw * p.shown / 100, 4, c); ctx.globalAlpha = 0.35; pill(bx + 1, y + 14.6, bw * p.shown / 100 - 2, 1, '#ffffff'); ctx.globalAlpha = 1
      ctx.fillStyle = '#b3c2d6'; ctx.font = `600 ${4.4 * S}px "Atkinson Hyperlegible Next Variable", sans-serif`; ctx.fillText(p.max ? `Legs ${Math.round((p.shown * p.max) / 100)} / ${p.max}` : `Legs ${Math.round(p.shown)} %`, bx * S, (y + 24) * S)
      // the side's Grit, as pips at the end of the Legs line: lit for each point it has, out of the most it can hold
      const gr = p.side > 0 ? grit.me : grit.foe
      if (gr) { const pw = 2.6, gap = 0.9, n = gr.max, right = bx + bw, left = right - n * (pw + gap) + gap
        ctx.textAlign = 'right'; ctx.fillStyle = '#f2c23a'; ctx.fillText(`Grit ${gr.n}`, (left - 2) * S, (y + 24) * S); ctx.textAlign = 'left'
        for (let i = 0; i < n; i++) { ctx.fillStyle = i < gr.n ? '#f2c23a' : '#26324a'; ctx.beginPath(); ctx.roundRect((left + i * (pw + gap)) * S, (y + 20.6) * S, pw * S, 3.4 * S, 0.8 * S); ctx.fill() } }
      ctx.restore() }
    // `plateScale` draws the name cards smaller, from their outer corner, so more of the fight shows
    const pk = opts.plateScale || 1
    const plate = (p, x, y, w, alignR) => {
      if (pk === 1) return plateAt(p, x, y, w, alignR)
      const ax = alignR ? x + w : x
      ctx.save(); ctx.translate(ax * S, y * S); ctx.scale(pk, pk); ctx.translate(-ax * S, -y * S); plateAt(p, x, y, w, alignR); ctx.restore() }
    // the crowd: each kind of fan drawn once, arms down and arms up
    let fans = new Map()
    const fan = (c, cheer) => { const key = `${c.shirt}${c.skin}${c.hair}${cheer}`; let f = fans.get(key); if (f) return f
      f = document.createElement('canvas'); f.width = Math.ceil(7 * S); f.height = Math.ceil(10 * S); const g = f.getContext('2d'); g.scale(S, S); g.translate(1.5, 2); g.lineCap = 'round'
      if (cheer) { g.strokeStyle = c.skin; g.lineWidth = 0.75; g.beginPath(); g.moveTo(0.4, 4); g.lineTo(-0.5, 0.2); g.moveTo(3.4, 4); g.lineTo(4.3, 0.2); g.stroke() }
      g.fillStyle = c.shirt; g.beginPath(); g.roundRect(0, 3.3, 3.8, 5, [1.5, 1.5, 0, 0]); g.fill()
      g.fillStyle = c.skin; g.beginPath(); g.arc(1.9, 2, 1.25, 0, 7); g.fill(); g.fillStyle = c.hair; g.beginPath(); g.arc(1.9, 1.8, 1.3, Math.PI, 0); g.fill()
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,13,32,.34)'; g.fillRect(-2, -2, 8, 11); fans.set(key, f); return f }
    /** Keeps the words as sharp as their place on the screen, when the window or its zoom changes. */
    let checked = 0, fresh = false
    const redraw = () => { for (const k in BUILT) delete BUILT[k]; ARN = stadium(themeId, Q, MEh); rib = ribbon(ribText, Q) }
    document.fonts?.load(DISPLAY(20)).then((f) => { if (f.length && !stopped && !fresh) { fresh = true; redraw() } }, () => {})
    function resize() { if (T - checked < 0.4) return; checked = T; const want = fit(); if (want === shown) return
      shown = want; cv.width = AW * shown; cv.height = AH * shown }
    let last = performance.now(), T = 0, drawnAt = 0
    const frame = (now) => { try { frameNow(now) } catch (e) { oops(e); if (visible && !stopped) requestAnimationFrame(frame); else running = false } }
    const frameNow = (now) => { if (stopped) { running = false; return } if (!me || !foe) { last = now; requestAnimationFrame(frame); return } const real = Math.min(0.05, (now - last) / 1000); last = now; const dt = real * speed; clock += dt; T += real
      for (let i = waits.length - 1; i >= 0; i--) if (clock >= waits[i][0]) { const r = waits[i][1]; waits.splice(i, 1); r() }
      for (let i = tws.length - 1; i >= 0; i--) { const w = tws[i], k = Math.min(1, (clock - w.t0) / w.d); w.o[w.k] = w.from + (w.to - w.from) * w.ease(k); if (k >= 1) { tws.splice(i, 1); w.res() } }
      ;[me, foe].forEach((p) => { p.shown += (p.legs - p.shown) * Math.min(1, dt * 10); p.lag += (p.shown - p.lag) * Math.min(1, dt * (p.lag > p.shown + 1 ? 1.6 : 20)) })
      shake *= Math.pow(0.02, dt); flashA *= Math.pow(0.004, dt); hype *= Math.pow(0.6, dt)
      ctx = art; S = Q; const sx = Math.round((Math.random() - 0.5) * shake * S), sy = Math.round((Math.random() - 0.5) * shake * S)
      resize(); ctx.setTransform(1, 0, 0, 1, sx, sy)
      ctx.drawImage(ARN.c, 0, 0)
      // crowd
      if (th.crowd) ARN.crowd.forEach((c) => { const up = !reduce && Math.sin(T * (4 + c.hype * 6) + c.ph) > 1 - hype * 1.4 - 0.08, f = fan(c, up && c.hype > 0.5); ctx.drawImage(f, Math.round((c.x - 1.5) * S), Math.round((c.y - 2 - (up ? 1.2 : 0)) * S)) })
      // camera flashes
      const nflash = reduce || !th.crowd ? 0 : Math.floor(hype * 8); ctx.fillStyle = '#fff'; for (let i = 0; i < nflash; i++) if (Math.random() < 0.15) { const fx2 = Math.random() * AW, fy = 26 + Math.random() * 46; ctx.globalAlpha = 0.9; ctx.fillRect(fx2 * S, fy * S, S, S); ctx.globalAlpha = 0.25; ctx.fillRect((fx2 - 1) * S, (fy - 1) * S, 3 * S, 3 * S) } ctx.globalAlpha = 1
      // scoreboard
      if (th.board) { ctx.save(); ctx.beginPath(); ctx.rect(114 * S, 4 * S, 92 * S, 26 * S); ctx.clip(); ctx.fillStyle = '#0b1430'; ctx.fillRect(114 * S, 4 * S, 92 * S, 26 * S)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = TC[me.t]; ctx.font = DISPLAY(7.4 * S); ctx.fillText(short(me.n), 135 * S, 11 * S, 38 * S); ctx.fillStyle = TC[foe.t]; ctx.fillText(short(foe.n), 185 * S, 11 * S, 38 * S)
      ctx.fillStyle = '#eff4fa'; ctx.font = DISPLAY(5.6 * S); ctx.fillText('VS', 160 * S, 11 * S); ctx.font = DISPLAY(9 * S); ctx.fillStyle = '#f2c23a'; const hp = (p) => (p.max ? Math.round((p.shown * p.max) / 100) : Math.round(p.shown)); ctx.fillText(`${hp(me)}  ·  ${hp(foe)}`, 160 * S, 22 * S)
      ctx.restore(); ctx.textAlign = 'left' }
      // LED ribbon
      if (th.ribbon) { ribbonX = (ribbonX + real * 30) % rib.w; ctx.save(); ctx.beginPath(); ctx.rect(0, 75.5 * S, AW * S, 9.5 * S); ctx.clip(); for (let x = -ribbonX; x < AW; x += rib.w) ctx.drawImage(rib.c, x * S, 75.2 * S); ctx.restore() }
      // floodlight beams
      ctx.globalCompositeOperation = 'lighter'
      if (th.beams) [[13, 1], [307, -1]].forEach(([x, d], i) => { const sw = reduce ? 0 : Math.sin(T * 0.5 + i * 2) * 18; D.beam(x, 7, x + (110 + sw) * d, 190, 40, '255,246,214', 0.3)
        glow(ctx, x, 7, 14, 'rgba(255,246,214,.9)', 0.8) })
      // pad glows
      ;[[MEh, me], [FOE, foe]].forEach(([p, q]) => { const pulse = 0.55 + 0.25 * Math.sin(T * 3 + p.x); ctx.globalAlpha = pulse; ctx.strokeStyle = TC[q.t]; ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.ellipse(p.x * S, p.y * S, (p.rx - 1.5) * S, (p.ry - 0.6) * S, 0, 0, 7); ctx.stroke()
        glow(ctx, p.x, p.y, p.rx * 1.2, TC[q.t], 0.25 * pulse) })
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
      // pyro
      if (clock - pyroT < 1.4 && !reduce && th.pyro) [40, 110, 210, 280].forEach((x) => { for (let i = 0; i < 3; i++) P(x + (Math.random() - 0.5) * 3, 78, { vy: -120 - Math.random() * 90, vx: (Math.random() - 0.5) * 20, c: ['#fff6d6', '#fdc357', '#e88826', '#e0383b'][Math.floor(Math.random() * 4)], life: 0.5, s: 3, glow: true, drag: 0.97 }) })
      // darkening for power skills
      if (api.dark > 0) { ctx.fillStyle = `rgba(3,5,12,${api.dark})`; ctx.fillRect(-20, -20, cv.width + 40, cv.height + 40) }
      // the arena's own life
      D.T = T; D.hype = hype; if (th.back) { ctx.save(); th.back(D); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
      // behind fx
      fx.forEach((f) => { if (f.front) return; ctx.save(); f.draw(ctx, Math.min(1, (clock - f.t0) / f.dur)); ctx.restore() })
      // pets (foe behind)
      drawPet(foe); drawPet(me)
      // walls
      ;[me, foe].forEach((p) => { if (p.wall) drawWall(p, 1, p.wall === 'hex') })
      // front fx
      fx.forEach((f) => { if (!f.front) return; ctx.save(); f.draw(ctx, Math.min(1, (clock - f.t0) / f.dur)); ctx.restore() })
      for (let i = fx.length - 1; i >= 0; i--) if (clock - fx[i].t0 >= fx[i].dur) { const f = fx[i]; fx.splice(i, 1); f.res() }
      // particles
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue } p.vx *= Math.pow(p.drag, dt * 60); p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt
        const k = 1 - p.t / p.life, s = Math.max(0.8, p.s * (p.shrink ? 0.4 + 0.6 * k : 1)); if (p.glow) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 1.6); ctx.fillStyle = p.c; if (p.glow) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.25; disc(p.x, p.y, s * 1.3); ctx.globalAlpha = a } disc(p.x, p.y, s * 0.55); ctx.globalCompositeOperation = 'source-over' }
      ctx.globalAlpha = 1
      if (th.front) { ctx.save(); th.front(D); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
      // the art's done: up it goes, and the rest is written over it
      ctx = sharp; S = shown; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(scene, 0, 0, cv.width, cv.height)
      // plates
      // each name card over its own Hoggeymon, across the top: yours on the left, theirs on the right (Ray, 25 Dec 2026)
      plate(me, 6, 4, 110, false); plate(foe, 204, 4, 110, true)
      // texts
      for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i], k = (clock - t.t0) / t.dur; if (k >= 1) { texts.splice(i, 1); continue }
        const pop = t.pop ? Math.min(1, k * 8) * (k < 0.15 ? 1 + (0.15 - k) * 3 : 1) : 1; ctx.save(); ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; ctx.translate(t.x * S, (t.y - t.rise * k) * S); ctx.scale(pop, pop)
        ctx.font = DISPLAY(t.size * S, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 2.5 * S; ctx.lineJoin = 'round'; ctx.strokeStyle = t.stroke; ctx.strokeText(t.txt, 0, 0); ctx.fillStyle = t.col; ctx.fillText(t.txt, 0, 0); ctx.restore() }
      // letterbox and the skill's name
      if (api.bars > 0) { ctx.fillStyle = '#000'; ctx.fillRect(-20, -20, cv.width + 40, 22 * S * api.bars + 20); ctx.fillRect(-20, cv.height - 22 * S * api.bars, cv.width + 40, 22 * S * api.bars + 20) }
      if (banner) { const k = Math.min(1, (clock - banner.t0) / 0.35), x = (-120 + 280 * (1 - (1 - k) ** 3)); ctx.save(); ctx.translate(x * S, 40 * S); ctx.transform(1, 0, -0.25, 1, 0, 0)
        ctx.fillStyle = TC[banner.type]; ctx.fillRect(-110 * S, -12 * S, 220 * S, 24 * S); ctx.fillStyle = '#05070f'; ctx.fillRect(-110 * S, 8 * S, 220 * S, 4 * S)
        ctx.font = DISPLAY(16 * S, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#05070f'; ctx.fillText(banner.txt.toUpperCase(), 1.5 * S, -0.5 * S); ctx.fillStyle = '#fff'; ctx.fillText(banner.txt.toUpperCase(), 0, -2 * S)
        ctx.font = `700 ${5 * S}px "Atkinson Hyperlegible Next Variable", sans-serif`; ctx.fillStyle = '#eff4fa'; ctx.fillText('POWER SKILL', 0, -17 * S); ctx.restore() }
      // screen flash
      if (flashA > 0.01) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = flashA; ctx.fillStyle = flashC; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1 }
      drawnAt = now
      if (visible && !stopped) requestAnimationFrame(frame); else running = false }
    let running = true
    const api = { dark: 0, bars: 0 }
    const D = { T: 0, hype: 0, reduce, P: (x, y, o) => P(x, y, o),
      r: (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * S, y * S, w * S, h * S) },
      dot: (x, y, r, c) => { ctx.fillStyle = c; disc(x, y, r) },
      path: (d, c) => { ctx.save(); ctx.scale(S, S); ctx.fillStyle = c; ctx.fill(new Path2D(d)); ctx.restore() },
      at: (x, y, rot, fn) => { ctx.save(); ctx.translate(x * S, y * S); ctx.rotate(rot); fn(); ctx.restore() },
      line: (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S))); ctx.stroke() },
      a: (v) => { ctx.globalAlpha = v }, lighter: () => { ctx.globalCompositeOperation = 'lighter' }, normal: () => { ctx.globalCompositeOperation = 'source-over' },
      ell: (x, y, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x * S, y * S, rx * S, ry * S, 0, 0, 7); ctx.fill() },
      glow: (x, y, r, c, al) => glow(ctx, x, y, r, c, al),
      poly: (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S))); ctx.fill() },
      ringAt: (x, y, rx, ry, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w * S; ctx.beginPath(); ctx.ellipse(x * S, y * S, rx * S, ry * S, 0, 0, 7); ctx.stroke() },
      /** A beam of light from a lamp to where it lands, soft at its sides (`rgb` as '255,246,214'). */
      beam: (x1, y1, x2, y2, w, rgb, a) => { const len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) return; ctx.save(); ctx.translate(x1 * S, y1 * S); ctx.rotate(Math.atan2(y2 - y1, x2 - x1)); const g = ctx.createLinearGradient(0, 0, len * S, 0); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g
        for (let i = 1; i <= 7; i++) { ctx.globalAlpha = 0.24; const e = (w * i) / 7; ctx.beginPath(); ctx.moveTo(0, -0.4 * i * S); ctx.lineTo(len * S, -e * S); ctx.lineTo(len * S, e * S); ctx.lineTo(0, 0.4 * i * S); ctx.fill() } ctx.restore() },
      ray: (x, w, lean, rgb, a) => D.beam(x, -8, x + lean, 178, w, rgb, a),
      /** A bank of mist, gone at its edges. */
      mist: (x, y, rx, ry, rgb, a) => { ctx.save(); ctx.translate(x * S, y * S); ctx.scale(rx * S, ry * S); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore() },
      /** A curtain of northern light: its foot at y(x), h tall, a(x) bright. */
      aurora: (y, h, rgb, a) => { for (let x = 0; x < AW; x += 1.5) { const y0 = y(x), y1 = y0 + h, g = ctx.createLinearGradient(0, y0 * S, 0, y1 * S); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.7, `rgba(${rgb},${Math.max(0, a(x))})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; const l = Math.round(x * S), r = Math.round((x + 1.5) * S); ctx.fillRect(l, y0 * S, r - l, h * S) } },
      /** A neon sign: tubes round its words, dark glass when it's off. */
      sign: (t, x, y, c, size, on) => { ctx.save(); ctx.font = DISPLAY(size * S); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; const w = ctx.measureText(t).width / S; ctx.fillStyle = 'rgba(10,7,20,.88)'; ctx.beginPath(); ctx.roundRect((x - 3) * S, (y - 2) * S, (w + 6) * S, (size + 4) * S, 2 * S); ctx.fill(); ctx.strokeStyle = on ? c : '#3a3450'; ctx.lineWidth = 0.6 * S; if (on) { ctx.shadowColor = c; ctx.shadowBlur = 4 * S } ctx.stroke(); ctx.fillStyle = on ? c : '#3a3450'; ctx.fillText(t, x * S, (y + size / 2 + 0.4) * S); if (on) { ctx.shadowBlur = 0; ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff'; ctx.fillText(t, x * S, (y + size / 2 + 0.4) * S) } ctx.restore() },
      zap: (x1, y1, x2, y2, c) => bolt(ctx, x1, y1, x2, y2, c, 2, 16),
      text: (t, x, y, c, size) => { ctx.font = DISPLAY(size * S); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = c; ctx.fillText(t, x * S, y * S) } }
    function setTheme(id) { themeId = id; ARN = stadium(id, Q, MEh); th = ARN.th; parts.length = 0; D.bolt = null }
    const wake = () => { if (visible && !running && !stopped) { running = true; last = performance.now(); requestAnimationFrame(frame) } }
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { visible = es[0].isIntersecting && !document.hidden; wake() }) : null
    io?.observe(cv)
    const onVis = () => { visible = !document.hidden; wake() }
    document.addEventListener('visibilitychange', onVis)
    // a canvas whose graphics were lost comes back blank, and the backdrop and pets' layers were painted once: paint
    // everything again
    const onRestored = () => {
      redraw(); th = ARN.th; fans = new Map()
      for (const p of [me, foe]) if (p) { p.painted = -9; p.layer.width = 0 }
      console.warn(`battle arena: graphics came back, painted again (arena ${themeId}, ${me?.sp ?? '?'} against ${foe?.sp ?? '?'}${opts.what ? `, ${opts.what}` : ''})`)
      wake()
    }
    cv.addEventListener('contextrestored', onRestored)
    requestAnimationFrame(frame)
    return {
      play, setPets, sync, setTheme, setGrit,
      setRibbon: (txt) => { ribText = txt; rib = ribbon(txt, Q) },
      setSpeed: (k) => { speed = k },
      // the wild one drawn into a Hog ball where it stands, and back out on a miss (the ball itself is the page's)
      inBall: (on) => { const f = foe; if (!f) return; const ms = reduce ? 0 : on ? 280 : 360
        if (!ms) { f.sc = on ? 0.1 : 1; f.alpha = on ? 0 : 1; return }
        void Promise.all([tween(f, 'sc', on ? 0.1 : 1, ms), tween(f, 'alpha', on ? 0 : 1, ms)]) },
      busy: () => busy,
      drawnAt: () => drawnAt,
      destroy: () => { stopped = true; visible = false; io?.disconnect(); document.removeEventListener('visibilitychange', onVis); cv.removeEventListener('contextrestored', onRestored) },
      shown: () => visible && !stopped,
    }
  }

