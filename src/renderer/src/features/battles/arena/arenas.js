// The bout arenas' backdrops and their own life, drawn in code as shapes (backdrop.js has the pen for the still part, the
// stage's own D for what moves), so they're sharp at any size. The arenas are crankhog.app/draftwork/pet-battles' twelve. It stays plain JavaScript (typed by arenas.d.ts) while the art is still changing.
export const ARENA_THEMES = (() => {
  const AW = 320
  /** How far out from the middle of the ring a place is: 1 on its edge. */
  const ring = (x, y) => Math.hypot((x - 160) / 138, (y - 140) / 40)
  /** A rider doing laps of the velodrome: behind the pets on the far side, in front on the near one. */
  const lap = (D, far) => { const an = D.reduce ? 3.6 : D.T * 1.4; if (Math.sin(an) < 0 !== far) return
    const x = 160 + Math.cos(an) * 158, y = 140 + Math.sin(an) * 46.5, k = 0.55 + ((y - 93) / 93) * 0.75, d = Math.sin(an) < 0 ? 1 : -1, c = D.reduce ? 0 : D.T * 9, q = (dx, dy) => [x + dx * k * d, y + dy * k]
    D.a(0.4); D.ell(x, y + 0.4 * k, 9 * k, 1.2 * k, '#2a1808'); D.a(1); for (const w of [-5, 5]) { const [wx, wy] = q(w, -3.4); D.dot(wx, wy, 3.4 * k, '#11141c'); D.dot(wx, wy, 2.7 * k, '#39435c') }
    D.line([q(-5, -3.4), q(-2, -9), q(4, -9), q(0, -3.4), q(-2, -9)], '#eff4fa', 0.8 * k); D.line([q(5, -3.4), q(4, -9), q(6.4, -9.4)], '#eff4fa', 0.8 * k)
    for (const o of [3.14, 0]) D.line([q(-2.4, -10.6), q(1.8 + Math.cos(c + o) * 0.8, -7.4 + Math.sin(c + o)), q(Math.cos(c + o) * 1.9, -3.4 + Math.sin(c + o) * 1.9)], o ? '#0b1022' : '#1c2338', 1.5 * k)
    D.line([q(-2.4, -11), q(3, -13.6)], '#e0383b', 3 * k); D.line([q(3, -13.2), q(6, -10)], '#d9a07a', 1.1 * k); const [hx, hy] = q(5, -15.2); D.ell(hx, hy, 2.1 * k, 1.7 * k, '#f2c23a') }
  const SKINS = ['#c58c6a', '#8a5a3c', '#e8b38a', '#5b3a26', '#d9a07a']

  const FANS = [['#1e59cd', '#e0383b', '#eff4fa', '#77c3ff', '#f2c23a'], ['#3b4870', '#46557c', '#533f68', '#40544f', '#5e4567', '#37517a']]

  const THEMES = [
    { id: 'pen', name: 'The Pen', blurb: 'The home stadium. Floodlights, a full house, pyro on the wall.', crowd: true, beams: true, ribbon: true, board: true, pyro: true,
      bg(H) {
        H.sky(['#060916', '#0b1228', '#16224a', '#22325f'], 0, 60); H.stars(90, 24)
        H.tiers([[24, 12, '#141c36'], [36, 12, '#18223f'], [48, 12, '#1c2849'], [60, 14, '#213056']], FANS, SKINS, (x, y) => (y < 32 && x > 107 && x < 211) || (x > 113 && x < 120.5) || (x > 196 && x < 204.5) || x < 0)
        H.board()
        for (const x of [13, 307]) { H.poly([[x - 1.6, 12], [x + 1.6, 12], [x + 2.6, 86], [x - 2.6, 86]], '#2b3654'); for (let i = 0; i < 9; i++) H.line([[x - 2, 16 + i * 8], [x + 2, 22 + i * 8]], '#141b30', 0.6)
          H.box(x - 9, 1.5, 18, 12, 1.2, '#1c2338'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) H.ell(x - 6.3 + i * 4.2, 3.9 + j * 3.6, 1.6, 1.3, '#fffbe8') }
        // the wall, with the LED ribbon along it
        H.r(0, 73.4, AW, 12.6, '#05070f'); H.r(0, 73.4, AW, 0.7, '#4a5a80'); H.r(0, 85.3, AW, 0.7, '#4a5a80')
        // the track round the grass
        H.ground(86, ['#1a2030', '#2c3448', '#343d54']); H.fan(44, 'rgba(255,255,255,.022)')
        for (const [k, c] of [[1.11, '#1e59cd'], [1.082, '#e0383b'], [1.054, '#eff4fa'], [1.027, '#77c3ff']]) H.ring(k, c)
        H.inRing(1, () => { H.ground(98, ['#14382b', '#1d5038', '#26663f']); H.fan(22, 'rgba(170,240,180,.075)'); H.glow(160, 132, 130, 'rgba(190,255,200,.32)', 0.8, 0.34)
          H.scatter(150, 100, (x, y, k) => { H.line([[x, y], [x + 0.9 * k, y - 2 * k]], 'rgba(150,226,150,.2)', 0.4 * k); H.line([[x + 1 * k, y], [x + 1.2 * k, y - 2.4 * k]], 'rgba(10,40,28,.3)', 0.4 * k) }) })
        H.ringLine(0.94, 'rgba(239,244,250,.35)', 0.5)
        H.wheel('#143526', '#d9ecff', 'THE PEN')
        for (const x of [40, 110, 210, 280]) { H.ell(x, 91.6, 5, 1, 'rgba(0,0,0,.4)'); H.box(x - 3.5, 86.6, 7, 5, 0.8, '#4a5574'); H.r(x - 3.5, 88.4, 7, 0.9, '#e0383b'); H.box(x - 2.2, 85, 4.4, 2, 0.6, '#11141c') }
        H.vignette(0.5)
      },
      front(D) { if (D.reduce) return; D.a(0.07); for (let i = 0; i < 6; i++) { const x = ((D.T * (6 + i * 2) + i * 70) % 400) - 40; D.ell(x, 150 + (i % 3) * 10, 50, 5, '#c9d6e6') } D.a(1) } },

    { id: 'volcano', name: 'The Caldera', blurb: 'Rock pads on a lake of lava. It erupts when the hits get big.', pad: ['#6a524a', '#4a3730', '#33251f', '#140c0a'], lit: 'rgba(255,180,90,.1)', shade: 'rgba(120,24,0,.34)',
      bg(H) {
        H.sky(['#160505', '#2e0b09', '#5c1a0d', '#a03e16', '#d8691f'], 0, 80); H.stars(26, 20, ['#ffb08a', '#a8502a']); H.glow(160, 14, 80, 'rgba(255,140,50,.75)', 0.8)
        // the cone behind, its rim open and running
        H.poly([[143, 15], [150, 17], [160, 16], [170, 18], [177, 15], [204, 44], [250, 86], [70, 86], [116, 46]], '#2b1512'); H.poly([[160, 16], [170, 18], [177, 15], [204, 44], [250, 86], [178, 86]], '#1c0d0b')
        H.path('M144,15.5C152,11 168,11 176,15.5C170,19 150,19 144,15.5Z', '#ff8a2e'); H.path('M149,15.2C155,12.8 165,12.8 171,15.2C166,17 154,17 149,15.2Z', '#fff0a0')
        for (const [c, w] of [['#c23a10', 2.6], ['#ff7a2a', 1.5], ['#ffd070', 0.6]]) { H.line([[153, 17], [150, 26], [153, 34], [146, 46], [149, 56], [138, 72]], c, w); H.line([[166, 17.5], [170, 28], [167, 38], [177, 52], [175, 60], [188, 76]], c, w * 0.85) }
        H.ridge(68, 6, 22, '#1f0f0d', { sharp: true, lit: '#8a3416' }); H.ridge(78, 4, 16, '#140908', { sharp: true, lit: '#6a2510' })
        // the lake, with crust drifting on it
        H.ground(84, ['#ffcf62', '#ff8f2e', '#e8561a', '#b8340e'])
        H.scatter(46, 86, (x, y, k) => { const w = (9 + H.rnd() * 13) * k; H.path(`M${x - w},${y}C${x - w * 0.7},${y - w * 0.22} ${x - w * 0.1},${y - w * 0.12} ${x + w * 0.3},${y - w * 0.24}C${x + w * 0.9},${y - w * 0.2} ${x + w * 1.1},${y + w * 0.08} ${x + w * 0.5},${y + w * 0.16}C${x},${y + w * 0.3} ${x - w * 0.7},${y + w * 0.2} ${x - w},${y}Z`, H.rnd() < 0.5 ? '#7a240c' : '#5a1a0c') }, (d) => d > 1.02)
        // the slab they stand on
        H.a(0.7); H.ring(1.05, '#fff0a0'); H.a(1); H.ring(1.025, '#ff7a2a'); H.a(1); H.inRing(1, () => { H.ground(98, ['#2a1814', '#38231d', '#452c24'])
          H.scatter(26, 98, (x, y, k) => { const w = 11 * k, pts = [[x, y]]; for (let i = 0; i < 4; i++) pts.push([pts[i][0] + (H.rnd() - 0.35) * w, pts[i][1] + (H.rnd() - 0.5) * w * 0.5]); H.line(pts, '#1a0d0a', 1 * k); H.a(0.5); H.line(pts, '#ff6a20', 0.35 * k); H.a(1) }); H.glow(160, 140, 130, 'rgba(255,140,60,.16)', 1, 0.34) })
        H.wheel('#1c100d', '#ffb347', 'THE CALDERA'); H.vignette(0.45)
      },
      back(D) { D.lighter(); const p = 0.5 + 0.5 * Math.sin(D.T * 1.3); D.glow(160, 150, 160, 'rgba(255,122,42,.2)', 0.4 + 0.3 * p); D.glow(160, 14, 30, 'rgba(255,179,71,.8)', 0.5 + 0.4 * p)
        // lava bubbles
        if (!D.reduce) for (let i = 0; i < 9; i++) { const k = (D.T * 0.6 + i * 0.37) % 1, x = (i * 53 + 17) % 300 + 10, y = i % 2 ? 172 : 91 + (i % 3) * 3; if (ring(x, y) < 1.1) continue; D.a(1 - k); D.ell(x, y, 1 + k * 3, 0.5 + k * 1.3, '#fff0a0') }
        D.a(1); D.normal()
        // smoke from the cone
        for (let i = 0; i < 9; i++) { const k = (D.T * 0.06 + i / 9) % 1; D.a(0.3 * (1 - k) * Math.min(1, k * 6)); D.ell(160 + Math.sin(i + D.T * 0.3) * 8 + k * 46, 12 - k * 26, 7 + k * 18, 5 + k * 9, i % 2 ? '#3a2826' : '#4a302a') } D.a(1)
        // eruption when the crowd would roar
        if (D.hype > 0.6 && !D.reduce) for (let i = 0; i < 4; i++) D.P(158 + Math.random() * 4, 14, { vx: (Math.random() - 0.5) * 90, vy: -80 - Math.random() * 60, g: 160, c: ['#fff0a0', '#ffb347', '#ff7a2a'][i % 3], life: 1.2, s: 2, glow: true, drag: 0.995 }) },
      front(D) { if (D.reduce) return; D.lighter(); for (let i = 0; i < 18; i++) { const k = (D.T * 0.22 + i * 0.071) % 1, x = (i * 97) % 320 + Math.sin(D.T + i) * 6, y = 180 - k * 190; D.a(0.8 * (1 - k)); D.dot(x, y, 0.4 + (i % 3) * 0.22, i % 3 ? '#ffb347' : '#fff0a0') } D.a(1); D.normal() } },

    { id: 'ice', name: 'Frozen lake', blurb: 'Northern lights over black ice. Snow comes down the whole bout.', pad: ['#eaf6ff', '#b6d4ec', '#7fa6c9', '#2c4664'], lit: 'rgba(150,255,200,.1)', shade: 'rgba(14,40,80,.32)',
      bg(H) {
        H.sky(['#030816', '#07122e', '#0e2148', '#1c3a68'], 0, 82); H.stars(150, 56, ['#ffffff', '#8fa6d4'])
        // snowy mountains, lit from the left
        for (const [x, w, top] of [[34, 62, 40], [112, 50, 50], [196, 66, 38], [286, 60, 44]]) { H.poly([[x, top], [x + w, 84], [x - w, 84]], '#38557f'); H.poly([[x, top], [x + w, 84], [x + w * 0.12, 84], [x - w * 0.05, top + 20]], '#1d3254'); H.poly([[x, top], [x + w * 0.3, top + 13], [x + w * 0.16, top + 11], [x + w * 0.05, top + 17], [x - w * 0.08, top + 11], [x - w * 0.2, top + 16], [x - w * 0.28, top + 12]], '#e6f2fb') }
        H.ridge(74, 4, 30, '#14263f')
        // firs with snow on their boughs
        const fir = (x, base, h) => { H.r(x - 0.7, base - 3, 1.4, 4, '#1a1a22'); for (let i = 0; i < 4; i++) { const y = base - 2 - (i * h) / 4.6, w = h * 0.34 * (1 - i * 0.21), t = h * 0.36; H.poly([[x, y - t], [x + w, y], [x + w * 0.4, y - 0.9], [x, y + 0.3], [x - w * 0.4, y - 0.9], [x - w, y]], i % 2 ? '#0e2430' : '#0b1d29'); H.poly([[x, y - t], [x + w * 0.45, y - t * 0.5], [x + 0.4, y - t * 0.62], [x - w * 0.5, y - t * 0.42]], '#cfe3f3') } }
        for (let i = 0; i < 25; i++) fir((i * 37 + (i % 3) * 11) % 330 - 5, 85, 13 + (i * 13) % 14)
        H.path('M0,86C40,81 70,84 110,83C160,80 210,85 250,82C280,80 300,83 320,82L320,96L0,96Z', '#e6f2fb')
        // snow round the ice
        H.ground(90, ['#cfe2f2', '#e2effa', '#f4faff']); H.scatter(26, 92, (x, y, k) => { H.a(0.5); H.ell(x, y, 16 * k, 2.4 * k, '#bcd3e8'); H.a(1) }, (d) => d > 1.1)
        H.ring(1.1, '#aac6df'); H.ring(1.07, '#ffffff'); H.inRing(1.03, () => { H.ground(98, ['#2a527c', '#17375c', '#0f2747']); H.glow(150, 112, 120, 'rgba(120,255,190,.42)', 0.8, 0.26); H.glow(215, 128, 70, 'rgba(170,120,230,.4)', 0.7, 0.3)
          // cracks deep in the ice, each with a bright edge
          H.scatter(15, 100, (x, y, k) => { let p = [[x, y]]; for (let i = 0; i < 5; i++) p.push([p[i][0] + (5 + H.rnd() * 9) * k, p[i][1] + (H.rnd() - 0.5) * 6 * k]); H.a(0.75); H.line(p, '#8fc0e6', 0.45 * k); H.line([p[2], [p[2][0] + 5 * k, p[2][1] + 5 * k], [p[2][0] + 7 * k, p[2][1] + 8 * k]], '#8fc0e6', 0.35 * k); H.a(0.3); H.line(p.map(([a, b]) => [a, b + 0.8 * k]), '#050f22', 0.6 * k); H.a(1) })
          for (const [x, y, w] of [[70, 126, 40], [240, 158, 50], [130, 170, 60]]) { H.a(0.13); H.poly([[x, y], [x + w, y - 5], [x + w + 10, y - 3], [x + 8, y + 3]], '#ffffff'); H.a(1) } })
        H.ringLine(1.03, '#d7ecfa', 0.8); H.wheel('#0c1f36', '#bfe2ff', 'FROZEN LAKE'); H.vignette(0.42)
      },
      back(D) { const T = D.reduce ? 0 : D.T
        D.lighter(); for (let b = 0; b < 3; b++) D.aurora((x) => 2 + b * 7 + Math.sin(x * 0.03 + T * 0.5 + b) * 6 + Math.sin(x * 0.011 - T * 0.25) * 5, 20 + b * 3, b === 1 ? '162,106,213' : '96,232,150', (x) => 0.34 + 0.16 * Math.sin(x * 0.05 + T + b * 2)); D.normal()
        // the ice gleams
        if (!D.reduce) { D.a(0.2); const x = (T * 34) % 420 - 60; D.poly([[x, 122], [x + 26, 119], [x + 34, 120], [x + 6, 124]], '#ffffff'); D.a(1) } },
      front(D) { if (D.reduce) return; for (let i = 0; i < 74; i++) { const near = i % 5, k = (D.T * (0.06 + near * 0.022) + i * 0.137) % 1, x = (i * 61 + Math.sin(D.T * 0.8 + i) * 8) % 320, y = k * 190 - 5; D.a(near === 4 ? 0.95 : 0.7); D.dot(x, y, 0.35 + near * 0.17, '#ffffff') } D.a(1) } },

    { id: 'neon', name: 'Neon rooftop', blurb: 'A helipad above the city in the rain. Signs buzz, the floor shines.', pad: ['#4a4a68', '#2c2c42', '#1c1c2b', '#07070c'], lit: 'rgba(255,120,200,.1)', shade: 'rgba(20,20,70,.34)',
      bg(H) {
        H.sky(['#080512', '#160c2c', '#35185a', '#6a2a72'], 0, 82); H.glow(160, 84, 190, 'rgba(255,90,170,.5)', 0.7, 0.4)
        for (const [far, lo, hi, a, b, lamp] of [[1, 26, 60, '#2c1a4c', '#22143e', 0.22], [0, 16, 52, '#15102a', '#0e0a1e', 0.42]]) for (let x = -4; x < AW;) { const w = 11 + H.rnd() * 22, h = lo + H.rnd() * (hi - lo), top = 80 - h; H.r(x, top, w, h, H.grad(top, 80, [a, b])); H.r(x, top, 0.5, h, far ? '#4a2f74' : '#3a2c5c'); H.r(x, top, w, 0.5, far ? '#4a2f74' : '#4a3a70')
          for (let yy = top + 3; yy < 77; yy += 3.6) for (let xx = x + 2; xx < x + w - 2.4; xx += 2.7) if (H.rnd() < lamp) { H.a(far ? 0.5 : 0.95); H.r(xx, yy, 1.3, 1.9, H.rnd() < 0.72 ? '#fdc357' : '#8fd0ff'); H.a(1) }
          if (!far && H.rnd() < 0.4) { H.r(x + w / 2 - 0.3, top - 8, 0.6, 8, '#4a3a70'); H.glow(x + w / 2, top - 8, 3, '#ff4a4a'); H.ell(x + w / 2, top - 8, 0.6, 0.6, '#ff8a88') }
          x += w + (far ? 0 : 0.8) }
        H.r(0, 78, AW, 9, H.grad(78, 87, ['#2a2540', '#15121f'])); H.r(0, 78, AW, 0.6, '#5a4f80')
        // wet slabs
        H.ground(86, ['#1a1728', '#262238', '#322c48']); H.fan(40, 'rgba(0,0,0,.13)'); H.rows(86, 9, 'rgba(0,0,0,.35)', 0.7)
        for (const [x, c] of [[40, '#ff4fa3'], [150, '#6add88'], [266, '#77c3ff']]) { H.glow(x, 118, 60, c, 0.22, 0.9) }
        for (let i = 0; i < 9; i++) { const x = [30, 92, 250, 292, 180, 12, 300, 130, 220][i], y = [100, 172, 104, 140, 174, 150, 170, 96, 98][i]; H.a(0.5); H.ell(x, y, 13, 2.6, '#0d0b18'); H.a(0.35); H.ell(x - 2, y - 0.4, 8, 1, ['#ff4fa3', '#77c3ff'][i % 2]); H.a(1) }
        H.ringLine(1, '#fdc357', 1.4); H.ringLine(0.6, '#fdc357', 1); H.a(0.25); H.ring(1, '#0d0b18'); H.a(1)
        // the H on the pad, lying flat
        H.poly([[142, 124], [149, 124], [148.4, 130], [171.6, 130], [171, 124], [178, 124], [180, 142], [172.6, 142], [172, 135], [148, 135], [147.4, 142], [140, 142]], '#fdc357')
        for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, x = 160 + Math.cos(a) * 142, y = 140 + Math.sin(a) * 41.5; H.glow(x, y, 4, 'rgba(120,195,255,.9)', 0.8); H.ell(x, y, 0.9, 0.7, '#dff1ff') } H.vignette(0.45)
      },
      back(D) { const signs = [[24, 26, 'GRIT', '#ff4fa3'], [250, 26, 'OPEN 24H', '#77c3ff'], [138, 42, 'NOODLES', '#6add88']]
        signs.forEach(([x, y, t, c], i) => { const on = D.reduce || Math.sin(D.T * (0.9 + i * 0.3) + i * 9) > -0.97; D.sign(t, x, y, c, 7, on) })
        // the signs' light, lying in the wet
        D.lighter(); signs.forEach(([x, , , c], i) => { for (let k = 0; k < 6; k++) { D.a(0.16 - k * 0.022); D.ell(x + 12 + (D.reduce ? 0 : Math.sin(D.T * 2 + k + i) * 2), 98 + k * 12, 11 - k, 0.7, c) } }); D.a(1); D.normal()
        // a passing drone's light
        const k = D.reduce ? 0.4 : (D.T * 0.05) % 1, x = k * 360 - 20, y = 10 + Math.sin(D.T) * 2, c = (k * 10) % 1 > 0.5 ? '#e0383b' : '#77c3ff'; D.glow(x, y, 4, c, 0.7); D.dot(x, y, 0.6, '#ffffff') },
      front(D) { if (D.reduce) return; D.a(0.34); for (let i = 0; i < 90; i++) { const k = (D.T * 1.6 + i * 0.113) % 1, x = (i * 47) % 330 - k * 8, y = k * 200 - 10; D.line([[x, y], [x - 0.5, y + 6]], '#b9caec', 0.35) }
        for (let i = 0; i < 12; i++) { const k = (D.T * 1.3 + i * 0.3) % 1; D.a(0.5 * (1 - k)); D.ringAt((i * 83) % 300 + 10, 96 + (i * 29) % 78, 1 + k * 7, 0.3 + k * 1.9, '#b9caec', 0.35) } D.a(1) } },

    { id: 'canyon', name: 'Red canyon', blurb: 'Sunset in the mesas. Heat haze, a tumbleweed, vultures waiting.', pad: ['#eab678', '#c98f58', '#94602f', '#3a2010'], lit: 'rgba(255,224,150,.16)', shade: 'rgba(90,20,40,.3)',
      bg(H) {
        H.sky(['#2a1450', '#7a2558', '#cf4a46', '#f58a3c', '#ffd071'], 0, 84); H.glow(222, 58, 90, 'rgba(255,240,176,.85)', 0.9); H.ell(222, 58, 16, 16, '#fff3bd')
        for (const [x, y, w, a] of [[60, 24, 44, 0.4], [150, 36, 60, 0.32], [270, 20, 50, 0.35], [96, 45, 34, 0.35], [292, 40, 40, 0.4]]) { H.a(a); H.path(`M${x - w},${y}C${x - w * 0.5},${y - 3} ${x},${y - 4} ${x + w * 0.4},${y - 2}C${x + w * 0.7},${y - 2.6} ${x + w},${y - 0.6} ${x + w},${y}C${x + w * 0.4},${y + 1.4} ${x - w * 0.4},${y + 1.4} ${x - w},${y}Z`, '#ffb08a') } H.a(1)
        // mesas: a cap, bands of rock, the side away from the sun in shade
        const mesa = (x, w, top, lit, dark, band) => { const b = 88, s = w * 0.16, side = [[x, top + 1], [x + w * 0.08, top], [x + w * 0.92, top], [x + w, top + 1.4], [x + w * 0.97, top + 7], [x + w + s * 0.4, 68], [x + w + s * 2, b], [x - s * 2, b], [x - s * 0.4, 68], [x + w * 0.03, top + 7]]; H.poly(side, lit)
          H.poly([[x, top + 1], [x + w * 0.08, top], [x + w * 0.36, top], [x + w * 0.31, top + 9], [x + w * 0.37, top + 18], [x + w * 0.3, 70], [x + w * 0.34, b], [x - s * 2, b], [x - s * 0.4, 68], [x + w * 0.03, top + 7]], dark)
          for (let i = 1; i < 5; i++) { const y = top + i * (74 - top) / 5; H.a(0.5); H.line([[x + w * 0.02, y], [x + w * 0.4, y + 0.8], [x + w * 0.98, y]], band, 0.8); H.a(1) } for (let i = 1; i < 6; i++) { const gx = x + (w * i) / 6; H.a(0.35); H.line([[gx, top + 2], [gx - 0.8, top + 12], [gx + 0.5, top + 26]], dark, 0.7); H.a(1) } }
        H.ridge(76, 5, 40, '#b8523c'); mesa(112, 26, 50, '#b04a30', '#7e2e2a', '#8a3428'); mesa(166, 18, 57, '#b04a30', '#7e2e2a', '#8a3428'); mesa(8, 54, 33, '#a03e28', '#5e2024', '#742a22'); mesa(246, 66, 27, '#94381f', '#5a1e22', '#6e281e')
        H.ridge(83, 2, 34, '#8a4224')
        H.ground(86, ['#a8602e', '#bf7a40', '#d29456']); H.scatter(44, 88, (x, y, k) => { H.a(0.4); H.line([[x - 12 * k, y], [x - 4 * k, y - 1 * k], [x + 5 * k, y - 0.6 * k], [x + 13 * k, y + 0.6 * k]], '#8f4e26', 0.7 * k); H.a(1) }, (d) => d > 1.06)
        H.ring(1.03, '#8a4c26'); H.inRing(1, () => { H.ground(98, ['#c2803f', '#d69a58', '#e6b272']); for (const k of [0.9, 0.78, 0.66, 0.54]) H.ringLine(k, 'rgba(146,84,40,.35)', 0.7); H.glow(210, 118, 100, 'rgba(255,240,180,.35)', 0.8, 0.3)
          H.scatter(30, 100, (x, y, k) => { H.ell(x + 0.4 * k, y + 0.4 * k, 1.5 * k, 0.6 * k, 'rgba(90,44,20,.45)'); H.ell(x, y, 1.3 * k, 0.8 * k, '#b87840') }) })
        // rocks and cactuses round it
        const rock = (x, y, s) => { H.ell(x + s * 0.4, y + 0.3, s * 1.5, s * 0.34, 'rgba(60,24,14,.4)'); H.poly([[x - s, y], [x - s * 0.8, y - s * 0.7], [x - s * 0.1, y - s], [x + s * 0.7, y - s * 0.6], [x + s, y]], '#c4693c'); H.poly([[x - s, y], [x - s * 0.8, y - s * 0.7], [x - s * 0.1, y - s], [x - s * 0.2, y - s * 0.4], [x - s * 0.4, y]], '#86402a') }
        const cactus = (x, y, s) => { H.ell(x + 2 * s, y + 0.2, 5 * s, 0.9 * s, 'rgba(60,24,14,.4)'); for (const [c, dx, w] of [['#24502f', 0, 3.4], ['#3f7d42', 0.5, 1.7]]) { H.line([[x + dx * s, y - 1], [x + dx * s, y - 13 * s]], c, w * s); H.line([[x, y - 5 * s], [x - 4 * s + dx, y - 5 * s], [x - 4 * s + dx, y - 9 * s]], c, w * 0.7 * s); H.line([[x, y - 6.5 * s], [x + 4 * s + dx, y - 6.5 * s], [x + 4 * s + dx, y - 11 * s]], c, w * 0.7 * s) } }
        rock(70, 95, 5); rock(292, 100, 6); rock(150, 91, 3); cactus(18, 104, 1.15); cactus(106, 93, 0.7); cactus(304, 122, 1.4); cactus(196, 91, 0.6); rock(8, 168, 9)
        H.wheel('#a8663a', '#fff0b0', 'RED CANYON'); H.vignette(0.32)
      },
      back(D) { // vultures circling
        for (let i = 0; i < 3; i++) { const an = (D.reduce ? 0 : D.T * 0.4) + i * 2.1, x = 160 + Math.cos(an) * (60 + i * 20), y = 22 + Math.sin(an) * 8 + i * 4, f = D.reduce ? 1 : Math.sin(D.T * 3 + i) * 1.6; D.line([[x - 5, y - f], [x - 2, y - 0.4 - f * 0.4], [x, y], [x + 2, y - 0.4 - f * 0.4], [x + 5, y - f]], '#2a1018', 0.9); D.ell(x, y, 1.1, 0.7, '#2a1018') }
        // the tumbleweed
        const k = D.reduce ? 0.86 : (D.T * 0.07) % 1, t = D.reduce ? 0 : D.T, x = -20 + k * 360, y = 170 - Math.abs(Math.sin(t * 3)) * 6; D.a(0.3); D.ell(x, 175.5, 6, 1.2, '#3a1a0e'); D.a(1)
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 4; D.line([0, 1, 2, 3, 4].map((j) => [x + Math.cos(a + j * 1.1) * (5.4 - (i % 3) * 1.3), y + Math.sin(a + j * 1.1) * (5.4 - (i % 3) * 1.3)]), i % 2 ? '#7a5228' : '#a87a42', 0.55) } } },

    { id: 'velodrome', name: 'The velodrome', blurb: 'Pine boards banked to 42 degrees, under the roof. Lap boards ticking.', crowd: true, beams: false, ribbon: true, board: true, pad: ['#f0c48a', '#c99456', '#966630', '#3a2410'],
      bg(H) {
        H.sky(['#0a0d17', '#161c2c', '#202840'], 0, 26)
        // the roof: trusses, and lamps in a row
        for (let i = -1; i < 13; i++) { const x = i * 28; H.line([[x, 0], [x + 14, 11], [x + 28, 0]], '#36425f', 0.8) } H.r(0, 10.6, AW, 1, '#4a587c'); H.r(0, 0, AW, 0.8, '#4a587c')
        for (let x = 20; x < AW; x += 40) { H.glow(x, 15, 20, 'rgba(255,246,214,.55)', 0.8); H.box(x - 7, 12.4, 14, 2, 0.8, '#39435c'); H.box(x - 6, 13.8, 12, 1, 0.5, '#fffbe8') }
        H.tiers([[24, 12, '#1d2438'], [36, 12, '#222a40'], [48, 12, '#273049'], [60, 14, '#2c3652']], [FANS[0].concat('#37b858'), FANS[1]], SKINS, (x, y) => (y < 32 && x > 107 && x < 211) || (x > 113 && x < 120.5) || (x > 196 && x < 204.5)); H.board()
        H.r(0, 73.4, AW, 12.6, '#05070f'); H.r(0, 73.4, AW, 0.7, '#4a587c'); H.r(0, 85.3, AW, 0.7, '#4a587c')
        // the boards, round and round, the bank catching the light
        H.ground(86, ['#8f6230', '#c08a4c', '#dba968']); H.clip('M0,86H320V180H0Z', () => { for (let i = 0; i < 26; i++) { const k = 1.02 + i * 0.034; H.ringLine(k, i % 3 ? 'rgba(120,76,32,.34)' : 'rgba(255,226,170,.32)', 0.5) } H.glow(160, 96, 150, 'rgba(255,240,200,.35)', 0.8, 0.2)
        H.ringLine(1.2, '#1e59cd', 1); H.ringLine(1.085, '#e0383b', 1); H.ringLine(1.05, '#14110e', 0.9) })
        H.ring(1.02, '#5ab0e0'); H.ring(0.965, '#eff4fa'); H.inRing(0.955, () => { H.ground(98, ['#17407a', '#1f5297', '#2a66b0']); H.fan(26, 'rgba(255,255,255,.035)'); H.glow(160, 128, 120, 'rgba(190,225,255,.3)', 0.8, 0.3) })
        H.poly([[158.4, 180], [161.6, 180], [161, 176.5], [159, 176.5]], '#ffffff'); H.wheel('#16345e', '#eff4fa', '250 M'); H.vignette(0.4)
      },
      back(D) { lap(D, true) }, front(D) { lap(D, false) } },

    { id: 'summit', name: 'The col', blurb: 'Top of a mountain pass at dawn. Prayer flags, clouds below you.', pad: ['#b9bfca', '#8a90a0', '#5f6576', '#22252e'], lit: 'rgba(255,220,170,.16)', shade: 'rgba(40,30,80,.3)',
      bg(H) {
        H.sky(['#22357a', '#5b4a94', '#b45f8c', '#f0917a', '#ffd79a'], 0, 84); H.glow(170, 80, 130, 'rgba(255,236,190,.8)', 0.9, 0.6)
        const peak = (x, w, top, lit, dark) => { const y1 = 90, h = y1 - top; H.poly([[x, top], [x + w * 0.24, top + h * 0.3], [x + w * 0.4, top + h * 0.36], [x + w, y1], [x - w, y1], [x - w * 0.46, top + h * 0.5], [x - w * 0.3, top + h * 0.26]], dark); H.poly([[x, top], [x + w * 0.24, top + h * 0.3], [x + w * 0.4, top + h * 0.36], [x + w, y1], [x + w * 0.1, y1], [x + w * 0.02, top + h * 0.55], [x + w * 0.09, top + h * 0.3]], lit)
          H.poly([[x, top], [x + w * 0.24, top + h * 0.3], [x + w * 0.15, top + h * 0.28], [x + w * 0.1, top + h * 0.38], [x + w * 0.07, top + h * 0.27]], '#fff1e2'); H.poly([[x, top], [x + w * 0.07, top + h * 0.27], [x + w * 0.02, top + h * 0.4], [x - w * 0.08, top + h * 0.27], [x - w * 0.17, top + h * 0.36], [x - w * 0.27, top + h * 0.24]], '#c3bfe0') }
        peak(150, 74, 36, '#9a6a90', '#5f4c86'); peak(40, 80, 20, '#7d5a88', '#463c74'); peak(272, 88, 14, '#7a5686', '#40376e')
        for (let i = 0; i < 15; i++) { const x = i * 24 - 8, y = 80 + (i % 3) * 2.4; H.ell(x, y, 21, 6.5, '#e6cfe0'); H.ell(x - 4, y - 2, 15, 5, '#fff3ee') }
        H.ground(86, ['#2f5a38', '#41713e', '#568a48']); H.scatter(70, 88, (x, y, k) => { H.line([[x - 1.4 * k, y - 2 * k], [x, y], [x + 0.2 * k, y - 2.8 * k], [x, y], [x + 1.6 * k, y - 1.8 * k]], H.rnd() < 0.5 ? '#77a85a' : '#2a5232', 0.5 * k) }, (d) => d > 1.05)
        H.scatter(16, 90, (x, y, k) => { H.ell(x, y, 5 * k, 1.5 * k, '#eff4fa'); H.ell(x, y + 0.5 * k, 4 * k, 0.9 * k, '#cbd6ea') }, (d) => d > 1.08)
        // the top of the pass: tarmac, a white edge, a dashed line round
        H.ring(1.035, '#38553a'); H.ring(1.01, '#eff4fa'); H.inRing(0.99, () => { H.ground(98, ['#4a4b58', '#5b5d6b', '#6b6d7c']); H.fan(20, 'rgba(255,255,255,.03)'); H.glow(180, 116, 110, 'rgba(255,214,160,.35)', 0.8, 0.28); H.scatter(12, 100, (x, y, k) => { H.line([[x, y], [x + 5 * k, y - 1.4 * k], [x + 9 * k, y + 0.8 * k]], '#3c3d49', 0.5 * k) }) })
        for (let i = 0; i < 48; i += 2) H.line([0, 1, 2].map((j) => { const a = ((i + j / 2) / 48) * 6.283; return [160 + Math.cos(a) * 118, 140 + Math.sin(a) * 34] }), 'rgba(255,255,255,.75)', 0.8)
        // the summit sign
        H.r(287, 94, 1.6, 16, '#6b5236'); H.r(306, 94, 1.6, 16, '#6b5236'); H.box(281, 84, 32, 12, 1.2, '#1e59cd'); H.box(281.8, 84.8, 30.4, 10.4, 0.8, '#eff4fa'); H.words('COL DU PEN', 297, 88.4, 4.4, '#0f2a5c'); H.words('2 178 m', 297, 92.8, 3.4, '#1e59cd')
        H.wheel('#3e3e4a', '#ffd38a', 'COL DU PEN'); H.vignette(0.3)
      },
      back(D) { // prayer flags on a line, waving
        const cols = ['#1e59cd', '#eff4fa', '#e0383b', '#37b858', '#f2c23a'], T = D.reduce ? 0 : D.T, at = (x) => 68 + Math.sin((x / 320) * 3.14159) * 10
        D.line(Array.from({ length: 33 }, (_, i) => [i * 10, at(i * 10)]), '#3a2c4c', 0.5)
        for (let i = 0; i < 27; i++) { const x = 4 + i * 12, y = at(x), w = D.reduce ? 0.4 : Math.sin(T * 3 + i * 0.7) * 1.3; D.path(`M${x},${y}L${x + 8},${at(x + 8)}C${x + 8 + w},${y + 3} ${x + 7 + w},${y + 5} ${x + 8 + w * 1.4},${y + 7.4}C${x + 5 + w},${y + 6.6} ${x + 3 + w},${y + 8} ${x + w * 1.4},${y + 7.2}C${x + w * 0.6},${y + 5} ${x + w},${y + 3} ${x},${y}Z`, cols[i % 5]) }
        for (let i = 0; i < 5; i++) { const x = ((T * (3 + i)) + i * 80) % 420 - 50; D.a(0.3); D.ell(x, 80 + i * 1.6, 34, 4, '#fff6f0') } D.a(1)
        // a bird of prey hanging in the wind
        const x = 100 + Math.sin(T * 0.3) * 30, y = 44 + Math.sin(T * 0.7) * 3; D.path(`M${x - 7},${y - 1}C${x - 4},${y - 2.4} ${x - 2},${y - 1} ${x},${y - 0.6}C${x + 2},${y - 1} ${x + 4},${y - 2.4} ${x + 7},${y - 1}C${x + 4},${y - 0.6} ${x + 2},${y + 0.6} ${x + 0.8},${y + 1.4}L${x},${y + 2.6}L${x - 0.8},${y + 1.4}C${x - 2},${y + 0.6} ${x - 4},${y - 0.6} ${x - 7},${y - 1}Z`, '#2a1c34') } },

    { id: 'scrap', name: 'Scrapyard dome', blurb: 'A cage of rebar over a junkyard. Sparks fly when anything lands.', crowd: false, board: true, pad: ['#a8a29a', '#77716a', '#4c4742', '#161412'], lit: 'rgba(255,190,110,.12)', shade: 'rgba(40,16,4,.34)',
      bg(H) {
        H.sky(['#120b09', '#2c1a12', '#5a3018', '#8a4a20'], 0, 88); H.glow(160, 88, 180, 'rgba(255,150,60,.45)', 0.8, 0.4)
        // heaps, then crushed cars, tyres and girders stacked in front
        H.ridge(60, 10, 26, '#2c1c16'); H.ridge(70, 8, 20, '#22150f')
        const car = (x, y, w, c, dark) => { H.path(`M${x},${y}L${x + 0.6},${y - w * 0.17}L${x + w * 0.2},${y - w * 0.2}L${x + w * 0.3},${y - w * 0.34}L${x + w * 0.68},${y - w * 0.33}L${x + w * 0.8},${y - w * 0.2}L${x + w},${y - w * 0.16}L${x + w},${y}Z`, c); H.path(`M${x},${y}L${x + 0.3},${y - w * 0.07}L${x + w},${y - w * 0.07}L${x + w},${y}Z`, dark); H.path(`M${x + w * 0.27},${y - w * 0.2}L${x + w * 0.34},${y - w * 0.3}L${x + w * 0.47},${y - w * 0.3}L${x + w * 0.47},${y - w * 0.2}ZM${x + w * 0.51},${y - w * 0.2}L${x + w * 0.51},${y - w * 0.3}L${x + w * 0.65},${y - w * 0.29}L${x + w * 0.73},${y - w * 0.2}Z`, '#140e0e'); for (const k of [0.2, 0.8]) { H.ell(x + w * k, y, w * 0.095, w * 0.095, '#0e0b0b'); H.ell(x + w * k, y, w * 0.045, w * 0.045, '#5a524c') } }
        const tyre = (x, y, r) => { H.ell(x, y, r, r, '#120e0e'); H.ell(x - 0.3, y - 0.3, r * 0.82, r * 0.82, '#2b2524'); H.ell(x, y, r * 0.46, r * 0.46, '#0c0909') }
        const pal = [['#8a3a26', '#5a2418'], ['#4a5a68', '#2e3a46'], ['#9a7a3a', '#64501f'], ['#5a6a4a', '#384430'], ['#7a4a2a', '#4e2e1a']]
        for (let i = 0; i < 9; i++) car(-8 + i * 38 + (i % 2) * 6, 74, 32, pal[i % 5][0], pal[i % 5][1]); for (let i = 0; i < 8; i++) if (i !== 4) car(-20 + i * 44, 86, 36, pal[(i + 2) % 5][0], pal[(i + 2) % 5][1])
        for (const [x, y] of [[74, 84], [80, 84], [77, 79], [170, 83.5], [177, 83.5], [184, 83.5], [173.5, 78], [180.5, 78], [177, 73], [250, 84]]) tyre(x, y, 3.4)
        H.line([[100, 86], [128, 56]], '#6a4a34', 1.8); H.line([[222, 86], [204, 58]], '#4a3a34', 1.8); H.board()
        // rusty plates bolted down
        H.ground(86, ['#3a2a20', '#4c382a', '#5e4634']); H.fan(26, 'rgba(0,0,0,.12)'); H.rows(86, 8, 'rgba(18,10,6,.5)', 0.8); H.scatter(16, 90, (x, y, k) => { H.a(0.4); H.ell(x, y, 11 * k, 2.4 * k, '#8a4a22'); H.a(1) })
        // a ring in warning stripes
        H.ring(1.05, '#17120e'); for (let i = 0; i < 72; i += 2) { const p = (j, k) => { const a = (j / 72) * 6.283; return [160 + Math.cos(a) * 138 * k, 140 + Math.sin(a) * 40 * k] }; H.poly([p(i, 1.045), p(i + 1, 1.045), p(i + 1.7, 0.99), p(i + 0.7, 0.99)], '#e8b53a') }
        H.inRing(0.985, () => { H.ground(98, ['#443a34', '#564a42', '#695b51']); for (let i = -7; i < 8; i++) H.line([[160 + i * 13, 96], [160 + i * 26, 182]], 'rgba(20,14,10,.5)', 0.7); H.rows(96, 6, 'rgba(20,14,10,.5)', 0.8); H.scatter(12, 100, (x, y, k) => { H.a(0.35); H.ell(x, y, 13 * k, 3 * k, H.rnd() < 0.5 ? '#1c1410' : '#9a5426'); H.a(1) }); H.glow(160, 130, 120, 'rgba(255,190,110,.22)', 0.8, 0.3) })
        H.dome('#8a7260', 1); H.wheel('#2a231e', '#f2c23a', 'SCRAPYARD'); H.vignette(0.45)
      },
      back(D) { // a crane swinging a car
        const sw = D.reduce ? 0 : Math.sin(D.T * 0.5) * 4; D.r(19, 38, 4, 48, '#c08a2a'); D.r(19, 38, 1.2, 48, '#e8b53a'); D.r(14, 36, 74, 3, '#c08a2a'); D.r(14, 36, 74, 0.9, '#e8b53a'); D.line([[23, 52], [38, 39]], '#c08a2a', 1.4)
        const x = 78 + sw; D.line([[78, 39], [x, 52]], '#b8b2aa', 0.5); D.path(`M${x - 9},62L${x - 8.6},58.4L${x - 5},57.6L${x - 3},54L${x + 4},54.2L${x + 6},57.8L${x + 9},58.6L${x + 9},62Z`, '#a83c2a'); D.path(`M${x - 4},57.6L${x - 2.4},55L${x + 3.4},55.2L${x + 4.8},57.8Z`, '#17100f'); D.dot(x - 5.4, 62, 1.8, '#0e0b0b'); D.dot(x + 5.4, 62, 1.8, '#0e0b0b')
        // oil drum fires
        ;[[298, 84], [40, 92]].forEach(([x, y]) => { D.r(x - 4, y - 8, 8, 12, '#4a4a56'); D.r(x - 4, y - 8, 2, 12, '#6a6a7a'); D.r(x - 4, y - 4, 8, 0.7, '#2a2a34'); D.r(x - 4, y, 8, 0.7, '#2a2a34'); D.ell(x, y - 8, 4, 1.2, '#1a1210'); D.lighter(); D.glow(x, y - 10, 18, 'rgba(255,140,60,.8)', 0.55 + (D.reduce ? 0 : 0.12 * Math.sin(D.T * 4 + x))); D.normal()
          if (D.reduce) D.path(`M${x - 3},${y - 8}C${x - 4},${y - 12} ${x},${y - 13} ${x},${y - 17}C${x + 3},${y - 13} ${x + 4},${y - 11} ${x + 3},${y - 8}Z`, '#ffb347'); else if (Math.random() < 0.6) D.P(x + (Math.random() - 0.5) * 6, y - 9, { vy: -22 - Math.random() * 22, vx: (Math.random() - 0.5) * 8, c: ['#ffb347', '#ff7a2a', '#fff0a0'][Math.floor(Math.random() * 3)], life: 0.55, s: 2.6, glow: true, shrink: true, drag: 0.98 }) })
        if (!D.reduce && Math.random() < 0.03 + D.hype * 0.3) { const x = 20 + Math.random() * 280, y = 34 + Math.random() * 40; for (let i = 0; i < 6; i++) D.P(x, y, { vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 80, g: 220, c: '#fff0a0', life: 0.4, s: 1, glow: true }) } } },

    { id: 'moon', name: 'Moon base', blurb: 'Low gravity, Earth overhead. Dust hangs in the air after every hit.', pad: ['#eef1f8', '#b3b8c8', '#7b8093', '#1a1c24'], lit: 'rgba(220,235,255,.16)', shade: 'rgba(4,6,20,.42)',
      bg(H) {
        H.sky(['#000005', '#03040f', '#090c20'], 0, 90); H.glow(110, 30, 120, 'rgba(90,70,160,.35)', 0.7, 0.5); H.stars(230, 82, ['#ffffff', '#8a92b8'])
        // Earth, half in the dark
        H.glow(250, 50, 34, 'rgba(110,180,255,.6)', 0.9); H.clip('M231,50a19,19 0 1 0 38,0a19,19 0 1 0 -38,0Z', () => { H.r(228, 28, 44, 44, '#2468d8'); H.path('M236,38C241,34 247,36 249,40C247,44 250,46 246,50C243,49 242,54 238,52C236,48 233,44 236,38ZM252,48C258,45 263,48 262,54C260,60 256,63 254,60C254,56 250,53 252,48ZM240,60C244,58 247,62 245,66L240,66Z', '#3fae5c'); for (const [x, y, w] of [[240, 44, 8], [254, 40, 9], [248, 56, 10], [240, 58, 6]]) { H.a(0.85); H.ell(x, y, w, 1.3, '#f4f9ff') } H.a(0.8); H.path('M256,28C264,40 262,62 250,72L276,72L276,28Z', '#030714'); H.a(1) })
        H.ridge(80, 5, 36, '#555968', { lit: '#8d92a4' }); H.ridge(85, 3, 26, '#474a58', { lit: '#767b8d' })
        // the base: domes with windows, joined by a tube
        for (const [x, r] of [[56, 17], [92, 11]]) { H.clip(`M${x - r},86a${r},${r} 0 0 1 ${r * 2},0Z`, () => { H.r(x - r, 86 - r, r * 2, r, H.grad(86 - r, 86, ['#eef3ff', '#a3adc6', '#66708c'])); H.a(0.35); H.path(`M${x + r * 0.2},${86 - r}C${x + r},${86 - r * 0.6} ${x + r},86 ${x + r},86L${x + r * 0.5},86C${x + r * 0.6},${86 - r * 0.5} ${x + r * 0.4},${86 - r * 0.8} ${x + r * 0.2},${86 - r}Z`, '#20263c'); H.a(1) }); for (let i = -1; i < 2; i++) H.box(x + i * r * 0.5 - 1.6, 79, 3.2, 3, 0.8, '#ffe39a') } H.r(72, 81, 10, 5, '#8089a2'); H.r(72, 81, 10, 0.8, '#d6def0'); H.line([[36, 86], [36, 66]], '#b8bfd2', 0.6); H.path('M31,66C33,70 39,70 41,66Z', '#d6def0')
        H.ground(88, ['#5c606f', '#7d8191', '#a0a4b2'])
        const crater = (x, y, r) => { H.ell(x, y, r, r * 0.3, '#c3c7d4'); H.ell(x, y + r * 0.035, r * 0.9, r * 0.25, '#484c5a'); H.ell(x + r * 0.08, y + r * 0.09, r * 0.76, r * 0.17, '#6c7080') }
        for (const [x, y, r] of [[36, 98, 16], [282, 104, 14], [14, 156, 15], [304, 166, 20], [130, 94, 8], [214, 93, 7], [308, 128, 8]]) crater(x, y, r); H.scatter(50, 90, (x, y, k) => { H.ell(x + 0.6 * k, y + 0.3 * k, 1.9 * k, 0.6 * k, 'rgba(20,22,34,.4)'); H.ell(x, y, 1.2 * k, 0.8 * k, '#c3c7d4') }, (d) => d > 1.08)
        H.ring(1.04, '#4c5060'); H.ring(1.02, '#dfe4f0'); H.inRing(0.99, () => { H.ground(98, ['#8a8e9e', '#a2a6b5', '#b9bdca']); H.glow(160, 124, 120, 'rgba(255,255,255,.28)', 0.8, 0.3); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; H.line([[160 + Math.cos(a) * 54, 134 + Math.sin(a) * 16], [160 + Math.cos(a) * 138, 140 + Math.sin(a) * 40]], 'rgba(70,74,90,.4)', 0.6) } H.ringLine(0.72, 'rgba(70,74,90,.4)', 0.6) })
        H.wheel('#5f6474', '#ffffff', 'MOON BASE'); H.vignette(0.45)
      },
      back(D) { // a flag that never moves, a rover that does
        D.r(180, 72, 0.7, 17, '#e4e8f2'); D.path('M180.7,72L191,72.6L190.6,78.6L180.7,78.4Z', '#1e59cd'); D.path('M180.7,74.8L190.9,75.2L190.8,76.4L180.7,76Z', '#eff4fa')
        const x = D.reduce ? 230 : ((D.T * 6) % 400) - 40; D.a(0.4); D.ell(x + 7, 98, 10, 1.2, '#1a1c28'); D.a(1); for (const w of [1.6, 7, 12.4]) { D.dot(x + w, 96, 2, '#1c1f2a'); D.dot(x + w, 96, 0.8, '#9aa0b2') } D.path(`M${x - 0.6},94.6L${x + 0.6},91L${x + 13.4},91L${x + 14.6},94.6Z`, '#eef1f8'); D.path(`M${x - 0.6},94.6L${x},93.2L${x + 14},93.2L${x + 14.6},94.6Z`, '#a6acbe'); D.r(x + 9.6, 85.6, 0.6, 5.4, '#a6acbe'); D.path(`M${x + 7.6},85.8C${x + 9},88 ${x + 11},88 ${x + 12.4},85.8Z`, '#dfe4f0'); if (D.reduce || Math.sin(D.T * 2) > 0) { D.glow(x + 2, 90.4, 3, '#ff5a5a', 0.8); D.dot(x + 2, 90.4, 0.6, '#ffb0b0') } },
      front(D) { if (D.reduce) return; for (let i = 0; i < 26; i++) { const x = (i * 71 + Math.sin(D.T * 0.2 + i) * 20) % 320, y = 100 + (i * 37) % 70 + Math.sin(D.T * 0.5 + i) * 4; D.a(0.4); D.dot(x, y, 0.3 + (i % 3) * 0.15, '#ffffff') } D.a(1) },
      lowg: true },

    { id: 'forest', name: 'Hollow wood', blurb: 'A clearing in a haunted forest. Fog, fireflies, eyes in the dark.', pad: ['#8aa06a', '#5f7548', '#3f5030', '#10180c'], lit: 'rgba(210,235,255,.12)', shade: 'rgba(4,16,14,.42)',
      bg(H) {
        H.sky(['#060c18', '#0d1c2c', '#1b3a44', '#2e5a56'], 0, 90); H.stars(50, 34); H.glow(70, 26, 60, 'rgba(210,230,220,.5)', 0.8); H.ell(70, 26, 11, 11, '#f0f2e2'); for (const [x, y, r] of [[66, 23, 2], [73, 28, 2.6], [70, 20, 1.3]]) H.ell(x, y, r, r, '#d6dac8')
        // trees: pale and thin far off, black and gnarled near
        const tree = (x, h, w, col, dir) => { const b = 92, t = b - h; H.path(`M${x - w * 1.1},${b}C${x - w * 0.5},${b - 8} ${x - w * 0.5},${b - h * 0.4} ${x - w * 0.35},${t}L${x + w * 0.35},${t}C${x + w * 0.5},${b - h * 0.4} ${x + w * 0.5},${b - 8} ${x + w * 1.1},${b}Z`, col); for (let i = 0; i < 4; i++) { const y = b - h * (0.42 + i * 0.14), d = i % 2 ? dir : -dir, L = w * (3.4 - i * 0.4); H.line([[x, y], [x + d * L * 0.45, y - L * 0.22], [x + d * L * 0.8, y - L * 0.62], [x + d * L, y - L * 1.05]], col, w * 0.3); H.line([[x + d * L * 0.45, y - L * 0.22], [x + d * L * 0.95, y - L * 0.26], [x + d * L * 1.25, y - L * 0.5]], col, w * 0.17) } }
        for (let i = 0; i < 17; i++) tree(i * 20 + H.rnd() * 8, 80 + H.rnd() * 20, 3 + H.rnd() * 1.6, '#23444a', i % 2 ? 1 : -1); H.a(0.4); H.ell(160, 84, 200, 14, '#4f8078'); H.a(1)
        for (let i = 0; i < 10; i++) tree(i * 36 - 4 + H.rnd() * 12, 92 + H.rnd() * 10, 5.6 + H.rnd() * 2.4, i % 2 ? '#0b181c' : '#0e1f22', i % 2 ? -1 : 1)
        H.ridge(88, 2, 20, '#0f2218'); H.ground(90, ['#13281a', '#1c3822', '#274a2a']); H.scatter(110, 91, (x, y, k) => { const c = H.rnd() < 0.5 ? '#3d6a38' : '#122616'; for (const d of [-1.6, 0, 1.6]) H.line([[x, y], [x + d * k, y - (3.4 - Math.abs(d)) * k]], c, 0.5 * k) }, (d) => d > 1.04)
        H.ring(1.03, '#0e1f14'); H.inRing(1, () => { H.ground(98, ['#28442a', '#345634', '#42683e']); H.glow(130, 124, 120, 'rgba(210,240,220,.3)', 0.8, 0.32); H.scatter(34, 100, (x, y, k) => { H.a(0.55); H.path(`M${x - 2.4 * k},${y}C${x - 1 * k},${y - 1.4 * k} ${x + 1 * k},${y - 1.2 * k} ${x + 2.4 * k},${y}C${x + 1 * k},${y + 0.8 * k} ${x - 1 * k},${y + 0.9 * k} ${x - 2.4 * k},${y}Z`, ['#7a4a2a', '#8a6a30', '#5c3a4a'][Math.floor(H.rnd() * 3)]); H.a(1) }) })
        // a gravestone or three, and a fairy ring
        ;[[22, 106, 1.2], [300, 112, 1.3], [268, 98, 0.9]].forEach(([x, y, s]) => { H.ell(x + 2 * s, y, 7 * s, 1.2 * s, 'rgba(4,10,8,.5)'); H.path(`M${x - 4 * s},${y}L${x - 4 * s},${y - 8 * s}C${x - 4 * s},${y - 13 * s} ${x + 4 * s},${y - 13 * s} ${x + 4 * s},${y - 8 * s}L${x + 4 * s},${y}Z`, '#5f6b76'); H.path(`M${x + 1.6 * s},${y}L${x + 1.6 * s},${y - 10.6 * s}C${x + 3.4 * s},${y - 10.4 * s} ${x + 4 * s},${y - 9.6 * s} ${x + 4 * s},${y - 8 * s}L${x + 4 * s},${y}Z`, '#3f4a54'); H.words('RIP', x - 0.8 * s, y - 7 * s, 3.4 * s, '#2a333b') })
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, x = 160 + Math.cos(a) * 145, y = 140 + Math.sin(a) * 42, k = 0.6 + ((y - 98) / 84) * 0.7; H.r(x - 0.6 * k, y - 3 * k, 1.2 * k, 3.2 * k, '#eadfcb'); H.path(`M${x - 2.4 * k},${y - 2.6 * k}C${x - 2.2 * k},${y - 5.8 * k} ${x + 2.2 * k},${y - 5.8 * k} ${x + 2.4 * k},${y - 2.6 * k}Z`, i % 3 ? '#c8433e' : '#a26ad5'); H.ell(x - 0.7 * k, y - 4 * k, 0.45 * k, 0.35 * k, '#fff4e4'); H.ell(x + 0.9 * k, y - 3.6 * k, 0.4 * k, 0.3 * k, '#fff4e4') }
        H.wheel('#1c2f1c', '#c4f5cc', 'HOLLOW WOOD'); H.vignette(0.52)
      },
      back(D) { // eyes that blink in the trees
        for (let i = 0; i < 7; i++) { const x = 14 + i * 46 + (i % 2) * 10, y = 44 + (i * 13) % 32, s = D.reduce ? 1 : Math.min(1, Math.max(0, (Math.sin(D.T * (0.5 + i * 0.09) + i * 4) + 0.9) * 8)); if (s <= 0) continue; const c = i % 3 ? '#ffd84a' : '#ff5a4a'
          for (const d of [-1.7, 1.7]) { D.glow(x + d, y, 3, c, 0.4 * s); D.ell(x + d, y, 1.1, 0.95 * s, c); D.ell(x + d, y, 0.3, 0.8 * s, '#0b1210') } }
        const T = D.reduce ? 3 : D.T; D.lighter(); for (let i = 0; i < 16; i++) { const x = 160 + Math.cos(T * 0.3 + i * 1.7) * (40 + i * 7), y = 110 + Math.sin(T * 0.5 + i * 2.3) * 20 + (i % 4) * 8, on = 0.5 + 0.5 * Math.sin(T * 1.8 + i); D.glow(x, y, 4.5, 'rgba(200,255,120,.9)', on * 0.7); D.a(0.3 + 0.7 * on); D.dot(x, y, 0.55, '#f2ffc4'); D.a(1) } D.normal() },
      front(D) { const T = D.reduce ? 0 : D.T; for (let i = 0; i < 6; i++) { const x = ((T * (4 + i)) + i * 76) % 460 - 70; D.mist(x, 126 + (i % 3) * 20, 74, 9, '190,220,205', 0.17) } } },

    { id: 'reef', name: 'The reef dome', blurb: 'A glass dome on the sea floor. Light ripples, bubbles rise, kelp sways.', pad: ['#fff0c8', '#dcc592', '#a88d5c', '#2f2714'], lit: 'rgba(170,240,255,.18)', shade: 'rgba(0,40,70,.32)',
      bg(H) {
        H.sky(['#2aa3c4', '#12719c', '#0a4a78', '#083660'], 0, 92); H.glow(160, -6, 150, 'rgba(210,255,255,.6)', 0.8, 0.6); H.ridge(66, 8, 44, '#0b4470'); H.ridge(78, 5, 30, '#093759')
        // coral: fans, tubes and brains
        const branch = (x, y, len, a, w, c) => { if (len < 2) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; H.line([[x, y], [x2, y2]], c, w); branch(x2, y2, len * 0.72, a - 0.42, w * 0.74, c); branch(x2, y2, len * 0.7, a + 0.38, w * 0.74, c) }
        const fan = (x, y, s, c) => branch(x, y, 7 * s, -1.57, 2 * s, c), tube = (x, y, s, c, dark) => [[-3, 8], [0, 12], [3, 6.5]].forEach(([d, h]) => { H.box(x + (d - 1.6) * s, y - h * s, 3.2 * s, h * s, 1.4 * s, c); H.ell(x + d * s, y - h * s + 0.8 * s, 1.6 * s, 0.8 * s, dark) }), brain = (x, y, s, c, dark) => { H.path(`M${x - 6 * s},${y}C${x - 6.4 * s},${y - 8 * s} ${x + 6.4 * s},${y - 8 * s} ${x + 6 * s},${y}Z`, c); for (let i = -2; i < 3; i++) H.line([[x + i * 2.2 * s, y - 0.4], [x + i * 1.8 * s + 0.6 * s, y - 2.6 * s], [x + i * 1.3 * s, y - 4.6 * s]], dark, 0.5 * s) }
        const set = [['#ff6f7d', '#a8323f'], ['#ffb04a', '#a8641a'], ['#b884ec', '#6a3aa0'], ['#ffe07a', '#a88a2a'], ['#ff9ac2', '#a84a72']]
        for (let i = 0; i < 17; i++) { const x = i * 20 + (i % 3) * 5 - 2, [c, d] = set[i % 5], s = 0.85 + (i % 4) * 0.2; [() => fan(x, 89, s, c), () => tube(x, 89, s, c, d), () => brain(x, 89, s, c, d)][i % 3]() }
        H.ground(87, ['#a99a72', '#cdb988', '#ead7a4']); H.scatter(40, 90, (x, y, k) => { H.a(0.5); H.line([[x - 14 * k, y], [x - 5 * k, y - 1.2 * k], [x + 4 * k, y + 0.4 * k], [x + 14 * k, y - 0.6 * k]], '#97855a', 0.8 * k); H.a(1) }, (d) => d > 1.05)
        const star = (x, y, r, c) => H.poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283 - 1.57, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.55] }), c); star(34, 108, 5, '#ff7a5a'); star(296, 104, 4, '#ff9ac2'); star(300, 172, 7, '#ffb04a')
        H.ring(1.03, '#9c8a5e'); H.inRing(1, () => { H.ground(98, ['#dcc690', '#efdcab', '#fbedc4']); for (const k of [0.9, 0.78, 0.66]) H.ringLine(k, 'rgba(160,138,90,.4)', 0.7)
          // the light's net on the sand
          H.a(0.42); H.scatter(56, 98, (x, y, k) => H.line([[x - 8 * k, y], [x - 3 * k, y - 2 * k], [x + 3 * k, y - 0.4 * k], [x + 8 * k, y - 2.4 * k]], '#ffffff', 0.6 * k)); H.a(1) })
        H.dome('#bfeeff', 0.8); H.wheel('#c4ae78', '#08385a', 'REEF DOME'); H.vignette(0.36)
      },
      back(D) { const T = D.reduce ? 1 : D.T // light rays and fish
        D.lighter(); for (let i = 0; i < 6; i++) { const x = 20 + i * 55 + Math.sin(T * 0.4 + i) * 10; D.ray(x, 14, 40, '159,230,255', 0.13 + 0.06 * Math.sin(T + i)) } D.normal()
        for (let i = 0; i < 6; i++) { const dir = i % 2 ? 1 : -1, k = ((T * (0.04 + i * 0.008)) + i * 0.3) % 1, x = dir > 0 ? -20 + k * 360 : 340 - k * 360, y = 38 + i * 6.4 + Math.sin(T * 2 + i) * 2, c = ['#ffcf4a', '#ff6a4a', '#9ad8ff', '#ffffff', '#ff9a3a', '#c89aff'][i], w = Math.sin(T * 7 + i) * 0.8, p = (dx) => x + dx * dir
          D.path(`M${p(-3)},${y}L${p(-7)},${y - 2.6 + w}L${p(-6)},${y}L${p(-7)},${y + 2.6 + w}Z`, c); D.ell(x, y, 4.4, 2.6, c); D.path(`M${p(-1)},${y - 2.4}C${p(0)},${y - 4.4} ${p(2)},${y - 3.6} ${p(2)},${y - 2.2}Z`, c); D.a(0.8); D.path(`M${p(0.4)},${y - 2.5}L${p(1.6)},${y - 2.3}L${p(1.4)},${y + 2.3}L${p(0.2)},${y + 2.5}Z`, '#ffffff'); D.a(1); D.dot(p(2.7), y - 0.5, 0.6, '#0a1626') }
        // kelp swaying
        for (let i = 0; i < 8; i++) { const bx = 8 + i * 43 + (i % 2) * 12, at = (j) => [bx + Math.sin(T * 1.2 + j * 0.5 + i) * j * 0.42, 90 - j * 4.4]; for (let j = 1; j < 9; j++) { const [x, y] = at(j), d = j % 2 ? 1 : -1; D.path(`M${x},${y}C${x + d * 2},${y - 2.6} ${x + d * 5},${y - 3} ${x + d * 6.4},${y - 5}C${x + d * 5.4},${y - 0.6} ${x + d * 2},${y + 0.8} ${x},${y}Z`, j % 3 ? '#2f9a58' : '#4cc070') } D.line(Array.from({ length: 10 }, (_, j) => at(j)), '#1f7a46', 0.9) } },
      front(D) { if (D.reduce) return; for (let i = 0; i < 26; i++) { const k = (D.T * (0.08 + (i % 4) * 0.025) + i * 0.17) % 1, x = (i * 53) % 320 + Math.sin(D.T * 2 + i) * 3, y = 185 - k * 195, r = 0.6 + (i % 4) * 0.45; D.a(0.75); D.ringAt(x, y, r, r, '#e4fbff', 0.3); D.dot(x - r * 0.35, y - r * 0.35, r * 0.28, '#ffffff') } D.a(1) } },

    { id: 'storm', name: 'Storm cliff', blurb: 'A headland in a thunderstorm. The sky splits on every big hit.', pad: ['#9aa2b2', '#6c7486', '#454c5c', '#0e1014'], lit: 'rgba(200,220,255,.12)', shade: 'rgba(6,10,28,.4)',
      bg(H) {
        H.sky(['#0c101c', '#1c2438', '#36425e', '#5a6a88'], 0, 78)
        // heavy cloud, its bellies dark
        for (let i = 0; i < 30; i++) { const x = (i * 47) % 350 - 15, y = 2 + (i % 5) * 6.5, w = 24 + (i % 4) * 7; H.ell(x, y, w, 8.5, ['#1c2334', '#262f44', '#323d56'][i % 3]); H.a(0.4); H.ell(x - 5, y - 3.4, w * 0.6, 3.6, '#5a6888'); H.a(1) }
        // the sea, far below
        H.r(0, 66, AW, 24, H.grad(66, 88, ['#3a5a78', '#1c3a58', '#0e2238'])); H.r(0, 66, AW, 0.5, '#8aa4c0'); for (let i = 0; i < 60; i++) { const y = 68 + H.rnd() * 14, x = H.rnd() * AW, w = 2 + (y - 66) * 0.4; H.a(0.55); H.line([[x - w, y], [x - w * 0.3, y - 0.6], [x + w * 0.4, y - 0.2], [x + w, y - 0.5]], '#a8c4dc', 0.4); H.a(1) }
        // the lighthouse on its point
        H.path('M246,90C254,82 262,80 270,79L306,78L320,80L320,92L246,92Z', '#2a303c'); H.path('M270,79L306,78L320,80L320,83C300,81 280,82 262,85Z', '#4a5464')
        H.poly([[286, 44], [298, 44], [300.6, 80], [283.4, 80]], '#f4f7fb'); for (let i = 0; i < 4; i += 2) { const y = 49 + i * 8, d = (y - 44) * 0.072; H.poly([[286 - d, y], [298 + d, y], [298 + d + 0.55, y + 7.6], [286 - d - 0.55, y + 7.6]], '#e0383b') } H.a(0.32); H.poly([[294, 44], [298, 44], [300.6, 80], [294.6, 80]], '#101828'); H.a(1)
        H.box(283.6, 42.6, 16.8, 2, 0.5, '#2a303c'); H.box(287, 35.6, 10, 7.2, 0.8, '#fff3c4'); for (const x of [287, 291.7, 296.4]) H.r(x, 35.6, 0.6, 7.2, '#2a303c'); H.path('M285.6,36L292,30.6L298.4,36Z', '#c03034'); H.box(290, 73, 4, 7, 1.6, '#2a303c')
        H.ground(88, ['#24402e', '#2f5238', '#3d6642']); H.scatter(110, 89, (x, y, k) => { const c = H.rnd() < 0.5 ? '#5a8a52' : '#1c3626'; for (const d of [0.6, 2, 3.4]) H.line([[x, y], [x + d * k, y - 1.8 * k], [x + (d + 1.6) * k, y - 2.8 * k]], c, 0.5 * k) }, (d) => d > 1.05)
        H.ring(1.045, '#1a2a22'); H.ring(1.02, '#8b93a4'); H.inRing(0.99, () => { H.ground(98, ['#4a5160', '#5b6373', '#6e7687']); for (const k of [0.84, 0.68, 0.52]) H.ringLine(k, '#3a404d', 0.8); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, q = i % 2 ? [0.52, 0.84] : [0.68, 1]; H.line([[160 + Math.cos(a) * 138 * q[0], 140 + Math.sin(a) * 40 * q[0]], [160 + Math.cos(a) * 138 * q[1], 140 + Math.sin(a) * 40 * q[1]]], '#3a404d', 0.7) }
          for (const [x, y, w] of [[80, 122, 20], [230, 162, 26], [120, 170, 22], [250, 132, 14]]) { H.a(0.45); H.ell(x, y, w, w * 0.18, '#26303f'); H.a(0.35); H.ell(x - w * 0.2, y - 0.5, w * 0.6, w * 0.06, '#c4d4ec'); H.a(1) } })
        H.wheel('#2a2e3a', '#9fd2ff', 'STORM CLIFF'); H.vignette(0.48)
      },
      back(D) { // the lighthouse beam turning
        const an = D.reduce ? 2.6 : D.T * 1.2, dx = Math.cos(an); D.lighter(); D.beam(292, 39, 292 + dx * 210, 39, 18, '255,246,214', 0.34 * Math.abs(dx)); D.glow(292, 39, 12, 'rgba(255,240,190,.9)', 0.7); D.normal()
        // lightning: random, and on every big hit
        D.bolt = D.bolt || { t: -9 }; if (!D.reduce && (Math.random() < 0.004 || (D.hype > 0.7 && D.T - D.bolt.t > 1.2))) D.bolt = { t: D.T, x: 30 + Math.random() * 240 }
        const k = D.T - D.bolt.t; if (k < 0.35 && !D.reduce) { D.a(0.35 * (1 - k / 0.35)); D.r(0, 0, 320, 180, '#dfe8ff'); D.a(1); D.zap(D.bolt.x, 0, D.bolt.x + 20, 70, '#ffffff') } },
      front(D) { if (D.reduce) return; D.a(0.36); for (let i = 0; i < 110; i++) { const k = (D.T * 2.2 + i * 0.091) % 1, x = (i * 43) % 360 - k * 40, y = k * 200 - 10; D.line([[x, y], [x - 1.4, y + 7]], '#c4d2e8', 0.35) } D.a(1) } },
  ]
  return THEMES
})()
