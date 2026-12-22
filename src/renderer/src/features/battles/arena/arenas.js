// The bout arenas' backdrops and their own life, drawn in code. The same drawing as crankhog.app/draftwork/pet-battles
// (arenas.js there), as a module. It stays plain JavaScript (typed by arenas.d.ts) while the art is still changing.
export const ARENA_THEMES = (() => {
  const AW = 320, AH = 180
  // shared shapes for the backdrop: H is made per arena by arena.js
  const bands = (H, cols, y0, y1) => { const h = (y1 - y0) / cols.length; cols.forEach((c, i) => H.r(0, Math.floor(y0 + i * h), AW, Math.ceil(h) + 1, c)) }
  const stars = (H, n, ymax, cols = ['#9fb3d8', '#4b5a80']) => { for (let i = 0; i < n; i++) H.r(Math.floor(H.rnd() * AW), Math.floor(H.rnd() * ymax), 1, 1, H.rnd() < 0.3 ? cols[0] : cols[1]) }
  const ridge = (H, base, amp, step, col, seedK = 1) => { let y = base; for (let x = 0; x < AW; x += step) { y += (H.rnd() - 0.5) * amp * 2 * seedK; y = Math.max(base - amp * 2, Math.min(base + amp, y)); H.r(x, Math.floor(y), step, AH - Math.floor(y), col) } }
  const floor = (H, y0, fn) => { for (let y = y0; y < AH; y++) for (let x = 0; x < AW; x++) H.r(x, y, 1, 1, fn(x, y)) }
  const ring = (x, y) => { const ix = (x - 160) / 138, iy = (y - 140) / 40; return Math.sqrt(ix * ix + iy * iy) }
  const crowdTiers = (H, tiers, shirts, skins) => tiers.forEach(([y, h, f], t) => { H.r(0, y, AW, h, f); H.r(0, y + h - 1, AW, 1, '#0c1224')
    for (let x = 2 + (t % 2) * 2; x < AW - 2; x += 4) { if (H.rnd() < 0.08) continue
      H.crowd(x, y + 3, H.rnd() < 0.18 ? shirts[0][Math.floor(H.rnd() * shirts[0].length)] : shirts[1][Math.floor(H.rnd() * shirts[1].length)], skins[Math.floor(H.rnd() * skins.length)]) } })
  const SKINS = ['#c58c6a', '#8a5a3c', '#e8b38a', '#5b3a26', '#d9a07a']

  const THEMES = [
    { id: 'pen', name: 'The Pen', blurb: 'The home stadium. Floodlights, a full house, pyro on the wall.', crowd: true, beams: true, ribbon: true, board: true, pyro: true,
      bg(H) {
        bands(H, ['#070b18', '#0a1022', '#0d142c', '#111a36', '#151f40'], 0, 40); stars(H, 60, 26)
        crowdTiers(H, [[24, 12, '#141c33'], [36, 12, '#18213b'], [48, 12, '#1b2643'], [60, 14, '#1f2a4a']], [['#1e59cd', '#e0383b', '#eff4fa', '#77c3ff', '#f2c23a'], ['#2b3550', '#33405f', '#3c2f4a', '#2f3b3a', '#45324a', '#283a52']], SKINS)
        H.r(112, 2, 96, 30, '#05070f'); H.r(113, 3, 94, 28, '#0b1430'); H.r(112, 32, 4, 30, '#2a3352'); H.r(204, 32, 4, 30, '#2a3352')
        ;[10, 304].forEach((x) => { H.r(x + 2, 12, 3, 74, '#262f48'); H.r(x + 3, 12, 1, 74, '#323d5c'); for (let i = 0; i < 9; i++) H.r(x + 1, 16 + i * 8, 5, 1, '#1b2238')
          H.r(x - 5, 2, 17, 11, '#1c2338'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) H.r(x - 4 + i * 4, 3 + j * 3, 3, 2, '#fff6d6') })
        H.r(0, 74, AW, 12, '#05070f'); H.r(0, 74, AW, 1, '#3a4664'); H.r(0, 85, AW, 1, '#3a4664')
        floor(H, 86, (x, y) => { const ex = (x - 160) / 176, ey = (y - 140) / 56, e = ex * ex + ey * ey, d = ring(x, y)
          if (d < 1) return Math.floor((x + (y - 86) * 1.6) / 14) % 2 ? '#14241f' : '#17291f'
          if (e < 1) return d < 1.035 ? '#77c3ff' : d < 1.06 ? '#eff4fa' : d < 1.085 ? '#e0383b' : d < 1.11 ? '#1e59cd' : (x + y) % 9 === 0 ? '#323848' : '#2a2f3c'
          return '#20252f' })
        H.wheel('#13211b', '#77c3ff', 'THE PEN')
        ;[40, 110, 210, 280].forEach((x) => { H.r(x - 3, 80, 7, 6, '#2a2f3c'); H.r(x - 2, 78, 5, 2, '#11141c'); H.r(x - 2, 81, 5, 1, '#e0383b') })
      },
      front(D) { if (D.reduce) return; D.a(0.07); for (let i = 0; i < 6; i++) { const x = ((D.T * (6 + i * 2) + i * 70) % 400) - 40; D.ell(x, 150 + (i % 3) * 10, 50, 5, '#c9d6e6') } D.a(1) } },

    { id: 'volcano', name: 'The Caldera', blurb: 'Rock pads on a lake of lava. It erupts when the hits get big.', pad: ['#4a3a34', '#3a2c27', '#2b201c', '#140c0a'],
      bg(H) {
        bands(H, ['#1a0606', '#2a0a08', '#3d100a', '#5a1a0c', '#7a2a10', '#9a3c14'], 0, 70); stars(H, 20, 20, ['#ffb08a', '#7a2a10'])
        // the cone behind, smoking
        for (let y = 14; y < 76; y++) { const w = 30 + (y - 14) * 2.4; H.r(Math.floor(160 - w / 2), y, Math.ceil(w), 1, y < 18 ? '#ff7a2a' : '#2a1614') }
        H.r(146, 12, 28, 4, '#ffb347'); H.r(150, 10, 20, 2, '#fff0a0')
        for (let i = 0; i < 6; i++) { const x = 152 + i * 3, len = 10 + (i * 7) % 30; H.r(x, 18, 1, len, '#ff7a2a') }
        ridge(H, 62, 6, 4, '#1c0f0e'); ridge(H, 72, 4, 3, '#140a09')
        floor(H, 78, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.21 + y * 0.6) + Math.sin(x * 0.07 - y * 0.3)
          if (d < 0.86) return n > 1.1 ? '#2b1a16' : (x * 7 + y * 13) % 23 === 0 ? '#3c2420' : '#22130f'
          if (d < 0.92) return '#ff7a2a'
          return n > 1.2 ? '#fff0a0' : n > 0.4 ? '#ffb347' : n > -0.6 ? '#ff7a2a' : '#c23a10' })
        H.wheel('#1c100d', '#ffb347', 'THE CALDERA')
      },
      back(D) { D.lighter(); const p = 0.5 + 0.5 * Math.sin(D.T * 1.3); D.glow(160, 150, 160, 'rgba(255,122,42,.35)', 0.4 + 0.3 * p); D.glow(160, 12, 30, 'rgba(255,179,71,.9)', 0.5 + 0.4 * p)
        // lava bubbles
        for (let i = 0; i < 7; i++) { const k = (D.T * 0.6 + i * 0.37) % 1, x = (i * 53 + 17) % 300 + 10, y = i % 2 ? 168 : 96 + (i % 3) * 4; if (ring(x, y) < 0.95) continue; D.a(1 - k); D.r(x, y - k * 3, 2 + k * 2, 2, '#fff0a0') }
        D.a(1); D.normal()
        // smoke from the cone
        for (let i = 0; i < 8; i++) { const k = (D.T * 0.08 + i / 8) % 1; D.a(0.25 * (1 - k)); D.ell(160 + Math.sin(i + D.T * 0.3) * 10 + k * 40, 10 - k * 30, 8 + k * 16, 4 + k * 6, '#3a2a28') } D.a(1)
        // eruption when the crowd would roar
        if (D.hype > 0.6 && !D.reduce) for (let i = 0; i < 4; i++) D.P(158 + Math.random() * 4, 12, { vx: (Math.random() - 0.5) * 90, vy: -80 - Math.random() * 60, g: 160, c: ['#fff0a0', '#ffb347', '#ff7a2a'][i % 3], life: 1.2, s: 2, glow: true, drag: 0.995 }) },
      front(D) { if (D.reduce) return; D.lighter(); for (let i = 0; i < 14; i++) { const k = (D.T * 0.25 + i * 0.071) % 1, x = (i * 97) % 320 + Math.sin(D.T + i) * 6, y = 180 - k * 190; D.a(0.8 * (1 - k)); D.r(x, y, 1, 1, i % 3 ? '#ffb347' : '#fff0a0') } D.a(1); D.normal() } },

    { id: 'ice', name: 'Frozen lake', blurb: 'Northern lights over black ice. Snow comes down the whole bout.', pad: ['#d7ecfa', '#b6d4ec', '#8fb4d4', '#3a5574'],
      bg(H) {
        bands(H, ['#040a18', '#06102a', '#0a1838', '#0e2046', '#122a54'], 0, 70); stars(H, 90, 50, ['#eff4fa', '#5a6e98'])
        ridge(H, 58, 5, 5, '#1c2c48'); ridge(H, 66, 3, 4, '#24385a')
        for (let i = 0; i < 26; i++) { const x = (i * 37 + (i % 3) * 11) % 330 - 5, h = 10 + (i * 13) % 14, base = 80; for (let j = 0; j < h; j++) { const w = Math.max(1, Math.floor((j / h) * 7)); H.r(x - w, base - h + j, w * 2 + 1, 1, '#0a1626') } H.r(x, base, 1, 3, '#0a1626') }
        H.r(0, 80, AW, 6, '#e6f2fb'); for (let x = 0; x < AW; x += 6) H.r(x, 79 + (x % 12 ? 0 : -1), 6, 1, '#ffffff')
        floor(H, 86, (x, y) => { const c = Math.abs(Math.sin(x * 0.11 + y * 0.31) + Math.sin(x * 0.043 - y * 0.17) * 1.3)
          if (c < 0.03) return '#b6d4ec'; const d = ring(x, y); if (d > 1.18) return (x + y) % 5 ? '#dcebf7' : '#eff7fd'
          return y < 110 ? '#122a46' : (x * 3 + y) % 37 === 0 ? '#3a6a94' : '#0f2440' })
        H.wheel('#0c1f36', '#9fd2ff', 'FROZEN LAKE')
      },
      back(D) { if (D.reduce) { D.a(0.25); D.r(0, 14, 320, 8, '#6add88'); D.a(1); return }
        D.lighter(); for (let b = 0; b < 3; b++) for (let x = 0; x < 320; x += 2) { const y = 16 + b * 8 + Math.sin(x * 0.03 + D.T * 0.6 + b) * 6 + Math.sin(x * 0.011 - D.T * 0.3) * 4, a = 0.18 + 0.12 * Math.sin(x * 0.05 + D.T + b * 2)
          D.a(Math.max(0, a)); D.r(x, y, 2, 10 + b * 3, b === 1 ? '#a26ad5' : '#6add88') } D.a(1); D.normal()
        // the ice gleams
        D.a(0.15); D.r((D.T * 40) % 380 - 40, 120, 30, 1, '#ffffff'); D.r(((D.T * 40) + 140) % 380 - 40, 160, 40, 1, '#ffffff'); D.a(1) },
      front(D) { if (D.reduce) return; for (let i = 0; i < 60; i++) { const k = (D.T * (0.08 + (i % 5) * 0.02) + i * 0.137) % 1, x = (i * 61 + Math.sin(D.T * 0.8 + i) * 8) % 320, y = k * 190 - 5; D.a(0.85); D.r(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#eff4fa') } D.a(1) } },

    { id: 'neon', name: 'Neon rooftop', blurb: 'A helipad above the city in the rain. Signs buzz, the floor shines.', pad: ['#2a2a3c', '#1e1e2e', '#15151f', '#07070c'],
      bg(H) {
        bands(H, ['#0a0614', '#120a22', '#1a0e30', '#24123c', '#2e1646'], 0, 80)
        const towers = []; for (let x = 0; x < AW;) { const w = 10 + Math.floor(H.rnd() * 22), h = 20 + Math.floor(H.rnd() * 56); towers.push([x, w, h]); x += w + 1 }
        towers.forEach(([x, w, h], i) => { const top = 80 - h, col = i % 2 ? '#0d0a18' : '#120e20'; H.r(x, top, w, h, col)
          for (let yy = top + 3; yy < 78; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 3) if (H.rnd() < 0.35) H.r(xx, yy, 1, 2, H.rnd() < 0.7 ? '#fdc357' : '#77c3ff')
          if (i % 5 === 0) { H.r(x + w / 2, top - 6, 1, 6, '#2a2440'); H.r(x + w / 2, top - 7, 1, 1, '#e0383b') } })
        H.r(0, 78, AW, 8, '#16131f'); H.r(0, 78, AW, 1, '#3a3450')
        floor(H, 86, (x, y) => { const d = ring(x, y); if (d < 1 && d > 0.96) return '#fdc357'
          if (d < 0.62 && d > 0.58) return '#fdc357'; return (Math.floor(x / 16) + Math.floor((y - 86) / 8)) % 2 ? '#1c1a26' : '#201e2c' })
        // the H on the pad
        const hx = 160, hy = 132; H.r(hx - 12, hy - 8, 3, 16, '#fdc357'); H.r(hx + 9, hy - 8, 3, 16, '#fdc357'); H.r(hx - 9, hy - 1, 18, 3, '#fdc357')
      },
      back(D) { const signs = [[28, 30, 'GRIT', '#ff4fa3'], [250, 22, 'OPEN 24H', '#77c3ff'], [120, 40, 'NOODLES', '#6add88']]
        signs.forEach(([x, y, t, c], i) => { const on = D.reduce || Math.sin(D.T * (3 + i) + i * 9) > -0.85 || Math.random() > 0.3
          if (!on) return; D.lighter(); D.glow(x + t.length * 3, y + 3, 26, c, 0.35); D.normal(); D.text(t, x, y, c, 7) })
        // wet reflections on the pad
        D.lighter(); signs.forEach(([x, , , c], i) => { for (let k = 0; k < 6; k++) { D.a(0.14 - k * 0.02); D.r(x + 6 + Math.sin(D.T * 2 + k + i) * 2, 100 + k * 12, 12 - k, 1, c) } }); D.a(1); D.normal()
        // a passing drone light
        const k = (D.T * 0.05) % 1; D.r(k * 360 - 20, 8 + Math.sin(D.T) * 2, 2, 1, k * 20 % 2 > 1 ? '#e0383b' : '#77c3ff') },
      front(D) { if (D.reduce) return; D.a(0.5); for (let i = 0; i < 90; i++) { const k = (D.T * 1.6 + i * 0.113) % 1, x = (i * 47) % 330 - k * 8, y = k * 200 - 10; D.r(x, y, 1, 4, '#9fb3d8') } D.a(1)
        for (let i = 0; i < 8; i++) { const k = (D.T * 2 + i * 0.3) % 1; if (k > 0.4) continue; D.a(0.6 * (1 - k / 0.4)); const x = (i * 83) % 300 + 10, y = 100 + (i * 29) % 70; D.ell(x, y, 2 + k * 10, 1 + k * 3, '#9fb3d8') } D.a(1) } },

    { id: 'canyon', name: 'Red canyon', blurb: 'Sunset in the mesas. Heat haze, a tumbleweed, vultures waiting.', pad: ['#c9905a', '#b07848', '#8a5a34', '#3a2414'],
      bg(H) {
        bands(H, ['#2a1440', '#5a1e4a', '#9a2e44', '#d4553a', '#f0883a', '#fbbd5a'], 0, 80)
        H.ell(220, 64, 18, 18, '#fff0b0'); H.ell(220, 64, 14, 14, '#ffe08a')
        const mesa = (x, w, top, col) => { H.r(x, top, w, 90 - top, col); H.r(x - 2, top + 3, w + 4, 2, col); for (let i = 0; i < w; i += 5) H.r(x + i, top + 6, 1, 90 - top, '#00000022') }
        mesa(10, 50, 38, '#7a2e22'); mesa(240, 70, 30, '#6a2a20'); mesa(110, 30, 52, '#8a3a26'); mesa(170, 22, 58, '#7e3424')
        ridge(H, 76, 3, 4, '#6a2c1c');
        floor(H, 84, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.09 + y * 0.4) * Math.sin(y * 0.7); if (d < 1) return n > 0.5 ? '#c58a52' : n < -0.6 ? '#a8703e' : '#b87e48'
          return (x * 5 + y * 3) % 17 === 0 ? '#7a4a28' : '#9a6234' })
        for (let i = 0; i < 6; i++) { const x = 14 + i * 58 + (i % 2) * 20, y = 96 + (i % 3) * 30; if (ring(x, y) < 1.05) continue; H.r(x, y - 10, 3, 10, '#3a6a2a'); H.r(x - 3, y - 7, 3, 2, '#3a6a2a'); H.r(x - 3, y - 9, 1, 3, '#3a6a2a'); H.r(x + 3, y - 6, 3, 2, '#3a6a2a'); H.r(x + 5, y - 9, 1, 4, '#3a6a2a') }
        H.wheel('#a06a3c', '#fff0b0', 'RED CANYON')
      },
      back(D) { // vultures circling
        for (let i = 0; i < 3; i++) { const an = D.T * 0.4 + i * 2.1, x = 160 + Math.cos(an) * (60 + i * 20), y = 22 + Math.sin(an) * 8 + i * 4, f = Math.sin(D.T * 6 + i) > 0 ? 1 : 0
          D.r(x - 4, y - f, 3, 1, '#1a0e10'); D.r(x - 1, y, 3, 1, '#1a0e10'); D.r(x + 2, y - f, 3, 1, '#1a0e10') }
        if (!D.reduce) { D.a(0.06); for (let y = 86; y < 120; y += 3) D.r(Math.sin(D.T * 3 + y) * 3, y, 320, 1, '#fff0b0'); D.a(1) }
        // the tumbleweed
        const k = (D.T * 0.07) % 1, x = -20 + k * 360, y = 170 - Math.abs(Math.sin(D.T * 3)) * 6
        D.a(0.9); for (let a = 0; a < 6.28; a += 0.5) { const rr = 5; D.r(x + Math.cos(a + D.T * 4) * rr, y + Math.sin(a + D.T * 4) * rr, 1, 1, '#7a5a30') } D.ell(x, y, 3, 3, '#8a6a3a'); D.a(1) } },

    { id: 'velodrome', name: 'The velodrome', blurb: 'Pine boards banked to 42 degrees, under the roof. Lap boards ticking.', crowd: true, beams: false, ribbon: true, board: true, pad: ['#d9a86a', '#c99456', '#a87840', '#3a2814'],
      bg(H) {
        bands(H, ['#0c0e16', '#10131e', '#141826'], 0, 24)
        for (let x = 0; x < AW; x += 16) { H.r(x, 0, 2, 24, '#20263a'); for (let y = 0; y < 24; y += 6) H.r(x, y, 16, 1, '#1a2030') }
        for (let x = 20; x < AW; x += 50) { H.r(x, 18, 10, 3, '#2a3044'); H.r(x + 1, 21, 8, 1, '#fff6d6') }
        crowdTiers(H, [[24, 12, '#1a1e2c'], [36, 12, '#1e2232'], [48, 12, '#222638'], [60, 12, '#262a3e']], [['#1e59cd', '#e0383b', '#eff4fa', '#f2c23a', '#37b858'], ['#2b3550', '#3a3448', '#2f3b3a', '#45324a', '#283a52', '#4a3a2a']], SKINS)
        H.r(112, 2, 96, 30, '#05070f'); H.r(113, 3, 94, 28, '#0b1430')
        H.r(0, 72, AW, 14, '#05070f'); H.r(0, 72, AW, 1, '#3a4664'); H.r(0, 85, AW, 1, '#3a4664')
        floor(H, 86, (x, y) => { const d = ring(x, y), ex = (x - 160) / 176, ey = (y - 140) / 56, e = ex * ex + ey * ey
          if (d < 0.92) return (x + Math.floor(y * 0.5)) % 7 === 0 ? '#1a3a6a' : '#1e4478'
          if (e < 1.2) { if (d < 0.95) return '#5ab0e0'; const band = d - 1; if (Math.abs(band - 0.06) < 0.008) return '#e0383b'; if (Math.abs(band - 0.14) < 0.008) return '#1e59cd'; if (Math.abs(band - 0.02) < 0.006) return '#111'
            return (Math.floor(y * 1.5 + x * 0.05)) % 3 === 0 ? '#b88a52' : '#d4a464' }
          return '#20252f' })
        H.wheel('#16345e', '#eff4fa', '250 M')
      },
      back(D) { // a rider doing laps on the boards
        const an = D.T * 1.4, x = 160 + Math.cos(an) * 150, y = 140 + Math.sin(an) * 46, back = Math.sin(an) < 0
        if (back) { D.r(x - 3, y - 6, 6, 3, '#e0383b'); D.r(x - 3, y - 3, 2, 2, '#111'); D.r(x + 1, y - 3, 2, 2, '#111') } },
      front(D) { const an = D.T * 1.4, x = 160 + Math.cos(an) * 150, y = 140 + Math.sin(an) * 46; if (Math.sin(an) < 0) return
        D.r(x - 4, y - 8, 8, 4, '#e0383b'); D.r(x - 1, y - 11, 3, 3, '#f2c23a'); D.r(x - 5, y - 4, 3, 3, '#111'); D.r(x + 2, y - 4, 3, 3, '#111') } },

    { id: 'summit', name: 'The col', blurb: 'Top of a mountain pass at dawn. Prayer flags, clouds below you.', pad: ['#8a8f9a', '#74798a', '#5a5f6e', '#22252e'],
      bg(H) {
        bands(H, ['#1a2a5a', '#3a3a7a', '#7a4a8a', '#d46a7a', '#f4a26a', '#ffd38a'], 0, 70)
        const peak = (cx, w, top, col, snow) => { for (let y = top; y < 90; y++) { const k = (y - top) / (90 - top), hw = w * k; H.r(Math.floor(cx - hw), y, Math.ceil(hw * 2), 1, col); if (snow && k < 0.28) H.r(Math.floor(cx - hw), y, Math.ceil(hw * 2), 1, (y + cx) % 3 ? '#eff4fa' : '#c9d6e6') } }
        peak(40, 70, 20, '#3a3a5a', true); peak(270, 80, 14, '#34345a', true); peak(150, 60, 34, '#2a2c48', true); peak(200, 40, 46, '#262840', false)
        for (let i = 0; i < 9; i++) H.ell(20 + i * 40, 78 + (i % 2) * 3, 26, 5, '#f4e8f0')
        floor(H, 84, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.3) * Math.sin(y * 0.9 + x * 0.1); if (d < 1) return n > 0.6 ? '#5a5a62' : '#4a4a52'
          return n > 0.3 ? '#3e5a32' : (x * 7 + y * 13) % 53 === 0 ? '#eff4fa' : '#344c2a' })
        // the summit sign and the road
        H.r(296, 92, 2, 18, '#5b4a36'); H.r(282, 86, 30, 8, '#eff4fa'); H.r(283, 87, 28, 6, '#e8e2d2'); H.r(285, 89, 24, 1, '#1e59cd'); H.r(285, 91, 16, 1, '#1e59cd')
        H.wheel('#3e3e46', '#ffd38a', 'COL DU PEN')
      },
      back(D) { // prayer flags on a line, waving
        const cols = ['#1e59cd', '#eff4fa', '#e0383b', '#37b858', '#f2c23a']
        for (let i = 0; i < 26; i++) { const x = 8 + i * 12, sag = Math.sin((i / 25) * 3.14) * 10, y = 70 + sag, w = Math.sin(D.T * 3 + i * 0.7) * (D.reduce ? 0 : 1.5)
          D.r(x, y, 1, 1, '#2a2440'); D.r(x - 3 + w, y + 1, 7, 6, cols[i % 5]) }
        for (let i = 0; i < 5; i++) { const x = ((D.T * (3 + i)) + i * 80) % 400 - 40; D.a(0.35); D.ell(x, 72 + i * 2, 30, 4, '#fff6f0') } D.a(1)
        // a bird of prey hanging in the wind
        const x = 90 + Math.sin(D.T * 0.3) * 30, y = 30 + Math.sin(D.T * 0.7) * 3; D.r(x - 5, y, 4, 1, '#1a1420'); D.r(x - 1, y - 1, 2, 2, '#1a1420'); D.r(x + 1, y, 4, 1, '#1a1420') } },

    { id: 'scrap', name: 'Scrapyard dome', blurb: 'A cage of rebar over a junkyard. Sparks fly when anything lands.', crowd: false, board: true, pad: ['#6a6a6a', '#555555', '#3e3e3e', '#141414'],
      bg(H) {
        bands(H, ['#140e0a', '#1a120c', '#22160e', '#2a1a10'], 0, 86)
        // junk piles
        for (let i = 0; i < 40; i++) { const x = Math.floor(H.rnd() * AW), y = 50 + Math.floor(H.rnd() * 30), w = 6 + Math.floor(H.rnd() * 18), h = 4 + Math.floor(H.rnd() * 10)
          H.r(x, y, w, h, ['#3a2a22', '#4a3a2e', '#2e2a2a', '#5a3a22', '#3a3a44'][i % 5]); if (i % 4 === 0) { H.r(x + 2, y + 1, 3, 3, '#141414'); H.r(x + w - 5, y + 1, 3, 3, '#141414') } }
        H.r(112, 2, 96, 30, '#05070f'); H.r(113, 3, 94, 28, '#0b1430'); H.r(158, 32, 4, 20, '#2a2222')
        floor(H, 86, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.4 + y * 0.2) * Math.cos(y * 0.6); if (d < 1) return (x + y) % 13 === 0 ? '#5a4a3a' : n > 0.6 ? '#3e352c' : '#332b24'
          return d < 1.04 ? '#c8a030' : (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? '#2a2420' : '#241f1b' })
        // the cage: arcs of bars
        H.dome('#4a4038')
        H.wheel('#2a231e', '#f2c23a', 'SCRAPYARD')
      },
      back(D) { // a crane swinging a car
        const sw = Math.sin(D.T * 0.5) * 14; D.r(20, 10, 3, 70, '#5a4a2a'); D.r(20, 10, 70, 3, '#5a4a2a'); D.r(70 + sw * 0.3, 13, 1, 22, '#888'); D.r(62 + sw * 0.3, 35, 18, 7, '#7a2a22'); D.r(64 + sw * 0.3, 41, 4, 3, '#111'); D.r(74 + sw * 0.3, 41, 4, 3, '#111')
        // oil drum fires
        ;[[296, 74], [28, 82]].forEach(([x, y]) => { D.r(x - 4, y, 8, 10, '#3a3a44'); D.lighter(); D.glow(x, y - 2, 16, 'rgba(255,140,60,.8)', 0.6 + 0.3 * Math.sin(D.T * 9 + x)); D.normal()
          if (!D.reduce && Math.random() < 0.5) D.P(x + (Math.random() - 0.5) * 6, y - 1, { vy: -30 - Math.random() * 30, vx: (Math.random() - 0.5) * 8, c: ['#ffb347', '#ff7a2a', '#fff0a0'][Math.floor(Math.random() * 3)], life: 0.5, s: 1, glow: true, drag: 0.98 }) })
        if (!D.reduce && Math.random() < 0.06 + D.hype * 0.3) { const x = 20 + Math.random() * 280, y = 10 + Math.random() * 60; for (let i = 0; i < 6; i++) D.P(x, y, { vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 80, g: 220, c: '#fff0a0', life: 0.4, s: 1, glow: true }) } } },

    { id: 'moon', name: 'Moon base', blurb: 'Low gravity, Earth overhead. Dust hangs in the air after every hit.', pad: ['#b0b4c0', '#9498a6', '#6a6e7c', '#1a1c24'],
      bg(H) {
        bands(H, ['#000004', '#02020a', '#04040e'], 0, 80); stars(H, 160, 80, ['#ffffff', '#6a6e8a'])
        // Earth
        for (let y = -14; y <= 14; y++) for (let x = -14; x <= 14; x++) { if (x * x + y * y > 196) continue; const n = Math.sin(x * 0.6 + y * 0.3) + Math.sin(x * 0.2 - y * 0.7); H.r(250 + x, 30 + y, 1, 1, x > 6 ? '#0a1a3a' : n > 0.6 ? '#37b858' : n > 0.4 ? '#eff4fa' : '#1e59cd') }
        // dome base on the horizon
        H.ell(60, 80, 26, 14, '#6a7a94'); H.ell(60, 80, 22, 11, '#8a9ab4'); H.r(30, 80, 60, 6, '#3a3e4a'); H.r(84, 70, 2, 10, '#888'); H.r(80, 66, 10, 4, '#aab')
        ridge(H, 80, 3, 6, '#4a4c56')
        floor(H, 84, (x, y) => { const d = ring(x, y), cr = [[60, 100, 14], [270, 170, 18], [40, 160, 10], [290, 100, 9]].some(([cx, cy, r]) => { const ex = (x - cx) / r, ey = (y - cy) / (r * 0.35); const e = ex * ex + ey * ey; return e < 1 && e > 0.6 })
          if (cr) return '#5a5c66'; if (d < 1) return (x * 3 + y * 7) % 19 === 0 ? '#7a7c86' : '#8a8c96'; return (x + y * 2) % 13 === 0 ? '#5a5c66' : '#6e707a' })
        H.wheel('#7a7c86', '#eff4fa', 'MOON BASE')
      },
      back(D) { // a flag that never moves, a rover that does
        D.r(180, 78, 1, 14, '#ccc'); D.r(181, 78, 9, 6, '#1e59cd'); D.r(181, 81, 9, 1, '#eff4fa')
        const x = ((D.T * 6) % 400) - 40; D.r(x, 90, 14, 4, '#d8d8e0'); D.r(x + 1, 94, 3, 3, '#333'); D.r(x + 10, 94, 3, 3, '#333'); D.r(x + 6, 86, 1, 4, '#999'); D.r(x + 4, 85, 5, 2, '#bbb')
        if (Math.sin(D.T * 2) > 0.9) D.r(x + 6, 84, 1, 1, '#e0383b') },
      front(D) { if (D.reduce) return; D.a(0.5); for (let i = 0; i < 26; i++) { const x = (i * 71 + Math.sin(D.T * 0.2 + i) * 20) % 320, y = 100 + (i * 37) % 70 + Math.sin(D.T * 0.5 + i) * 4; D.r(x, y, 1, 1, '#c9ccd8') } D.a(1) },
      lowg: true },

    { id: 'forest', name: 'Hollow wood', blurb: 'A clearing in a haunted forest. Fog, fireflies, eyes in the dark.', pad: ['#4a5a3a', '#3a4a2e', '#2a3622', '#0c120a'],
      bg(H) {
        bands(H, ['#05080c', '#070c12', '#0a1018', '#0c141c'], 0, 86); stars(H, 30, 30)
        H.ell(70, 24, 12, 12, '#e8eadc'); H.ell(74, 22, 10, 10, '#0a1018')
        for (let i = 0; i < 18; i++) { const x = i * 19 + Math.floor(H.rnd() * 8), h = 60 + Math.floor(H.rnd() * 30), w = 4 + Math.floor(H.rnd() * 5), col = i % 2 ? '#0e1612' : '#121c16'
          H.r(x, 90 - h, w, h, col); for (let b = 0; b < 4; b++) { const by = 90 - h + 8 + b * 12, dir = b % 2 ? 1 : -1; for (let k = 0; k < 10; k++) H.r(x + w / 2 + dir * k, by - Math.floor(k / 2) + (k > 6 ? 2 : 0), 1, 2, col) } }
        floor(H, 86, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.5 + y) * Math.sin(y * 0.4 - x * 0.2); if (d < 1) return n > 0.5 ? '#26321c' : '#1e2a16'
          return n > 0.3 ? '#16200f' : (x * 7 + y) % 29 === 0 ? '#6a3a5a' : '#121a0c' })
        // a ring of mushrooms and a gravestone or two
        for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28, x = 160 + Math.cos(a) * 150, y = 140 + Math.sin(a) * 44; if (y < 100) continue; H.r(x, y - 2, 1, 2, '#d8d0c0'); H.r(x - 1, y - 3, 3, 1, i % 3 ? '#a83a3a' : '#a26ad5') }
        ;[[20, 104], [300, 110], [268, 98]].forEach(([x, y]) => { H.r(x - 3, y - 9, 7, 9, '#4a4e56'); H.r(x - 2, y - 10, 5, 1, '#4a4e56'); H.r(x - 1, y - 7, 3, 1, '#2a2e36') })
        H.wheel('#16200f', '#a8f0b8', 'HOLLOW WOOD')
      },
      back(D) { // eyes that blink in the trees
        for (let i = 0; i < 7; i++) { const x = 12 + i * 46 + (i % 2) * 10, y = 40 + (i * 13) % 34, open = D.reduce || Math.sin(D.T * (0.7 + i * 0.13) + i * 4) > -0.7; if (!open) continue
          D.r(x, y, 1, 1, i % 3 ? '#f2c23a' : '#e0383b'); D.r(x + 3, y, 1, 1, i % 3 ? '#f2c23a' : '#e0383b') }
        D.lighter(); for (let i = 0; i < 16; i++) { const x = 160 + Math.cos(D.T * 0.3 + i * 1.7) * (40 + i * 7), y = 110 + Math.sin(D.T * 0.5 + i * 2.3) * 20 + (i % 4) * 8, on = 0.5 + 0.5 * Math.sin(D.T * 3 + i); D.glow(x, y, 4, 'rgba(200,255,120,.9)', on * 0.8); D.r(x, y, 1, 1, '#eaffb0') } D.normal() },
      front(D) { if (D.reduce) return; D.a(0.12); for (let i = 0; i < 8; i++) { const x = ((D.T * (4 + i)) + i * 60) % 420 - 50; D.ell(x, 140 + (i % 4) * 10, 60, 6, '#c9d6c0') } D.a(1) } },

    { id: 'reef', name: 'The reef dome', blurb: 'A glass dome on the sea floor. Light ripples, bubbles rise, kelp sways.', pad: ['#d8c8a0', '#c4b48a', '#a09068', '#2a2414'],
      bg(H) {
        bands(H, ['#03182a', '#04223a', '#062c4a', '#08385a', '#0a4468'], 0, 90)
        for (let i = 0; i < 22; i++) { const x = (i * 29 + 7) % 330, h = 10 + (i * 7) % 18; H.r(x, 86 - h, 6, h, ['#e05a6a', '#f2a03a', '#a26ad5', '#e8c060'][i % 4]); H.r(x + 1, 86 - h - 2, 2, 2, ['#e05a6a', '#f2a03a', '#a26ad5', '#e8c060'][i % 4]) }
        floor(H, 86, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.2 + y * 0.5) + Math.sin(x * 0.07); if (d < 1) return n > 1 ? '#e8d8b0' : '#dccaa0'; return n > 0.6 ? '#c8b488' : (x + y * 3) % 23 === 0 ? '#f0e8d0' : '#bca87c' })
        H.dome('#5aa8c8')
        H.wheel('#c8b488', '#08385a', 'REEF DOME')
      },
      back(D) { // light rays and fish
        D.lighter(); for (let i = 0; i < 6; i++) { const x = 30 + i * 55 + Math.sin(D.T * 0.4 + i) * 10; D.a(0.06 + 0.04 * Math.sin(D.T + i)); D.poly([[x, 0], [x + 14, 0], [x + 40, 180], [x + 20, 180]], '#9fe6ff') } D.a(1); D.normal()
        for (let i = 0; i < 5; i++) { const dir = i % 2 ? 1 : -1, k = ((D.T * (0.04 + i * 0.01)) + i * 0.3) % 1, x = dir > 0 ? -20 + k * 360 : 340 - k * 360, y = 20 + i * 11 + Math.sin(D.T * 2 + i) * 2, col = ['#f2c23a', '#e0383b', '#77c3ff', '#eff4fa', '#e88826'][i]
          D.r(x, y, 5, 3, col); D.r(x - dir * 2, y + 1 - 1, 2, 3, col); D.r(x + (dir > 0 ? 4 : 0), y, 1, 1, '#111') }
        // kelp swaying
        for (let i = 0; i < 8; i++) { const bx = 10 + i * 42 + (i % 2) * 14; for (let j = 0; j < 18; j++) D.r(bx + Math.sin(D.T * 1.2 + j * 0.3 + i) * (j * 0.25), 86 - j * 2.4, 2, 3, j % 4 ? '#2a8a4a' : '#3aa85a') } },
      front(D) { if (D.reduce) return; for (let i = 0; i < 30; i++) { const k = (D.T * (0.1 + (i % 4) * 0.03) + i * 0.17) % 1, x = (i * 53) % 320 + Math.sin(D.T * 2 + i) * 3, y = 185 - k * 195; D.a(0.7); D.r(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#cff4ff') } D.a(1) } },

    { id: 'storm', name: 'Storm cliff', blurb: 'A headland in a thunderstorm. The sky splits on every big hit.', pad: ['#5a5e66', '#4a4e56', '#363a42', '#0e1014'],
      bg(H) {
        bands(H, ['#0e1016', '#141720', '#1a1e2a', '#20263a', '#262e44'], 0, 76)
        for (let i = 0; i < 14; i++) H.ell(i * 26, 10 + (i % 3) * 8, 30, 9, i % 2 ? '#2a3040' : '#22283a')
        // sea far below
        H.r(0, 66, AW, 18, '#0a1a2a'); for (let x = 0; x < AW; x += 3) H.r(x, 66 + (x * 7) % 16, 2, 1, '#2a4a6a')
        floor(H, 80, (x, y) => { const d = ring(x, y), n = Math.sin(x * 0.17 + y * 0.6) * Math.sin(x * 0.05 - y * 0.2); if (d < 1) return n > 0.4 ? '#3a3e46' : '#30343c'
          return n > 0.2 ? '#2a4a2a' : '#22401f' })
        // lighthouse on the point
        H.r(286, 40, 10, 42, '#eff4fa'); for (let y = 46; y < 82; y += 10) H.r(286, y, 10, 4, '#e0383b'); H.r(284, 34, 14, 6, '#2a2e36'); H.r(287, 35, 8, 4, '#fff6d6')
        H.wheel('#2a2e36', '#77c3ff', 'STORM CLIFF')
      },
      back(D) { // the lighthouse beam turning
        const an = D.T * 1.2, dx = Math.cos(an); D.lighter(); D.a(0.18 * Math.abs(dx)); D.poly([[291, 37], [291 + dx * 200, 20], [291 + dx * 200, 54]], '#fff6d6'); D.a(1); D.normal()
        // lightning: random, and on every big hit
        D.bolt = D.bolt || { t: -9 }; if (!D.reduce && (Math.random() < 0.004 || (D.hype > 0.7 && D.T - D.bolt.t > 1.2))) D.bolt = { t: D.T, x: 30 + Math.random() * 240 }
        const k = D.T - D.bolt.t; if (k < 0.35 && !D.reduce) { D.a(0.35 * (1 - k / 0.35)); D.r(0, 0, 320, 180, '#dfe8ff'); D.a(1); D.zap(D.bolt.x, 0, D.bolt.x + 20, 70, '#ffffff') } },
      front(D) { if (D.reduce) return; D.a(0.55); for (let i = 0; i < 110; i++) { const k = (D.T * 2.2 + i * 0.091) % 1, x = (i * 43) % 360 - k * 40, y = k * 200 - 10; D.r(x, y, 1, 5, '#a8b8d0') } D.a(1) } },
  ]
  return THEMES
})()
