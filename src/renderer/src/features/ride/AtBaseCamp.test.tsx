import { expect, it } from 'vitest'
import data from '../../journeys/data/everest.json'
import { BASE_CAMP_ELE } from './AtBaseCamp'

it('has Base Camp as high as the course does', () => {
  expect(data.ele.m[0]).toBeCloseTo(BASE_CAMP_ELE, 0)
})
