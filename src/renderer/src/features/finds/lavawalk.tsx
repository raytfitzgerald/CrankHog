import { LAVAWALKER_KIT } from '@core/wardrobe'
import { strike, type HeldPose } from '../avatar/held-pose'
import type { FindShow } from './shows'

/** Down on one knee with a fist to the ground, as if they'd just landed. */
const LANDED: HeldPose = {
  l: { hand: [0.34, -0.12, -0.24], elbow: [0.6, 0.6, -1], fingers: [0.8, -0.2, -0.6] },
  r: { hand: [0.02, -0.47, 0.12], elbow: [1, 0, -0.4], fingers: [0, -1, 0.2] },
  feet: { l: [0.14, 0, 0.3], r: [0.1, 0.04, -0.4] },
  sway: 0,
  crouch: 3.9,
  bend: 26,
  twist: 12,
  yaw: 0,
  pitch: 8,
  tilt: 0,
  turn: -14,
  lift: 0,
  eyes: 'closed',
  mouth: 'flat',
}
/** The chin comes up first. */
const LOOK_UP: HeldPose = { ...LANDED, pitch: -34, eyes: 'open' }
/** On their feet, set wide, chest out and arms spread low with the palms turned up, as if the lava were theirs. */
const RISEN: HeldPose = {
  l: { hand: [0.36, -0.2, 0.14], elbow: [0.3, -1, -0.5], fingers: [0.8, 0.35, 0.5] },
  r: { hand: [0.36, -0.2, 0.14], elbow: [0.3, -1, -0.5], fingers: [0.8, 0.35, 0.5] },
  feet: { l: [0.2, 0, 0.12], r: [0.18, 0, -0.1] },
  sway: 0.25,
  crouch: 0.3,
  bend: -12,
  twist: -6,
  yaw: 10,
  pitch: -10,
  tilt: 3,
  turn: -16,
  lift: 0,
  eyes: 'open',
  mouth: 'grin',
}

/** Embers: where across, how big, how long each takes to rise and how far into it, all made up once. */
const EMBERS = Array.from({ length: 26 }, (_, i) => {
  const n = (k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1
  const u = (k: number) => Math.abs(n(k))
  return { x: u(1) * 100, size: 2 + u(2) * 4, s: 4 + u(3) * 5, at: u(4) * 9, y: 10 + u(5) * 70 }
})

/** Inside the crater at night: its walls, the lava they stand over, and embers coming up. */
function Crater({ still }: { still: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0d0b10] via-[#2a1210] to-[#7a2408]">
      <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id="find-lava-glow" cx="0.36" cy="0.8" r="0.7">
            <stop offset="0" stopColor="#ff9a2e" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#e2500f" stopOpacity="0.55" />
            <stop offset="1" stopColor="#5a1405" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="find-lava" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc24a" />
            <stop offset="0.3" stopColor="#f4700f" />
            <stop offset="1" stopColor="#a82a06" />
          </linearGradient>
        </defs>
        <rect width="160" height="100" fill="url(#find-lava-glow)" />
        <path d="M0 78V30l9-7 7 5 8-12 9 9 6-4 5 13 9 4 6 13 9 8 12 6 14-1 12-8 9-14 8-5 6-15 8 3 7-12 7 6 9-8v67z" fill="#1c1012" />
        <path d="M0 78V46l12 3 9 9 13 2 12 9 20 4 25 1 18-5 14-9 12-3 11-10 14-4v35z" fill="#2b1512" />
        <rect y="76" width="160" height="24" fill="url(#find-lava)" />
        <g fill="#241110">
          <path d="M0 79l16-1 8 2-6 3-18 1zM34 80l14-2 11 1 4 2-9 3-14-1zM78 79l18-1 9 2-7 3-16 0zM118 80l16-2 12 2-5 3-17 1zM152 79l8-1v5l-6-1z" />
          <path d="M0 86l12-1 4 3-8 3H0zM96 88l20-3 18 3-6 5-22 2zM142 90l18-3v10l-14-2z" />
          <path d="M14 95l14-6 34-1 14 6-8 6H20z" />
        </g>
      </svg>
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-[#ffb648]"
          style={{
            left: `${e.x}%`,
            bottom: still ? `${e.y}%` : 0,
            width: e.size,
            height: e.size,
            boxShadow: '0 0 6px 1px #ff7a1a',
            ...(still ? { opacity: 0.7 } : { animation: `find-ember ${e.s}s linear -${e.at}s infinite` }),
          }}
        />
      ))}
    </div>
  )
}

/** Crossing the lava on Cindermaw Island (core/nature/lava-walk.ts). */
export const LAVAWALK: FindShow = {
  title: 'The Lavawalker',
  items: LAVAWALKER_KIT,
  stage: {
    pose: strike([
      { pose: LANDED, over: 0, hold: 0.7 },
      { pose: LOOK_UP, over: 0.45, hold: 0.5 },
      { pose: RISEN, over: 0.9 },
    ]),
    light: { sky: '#6b5a66', ground: '#ff6a1c', key: '#ffd9b0', rim: '#ff8a34', fill: 2.4 },
  },
  Backdrop: Crater,
}
