import { useId } from 'react'
import { AT_EASE, strike, type HeldPose } from '../avatar/held-pose'
import type { FindShow } from './shows'

// The Sandwalker (core/nature/rustback/sandwalk.ts): a step of the walk, down to feel the sand, then up tall with the
// dunes behind and the cloak hanging from an arm held out over them.

/** A long step of the walk, the back foot dragged round. */
const STEP: HeldPose = {
  ...AT_EASE,
  l: { hand: [0.2, -0.38, 0.2], elbow: [0.8, 0, -0.6], fingers: [0.4, -0.8, 0.4] },
  r: { hand: [0.24, -0.36, -0.12], elbow: [0.8, 0, -0.6], fingers: [0.5, -0.8, -0.1] },
  feet: { l: [0.04, 0, 0.24], r: [0.12, 0, -0.16] },
  crouch: 0.35,
  bend: 14,
  twist: -14,
  yaw: 12,
  pitch: 8,
  turn: 34,
}
/** Down low, a palm flat over the sand, listening. */
const LISTEN: HeldPose = {
  ...AT_EASE,
  l: { hand: [0.1, -0.4, 0.3], elbow: [0.8, 0.1, -0.5], fingers: [0.1, -0.3, 1] },
  r: { hand: [0.34, -0.2, -0.22], elbow: [0.6, 0.3, -0.8], fingers: [0.8, -0.4, -0.3] },
  feet: { l: [0.08, 0, 0.26], r: [0.16, 0, -0.22] },
  crouch: 1,
  bend: 30,
  twist: -10,
  yaw: 10,
  pitch: -14,
  turn: 30,
}
/** Set for whatever comes: the front hand up before the face, the other arm swept back over the cloak. */
const READY: HeldPose = {
  ...AT_EASE,
  l: { hand: [0.03, 0.07, 0.37], elbow: [0.7, -0.9, 0.1], fingers: [-0.3, 0.9, 0.3] },
  r: { hand: [0.36, -0.02, -0.26], elbow: [0.5, 0.5, -0.8], fingers: [0.8, 0.1, -0.5] },
  feet: { l: [0.12, 0, 0.3], r: [0.2, 0, -0.26] },
  crouch: 0.85,
  bend: 14,
  twist: -24,
  yaw: 20,
  pitch: 2,
  turn: 38,
}

/** The dunes with the sun just over them, each crest lit on one side. */
function Dunes() {
  const id = useId()
  return (
    <svg viewBox="0 0 900 560" preserveAspectRatio="xMidYMax slice" className="size-full">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24365f" />
          <stop offset="0.38" stopColor="#8a6a72" />
          <stop offset="0.6" stopColor="#e89a4c" />
          <stop offset="0.74" stopColor="#ffd58a" />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.12" stopColor="#ffe3a0" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#ffc56a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffb45a" stopOpacity="0" />
        </radialGradient>
        {[
          ['a', '#c98a55', '#a8683c'],
          ['b', '#d08a49', '#8f4f2a'],
          ['c', '#c57a3a', '#74391d'],
        ].map(([k, top, foot]) => (
          <linearGradient key={k} id={`${id}${k}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={foot} />
          </linearGradient>
        ))}
      </defs>
      <rect width="900" height="560" fill={`url(#${id}s)`} />
      <circle cx="430" cy="318" r="300" fill={`url(#${id}g)`} />
      <path d="M0 372 L70 372 L82 340 L168 338 L180 370 L640 372 L652 330 L668 328 L676 300 L700 299 L708 330 L742 332 L756 372 L900 370 V560 H0Z" fill="#b9775a" />
      <path d="M0 392 C120 352 210 360 300 392 C400 352 520 350 620 388 C720 356 820 362 900 384 V560 H0Z" fill={`url(#${id}a)`} />
      <path d="M300 392 C330 410 300 440 250 470 C330 440 420 410 460 372 C400 360 340 372 300 392Z" fill="#8f5632" opacity="0.55" />
      <path d="M0 440 C90 398 190 392 330 436 C470 474 600 398 730 404 C810 408 860 424 900 434 V560 H0Z" fill={`url(#${id}b)`} />
      <path d="M730 404 C700 430 720 470 640 520 C760 500 860 470 900 434 C860 424 810 408 730 404Z" fill="#7d4324" opacity="0.6" />
      <path d="M0 506 C160 462 320 470 470 504 C620 536 760 486 900 492 V560 H0Z" fill={`url(#${id}c)`} />
    </svg>
  )
}

export const SANDWALKER: FindShow = {
  title: 'The Sandwalker',
  items: { helmet: 'helmet.desert', jersey: 'jersey.desert', pants: 'pants.desert', eyewear: 'eyewear.desert', back: 'back.desert' },
  stage: {
    pose: strike([
      { pose: STEP, over: 0.7, hold: 0.25 },
      { pose: LISTEN, over: 0.8, hold: 1.1 },
      { pose: READY, over: 0.6 },
    ]),
    light: { sky: '#cfd6f2', ground: '#b4703a', key: '#ffe0ae', rim: '#ffb04a', fill: 1.7 },
  },
  Backdrop: Dunes,
}
