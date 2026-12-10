import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { COACH_AVATARS, coachAvatar, type CoachAvatar } from '@core/avatar/coaches'
import type { RiderRig } from '../journeys/rider/rider-rig'
import { bareHeadFor, dressCoach } from './coach-3d'

interface Fake {
  rig: RiderRig
  root: THREE.Group
  bones: Record<string, THREE.Bone>
}

/** A stand-in for the road's rig: just the bones the coach's things go on, standing as modelled (no model to load). */
function fakeRig(): Fake {
  const root = new THREE.Group()
  const bones: Record<string, THREE.Bone> = {}
  let parent: THREE.Object3D = root
  for (const [name, y] of [
    ['spine_01', 1.0],
    ['spine_02', 0.13],
    ['spine_03', 0.11],
    ['neck_01', 0.13],
    ['Head', 0.2],
  ] as const) {
    const b = new THREE.Bone()
    b.name = name
    b.position.y = y
    parent.add(b)
    bones[name] = b
    parent = b
  }
  const model = new THREE.Group()
  root.add(model)
  root.updateMatrixWorld(true)
  const rig = {
    root,
    sex: 'male',
    headCentre: new THREE.Vector3(0, 1.7, 0.01),
    headTop: 1.8,
    model,
    bone: (n: string) => bones[n]!,
    posed: (fn: () => void) => fn(),
    toRest: () => root.updateMatrixWorld(true),
  }
  return { rig: rig as unknown as RiderRig, root, bones }
}
const dressed = (c: CoachAvatar) => {
  const fake = fakeRig()
  dressCoach(fake.rig, c.face, c.look)
  return fake
}
/** Meshes put on a bone. */
const on = (rig: Fake, bone: string) => {
  let n = 0
  for (const c of rig.bones[bone]!.children) if (!(c instanceof THREE.Bone)) c.traverse((o) => (n += o instanceof THREE.Mesh ? 1 : 0))
  return n
}

describe('a coach in 3D', () => {
  it('paints the head with the coach’s hair, a bald fringe, or none', () => {
    expect(bareHeadFor(coachAvatar('data-nerd')!.face)).toBe('hair')
    expect(bareHeadFor(coachAvatar('disappointed-dad')!.face)).toBe('bald')
    expect(bareHeadFor(coachAvatar('shrek')!.face)).toBe('none')
  })

  it('dresses every coach in their things, on the bones they move with', () => {
    for (const [id, c] of Object.entries(COACH_AVATARS) as [string, CoachAvatar][]) {
      const rig = dressed(c)
      const worn = on(rig, 'Head') + on(rig, 'spine_03') + on(rig, 'spine_01')
      // Zen and the Professional have nothing but their faces, which avatar-3d.ts draws
      if (id === 'professional' || id === 'zen') expect(worn, id).toBe(0)
      else expect(worn, id).toBeGreaterThan(0)
    }
  })

  it('puts a hat on the hatted ones, up over the top of the head', () => {
    const highest = (id: string) => {
      const rig = dressed(coachAvatar(id)!)
      return new THREE.Box3().setFromObject(rig.bones.Head!.children.find((c) => !(c instanceof THREE.Bone))!).max.y
    }
    for (const id of ['drill-sergeant', 'the-overlord', 'nature-narrator', 'gen-z-intern', 'the-thing']) expect(highest(id), id).toBeGreaterThan(1.8)
  })

  it('ties a bowtie, a tie or a collar on the chest', () => {
    for (const id of ['roast-comic', 'slender-man', 'linkedin-guy']) expect(on(dressed(coachAvatar(id)!), 'spine_03'), id).toBeGreaterThan(0)
    expect(on(dressed(coachAvatar('data-nerd')!), 'spine_03')).toBe(0)
  })

  it('gives the wide ones a belly, and leaves the chest and the head their own size', () => {
    const rig = dressed(coachAvatar('fat-guy')!)
    expect(on(rig, 'spine_01')).toBe(1)
    const s = new THREE.Vector3()
    rig.bones.spine_02!.getWorldScale(s)
    expect(s.x).toBeGreaterThan(1.2)
    rig.root.updateMatrixWorld(true)
    rig.bones.spine_03!.getWorldScale(s)
    expect(s.x).toBeCloseTo(1, 6)
    expect(s.z).toBeCloseTo(1, 6)
    expect(on(dressed(coachAvatar('data-nerd')!), 'spine_01')).toBe(0)
  })
})
