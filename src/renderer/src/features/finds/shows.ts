import type { ComponentType } from 'react'
import type { FindId } from '@core/ride/finds'
import type { Outfit } from '@core/wardrobe'
import type { HeldStage } from '../avatar/avatar-3d'
import { LAVAWALK } from './lavawalk'
import { SANDWALKER } from './sandwalker'

/** How a find is announced (FindAnnouncement.tsx): what the rider poses in, and how. */
export interface FindShow {
  /** The outfit's name, under "You've unlocked": "The Lavawalker". */
  title: string
  /** What they pose in, by slot; every other slot is empty or the free one. */
  items: Partial<Outfit>
  /** The pose, its light and its frame (features/avatar/held-pose.ts). */
  stage: HeldStage
  /** What's drawn behind them, filling the picture; the panel's own colour without one. */
  Backdrop?: ComponentType<{ still: boolean }>
}

/** Each find's announcement, one line each, kept in a file of its own beside this one. */
export const FIND_SHOWS: Partial<Record<FindId, FindShow>> = {
  sandwalk: SANDWALKER,
  lavawalk: LAVAWALK,
}
