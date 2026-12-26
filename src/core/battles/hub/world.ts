// The world the rider walks between bouts (December 2026, Ray: "make the town much much much bigger with much more
// stuff", "very much like pokemon"): six towns and the five roads between them, every gym in a town of its own, long
// grass where pets that followed the rider home from a ride hide, trainers out on the roads, and houses to walk into.
// Every name, map and line is CrankHog's own. Map ids are save keys: never rename one (`hub.town`, `hub.pen`,
// `hub.hall` and `hub.gym.*` are from the first town).
//
//                    The Summit
//                        |  Switchback Pass
//   Crag End ---------- (Pinewood Climb) ---------- Pen Town ---- (Gravel Run) ---- Saltmarsh Quay
//                                                      |                               |  Flats Road
//                                         Spoke Lane   |                            Saltpan
//                                                   Millbrook   (north of Pen Town)

import { MAP_HABITATS } from '../habitats'
import { paintHiding } from './hiding'
import { GYMS } from '../gyms'
import { trainerById } from '../trainers'
import { LANDMARKS } from './landmarks'
import { BELL, GEESE, LAMP, LAMPS, RING, STOVE, WHEEL, YACHT } from './quests'
import { PROPS, PROP_SIZE } from './props'
import { WALL_BITS } from './inside'
import { PADDOCK_ID, PADDOCK_IN, PADDOCK_W, PADDOCK_H } from './paddock'
import { cave, enter, INSIDE, enterCave, field, house, joinNS, joinWE, outdoors, room as bareRoom, type Draft, type HubAction, type HubPlace } from './kit'
import type { Dir } from '../../world/types'

const gymTail = (gymId: string) => gymId.replace(/^gym\./, '')
export const gymMapId = (gymId: string): string => `hub.gym.${gymTail(gymId)}`

/** Every room, gathered as it's made. */
const ROOMS: Draft[] = []
function room(id: string, name: string, w: number, h: number, doorX: number): Draft {
  const d = bareRoom(id, name, w, h, doorX)
  ROOMS.push(d)
  return d
}

/* ---------- people ---------- */

function trainer(d: Draft, id: string, x: number, y: number, dir: Dir, wander = 0): void {
  const t = trainerById(id)
  if (!t) return
  d.person({ id, who: id, name: t.name, x, y, dir, ...(wander ? { wander } : {}), says: t.says, action: { k: 'trainer', trainerId: id } })
}
/** A road guard by the way out to `to`: the doors there stay shut until they're beaten. Call after the join. */
function guard(d: Draft, id: string, x: number, y: number, dir: Dir, to: Draft): void {
  trainer(d, id, x, y, dir)
  d.gate(to.id, id)
}
let folkN = 0
/** Someone to talk to. Their look is one of the town's twelve, picked in turn. */
function folk(d: Draft, name: string, x: number, y: number, dir: Dir, says: string, wander = 0, action?: HubAction): void {
  const n = folkN++
  d.person({ id: `folk.${d.id}.${n}`, who: `folk.${n % 12}`, name, x, y, dir, ...(wander ? { wander } : {}), says, ...(action ? { action } : {}) })
}

/** A gym's door onto the road and its sign; the leader inside. */
function gym(out: Draft, gymId: string, door: [number, number], sign: [number, number]): Draft {
  const i = GYMS.findIndex((g) => g.id === gymId)
  const g = GYMS[i]!
  const d = room(gymMapId(gymId), g.place, 15, 11, 7)
  d.p.rect(4, 3, 7, 5, 'r').set(1, 1, 'k').set(13, 1, 'k').set(1, 8, 'k').set(13, 8, 'k')
  d.person({
    id: `leader.${gymTail(gymId)}`,
    who: `leader.${gymTail(gymId)}`,
    name: g.leader,
    x: 7,
    y: 2,
    dir: 'down',
    says: g.says,
    action: { k: 'gym', gymId },
  })
  d.thing(1, 1, `Gym ${i + 1}. Beat ${g.leader} for the ${g.place.replace(/^The /, '').toLowerCase()} badge.`)
  enter(out, door[0], door[1], d)
  out.callIt(door, 'gym', gymId)
  out.p.set(sign[0], sign[1], 's')
  out.thing(
    sign[0],
    sign[1],
    `Gym ${i + 1}: ${g.leader}, ${g.place.replace(/^T/, 't')}. Level ${g.level}. ${i === 0 ? 'Everyone starts here.' : `Open once you’ve beaten gym ${i}.`}`,
  )
  return d
}

/**
 * A gym you work through (Ray, 25 December 2026: "to get to the gym you have to go through some certain battles as
 * well in order to make it to the head guy"): `build` draws the rooms between the door outside and the leader's room,
 * each with its trainers (trainers.ts GYM_TRAINERS), joins them up and shuts each way on behind a trainer. The leader's
 * room keeps its id, so a rider who stood in it still does.
 */
function gymRooms(
  out: Draft,
  gymId: string,
  door: [number, number],
  sign: [number, number],
  build: (out: Draft, leader: Draft, door: [number, number]) => void,
): Draft {
  const leader = gym(out, gymId, door, sign)
  out.doors.splice(
    out.doors.findIndex((d) => d.to.map === leader.id),
    1,
  )
  leader.doors.splice(
    leader.doors.findIndex((d) => d.to.map === out.id),
    1,
  )
  build(out, leader, door)
  return leader
}

/** A door in the top wall of `lower` at `x`, up into `upper` at its door in the bottom wall. */
function upTo(lower: Draft, x: number, upper: Draft): void {
  lower.p.set(x, 0, 'D')
  const dx = upper.p.rows()[upper.h - 1]!.indexOf('D')
  lower.door(x, 0, upper.id, dx, upper.h - 2, 'up')
  upper.door(dx, upper.h - 1, lower.id, x, 1, 'down')
}

/** Paints a whole outdoor map from its rows, one letter a tile (kit.ts OUTSIDE). */
function paintRows(d: Draft, rows: readonly string[]): void {
  rows.forEach((r, y) => [...r].forEach((ch, x) => d.p.set(x, y, ch)))
}

/** A home: a bed, a dresser, a table and the stove, and whoever lives there. */
function home(out: Draft, door: [number, number], id: string, name: string, who: string, says: string, extra?: (d: Draft) => void): Draft {
  const d = room(id, name, 11, 8, 5)
  d.p.set(1, 1, 'B').set(1, 2, 'B').set(3, 1, 'd').set(8, 1, 'v').set(9, 1, 's').rect(6, 3, 2, 2, 'T').set(5, 3, 'c')
  folk(d, who, 3, 4, 'down', says, 1)
  extra?.(d)
  enter(out, door[0], door[1], d)
  return d
}

/** A café or an inn: a counter, tables, and people in for a coffee. */
function cafe(out: Draft, door: [number, number], id: string, name: string, host: [string, string], guests: readonly [string, string][]): Draft {
  const d = room(id, name, 15, 9, 7)
  d.p.rect(4, 2, 7, 1, 'T').set(1, 1, 's').set(13, 1, 's').set(2, 1, 'v')
  d.p.rect(2, 5, 2, 1, 'T').set(1, 5, 'c').rect(11, 5, 2, 1, 'T').set(13, 5, 'c').set(6, 5, 'T').set(8, 5, 'T')
  folk(d, host[0], 7, 1, 'down', host[1])
  const spots: [number, number, Dir][] = [
    [4, 5, 'left'],
    [10, 5, 'right'],
    [7, 6, 'up'],
    [3, 3, 'down'],
  ]
  guests.forEach(([who, says], i) => {
    const s = spots[i]
    if (s) folk(d, who, s[0], s[1], s[2], says)
  })
  enter(out, door[0], door[1], d)
  out.callIt(door, 'cafe')
  return d
}

const mapSign = (d: Draft, x: number, y: number, says: string): void => {
  d.p.set(x, y, 's')
  d.thing(x, y, says, { k: 'map' })
}

/* ---------- Pen Town ---------- */

// A farm village (Ray, 25 December 2026: towns shouldn't share a layout, and some stay small): the square and its
// fountain where every rider starts, Nell's barn, and down past the gardens the farm, its crop field, the farmhouse and
// the goose green round the pond.
const town = outdoors('hub.town', 'Pen Town', 48, 40)
{
  const p = town.p
  // three roads across, three down, and the square in the middle with its fountain
  p.rect(2, 7, 44, 1, 'p').rect(1, 16, 46, 2, 'p').rect(2, 27, 44, 1, 'p')
  p.rect(2, 7, 1, 21, 'p').rect(45, 7, 1, 21, 'p').rect(23, 1, 2, 38, 'p')
  p.rect(16, 11, 16, 11, 'c').rect(22, 13, 4, 2, 'w')
  p.set(16, 11, 'L').set(31, 11, 'L').set(16, 21, 'L').set(31, 21, 'L')
  p.rect(17, 12, 3, 1, 'F').rect(28, 12, 3, 1, 'F').rect(17, 20, 3, 1, 'F').rect(28, 20, 3, 1, 'F')
  // the south of town: long grass by the gardens, then the farm: the crop field behind its fence, the farm track to the
  // farmhouse, and the goose green, fenced round the pond, with its gate off the road
  p.rect(4, 29, 12, 3, ':').rect(30, 28, 14, 1, 'F').rect(18, 29, 4, 3, 'O')
  p.rect(3, 32, 12, 1, 'f').rect(8, 32, 2, 1, 'g').rect(3, 33, 12, 5, 'V').rect(16, 37, 7, 1, 'p')
  p.rect(27, 29, 17, 1, 'f').rect(27, 37, 17, 1, 'f').rect(27, 29, 1, 9, 'f').rect(43, 29, 1, 9, 'f')
  p.rect(33, 31, 7, 3, 'w').rect(34, 28, 1, 1, 'p').set(29, 35, 'O').set(41, 31, 'O').set(25, 31, 'O').set(45, 34, 'O')
  p.rect(3, 18, 9, 1, 'h').rect(36, 13, 8, 1, 'h').rect(19, 24, 3, 1, 'h').rect(26, 24, 3, 1, 'h')
  p.set(20, 9, 'O').set(27, 9, 'O').set(13, 13, 'O').set(42, 9, 'O').set(29, 24, 'O')
}
gymRooms(town, 'gym.yard', house(town, 4, 2, 6, 2, true), [9, 6], (out, leader, door) => {
  // the hay barn: bales stacked in two rows, a gap at alternate ends, and one of Nell's farmhands minding them
  const hay = room('hub.gym.yard.hay', 'Nell’s gym: the hay barn', 13, 9, 6)
  hay.p.rect(1, 5, 8, 1, 'h').rect(4, 3, 8, 1, 'h').set(1, 7, 'k').set(11, 7, 'k')
  trainer(hay, 'tr.guard.gym.yard.1', 7, 1, 'left')
  enter(out, door[0], door[1], hay)
  upTo(hay, 10, leader)
  hay.gate(leader.id, 'tr.guard.gym.yard.1')
  hay.thing(1, 7, 'Feed sacks, and a note on them in Nell’s hand: FIRST GYM. ONE OF MINE, THEN ME. WIPE YOUR WHEELS.')
})
town.p.set(6, 6, 'p')
const penHome = room('hub.pen', 'Your pen', 13, 9, 6)
penHome.p.rect(1, 1, 3, 1, 'h').rect(9, 1, 3, 1, 'h').set(1, 4, 'k').set(11, 4, 'k')
penHome.person({
  id: 'keeper',
  who: 'keeper',
  name: 'Fen',
  x: 6,
  y: 2,
  dir: 'down',
  says: 'Your Hoggeymon are fed and in. Want to see them?',
  action: { k: 'pen' },
})
penHome.thing(1, 1, 'Your Hoggeymon’s beds. Straw, mostly.', { k: 'pen' }).thing(9, 1, 'The other beds. Room for plenty more.', { k: 'pen' })
folk(penHome, 'Stable lad', 10, 5, 'left', 'Hoggeymon that lose a fight sleep it off until you’ve ridden twenty minutes. Nothing else wakes them. I’ve tried.')
{
  const door = house(town, 5, 9, 7, 3)
  enter(town, door[0], door[1], penHome)
  town.callIt(door, 'pen')
  town.p.rect(8, 13, 1, 3, 'p').set(11, 13, 's')
  town.thing(11, 13, 'THE PEN. Your Hoggeymon and the keeper Fen. Coach Ada’s training track is next door.', { k: 'pen' })
}
{
  const door = house(town, 12, 2, 6, 3)
  town.p.set(15, 6, 'p')
  home(town, door, 'hub.house.mo', 'Mo’s house', 'Mo', 'I named my pigeon after my first bike. It also had no brakes.')
}
{
  const door = house(town, 27, 2, 7, 3)
  town.p.set(30, 6, 'p')
  cafe(
    town,
    door,
    'hub.cafe',
    'The Hub Café',
    ['Sal', 'Flat white? Oat? We do a lot of oat. Cyclists.'],
    [
      ['Rider in lycra', 'Coffee stop is the most important part of the ride. Science.'],
      ['Rider with a cake', 'This is my second slice. The ride was ninety minutes. It evens out.'],
      ['Quiet rider', 'I heard the eighth gym is right up at the summit. Someone called the Warden.'],
    ],
  )
}
const post = room('hub.post', 'Post office', 13, 9, 6)
{
  const door = house(town, 36, 2, 7, 3)
  town.p.set(39, 6, 'p').set(41, 6, 'M')
  town.thing(41, 6, 'A post box. Challenges to your friends go in here, and their answers come back.', { k: 'post' })
  town.callIt(door, 'post')
  post.p.rect(1, 1, 11, 1, 'p').rect(3, 3, 7, 1, 'T').set(1, 5, 'k').set(11, 5, 'k')
  post.person({
    id: 'postmaster',
    who: 'postmaster',
    name: 'Dot',
    x: 6,
    y: 2,
    dir: 'down',
    says: 'Post office. Bouts with your friends go back and forth through here, a turn at a time.',
    action: { k: 'post' },
  })
  for (const x of [3, 4, 5, 7, 8, 9]) post.thing(x, 3, 'The counter.', { k: 'post' })
  post.thing(1, 1, 'Pigeonholes, one for every rider in town. Yours is the one with the bike sticker.', { k: 'post' })
  folk(post, 'Rider in a hurry', 10, 6, 'left', 'I sent a challenge on the one-minute clock and then went to the toilet. Lost on time. Learn from me.')
  enter(town, door[0], door[1], post)
}
{
  const door = house(town, 35, 9, 6, 2)
  town.p.rect(37, 13, 1, 3, 'p')
  home(
    town,
    door,
    'hub.house.lark',
    'Lark’s house',
    'Lark',
    'Long grass is where Hoggeymon hide. Every bit of country has its own, and the further out you get past the guards, the tougher they are.',
  )
}
{
  const door = house(town, 5, 20, 6, 2)
  town.p.rect(7, 24, 1, 3, 'p')
  home(town, door, 'hub.house.s1', 'A cottage', 'Granny Wilt', 'In my day we didn’t bank moves. We just rode up the hill and the Hoggeymon were glad of it.')
}
{
  const door = house(town, 12, 20, 6, 3)
  town.p.rect(15, 24, 1, 3, 'p')
  home(town, door, 'hub.house.s2', 'The Pikes’ house', 'Ned Pike', 'My sister got the Crab as her starter. It’s been sideways ever since.')
}
const hall = room('hub.hall', 'The live hall', 17, 11, 8)
{
  town.callIt(house(town, 33, 20, 9, 3, true, 2), 'hall')
  town.p.rect(36, 24, 2, 3, 'p').set(39, 24, 's')
  town.thing(39, 24, 'THE LIVE HALL. Friends who are here now, and bouts there and then.', { k: 'desk' })
  hall.p.set(9, 10, 'D').rect(5, 2, 7, 1, 'T').rect(1, 6, 3, 1, 'b').rect(13, 6, 3, 1, 'b')
  hall.person({
    id: 'clerk',
    who: 'clerk',
    name: 'Ivy',
    x: 8,
    y: 1,
    dir: 'down',
    says: 'Welcome to the live hall. Challenges from your friends wait here.',
    action: { k: 'desk' },
  })
  for (const x of [5, 6, 7, 9, 10, 11]) hall.thing(x, 2, 'The front desk.', { k: 'desk' })
  town.door(36, 23, 'hub.hall', 8, 9, 'up').door(37, 23, 'hub.hall', 9, 9, 'up')
  hall.door(8, 10, 'hub.town', 36, 24, 'down').door(9, 10, 'hub.town', 37, 24, 'down')
}
town.p.set(18, 11, 's')
town.thing(18, 11, 'The noticeboard: who’s top among your friends.', { k: 'board' })
mapSign(town, 29, 11, 'A map of the whole country, from the Summit down to Saltpan.')
town.p.set(16, 28, 's')
town.thing(16, 28, 'Hoggeymon hide in long grass like this. Walk through it to find them. The ones out past the road guards are tougher.')
trainer(town, 'tr.kit', 11, 17, 'left', 2)
trainer(town, 'tr.moss', 19, 19, 'up', 2)
trainer(town, 'tr.vee', 28, 15, 'left', 2)
trainer(town, 'tr.gus', 10, 26, 'down', 2)
trainer(town, 'tr.ash', 40, 8, 'down', 3)
folk(town, 'Old Bertie', 21, 16, 'right', 'That fountain’s been running since before bikes had gears.')
folk(town, 'Small girl', 35, 26, 'up', 'My big sister says the long grass is full of pets. You just have to walk about in it until one jumps out.', 2)
folk(town, 'Lookout', 25, 3, 'down', 'North is Spoke Lane, all the way to Millbrook. Two gyms up there.')
folk(town, 'Lookout', 4, 15, 'right', 'West is Pinewood Climb. Uphill to Crag End and the quarry.')
folk(town, 'Lookout', 43, 15, 'left', 'East is Gravel Run, then the sea at Saltmarsh Quay.')
folk(town, 'Gardener', 13, 28, 'up', 'Mind my grass. Actually, don’t. Walk right through it, things live in there.', 1)

/* ---------- Spoke Lane, north to Millbrook ---------- */

const lane = outdoors('hub.route1', 'Spoke Lane', 26, 44)
// A country lane (round 2): north out of Pen Town between hedgerows, over the brook by the little bridge, past the
// lengthsman's cottage and its garden and the old orchard, to Millbrook. The meadow, the copse, the ruined barn and the
// muddy brook banks are where things hide.
paintRows(lane, [
  'ttttttttttttpptttttttttttt',
  'tggggggggggsppgggggggggggt',
  'tgggggggggggppgggggggggggt',
  'tgO::O::O:ggppgggggggggggt',
  'tg::::::::ggppgggggggggggt',
  'tg::::::::ggpppppppggggggt',
  'tgO::O::O:ggppppppppppgggt',
  'tg::::::::gggggggppggggggt',
  'tg::::::::ggggghgppfVVVVgt',
  'tgO::O::O:ggggghgppfVVVVgt',
  'tg::::::::ggggghgppffgffgt',
  'tgggggggggggggghgppggggggt',
  'tggggggggggggggggppghggggt',
  'tggg::::::::::ghgppghggggt',
  'tggg::::::::::ghgppghggggt',
  'tggg::::::::::ghgppghggggt',
  'tggg:mmmm:::::ghgppghggggt',
  'twwwwggggggmmmgggppgmmmmgt',
  'twwwwwwwwwwwwwwww==wwwwwwt',
  'twwwwwwwwwwwwwwww==wwwwwwt',
  'tgmmmmmggwwwgggggppggwwwwt',
  'tgmmmmmggggggggggppggggggt',
  'tggggggggggggggggppggtttgt',
  'tgggggggghhhhhhhgppggtttgt',
  'tggkggpppppppppppppggtttgt',
  'tgggggpppppppppppppggtttgt',
  'tgggggppghhhhghhhhgggggggt',
  'tGGGGgppgg:::::::::::::ggt',
  'tGggggppgg:::::::::::::ggt',
  'tGggGgppgg:::::::::::::ggt',
  'tGggggppgg:::::::::::::ggt',
  'tGGGggppgg:::::::::::::ggt',
  'tgggggppgg:::::::::::::ggt',
  'tgggggppggggggYggggggggggt',
  'tgggggppppppppgg::::gggggt',
  'tgggggppppppppgg::::gggggt',
  'tgggggggggggppgggggggggggt',
  'tg::::::::ggppgggtttttttgt',
  'tg::::::::ggppgggtttttttgt',
  'tg::::::::ggppggggggegttgt',
  'tg::::::::ggppgggttgggttgt',
  'tg::::::::ggppgggtttttttgt',
  'tgggggggggggppsggtttttttgt',
  'ttttttttttttpptttttttttttt',
])
lane.thing(14, 42, 'SPOKE LANE. North to Millbrook.', { k: 'map' })
lane.thing(11, 1, 'SPOKE LANE. South to Pen Town.', { k: 'map' })
lane.thing(14, 33, 'An old milestone, the letters nearly worn away: MILLBROOK 2. PEN TOWN 1. Somebody has scratched FLAT underneath.')
lane.thing(4, 29, 'What’s left of the old tithe barn. The roof went years ago. Swallows still use it, and so does everything else.')
lane.thing(20, 39, 'A woodcutter’s stack in the middle of the copse, neatly split and never collected.')
trainer(lane, 'tr.pip', 14, 36, 'left')
trainer(lane, 'tr.dell', 11, 22, 'down')
trainer(lane, 'tr.juno', 16, 9, 'right')
folk(lane, 'Birdwatcher', 20, 21, 'up', 'That brook has a heron. It has watched me fall off the bridge three times.')
joinNS(lane, 12, town, 23)

/* ---------- Millbrook ---------- */

// A river town over both banks (Ray, 25 December 2026: "some of the cities and towns should be much bigger"): the old
// village on the west bank, its high street and market by the road from Spoke Lane, Mags's gym looking over the green,
// cottages and allotments down to the south meadow; three bridges over the river; and the mill quarter on the east bank,
// Otto's mill and its stopped wheel, the millpond, the orchard and the granary, with the water meadows below.
const mill = outdoors('hub.millbrook', 'Millbrook', 64, 44)
{
  const p = mill.p
  // the river, its towpath along the west bank, and the bridges over it
  p.rect(36, 1, 3, 42, 'w').rect(35, 1, 1, 42, 'p')
  p.rect(36, 12, 3, 2, '=').rect(36, 27, 3, 2, '=').rect(36, 38, 3, 1, '=')
  // the road from Spoke Lane to Bramble Way, the high street, Green Lane and the south row
  p.rect(22, 0, 2, 44, 'p')
  p.rect(2, 12, 34, 2, 'c').rect(39, 12, 23, 2, 'p').rect(2, 27, 34, 2, 'p').rect(39, 27, 23, 2, 'p').rect(2, 38, 34, 1, 'p')
  p.rect(2, 12, 1, 27, 'p').rect(50, 14, 1, 13, 'p').rect(50, 29, 1, 10, 'p').rect(39, 38, 12, 1, 'p')
  p.set(8, 11, 'L').set(18, 11, 'L').set(27, 14, 'L').set(33, 14, 'L').set(41, 14, 'L').set(48, 11, 'L')
  // the north meadow and the lane up to the wheelwright's
  p.rect(3, 2, 10, 5, ':').rect(24, 6, 5, 1, 'p').set(15, 3, 'O').set(18, 5, 'O').set(2, 7, 'O').set(33, 3, 'O').set(34, 8, 'O')
  // the village green under Mags's gym: a walk along its top, flowers round its edge, and the old oaks at its corners
  p.rect(2, 19, 20, 1, 'p').rect(3, 20, 17, 7, 'F').rect(4, 21, 15, 5, 'g')
  p.set(3, 20, 'O').set(19, 20, 'O').set(3, 26, 'O').set(19, 26, 'O').set(16, 14, 'O').set(4, 15, 'O')
  // the market square, cobbled, between the high street and Green Lane
  p.rect(24, 19, 11, 8, 'c').set(24, 19, 'L').set(34, 19, 'L')
  // the allotments behind the cottages, and the south meadow down to Spoke Lane
  p.rect(4, 30, 8, 3, 'V').rect(14, 30, 6, 3, 'V').rect(26, 30, 7, 3, ':').rect(3, 40, 17, 2, ':').rect(26, 40, 8, 2, ':')
  p.set(13, 31, 'f').set(20, 31, 'f').set(34, 41, 'O').set(25, 40, 'O')
  // the mill yard, cobbled, and the path up to the mill's door
  p.rect(40, 6, 11, 6, 'c')
  // the millpond, shallow at its edge, and the ferryman's landing on the river
  p.rect(52, 2, 10, 5, 'w').rect(52, 7, 10, 1, 'q').set(51, 3, 'q').set(51, 4, 'q')
  // the orchard: rows of trees with the grass long between them
  p.rect(40, 15, 9, 10, ':')
  for (const ty of [15, 18, 21, 24]) for (const tx of [41, 44, 47]) p.set(tx, ty, 'O')
  // the water meadows, reeds and mud by the river, and the far bank's trees
  p.rect(40, 30, 9, 7, 'm').rect(52, 30, 10, 7, ':').rect(40, 39, 22, 3, ':').set(61, 33, 'O').set(55, 40, 'O').set(46, 40, 'O')
  p.rect(39, 15, 1, 11, 'q').rect(39, 30, 1, 7, 'q')
}
gymRooms(mill, 'gym.green', house(mill, 8, 15, 7, 3), [15, 18], (out, leader, door) => {
  // the goose run: pens of wire in rows, coops at the ends, so the way through goes back and forth past the geese
  const run = room('hub.gym.green.run', 'Mags’s gym: the goose run', 15, 11, 7)
  run.p.rect(1, 7, 10, 1, 'k').rect(4, 4, 10, 1, 'k').set(1, 9, 'd').set(13, 9, 'd').set(1, 1, 'd').rect(3, 8, 2, 1, 'T')
  trainer(run, 'tr.guard.gym.green.1', 8, 2, 'left')
  // the hedge maze: three hedges with a gap at alternate ends, a stub in each lane, and two of Mags's riders in it
  const maze = room('hub.gym.green.maze', 'Mags’s gym: the hedge maze', 17, 13, 8)
  maze.p.rect(1, 0, 15, 1, '#')
  maze.p.rect(1, 9, 12, 1, 'k').rect(15, 9, 1, 1, 'k').rect(4, 8, 1, 1, 'k').rect(11, 8, 1, 1, 'k')
  maze.p.set(1, 6, 'k').rect(4, 6, 12, 1, 'k').set(7, 5, 'k').rect(1, 3, 10, 1, 'k').rect(13, 3, 3, 1, 'k')
  trainer(maze, 'tr.guard.gym.green.2', 14, 7, 'left')
  trainer(maze, 'tr.guard.gym.green.3', 2, 2, 'right')
  enter(out, door[0], door[1], run)
  upTo(run, 11, maze)
  upTo(maze, 8, leader)
  run.gate(maze.id, 'tr.guard.gym.green.1')
  maze.gate(leader.id, 'tr.guard.gym.green.2').gate(leader.id, 'tr.guard.gym.green.3')
  run.thing(1, 1, 'A coop, and a note on it: MAGS’S GYM. THROUGH THE GEESE, THROUGH THE MAZE. THREE OF US, THEN MAGS.')
  maze.thing(4, 8, 'A clipped hedge with a sign stuck in it: YOU ARE HERE. Someone has added: STILL.')
})
gymRooms(mill, 'gym.mill', house(mill, 41, 2, 9, 4, true), [42, 7], (out, leader, door) => {
  // the sack store: stacks of flour sacks in lines across the floor, so the way through goes round them
  const sacks = room('hub.gym.mill.sacks', 'Otto’s gym: the sack store', 15, 11, 7)
  sacks.p.rect(4, 3, 1, 7, 'k').rect(7, 1, 1, 7, 'k').rect(10, 3, 1, 7, 'k').set(1, 9, 'T').set(13, 9, 'd')
  trainer(sacks, 'tr.guard.gym.mill.1', 12, 5, 'left')
  // the stone floor: the millstones the river used to turn, lying flat, and the hoppers that fed them
  const stones = room('hub.gym.mill.stones', 'Otto’s gym: the stone floor', 15, 11, 7)
  stones.p.rect(2, 2, 2, 2, 'T').rect(10, 2, 2, 2, 'T').rect(2, 6, 2, 2, 'T').rect(10, 6, 2, 2, 'T').set(1, 9, 'v').set(13, 9, 'v')
  trainer(stones, 'tr.guard.gym.mill.2', 7, 4, 'down')
  // the gear loft: the wheel's shafts and cogs in a row across the loft, with one gap, right at the far end
  const gears = room('hub.gym.mill.gears', 'Otto’s gym: the gear loft', 15, 9, 7)
  gears.p.rect(1, 4, 11, 1, 'k').set(1, 1, 'd').set(13, 6, 'd')
  trainer(gears, 'tr.guard.gym.mill.3', 10, 2, 'left')
  enter(out, door[0], door[1], sacks)
  upTo(sacks, 12, stones)
  upTo(stones, 7, gears)
  upTo(gears, 3, leader)
  sacks.gate(stones.id, 'tr.guard.gym.mill.1')
  stones.gate(gears.id, 'tr.guard.gym.mill.2')
  gears.gate(leader.id, 'tr.guard.gym.mill.3')
  sacks.thing(1, 9, 'Otto’s weighing scales, and a slate: OTTO’S GYM. THREE FLOORS, THREE OF US. NO RUNNING. THERE IS NO NEED.')
})
mill.p.rect(45, 6, 1, 6, 'p')
{
  const door = house(mill, 3, 8, 7, 3)
  cafe(
    mill,
    door,
    'hub.bonk',
    'The Bonk Café',
    ['Hettie', 'We named it after the feeling you get just before you come in.'],
    [
      ['Rider eating soup', 'Mags at the green gym is quick. Her geese are quicker.'],
      ['Rider with a map', 'Otto’s mill is all ducks and ghosts. You need something that hits hard and doesn’t tire.'],
    ],
  )
}
home(mill, house(mill, 12, 8, 5, 2), 'hub.house.wick', 'Wick’s house', 'Wick', 'The river’s the only thing in Millbrook faster than Mags. I timed it with a stick.')
const widow = home(
  mill,
  house(mill, 4, 34, 6, 2),
  'hub.house.mb1',
  'A cottage',
  'Miller’s widow',
  'Otto’s mill hasn’t ground a thing in years. Now it grinds riders.',
)
home(mill, house(mill, 12, 34, 6, 3), 'hub.house.mb2', 'The Tanners’ house', 'Young Tanner', 'I’m saving up for a Hog ball. Fifty Hogbucks, and I’ve got thirty-one.')
const ferryman = home(
  mill,
  house(mill, 53, 8, 6, 2),
  'hub.house.mb3',
  'The ferryman’s house',
  'Ferryman',
  'Bridges put me out of work. Now I just tell people where the bridges are.',
)
home(mill, house(mill, 26, 8, 6, 2), 'hub.house.mb4', 'The vet’s house', 'Vet', 'Hoggeymon heal by being ridden with. Not by me. I mostly do paperwork.')
mapSign(mill, 21, 10, 'MILLBROOK. The green and Mags’s gym west, the market by the road, Otto’s mill over the river. Spoke Lane south, Bramble Way north.')
folk(mill, 'Market seller', 29, 22, 'down', 'Energy bars. Well. Bars. They have energy in the sense that they exist.')
folk(mill, 'Fisher', 35, 20, 'right', 'Caught nothing all morning. Same as yesterday. Lovely.')
folk(mill, 'Child', 45, 13, 'down', 'If you beat the green gym AND the mill, my dad says you can go anywhere.', 2)
folk(mill, 'Goose minder', 10, 23, 'up', 'Mags’s geese got out again. If one stares at you, don’t stare back.', 2)
joinNS(mill, 22, lane, 12)

/* ---------- Gravel Run, east to the sea ---------- */

const gravel = outdoors('hub.route2', 'Gravel Run', 54, 20)
// A fast gravel road east to the sea (round 2): past the goat farm, round the old gravel pit with its pond down in the
// floor, over the weighbridge, and out across the sandy verges where the coast starts. The long grass, the pit, the
// muddy ditch, the copse and the sand are where things hide.
paintRows(gravel, [
  'tttttttttttttttttttttttttttttttttttttttttttttttttttttt',
  'tggggggggggggggggCCCCCCCCCCCCCCCgggggtttttttttttttttgt',
  'tgffffffffffffgggCzzzzzzzzzzzzzCgggggtttttttttttttttgt',
  'tgfeeeeggggggfgggCzkzzzzzzzzkzzCgggggttggggtttttttttgt',
  'tgfeeeegggUggfgggCzzzzwwwwwzzzzCgggggggggggggggggggggt',
  'tgfggggFFFFggfgggCzzzzwwwwwzzzzCgppppppppppppppggggggt',
  'tgfggggFFFFggfgggCzzzzwwwwwzzzzCgppppppppppppppggggggt',
  'tgffffffgfffffgggCzzzzwwwwwzzzzCgppggggggggggppgOggggt',
  'tggsgggggggggggggCzzzzzzzzzzzzzCgppgYggggggggppggggsgt',
  'pppppppppppppppppCzzzzzzzzzzzkzCgppggggggggggppppppppp',
  'pppppppppppppppppCzzzzzzzzzzzzzCgppggggggggggppppppppp',
  'tggggggggggggggppCCCCCCzzCCCCCCCgppgggg_______gggggg_t',
  'tg:::::::::::ggpp:::::gppggggggggppggg_______________t',
  'tg:::::::::::ggpp:::::gppggggggggppg___::____________t',
  'tg:::::::::::ggpppppppppppppppppppp____::::__________t',
  'tg:::::::::::ggppppppppppppppppppppgg__________::_:__t',
  'tg:::::::::::ggggggggggggggttttgggggggg_________::___t',
  'tg:::::::::::mmmmmmgOggggggttttggggg________::_______t',
  'tggggggggggggggggggggggggggggggggggg_________________t',
  'tttttttttttttttttttttttttttttttttttttttttttttttttttttt',
])
gravel.thing(3, 8, 'GRAVEL RUN. East to Saltmarsh Quay, west to Pen Town.', { k: 'map' })
gravel.thing(51, 8, 'GRAVEL RUN. West to Pen Town.', { k: 'map' })
gravel.thing(10, 4, 'Goat farm. The trough says DO NOT DRINK, which means someone did.')
gravel.thing(36, 8, 'The old weighbridge, where the gravel lorries stopped. A rider stood on it once to see what they weighed. It said NOT ENOUGH GRAVEL.')
trainer(gravel, 'tr.hollis', 24, 13, 'down')
trainer(gravel, 'tr.sunny', 40, 7, 'up')
folk(gravel, 'Farmer', 9, 8, 'up', 'Gravel’s fast if you stay off the soft bits. The soft bits are where the gravel is.')
folk(gravel, 'Old rider', 48, 11, 'up', 'I rode this road when it was all gravel. It’s still all gravel. I just like saying it.')
joinWE(town, 16, gravel, 9)

/* ---------- Saltmarsh Quay ---------- */

// A harbour city (Ray, 25 December 2026: "some of the cities and towns should be much bigger"): the old town and its
// market by the Gravel Run road, the harbour basin in the middle with Rook's gym out on its pier, the boatyard and the
// headland with Iris's mast to the north, lanes of houses down to the saltmarsh in the south-west, and the beach with
// the old lighthouse on its spit to the south-east.
const quay = outdoors('hub.quay', 'Saltmarsh Quay', 72, 50)
{
  const p = quay.p
  // the harbour: paved quaysides round the basin, which is open to the sea in the east
  p.rect(32, 9, 39, 29, 'c').rect(34, 13, 37, 24, 'w')
  // the boatyard's sand yard, and the channel between it and the headland, bridged where the quay goes over
  p.rect(34, 5, 23, 4, '_').rect(57, 1, 3, 12, 'w').rect(60, 1, 11, 10, '_').rect(57, 11, 3, 2, '=')
  p.set(61, 2, 'k').set(70, 3, 'k').set(70, 9, 'k').set(61, 9, 'k')
  // the old town: its main street from the Gravel Run road, lamps along it, and the market square
  p.rect(0, 9, 32, 2, 'p').rect(10, 9, 22, 2, 'c').rect(10, 11, 22, 9, 'c')
  p.set(10, 8, 'L').set(18, 8, 'L').set(26, 8, 'L').set(10, 20, 'L').set(29, 20, 'L')
  p.rect(13, 13, 3, 1, 'S').rect(24, 13, 3, 1, 'S').rect(1, 1, 2, 8, 'O').set(9, 3, 'O').set(17, 3, 'O').set(26, 3, 'O')
  p.rect(5, 6, 1, 3, 'p').rect(14, 6, 1, 3, 'p').rect(22, 6, 1, 3, 'p').rect(29, 7, 1, 2, 'p')
  // the lanes of houses south of the square, and the avenue down to the Flats Road
  p.rect(1, 21, 31, 1, 'p').rect(1, 31, 31, 1, 'p').rect(1, 41, 31, 1, 'p').rect(20, 20, 2, 29, 'p').rect(2, 21, 1, 21, 'p')
  p.rect(6, 27, 1, 4, 'p').rect(14, 27, 1, 4, 'p').rect(26, 27, 1, 4, 'p').rect(6, 37, 1, 4, 'p').rect(26, 37, 1, 4, 'p')
  p.rect(4, 29, 3, 1, 'F').rect(15, 29, 3, 1, 'F').rect(10, 23, 1, 4, 'h').rect(17, 23, 2, 1, 'O').rect(12, 33, 6, 6, 'V').rect(12, 32, 6, 1, 'f')
  p.set(30, 24, 'O').set(30, 34, 'O').set(9, 38, 'O').set(17, 38, 'O')
  // the saltmarsh, its pools and long grass, and the rough ground by the beach road
  p.rect(3, 43, 15, 5, ':').rect(6, 44, 3, 2, 'w').rect(12, 45, 2, 1, 'w').rect(24, 43, 6, 4, ':').set(23, 47, 'O').set(30, 42, 'O')
  // the beach under the basin, the spit the lighthouse stands on, and the shallows either side of it
  p.rect(32, 37, 39, 12, '_').rect(57, 29, 6, 8, '_').rect(55, 33, 2, 4, 'q').rect(63, 33, 2, 4, 'q')
  p.set(33, 47, 'k').set(48, 46, 'k').set(69, 39, 'k').set(70, 47, 'k')
  // Rook's pier: a walkway out from the west quay to the platform the gym stands on, and two jetties for the boats
  p.rect(34, 24, 8, 2, '=').rect(42, 18, 10, 11, 'c').set(42, 28, 'k').set(51, 28, 'k').set(42, 18, 'k')
  p.rect(54, 13, 1, 6, '=').rect(65, 13, 1, 5, '=')
}
gymRooms(quay, 'gym.quay', house(quay, 44, 18, 7, 3), [49, 22], (out, leader, door) => {
  const loft = room('hub.gym.quay.loft', 'Rook’s gym: the net loft', 13, 9, 6)
  // the net loft: nets drying on racks, heaps of it in the corners, the mending table and the tar barrels
  loft.p.set(1, 1, 'k').set(11, 1, 'k').set(1, 6, 'k').set(11, 6, 'k').rect(1, 3, 1, 2, 's').rect(11, 3, 1, 2, 's')
  loft.p.rect(3, 4, 2, 1, 'T').set(9, 4, 'd')
  trainer(loft, 'tr.guard.gym.quay.1', 7, 1, 'left')
  // the slipway: upturned hulls, crates and roped-off posts laid across it in rows, so the way up winds back and forth
  const slip = room('hub.gym.quay.slip', 'Rook’s gym: the slipway', 17, 13, 8)
  slip.p.rect(1, 9, 12, 1, 'k').rect(4, 6, 12, 1, 'k').rect(1, 3, 12, 1, 'k')
  // a boat up on the slip by the doors, the rails it came up on, and the tar barrels
  slip.p.rect(1, 11, 4, 1, 'b').rect(1, 10, 4, 1, 'r').set(15, 11, 'd')
  trainer(slip, 'tr.guard.gym.quay.2', 7, 7, 'down')
  trainer(slip, 'tr.guard.gym.quay.3', 9, 1, 'left')
  enter(out, door[0], door[1], loft)
  upTo(loft, 6, slip)
  upTo(slip, 8, leader)
  loft.gate(slip.id, 'tr.guard.gym.quay.1')
  slip.gate(leader.id, 'tr.guard.gym.quay.2').gate(leader.id, 'tr.guard.gym.quay.3')
  loft.thing(1, 1, 'A heap of net, and a note pinned to it: ROOK’S GYM. THREE TO BEAT ON THE WAY UP. THEN ROOK.')
})
gymRooms(quay, 'gym.mast', house(quay, 63, 2, 5, 2), [68, 6], (out, leader, door) => {
  // up Iris's mast floor by floor, each narrower than the one under it. The cable room at its foot: drums of cable
  // laid in rows so the way across winds between them, and her rigger in the middle
  const cable = room('hub.gym.mast.cable', 'Iris’s mast: the cable room', 15, 9, 7)
  cable.p.rect(1, 5, 9, 1, 'k').rect(5, 3, 9, 1, 'k').set(1, 1, 'k').set(13, 6, 'k').set(13, 7, 'k')
  trainer(cable, 'tr.guard.gym.mast.1', 11, 4, 'left')
  cable.thing(1, 1, 'A drum of cable as tall as you, and a note taped to it: IRIS’S MAST. THREE OF US ON THE WAY UP. SHE’S WATCHING, SO SMILE.')
  // the relay deck: racks of humming relays in two rows, and two of her crew on the way up past them
  const relay = room('hub.gym.mast.relay', 'Iris’s mast: the relay deck', 11, 11, 5)
  relay.p.rect(1, 7, 6, 1, 's').rect(4, 4, 6, 1, 's').set(9, 8, 'k').set(1, 1, 'k')
  trainer(relay, 'tr.guard.gym.mast.2', 8, 7, 'left')
  trainer(relay, 'tr.guard.gym.mast.3', 2, 3, 'right')
  relay.thing(1, 1, 'A spare relay in a box, marked SIGNAL BOOST. Iris has written underneath: NOT FOR CHEATING. MOSTLY.')
  enter(out, door[0], door[1], cable)
  upTo(cable, 3, relay)
  upTo(relay, 7, leader)
  cable.gate(relay.id, 'tr.guard.gym.mast.1')
  relay.gate(leader.id, 'tr.guard.gym.mast.2').gate(leader.id, 'tr.guard.gym.mast.3')
})
{
  const door = house(quay, 3, 2, 6, 2)
  home(quay, door, 'hub.house.fish', 'The fishmonger’s', 'Fishmonger', 'Crabs that are Hoggeymon are off the menu. Rook was very clear about that.')
}
const netMender = home(
  quay,
  house(quay, 11, 2, 6, 3),
  'hub.house.q1',
  'Net mender’s house',
  'Net mender',
  'Iris on the headland films everyone who comes in by boat. And by bike. And on foot.',
)
{
  const door = house(quay, 19, 2, 7, 3)
  cafe(
    quay,
    door,
    'hub.anchor',
    'The Anchor',
    ['Landlord', 'Rooms upstairs, pies downstairs, and a sea wind in between.'],
    [
      ['Sailor', 'Rook’s crabs just sit there. You think it’s easy. Then you’re in round twelve.'],
      ['Rider dripping wet', 'Rode off the end of the dock. Don’t ask.'],
      ['Map reader', 'South of here is the Flats Road, down to Saltpan. Wren’s gym. Bring something quick.'],
    ],
  )
}
const lampKeeper = home(
  quay,
  house(quay, 4, 23, 6, 2),
  'hub.house.q2',
  'A blue house',
  'Lighthouse keeper',
  'We don’t have a lighthouse any more. I keep the job. Nobody’s asked.',
)
home(quay, house(quay, 11, 23, 6, 3), 'hub.house.q3', 'Shell house', 'Shell collector', 'This one looks like a helmet. This one looks like a smaller helmet.')
mapSign(quay, 11, 12, 'SALTMARSH QUAY. Rook’s gym out on the pier, Iris’s mast on the headland, the old lighthouse on the spit. Gravel Run west, the Flats Road south.')
trainer(quay, 'tr.marlo', 40, 11, 'down')
folk(quay, 'Sailor', 36, 10, 'down', 'The bridge over the channel goes out to the headland. Iris is up there with her drones.', 1)
folk(quay, 'Fish seller', 14, 14, 'up', 'Fresh today. Or yesterday. Today-ish.')
folk(quay, 'Beach kid', 45, 42, 'left', 'I buried my dad’s bike. He thinks it was stolen.', 2)
joinWE(gravel, 9, quay, 9)

/* ---------- Flats Road, south to Saltpan ---------- */

const flatsRoad = outdoors('hub.route5', 'Flats Road', 24, 40)
// South from the Quay to the flats (round 2): the meadow and the copse, then the saltmarsh, two creeks winding in from
// the sea with mud flats, shallows and reeds and a footbridge over each, then sand, dunes and the old beacon.
paintRows(flatsRoad, [
  'ttttttttttpptttttttttttt',
  'ttttggggggppgggggggggggt',
  'tttgggggggppsggggggggggt',
  'tgggggggggppgg::::::gggt',
  'thhghhhhhgppg::::::::ggt',
  'tgggggggggppg::::::::ggt',
  'tgggggggggppg::::::::ggt',
  'tggpppppppppg::::::::ggt',
  'tggpppppppppg::::::::ggt',
  'tggppgggggggg:::::Y::ggt',
  'tggppgtttgggg:::::::gggt',
  'tggppgttttggggg:::::gggt',
  'tggppttttggggggggggggggt',
  'tggppgtttggggggggggggggt',
  'tggppgttwwwwwgggggggggwt',
  'tggppgwwwwwwwwwgggggwwqt',
  'tww==wwwgggggwwwwwwwwwgt',
  'tww==wgggggggggwwwwwgggt',
  'tggppgggqqmmmggggggggggt',
  'tggpppppppppppppppgqqggt',
  't::pppppppppppppppgggggt',
  't::ggggggg:::gggppgggggt',
  't::ggggggg:::gggpp:::ggt',
  't::ggg::::ggggggpp:::ggt',
  'tggggg::::ggggggpp:::ggt',
  'tgggggwwwggggggg==wwwqwt',
  'tgggggwwwwwggggg==wwwwqt',
  'tggggggggwwwqqww==__gggt',
  'tgggggg_gggwwwww==gggggt',
  'kg_g__g____g__:_pp_mmm_k',
  'k_gg_g________g_pp_____k',
  'k_________pppppppp_____k',
  'k_____uu__pppppppp___:_k',
  'k__:______pp_:____uuuu_k',
  'k:________pp______ukuu_k',
  'k_uuku____pp______uuuu_k',
  'k_uuuu__:_pp___:___GGG_k',
  'k_________pp__uuu__G:G_k',
  'k_________pp___________k',
  'kkkkkkkkkkppkkkkkkkkkkkk',
])
flatsRoad.thing(12, 2, 'FLATS ROAD. South to Saltpan.', { k: 'map' })
flatsRoad.thing(18, 9, 'A milepost in the long grass. QUAY 2. SALTPAN 3. Someone has added: WIND 11.')
flatsRoad.thing(20, 37, 'The old beacon, fallen in. They lit it when the tide came over the marsh.')
trainer(flatsRoad, 'tr.cole', 15, 11, 'left')
trainer(flatsRoad, 'tr.fern', 12, 25, 'down')
folk(flatsRoad, 'Sand-blown rider', 13, 35, 'up', 'Wind on the flats only ever blows in your face. Both ways. I’ve checked.')
joinNS(quay, 20, flatsRoad, 10)

/* ---------- Saltpan ---------- */

// A small town on the edge of the flats (Ray, 25 December 2026: towns shouldn't share a layout): one boardwalk street,
// the salt pans to the south with a boardwalk across them, the scrub and the dunes beyond, and Wren's wind tunnel.
const salt = outdoors('hub.saltpan', 'Saltpan', 48, 32, '_', 'k')
{
  const p = salt.p
  // the road in from the Flats Road, then the boardwalk street, and a sandy track out to the hermit's
  p.rect(19, 0, 2, 12, 'p').rect(2, 12, 44, 2, '=').rect(45, 14, 1, 15, 'p').rect(42, 28, 4, 1, 'p')
  // the pans: brine in a rim of shallows, a boardwalk down the middle and one across
  p.rect(2, 16, 16, 13, 'q').rect(3, 17, 14, 11, 'w').rect(9, 14, 2, 15, '=').rect(3, 22, 14, 1, '=').set(2, 22, 'k')
  // the scrub, and the dunes out past it where the land yacht went over
  for (const [y, x0, x1] of [
    [17, 26, 30],
    [18, 25, 31],
    [19, 24, 30],
    [20, 24, 31],
    [21, 25, 29],
    [22, 26, 30],
    [23, 27, 28],
  ] as const)
    p.rect(x0, y, x1 - x0 + 1, 1, ':')
  p.set(28, 19, '_').set(25, 21, '_').rect(32, 16, 12, 8, 'u').rect(32, 24, 7, 5, 'u')
  p.set(14, 4, 'k').set(35, 2, 'k').set(22, 27, 'k').set(28, 29, 'k').set(3, 3, 'k').set(21, 9, 'Y')
}
const flatsGym = house(salt, 23, 4, 10, 4, true)
salt.p.rect(27, 8, 1, 4, '=')
gymRooms(salt, 'gym.flats', flatsGym, [28, 9], (out, leader, door) => {
  // the wind tunnel: a long room with the fans along the far end, streamer posts to weave between, and one of Wren's
  // riders holding their line in the middle
  const tunnel = room('hub.gym.flats.tunnel', 'Wren’s gym: the wind tunnel', 19, 7, 2)
  tunnel.p.rect(17, 1, 1, 5, 'k').rect(5, 1, 1, 3, 'T').rect(9, 3, 1, 3, 'T').rect(13, 1, 1, 3, 'T')
  trainer(tunnel, 'tr.guard.gym.flats.1', 11, 2, 'left')
  tunnel.thing(17, 5, 'The fans, all of them, as tall as a rider. A sign on the switch: WREN ONLY. Somebody has added: AND HER GEESE.')
  // the sail loft: land yacht sails in racks, two of Wren's riders between you and her
  const sails = room('hub.gym.flats.sails', 'Wren’s gym: the sail loft', 15, 11, 7)
  sails.p.rect(1, 7, 10, 1, 'd').rect(4, 4, 10, 1, 'd').set(1, 1, 'k').set(13, 9, 'k')
  trainer(sails, 'tr.guard.gym.flats.2', 12, 8, 'left')
  trainer(sails, 'tr.guard.gym.flats.3', 2, 2, 'right')
  sails.thing(1, 1, 'Sail bags, and a note in Wren’s hand: THREE OF US BEFORE ME. NOBODY HAS EVER CAUGHT ALL THREE ON A GOOD DAY.')
  enter(out, door[0], door[1], tunnel)
  upTo(tunnel, 15, sails)
  upTo(sails, 12, leader)
  tunnel.gate(sails.id, 'tr.guard.gym.flats.1')
  sails.gate(leader.id, 'tr.guard.gym.flats.2')
  sails.gate(leader.id, 'tr.guard.gym.flats.3')
})
salt.p.rect(6, 10, 1, 2, '=')
const saltRaker = home(
  salt,
  house(salt, 4, 6, 5, 2),
  'hub.house.salt',
  'Salt raker’s hut',
  'Salt raker',
  'Wren rides out here at dawn. You can see her coming for an hour. Then she’s gone in a second.',
)
const hermitHut = home(salt, house(salt, 40, 24, 5, 2), 'hub.house.salt2', 'Lonely hut', 'Hermit', 'I came out here to get away from riders. Then they built a gym.')
salt.thing(21, 9, 'A cairn. Every rider who beats Wren puts a stone on it. It is not very tall.')
salt.thing(2, 22, 'A coil of rope on a post at the end of the boardwalk, salt-white.', { k: 'quest', questId: YACHT, part: 'rope' })
mapSign(salt, 21, 2, 'SALTPAN. Wren’s gym on the flats. The Flats Road north to the Quay.')
folk(salt, 'Dust-covered rider', 18, 18, 'left', 'Salt in my teeth, salt in my chain. Worth it for the badge.', 2)
joinNS(flatsRoad, 10, salt, 19)

/* ---------- Pinewood Climb, west to Crag End ---------- */

const pines = outdoors('hub.route3', 'Pinewood Climb', 54, 22, 'g', 'P')
// Uphill west through the pines (round 2): in past the logging camp, over the footbridge where the stream drops into
// its pool, down a switchback and up onto the high scree, with snow lying in the top corner, to Crag End.
paintRows(pines, [
  'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
  'PzzzzzzyyyzzzzzzzzzzzggPPgPPgggggwwgggggggggPPgggggggP',
  'PzyyyyzyyyzzzzzzzzzzzPPPPPPgggggggwwggggggggPPgggggggP',
  'PzyyyyzzzzzzzzzzzzzzgggPPPggggggggwwYggggggeeggeeegggP',
  'PzyyyyzzzzzkzzzzzzzzPgggggPgppppp==pppppppgeeggggggggP',
  'Pyyyyyzzzzzzzzzzzzzgggggggggppppp==pppppppggggggggeggP',
  'Pyyyyyzzzzzzzzzzzzzgg::::::gppgggwwgggggppggggUgggeggP',
  'Pzzzzzzzzzzzzzkzzzzzg::::::gppggwwgg:::gppgggggggggggP',
  'Pzzzzzzzzzzzzzzzzzppppppppppppggwwgg:::gppgggggggggggP',
  'Pzzzzzkzzzzzzzzzzzppppppppppppgggwwg:::gppgggggggggsgP',
  'PzzzzzzzzzzzzzzzzzppgggggPPPPggggwwg:::gpppppppppppppp',
  'PzzszzzzzzzzzzzzzzppggggggPgPggggwwgggggpppppppppppppp',
  'ppppppppppppppppppppgggggggggggggwwggggggggggggggggggP',
  'ppppppppppppppppppppggPgggggggggggwwgPgPPgg:::::::::gP',
  'PzzzzzzzzzzzzzzzzzzzgPPPPPPggggwwwwwgPPPPgg:::::::::gP',
  'Pzzzzzzzz:::::zzzzzzzgPPPPPgggwwwwwwwPPPPgg:::::::::gP',
  'Pzzkzkzzz:::::zzzzzzzggPPPPPggwwwwwwwPPPgPg:::::::::gP',
  'Pzzzkzzkz:::::zzzzzzgggPPPPPggwwwwwwwPPPPgg:::::::::gP',
  'Pzkzzzkzz:::::zzkzzzggPPPPPPggwwwwwwwPPPPPg:::::::::gP',
  'PzzzkzzzzkzzzzzzzzzggPPPggPPgggwwwwwgPPPgggggggggggggP',
  'PzzzzzzzzzzzzzzzzzzggggggggggggggwwgPggggPgggggggggggP',
  'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
])
pines.thing(51, 9, 'PINEWOOD CLIMB. West to Crag End. Uphill. Sorry.', { k: 'map' })
pines.thing(3, 11, 'PINEWOOD CLIMB. East to Pen Town. Downhill. You’re welcome.', { k: 'map' })
pines.thing(36, 3, 'A trail marker cut from a log: HALFWAY. On the back, smaller: NOT REALLY.')
pines.thing(46, 6, 'The camp’s water butt. A tin mug hangs off it on a string, for anyone.')
trainer(pines, 'tr.bram', 30, 6, 'up')
trainer(pines, 'tr.tess', 12, 11, 'down')
folk(pines, 'Woodcutter', 47, 5, 'down', 'Every one of these pines has a name. I forget all of them.')
joinWE(pines, 10, town, 16)

/* ---------- Crag End ---------- */

let cragForge: Draft | undefined
const crag = outdoors('hub.crag', 'Crag End', 56, 44, 'z', 'C')
{
  // Crag End: the town up on the rim, and south of it the quarry, cut down into the hill in three terraces, so the way
  // to the caves goes back and forth: through the gap in the rim wall, along the top ledge to the first ramp, back
  // along the middle ledge to the second, and along the pit floor to the cave mouth in its north face
  const p = crag.p
  p.rect(2, 14, 52, 2, 'p').rect(19, 0, 2, 16, 'p').rect(2, 23, 48, 1, 'p').rect(2, 14, 1, 10, 'p').rect(36, 14, 1, 10, 'p').rect(49, 14, 1, 10, 'p')
  p.rect(30, 2, 7, 1, 'G')
    .rect(2, 10, 6, 1, 'G')
    .set(16, 4, 'k')
    .set(35, 9, 'k')
    .set(28, 19, 'P')
    .set(14, 19, 'P')
    .set(52, 3, 'P')
    .set(53, 9, 'P')
    .set(39, 9, 'P')
    .set(52, 19, 'P')
  // the rim wall, with its one gap to the ramp down
  p.rect(1, 24, 54, 1, 'G').rect(40, 24, 2, 1, 'p')
  // the top ledge: cut blocks waiting for a cart, and the first ramp at its west end
  p.rect(40, 25, 2, 4, 'p').rect(12, 28, 30, 1, 'p').rect(4, 26, 5, 1, 'Z').rect(4, 27, 3, 1, 'Z').rect(46, 26, 4, 1, 'Z')
  p.rect(25, 25, 5, 2, ':').rect(33, 25, 6, 2, ':').rect(46, 10, 6, 3, ':')
  p.set(25, 26, 'z').set(29, 25, 'z').set(24, 25, ':').set(33, 26, 'z').set(38, 25, 'z').set(39, 26, ':').set(46, 12, 'z').set(51, 10, 'z').set(52, 11, ':').set(48, 13, ':')
  p.set(24, 26, 'k').set(31, 26, 'k').set(51, 28, 'k')
  p.rect(1, 30, 54, 2, 'C').rect(12, 30, 2, 2, 'p')
  // the middle ledge, and the second ramp at its east end
  p.rect(12, 32, 2, 2, 'p').rect(12, 33, 34, 1, 'p').rect(20, 35, 6, 1, 'Z').rect(34, 32, 3, 1, 'Z')
  p.set(5, 34, 'k').set(50, 32, 'k').set(29, 35, 'k')
  p.rect(1, 36, 54, 2, 'C').rect(44, 36, 2, 2, 'p')
  // the pit floor: a pool where the rain collects, the cave mouth in the north face, and the old dynamo beside it
  p.rect(44, 38, 2, 1, 'p').rect(26, 38, 20, 1, 'p').rect(10, 39, 9, 3, 'w').rect(11, 38, 6, 1, 'w')
  p.set(5, 40, 'k').set(36, 41, 'k').set(48, 41, 'k').rect(50, 39, 3, 1, 'Z')
}
gymRooms(crag, 'gym.quarry', house(crag, 4, 18, 8, 3, true), [12, 22], (out, leader, door) => {
  // the sorting shed: rock in heaps the length of the floor, a gap at alternate ends, and one of Brannock's crew on the
  // middle row
  const shed = room('hub.gym.quarry.shed', 'Brannock’s gym: the sorting shed', 17, 11, 3)
  shed.p.rect(1, 7, 12, 1, 'k').rect(4, 4, 12, 1, 'k').set(15, 9, 'd').set(1, 2, 'd')
  trainer(shed, 'tr.guard.gym.quarry.1', 10, 5, 'left')
  shed.thing(15, 9, 'An ore cart on a stub of rail, full of the good stone. Brannock picks it out himself.')
  // the climbing wall, a floor up: holds bolted to boards in two long rows, and two more of the crew on the ledges
  const wall = room('hub.gym.quarry.wall', 'Brannock’s gym: the climbing wall', 15, 11, 12)
  wall.p.rect(1, 7, 9, 1, 's').rect(5, 4, 9, 1, 's').set(13, 1, 'k').set(1, 9, 'k')
  trainer(wall, 'tr.guard.gym.quarry.2', 11, 8, 'left')
  trainer(wall, 'tr.guard.gym.quarry.3', 2, 2, 'right')
  wall.thing(13, 1, 'Chalk bags and a coil of rope. A label: BRANNOCK’S. A second label: NO, REALLY.')
  enter(out, door[0], door[1], shed)
  upTo(shed, 8, wall)
  upTo(wall, 7, leader)
  shed.gate(wall.id, 'tr.guard.gym.quarry.1')
  wall.gate(leader.id, 'tr.guard.gym.quarry.2')
  wall.gate(leader.id, 'tr.guard.gym.quarry.3')
})
{
  const door = house(crag, 24, 4, 6, 2)
  crag.p.rect(26, 8, 1, 6, 'p')
  home(
    crag,
    door,
    'hub.house.c1',
    'A stone house',
    'Climber',
    'Brannock carries a rock up the quarry every morning. Then he carries it down. Nobody knows why.',
  )
}
{
  const door = house(crag, 9, 4, 6, 3)
  crag.p.rect(12, 8, 1, 6, 'p')
  cragForge = home(crag, door, 'hub.forge', 'The forge', 'Smith', 'I used to shoe horses. Now I true wheels. Same hammer.', (d) => d.p.set(8, 4, 'k'))
}
{
  const door = house(crag, 30, 18, 6, 3)
  crag.p.set(33, 22, 'p')
  home(crag, door, 'hub.house.c2', 'Shepherd’s house', 'Shepherd', 'Sheep are just goats that gave up. Like riders who got off and walked.')
}
mapSign(crag, 21, 2, 'CRAG END. The quarry gym. Switchback Pass north to the Summit, Pinewood Climb east.')
folk(crag, 'Miner', 16, 17, 'left', 'The quarry’s all climbers. Something quick will make them sweat.', 1)
folk(crag, 'Old climber', 28, 11, 'down', 'The Summit’s up the pass. The Warden only fights riders with seven badges.')
joinWE(crag, 14, pines, 12)

/* ---------- the quarry caves, under Crag End's south cliff ---------- */

const CAVE_ROWS = [
  'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
  'CCCCvvvaaaCCCCCCCCCaaaaavvvvCC',
  'CCCvvvaaaaaaCCCCCCaaaaaaavvvvC',
  'CCvvaaaaaaaaaCCCCaaaaaCCaaavvC',
  'CCaaaaaCCaaaaaaaaaaaaCCCCaaaaC',
  'CCaaaaCCCCaaaaaaaaaaaCCCaaaaCC',
  'CCCaaaaCCaaaawwwwaaaaaaaaaaCCC',
  'CCCCaaaaaaaawwwwwwaaaannnaaaCC',
  'CCnnnaaaaaaawwwwwwaaannnnnaaaC',
  'CnnnnnaaaaaaawwwwaaaaannnaaaaC',
  'CCnnnaaaCCaaaaaaaaaaaaaaaaCCCC',
  'CCCaaaaCCCCaaaaaaaaCCaaaaaaCCC',
  'CCCaaaaaCCaaaaaaaaCCCCaaaaaaCC',
  'CCvvvaaaaaaaCCaaaaaCCaaaavvvaC',
  'CCvvvvaaaaaCCCCaaaaaaaaavvvvvC',
  'CCCvvaaaaaaaCCaaaaaaaaaaavvvCC',
  'CCCCaaaaaaaaaaaaaCCaaaaaaaaCCC',
  'CCCCCaaaCCaaaaaaCCCCaaaaaCCCCC',
  'CCCCCCaaCCCaaaaaaCCaaaaaCCCCCC',
  'CCCCCCCaaaaaaaaaaaaaaaCCCCCCCC',
  'CCCCCCCCCCCCaaaaaaaCCCCCCCCCCC',
  'CCCCCCCCCCCCCCACCCCCCCCCCCCCCC',
]
const caves = cave('hub.cave.crag', 'The quarry caves', 30, 22, 14)
CAVE_ROWS.forEach((row, y) => [...row].forEach((ch, x) => caves.p.set(x, y, ch)))
ROOMS.push(caves)
enterCave(crag, 26, 37, caves)
crag.p.set(28, 37, 's')
crag.thing(28, 37, 'THE QUARRY CAVES. Mind your head. Something lives in the dark down there.')
// the cave lamps (quests.ts LAMPS): one by the way in, one by the pool, one in the far chamber
caves.p.set(6, 19, 'L').set(12, 10, 'L').set(22, 1, 'L')
caves.thing(6, 19, 'A cave lamp on a bracket.', { k: 'quest', questId: LAMPS, part: 'lamp1' })
caves.thing(12, 10, 'A cave lamp on a post by the water.', { k: 'quest', questId: LAMPS, part: 'lamp2' })
caves.thing(22, 1, 'A cave lamp, at the very back.', { k: 'quest', questId: LAMPS, part: 'lamp3' })

/* ---------- Switchback Pass, up to the Summit ---------- */

const pass = outdoors('hub.route4', 'Switchback Pass', 24, 44, 'z', 'C')
// Up from Crag End in switchbacks (round 2): past the drovers' shelter and the tussock at the bottom, between three
// cliff bands with rockfall under each, the snow thickening as it climbs, to the frozen tarn at the head of the pass.
paintRows(pass, [
  'CCCCCCCCCCppCCCCCCCCCCCC',
  'CyyzzyyyyzppyzzyyyzyyyzC',
  'CyyzzyyyyzppzzIIIIIIIyyC',
  'CyykyyzzyzppyIIIIIIIIyyC',
  'CyzzyyyykyppzzIIIIIIIyzC',
  'CyzyyyyyyyppyzzyIIIzzzyC',
  'CzzzzpppppppzzzzyyyzzzzC',
  'CzkzzpppppppzZyzzzyzzzyC',
  'CyyyzppzyCCCzzzzyCCCzkzC',
  'CzyzzppzCCCCCzzzCCCCCyzC',
  'CzyzzppyCCCCCCCCCCCCCCCC',
  'CzyzzppyCCCCCCCCCCCCCCCC',
  'CzzzzppyCCCCCCCCCCCCCCCC',
  'CZzzzppzzzCCCCCyyzzCCCCC',
  'CzzzzppzzzyCCCzzzkzzCCCC',
  'CzzzzpppppppppppppppkzzC',
  'CzzzzpppppppppppppppzzzC',
  'CzyzzzzzzyzzzzzyzzppyzzC',
  'CzzCCCzzzzzCCCzzzzppzzyC',
  'CzCCCCCzzyCCCCCzzzppzzzC',
  'CCCCCCCCCCCCCCCCCzppzzZC',
  'CCCCCCCCCCCCCCCCCzppzzzC',
  'CCCCCCCCCCCCCCCCCzppzzkC',
  'CCCCCCCCCCCCCCCCCzppzzzC',
  'CyzzCCCCCCzzzCCCCzppzzzC',
  'CykzzCCCzkzzzzCCCzppzzzC',
  'CzzpppppppppppppppppzzyC',
  'CzzpppppppppppppppppYzzC',
  'CzzppzzzzzzzzzzzZzzzzzzC',
  'CzzppzzzzzzzCCCzzzzzCCCC',
  'CkzppzyCCzzCCCCCyzzCCCCC',
  'CzzppzzCCCCCCCCCCCCCCCCC',
  'CzzppzzCCCCCCCCCCCCCCCCC',
  'CzzppzzCCCCCCCCCCCCCCCCC',
  'CzzppzzzCCCCCCzzzCCCCCCC',
  'CzzppzzzzCCCzkzzzzCCCzzC',
  'PzzpppppppppzzzzkzzzzzzC',
  'PzzpppppppppzzkzzzzzzzzC',
  'PPzzzzzzzzppzz:::::::zzC',
  'Pzzzzzzzzzppzz::GGGG::zC',
  'PPzzzzzkzzppz:::G::G:zzC',
  'PPPzzzZzzzppzz::G::::kPC',
  'PPPPzzzzzzppzsz:zzzzzPPC',
  'CCCCCCCCCCppCCCCCCCCCCCC',
])
pass.thing(13, 42, 'SWITCHBACK PASS. The Summit is up there somewhere.', { k: 'map' })
pass.thing(20, 27, 'A waystone at the hairpin, worn smooth by hands. Someone has balanced a pebble on top for luck.')
trainer(pass, 'tr.rowan', 12, 25, 'down')
trainer(pass, 'tr.quill', 9, 14, 'down')
folk(pass, 'Hiker', 7, 4, 'right', 'Nearly there. I’ve said that four times now.')
joinNS(pass, 10, crag, 19)

/* ---------- The Summit ---------- */

const peak = outdoors('hub.peak', 'The Summit', 34, 30, 'z', 'k')
{
  // the Summit: the road up from the pass climbs in switchbacks between two rock bands, west, east and west again, to
  // the plateau at the top: the Warden's hut, the shop, the bothy, and the cairn
  const p = peak.p
  p.rect(14, 24, 2, 6, 'p').rect(4, 24, 12, 2, 'p').rect(4, 18, 2, 8, 'p').rect(4, 18, 26, 2, 'p').rect(28, 12, 2, 8, 'p')
  p.rect(14, 12, 16, 2, 'p').rect(14, 7, 2, 7, 'p').rect(14, 9, 20, 2, 'p').rect(5, 8, 10, 1, 'p')
  // the rock bands, each with one way through at the end the road takes
  p.rect(7, 21, 26, 2, 'C').rect(1, 15, 26, 2, 'C')
  // tussock grass in the lee of the rocks, snow drifting into the corners, and ice where the spring froze
  p.rect(18, 25, 8, 3, ':').rect(26, 26, 2, 1, ':').set(17, 26, ':').set(25, 25, 'z').set(18, 27, 'z')
  p.rect(29, 23, 4, 4, 'I').set(29, 23, 'z').set(32, 26, 'z').set(28, 24, 'I').set(30, 27, 'I').set(33, 24, 'I')
  p.set(9, 2, 'k').set(31, 14, 'k').set(2, 22, 'Z').set(12, 26, 'k').set(22, 17, 'k').set(8, 13, 'Z').set(9, 13, 'Z')
}
gymRooms(peak, 'gym.peak', house(peak, 11, 3, 8, 3), [17, 7], (out, leader, door) => {
  // the boot room: racks of frozen boots, and the first of the Warden's mountain crew
  const boots = room('hub.gym.peak.boots', 'The Warden’s hut: the boot room', 13, 10, 6)
  boots.p.rect(1, 6, 8, 1, 'b').rect(4, 3, 8, 1, 'b').set(11, 8, 'k').set(1, 1, 'k')
  trainer(boots, 'tr.guard.gym.peak.1', 7, 4, 'left')
  boots.thing(11, 8, 'A crate of crampons. A note: ONE PAIR EACH. THE WARDEN COUNTS.')
  // the bunk room, a floor up: bunks end to end, and a second of the crew who doesn't sleep
  const bunks = room('hub.gym.peak.bunks', 'The Warden’s hut: the bunk room', 15, 9, 2)
  bunks.p.rect(4, 5, 10, 1, 'B').rect(1, 2, 10, 1, 'B').set(13, 1, 'v')
  trainer(bunks, 'tr.guard.gym.peak.2', 7, 3, 'right')
  bunks.thing(13, 1, 'The hut stove, just about lit. The Warden says a warm rider is a slow rider.')
  // the lookout, up the last ladder: telescopes at the windows, and two more between you and the Warden
  const lookout = room('hub.gym.peak.lookout', 'The Warden’s hut: the lookout', 15, 11, 12)
  lookout.p.rect(1, 7, 9, 1, 'T').rect(5, 4, 9, 1, 'T').set(13, 9, 'k').set(1, 1, 'k')
  trainer(lookout, 'tr.guard.gym.peak.3', 11, 8, 'left')
  trainer(lookout, 'tr.guard.gym.peak.4', 2, 2, 'right')
  lookout.thing(13, 9, 'A logbook: every rider who made it up here, and the weather. Most entries just say WIND.')
  enter(out, door[0], door[1], boots)
  upTo(boots, 10, bunks)
  upTo(bunks, 12, lookout)
  upTo(lookout, 7, leader)
  boots.gate(bunks.id, 'tr.guard.gym.peak.1')
  bunks.gate(lookout.id, 'tr.guard.gym.peak.2')
  lookout.gate(leader.id, 'tr.guard.gym.peak.3')
  lookout.gate(leader.id, 'tr.guard.gym.peak.4')
})
peak.p.set(9, 27, 's')
peak.thing(9, 27, 'Tussock grass. The Hoggeymon that live up here hide in it out of the wind.')
mapSign(peak, 12, 27, 'THE SUMMIT. On a clear day you can see Pen Town, the sea at the Quay, and the salt shining at Saltpan.')
folk(peak, 'Summit hiker', 22, 20, 'left', 'The Warden’s Hoggeymon have never lost up here. Neither has the wind.', 1)
joinNS(peak, 14, pass, 10)

/* ---------- the road guards ---------- */

// one at each way on, on the near side (trainers.ts GUARDS): Spoke Lane is open from the start
guard(lane, 'tr.guard.millbrook', 14, 1, 'left', mill)
guard(town, 'tr.guard.gravel', 46, 15, 'down', gravel)
guard(quay, 'tr.guard.flats', 19, 48, 'right', flatsRoad)
guard(flatsRoad, 'tr.guard.saltpan', 9, 38, 'right', salt)
guard(town, 'tr.guard.pines', 1, 15, 'down', pines)
guard(pines, 'tr.guard.crag', 1, 11, 'down', crag)
guard(crag, 'tr.guard.pass', 18, 1, 'right', pass)
guard(pass, 'tr.guard.peak', 9, 1, 'right', peak)

/* ---------- Bramble Way, north out of Millbrook, and Fernhollow at its end (December 2026) ---------- */
// The gap between Millbrook (up to level 14) and the pines (from 22): a road of brambles and a pond, then a village
// under giant ferns, with its own trainers, finds from 12 to 22, and the Glowcap Ring.

const bramble = outdoors('hub.route6', 'Bramble Way', 28, 40)
// North from Millbrook to Fernhollow (round 2): a lane between bramble hedges and fields, past the pond and its brook,
// the blackberry thicket and the ruined chapel in its clearing, into the oaks and bracken of the wood.
paintRows(bramble, [
  'ttttttttttttpptttttttttttttt',
  'tggjjjgjjggsppggggggggjjgggt',
  'tgOjjjjjjOggppgggggggjOjjjjt',
  'tgjjjjOjjjjgppggOgggjjjjjOjt',
  'tjjjjjjjjjjgppggggggjjjjjjjt',
  'tjjOjjjjjjjgppggggggjjjjjjjt',
  'tjjjjjjjOjggppppppppjOjjjjjt',
  'tOggjjjg::ggppppppppjjjjjOjt',
  'tgggggg:::::ggggggppggjjjjjt',
  'tggggggg:::gggggOgppggjggggt',
  'tgGGGGGGgggggg:gggppggjjOjjt',
  'tgGggggGggg::::gggppgjjjjjjt',
  'tgGgYgggggg:::::ggppgjjjjjjt',
  'tgGggggGgggg:::gggppggjjjjOt',
  'tggGGggGggee:ggOOgppggjOjjjt',
  'tgggggggggggggggggpphhhhhhht',
  'tggggggghhghhhggggppgggggggt',
  'tgggggggggggggggggppgggggggt',
  'tggggpppppppppppppppgggggggt',
  'tggggpppppppppppppppgggggggt',
  'tOgggppggggggggggggggggggggt',
  'tggggppg:::::ggggggggggggggt',
  'tggggpp::::::gggggggggwwgggt',
  'tggg:pp::::::ggggggggwwwwwgt',
  'tgg::pp:::::::ggggggwwwwwwww',
  'tg:::ppgg:::ggggggggwwwwwwww',
  'tg:::ppggggggggggmmgwwwwwqgt',
  'tg:::ppgggggggggmmmmmggwqggt',
  'tgg::ppgggggggggggmmgggggggt',
  'tOgg:ppgggggggggggggggggggOt',
  'tggggpppppppppgggggggggOgggt',
  'tggggpppppppppgghhhhhghhhhht',
  'tggghhhhhhggppgggVVVVVVVVVgt',
  'ttttggggggggppgggVVVVVVVVVgt',
  'ttttggggggggppgggVVVVVVVVVgt',
  'ttttggggOOggppgggVVVVVVVVVgt',
  'ttttggggggggppgggVVVVVVVVVgt',
  'tgggggggggggppggghhhhhhhhhgt',
  'tgggggggggggppsggggggggggggt',
  'ttttttttttttpptttttttttttttt',
])
bramble.thing(14, 38, 'BRAMBLE WAY. South to Millbrook.', { k: 'map' })
bramble.thing(11, 1, 'BRAMBLE WAY. North to Fernhollow, under the ferns.', { k: 'map' })
bramble.thing(4, 12, 'An old stone cross where the chapel’s altar was. Moss has written over whatever it said.')
trainer(bramble, 'tr.hazel', 14, 28, 'left')
trainer(bramble, 'tr.tansy', 7, 24, 'right')
mill.p.rect(22, 0, 2, 9, 'p')
joinNS(bramble, 12, mill, 22)

const fern = outdoors('hub.fern', 'Fernhollow', 50, 40, 'g', 'P')
let fernTea: Draft | undefined
let fernHerbalist: Draft | undefined
{
  // Fernhollow sits in a bowl in the forest: a stream from a spring in the north-east corner runs across the hollow
  // and down into the pond; the Glowcap Ring in its clearing up the lane, the herbalist out on the bog on a
  // boardwalk, the teahouse by the pond, the grower's house among the ferns
  const p = fern.p
  // the forest round the bowl, deeper in places
  p.rect(1, 1, 48, 1, 'P').rect(1, 1, 1, 38, 'P').rect(48, 1, 1, 38, 'P').rect(1, 38, 48, 1, 'P')
  p.rect(2, 2, 9, 2, 'P').rect(2, 4, 4, 3, 'P').rect(15, 2, 6, 1, 'P').rect(30, 2, 5, 1, 'O').rect(45, 6, 3, 9, 'P')
  p.rect(2, 33, 3, 5, 'P').rect(18, 36, 6, 2, 'P').rect(30, 37, 8, 1, 'O').rect(44, 33, 4, 5, 'P').rect(2, 9, 1, 5, 'O')
  p.set(12, 5, 'O').set(20, 4, 'P').set(33, 4, 'O').set(17, 11, 'O').set(35, 9, 'P').set(10, 28, 'O').set(42, 20, 'O')
  // the spring, the stream across the hollow and down into the pond
  p.rect(40, 2, 4, 2, 'w').set(44, 2, 'k').set(39, 3, 'k')
  p.rect(41, 4, 2, 10, 'w').rect(13, 13, 30, 2, 'w').rect(13, 13, 2, 14, 'w')
  p.rect(4, 26, 12, 6, 'w').rect(5, 25, 8, 1, 'w').rect(6, 32, 7, 1, 'w').set(4, 26, 'g').set(15, 31, 'g')
  // the banks wander: bays and points along the stream, and the pond's edge broken up
  p.rect(18, 15, 3, 1, 'w').rect(31, 12, 3, 1, 'w').set(40, 12, 'w').set(43, 8, 'w').set(15, 19, 'w').set(12, 24, 'w')
  p.set(22, 14, 'g').set(35, 13, 'g').set(41, 9, 'g').set(4, 31, 'g').set(5, 31, 'g').set(15, 26, 'g').set(15, 27, 'g').set(16, 30, 'w').set(3, 28, 'w').set(3, 29, 'w')
  // the bog west of the stream
  p.rect(2, 15, 10, 8, 'm').rect(3, 14, 6, 1, 'm').rect(2, 23, 3, 2, 'm')
  // the lane up from Bramble Way, over the stream to the ring; the square; the way round to the spring
  p.rect(25, 15, 2, 25, 'p').rect(25, 13, 2, 2, '=').rect(25, 10, 2, 3, 'p')
  p.rect(15, 22, 27, 2, 'p').rect(13, 22, 2, 2, '=')
  p.rect(27, 10, 12, 1, 'p').rect(38, 3, 1, 8, 'p')
  // the boardwalk out over the bog to the herbalist's
  p.rect(5, 22, 8, 2, '=').rect(6, 20, 1, 2, '=')
  // the grotto in the east bank, long grass, ferns, flowers round the ring
  p.rect(43, 24, 5, 3, 'C').set(42, 26, 'k').set(47, 27, 'k')
  p.rect(30, 33, 9, 3, ':').rect(32, 32, 5, 1, ':').set(29, 34, ':').rect(5, 35, 7, 2, ':').set(8, 34, ':').rect(18, 16, 5, 3, ':').set(17, 17, ':')
  p.rect(43, 29, 4, 4, 'j').rect(19, 3, 1, 1, 'j').rect(4, 7, 4, 3, 'j').set(8, 8, 'j')
  // the woodcutter's way west from the ring lane, and trees and ferns about the village
  p.rect(10, 10, 15, 1, 'p')
  p.set(21, 18, 'O').set(16, 20, 'P').set(33, 18, 'O').set(29, 20, 'P').set(22, 28, 'O').set(36, 31, 'P').set(15, 36, 'O').set(40, 36, 'P')
  p.rect(29, 4, 6, 2, 'j').set(30, 6, 'j').rect(20, 25, 3, 1, 'j').rect(33, 25, 2, 3, 'j').rect(39, 25, 3, 2, 'j').rect(12, 33, 4, 2, 'j')
  p.set(22, 9, 'F').set(28, 8, 'F').set(21, 7, 'F').set(29, 6, 'F').set(24, 11, 'F').set(27, 11, 'F')
}
{
  const door = house(fern, 16, 26, 7, 3)
  fern.p.rect(19, 30, 1, 3, 'p').rect(19, 32, 6, 1, 'p')
  fernTea = home(fern, door, 'hub.house.tea', 'The teahouse', 'Tea-maker', 'Fern tea. Tastes of the mist. Riders swear it makes them faster. It doesn’t.', (d) =>
    d.p.rect(6, 5, 2, 1, 'T'),
  )
}
{
  const door = house(fern, 36, 16, 6, 3)
  fern.p.rect(39, 20, 1, 2, 'p')
  home(fern, door, 'hub.house.f1', 'A fern-thatched house', 'Fern grower', 'I water them, they grow. They don’t stop. Send help.')
}
{
  const door = house(fern, 3, 16, 6, 3)
  fernHerbalist = home(fern, door, 'hub.house.f2', 'The herbalist’s house', 'Herbalist', 'Everything that glows in the hollow is safe to touch. Nearly everything.')
}
mapSign(fern, 27, 36, 'FERNHOLLOW. Bramble Way south to Millbrook.')
fern.thing(39, 3, 'The spring. The water comes up cold and clear out of the rock, and the ferns lean in to drink.', { k: 'quest', questId: RING, part: 'dew' })
trainer(fern, 'tr.fennel', 34, 23, 'left')
trainer(fern, 'tr.sorrel', 9, 23, 'up')
trainer(fern, 'tr.marrow', 38, 7, 'down')
joinNS(fern, 25, bramble, 12)

/* ---------- past the Summit: the Frostfall, and Skyhold above the clouds (December 2026) ---------- */
// For the strongest: finds from 62 to 74 on the ice, and only epic and legendary ones up at Skyhold.

const frost = outdoors('hub.route7', 'The Frostfall', 52, 22, 'z', 'k')
// East from the Summit to Skyhold (round 2): under the north cliff and over the stream from the Frostfall, a waterfall
// frozen where it fell, its lake iced over but for a hole the spring keeps open, the steaming hot spring in the south,
// snow-laden pines, and the crags with a cave under them before the last stretch to Skyhold.
paintRows(frost, [
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'kCCCCCCCCCCCCCCCCCCCCIIIICCCCCCCCCCCCCCCCCCCCCCCCCCk',
  'kyyCyCCCyCyyCyyCyCyyCIIIIyCyyCCyyCCCCyyyyyCyyCCCCCCk',
  'kyPPPyyyyyyypppppppppp==ppppppppyyyyyyyyykyzzzzPPyyk',
  'kPPPPPyyyyyypppppppppp==ppppppppyyyyyyyyyyyzzPPPPPPk',
  'kPPPPPyyyyyyppyyyyyyyyIIyyyyyyppyyyyyCCCCCyzzPPPPPPk',
  'kyyyyyyyyyyyppyyyyyyyyIIyykyyyppyyyyCCCCCCCCyPPPPPPk',
  'kyyyyyyyyykyppZyyyyyyyIIyyyyyyppyyyyCCCCCCCCyPPPPPyk',
  'kysyyyyyyyyyppyyyyyIyyIIyyyyyyppyyyyCCCCCCCCyyyyyyyk',
  'ppppppppppppppyyyyIIIIIIIIIyyyppyyyyCCCCCCCCyyyyyyyk',
  'ppppppppppppppyyyIIIIIIIIIIyyyppyyyyyyyyyyyCyykyyyyk',
  'kyyyyyzzzzzyyyyyyIIIwwIIIIIIIyppyyyzzzzzzyyyyyyyyyyk',
  'kyyyyzzzzzzzyyyyyIIIwwwIIIIIIkppyyyzzzzzzzzykyyyyyyk',
  'kyyyyzzzzCzyyyyyyyyIIIIIIIyIyyppyykzzzzzzyyyyyyyyyyk',
  'kyyyCCCCCCyyyyyyykyyIyyIyyyyyyppyyyyyyyyyYyyyyysyyyk',
  'kyyyCCCCCCyyyyyyyyyyyyyyyyyyyypppppppppppppppppppppp',
  'kyyyCCCCCCyyyyzzzzzzyyyyyyyyyypppppppppppppppppppppp',
  'kyyyyCyyyyzzzzmmmmmzzzyyyyPyPyyyyyyyyykyyyyPyyyyyyyk',
  'kyzzzzzyyyzzzmmwwwmzzzkyPPPPPPyyzzzzzyyyZZPPPyyPPPyk',
  'kyzzzzzyyyzyzmmmwmmzzzyyPPPPPPyzzzzzzyyyyyyPyyPPPPPk',
  'kyzzzzzyykyyzzzzmzzzzyyyyyyPPyyyyyzzyyyyyyyyyyPPPPyk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
])
frost.thing(2, 8, 'THE FROSTFALL. East to Skyhold. West, back down to the Summit.', { k: 'map' })
frost.thing(47, 14, 'THE FROSTFALL. Skyhold ahead. Nobody comes back the same.', { k: 'map' })
frost.thing(23, 2, 'The Frostfall: a waterfall that froze where it fell. You can hear it still running somewhere inside the ice.')
frost.thing(41, 14, 'A cairn. Every rider who makes it this far adds a stone. It’s taller than you.')
frost.thing(16, 19, 'A hot spring, steaming in the snow. The mud round it is warm. A Hoggeymon has clearly been sleeping in it.')
trainer(frost, 'tr.halvard', 20, 5, 'down')
trainer(frost, 'tr.sigrun', 33, 10, 'left')
joinWE(peak, 9, frost, 9, 2, 'z')

const sky = outdoors('hub.sky', 'Skyhold', 46, 34, 'Q', 'Q')
let skyHut: Draft | undefined
{
  // Skyhold: four crags standing up out of a sea of cloud, joined by rope bridges. The gate crag where the Frostfall
  // comes in, the citadel in the middle with its square and the shop, the arch crag up in the north-east where the
  // bell hangs under the aurora, and the low crag in the south-east with its grotto
  const p = sky.p
  // the gate crag
  p.rect(0, 9, 11, 13, 'z').rect(1, 7, 7, 2, 'z').rect(2, 22, 7, 2, 'z').set(11, 12, 'z').set(11, 13, 'z').set(0, 9, 'Q').set(0, 21, 'Q')
  // the citadel crag
  p.rect(16, 5, 15, 23, 'z').rect(18, 3, 10, 2, 'z').rect(15, 9, 1, 12, 'z').rect(31, 8, 1, 15, 'z').rect(19, 28, 9, 2, 'z')
  p.set(16, 5, 'Q').set(30, 5, 'Q').set(16, 27, 'Q').set(30, 27, 'Q').set(18, 3, 'Q').set(27, 3, 'Q')
  // the arch crag
  p.rect(35, 1, 10, 13, 'z').rect(33, 3, 2, 8, 'z').set(35, 1, 'Q').set(44, 13, 'Q').set(33, 3, 'Q')
  // the low crag
  p.rect(36, 18, 9, 14, 'z').rect(34, 20, 2, 9, 'z').set(36, 18, 'Q').set(44, 31, 'Q').set(34, 28, 'Q')
  // rope bridges over the cloud
  p.rect(11, 15, 5, 2, '=').rect(31, 8, 4, 2, '=').rect(32, 22, 4, 2, '=')
  // roads: in from the Frostfall, across the citadel's square, up to the arch, down to the grotto
  p.rect(0, 15, 11, 2, 'p').rect(16, 15, 15, 2, 'c').rect(20, 13, 8, 6, 'c').rect(23, 6, 2, 7, 'c').rect(25, 8, 6, 2, 'c')
  p.rect(35, 8, 4, 2, 'p').rect(38, 5, 2, 5, 'p').rect(28, 17, 2, 6, 'c').rect(30, 22, 2, 2, 'c').rect(36, 22, 4, 2, 'p').rect(39, 22, 1, 6, 'p')
  // crumbling stone, long grass in the lee of the walls, drifts, ice, the grotto's rock
  p.rect(17, 20, 4, 4, ':').set(21, 21, ':').rect(26, 24, 4, 2, ':').rect(3, 18, 4, 3, ':').rect(41, 9, 3, 3, ':')
  p.set(37, 29, 'k').set(43, 26, 'k').set(17, 7, 'k').set(2, 11, 'k').set(36, 3, 'k')
  p.rect(33, 4, 2, 2, 'y').rect(42, 2, 2, 3, 'y').rect(18, 25, 3, 2, 'y').set(9, 20, 'y').rect(40, 19, 3, 2, 'I')
  p.set(20, 13, 'Z').set(27, 13, 'Z').set(20, 18, 'Z').set(27, 18, 'Z')
  // what's left of the old walls and the gate's two pillars
  p.rect(22, 26, 4, 1, 'G').rect(17, 25, 1, 2, 'G').rect(30, 12, 1, 3, 'G').rect(30, 18, 1, 2, 'G').rect(41, 6, 3, 1, 'G')
  p.set(9, 14, 'Z').set(9, 17, 'Z').set(21, 5, 'Z').set(26, 5, 'Z').set(37, 12, 'Z').set(43, 21, 'Z')
}
{
  const door = house(sky, 2, 10, 6, 3)
  sky.p.rect(5, 14, 1, 1, 'p')
  skyHut = home(sky, door, 'hub.house.sky', 'The last hut', 'Hut keeper', 'Nobody lives up here. I just keep the kettle on in case.')
}
mapSign(sky, 2, 17, 'SKYHOLD. The top of the world. The Frostfall back west.')
sky.thing(40, 28, 'A bell clapper, as long as your arm, half buried in what’s left of the old belfry. It must have fallen with it, years ago.', { k: 'quest', questId: BELL, part: 'clapper' })
// the old belfry that fell off the low crag's edge: a broken ring of its walls, the clapper lying inside
sky.p.rect(38, 27, 2, 1, 'G').rect(41, 27, 2, 1, 'G').rect(38, 28, 2, 1, 'G').rect(41, 28, 2, 1, 'G').rect(38, 29, 5, 1, 'G').set(40, 28, 'k').rect(39, 26, 2, 1, 'p')
trainer(sky, 'tr.vesper', 17, 16, 'right')
trainer(sky, 'tr.aldous', 38, 6, 'down')
joinWE(frost, 15, sky, 15)

guard(mill, 'tr.guard.bramble', 24, 1, 'left', bramble)
guard(bramble, 'tr.guard.fern', 14, 1, 'left', fern)
guard(peak, 'tr.guard.frost', 31, 8, 'down', frost)
guard(frost, 'tr.guard.sky', 50, 13, 'down', sky)

// (last, so nobody added before them changes number)
folk(caves, 'Caver', 24, 12, 'left', 'Whatever lives in the dark patches only comes out for footsteps. Walk slowly.', 1)
folk(caves, 'Lost miner', 4, 4, 'down', 'I came down for the rubble by the pool. Found something with teeth in it instead.')

folk(bramble, 'Blackberry picker', 22, 18, 'left', 'Best blackberries in the country, and the worst thorns. You can’t have one without the other.')
folk(fern, 'Mist watcher', 18, 8, 'down', 'The mist lifted once, in 1962. Everybody panicked.', 1)
folk(fern, 'Forager', 32, 9, 'left', 'The glowcaps light up when something strong walks past. They’ve been bright all week.')
folk(frost, 'Frozen cyclist', 8, 5, 'down', 'I stopped for a photo. That was in March.')
folk(sky, 'Cloud reader', 27, 11, 'left', 'Everything up here is the strongest of its kind. The Warden sends riders up to be humbled.', 1)

/* ---------- the training track and the shops (December 2026) ---------- */
// Added after everything else, with people of their own ids, so no one's id above moves (folk ids are numbered in
// order, and saves use map and people ids).

// Coach Ada's training track, out of the Pen into a building of its own (Ray, 25 December 2026)
const track = room('hub.track', 'The training track', 13, 9, 6)
{
  const door = house(town, 12, 9, 4, 1)
  town.callIt(door, 'track')
  town.p.set(13, 13, 'p')
  enter(town, door[0], door[1], track)
  // the track itself, a lap of rug round the hall, and the bench where the coach writes it all down
  track.p.rect(2, 2, 9, 1, 'r').rect(2, 6, 9, 1, 'r').rect(2, 2, 1, 5, 'r').rect(10, 2, 1, 5, 'r').rect(5, 4, 3, 1, 'b')
  track.person({
    id: 'coach',
    who: 'folk.7',
    name: 'Coach Ada',
    x: 6,
    y: 3,
    dir: 'down',
    says: 'This is the training track. Tell me which moves you want charged and I’ll set you a session of exactly those.',
    action: { k: 'track' },
  })
  track.thing(6, 4, 'Coach Ada’s clipboard. Every rep anyone ever rode here, in tiny writing.', { k: 'track' })
}

/** A town's shop: a counter, shelves, and the shopkeeper who sells Hoggeymon items and everything in the Trough. */
/** Drifts of `ch` over the bare `onto` tiles, as thick as `thick(y)` says row by row, smoothed so they lie in drifts
 * with ragged edges rather than squares or salt and pepper. The same every time (a hash, never Math.random). */
function drifts(d: Draft, onto: string, ch: string, thick: (y: number) => number): void {
  const rows = d.p.rows()
  const noise = (x: number, y: number) => {
    let h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0
    h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0
    return (h % 1000) / 1000
  }
  const smooth = (x: number, y: number) =>
    (noise(x, y) * 2 + noise(x - 1, y) + noise(x + 1, y) + noise(x, y - 1) + noise(x, y + 1)) / 6
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== onto) return
      // smoothed noise bunches near 0.5, so stretch it back out before comparing
      if (Math.min(1, Math.max(0, (smooth(x, y) - 0.5) * 2.4 + 0.5)) < thick(y)) d.p.set(x, y, ch)
    }),
  )
}

function shop(out: Draft, tail: string, x: number, y: number, w: number, doorDx: number, keeper: string, says: string): void {
  const d = room(`hub.shop.${tail}`, 'Shop', 11, 8, 5)
  d.p.rect(1, 1, 9, 1, 's').rect(3, 3, 5, 1, 'T').set(1, 4, 'k').set(9, 4, 'k')
  d.person({ id: `shop.${tail}`, who: 'folk.3', name: keeper, x: 5, y: 2, dir: 'down', says, action: { k: 'shop' } })
  for (const sx of [3, 4, 6, 7]) d.thing(sx, 3, 'The counter. Gels in a jar, Hog balls in a basket.', { k: 'shop' })
  for (const sx of [1, 2, 3, 7, 8, 9]) d.thing(sx, 1, 'Shelves of everything: shakes, bait, bikes, hats. All for Hogbucks.', { k: 'shop' })
  const door = house(out, x, y, w, doorDx)
  out.callIt(door, 'shop')
  out.p.set(door[0], door[1] + 1, out === salt ? '=' : out === crag || out === peak || out === sky ? 'z' : 'p')
  enter(out, door[0], door[1], d)
}
shop(town, 'town', 18, 2, 5, 2, 'Pip', 'Shakes, gels, bait and Hog balls. And everything the Trough sells. All for Hogbucks.')
shop(mill, 'mill', 25, 15, 5, 2, 'Agnes', 'Ride far, spend well. What can I get you?')
shop(quay, 'quay', 27, 2, 5, 2, 'Barnacle Bev', 'Fresh in off the boat: energy gels. Don’t ask which boat.')
shop(salt, 'salt', 11, 7, 6, 2, 'Dusty', 'Last shop before nothing. Stock up.')
shop(crag, 'crag', 17, 18, 6, 3, 'Flint', 'Recovery shakes. The quarry riders go through crates of them.')
shop(peak, 'peak', 3, 3, 6, 2, 'Hollis', 'Everything’s dearer up here. It isn’t, actually. Same prices as everywhere.')
shop(fern, 'fern', 29, 26, 6, 2, 'Moss', 'Scent bait works wonders in the hollow. Things here like the smell.')
shop(sky, 'sky', 17, 9, 5, 2, 'Rime', 'You made it up here. You’ve earned a feed bag.')

/* ---------- Saltmarsh Quay's new streets (25 December 2026) ----------
   Everyone added to a town goes down here, after everyone already in the world, so nobody's id moves. */

/** Gives someone already standing on `d` their part in a side quest (quests.ts). */
function inQuest(d: Draft, name: string, questId: string, part: string): void {
  const i = d.people.findIndex((p) => p.name === name)
  if (i >= 0) d.people[i] = { ...d.people[i]!, action: { k: 'quest', questId, part } }
}
inQuest(lampKeeper, 'Lighthouse keeper', LAMP, 'keeper')
lampKeeper.after('Lighthouse keeper', 'lit', 'We have a lighthouse again. I keep the job, and now the job keeps me up at night.')
inQuest(netMender, 'Net mender', LAMP, 'cloth')
{
  const chandlery = home(
    quay,
    house(quay, 23, 23, 7, 3),
    'hub.house.q4',
    'The chandlery',
    'Chandler',
    'Rope, tar, lamp oil, bulbs, brass. If it goes on a boat, it’s in here somewhere. Probably under the other things.',
  )
  inQuest(chandlery, 'Chandler', LAMP, 'bulb')
}
home(
  quay,
  house(quay, 4, 33, 6, 2),
  'hub.house.q5',
  'The harbourmaster’s',
  'Harbourmaster',
  'Every boat in, every boat out, every rider who rides off the end of the dock. It’s all in the book. That last column is long.',
)
home(
  quay,
  house(quay, 23, 33, 6, 3),
  'hub.house.q6',
  'Gull rescue',
  'Gull nurse',
  'They come in with chips stuck in their throats. Every one of them. Every single day. They never learn, and I love them.',
)
folk(quay, 'Shipwright', 44, 7, 'down', 'Hulls, keels, oars and the odd bike frame. Wood’s wood.', 0, { k: 'quest', questId: LAMP, part: 'belt' })
folk(quay, 'Gull feeder', 47, 11, 'up', 'They know me. Look at them. Every one of them would sell me for a chip.', 1)
folk(quay, 'Market crier', 19, 16, 'down', 'Crab sticks! Not real crab! Rook checked! Crab sticks!')
folk(quay, 'Angler', 54, 18, 'down', 'Caught nothing all week. The eel down by the spit laughs at me. You can tell.')
folk(quay, 'Busker', 25, 11, 'down', 'This one’s about a rider who lost his chain on the cobbles. It’s mostly the chorus.', 1)
folk(quay, 'Holidaymaker', 40, 41, 'up', 'Sand in my shoes, sand in my bike, sand in my sandwich. Ten out of ten.', 2)
folk(quay, 'Gym fan', 48, 26, 'up', 'Rook’s rooms go up and up. Three of his crew in the way before you even see him.')
folk(quay, 'Marsh warden', 8, 42, 'down', 'The saltmarsh is full of things that hide. Walk the long grass and the reeds.', 1)
trainer(quay, 'tr.brin', 38, 7, 'down')
trainer(quay, 'tr.oona', 52, 40, 'left', 1)
trainer(quay, 'tr.pell', 3, 35, 'down')

/* ---------- Millbrook's new streets (25 December 2026) ---------- */

inQuest(widow, 'Miller’s widow', WHEEL, 'widow')
inQuest(ferryman, 'Ferryman', WHEEL, 'grease')
widow.after('Miller’s widow', 'turning', 'Hear that? The wheel. Otto’s mill grinds flour by day again, and riders by night.')
{
  const yard = home(
    mill,
    house(mill, 25, 2, 7, 3),
    'hub.house.mb5',
    'The wheelwright’s',
    'Wheelwright',
    'Wheels for carts, wheels for mills, wheels for bikes once, but they wanted them round. Fussy.',
  )
  inQuest(yard, 'Wheelwright', WHEEL, 'paddle')
}
{
  const forge = home(
    mill,
    house(mill, 26, 34, 6, 2),
    'hub.house.mb6',
    'The smithy',
    'Smith',
    'Horseshoes, hinges, chainrings. If it’s iron and it’s broken, bring it here and stand well back.',
  )
  inQuest(forge, 'Smith', WHEEL, 'pin')
}
home(
  mill,
  house(mill, 30, 15, 5, 2),
  'hub.house.mb7',
  'The bakery',
  'Baker',
  'Flour from the next town over, since the mill stopped. It’s fine. It isn’t Millbrook flour, but it’s fine.',
).after('Baker', 'turning', 'Millbrook flour again, from the mill. Taste that. That’s a loaf with a river in it.')
mill.p.rect(51, 19, 5, 1, 'p')
home(
  mill,
  house(mill, 52, 15, 7, 3),
  'hub.house.mb8',
  'The granary',
  'Granary keeper',
  'Every sack in here is waiting for the mill to turn again. Some of them have been waiting longer than I have.',
).after('Granary keeper', 'turning', 'The mill’s turning, so the sacks are going out at last. I’d got used to them. I talk to the empty spaces now.')
// the boathouse's path out of the mud to Green Lane, and the mill cottages' front path
mill.p.rect(43, 34, 5, 1, 'p').rect(47, 29, 1, 5, 'p').rect(51, 26, 8, 1, 'p')
home(
  mill,
  house(mill, 41, 30, 6, 2),
  'hub.house.mb9',
  'The boathouse',
  'Punter',
  'Punts for hire. Well, punt. The other one sank. Mags says her geese did it. The geese say nothing.',
)
folk(mill, 'Miller’s lad', 47, 9, 'left', 'Otto’s at the top of the mill. Three floors of his crew first. He says it builds character. Mostly it builds queues.', 1)
folk(mill, 'Bunting hanger', 6, 22, 'up', 'Mags wins every race on the green, so the bunting never comes down. Saves me a job.', 1)
folk(mill, 'Gym fan', 12, 20, 'up', 'Gwen’s geese, then Hob’s maze, then Sal, then Mags. Nobody does it first go. Nobody.')
folk(mill, 'Towpath walker', 34, 33, 'right', 'Walk the towpath far enough and you’ll see something in the water meadows that isn’t a duck. Probably.', 1)
folk(mill, 'Apple picker', 50, 22, 'left', 'The orchard grass is full of things that hide. Apples, mostly. Not only apples.')

/* ---------- Pen Town's farm (25 December 2026) ---------- */

home(town, house(town, 16, 33, 6, 2), 'hub.house.farm', 'The farmhouse', 'Farmer Hale', 'Nell runs the gym, I run the farm. The geese answer to neither of us.')
// Nell's three geese, out and about until they're rounded up (the goose round-up, hub/quests.ts)
for (const [n, x, y] of [
  [1, 21, 20],
  [2, 8, 30],
  [3, 34, 6],
] as const)
  town.person({
    id: `goose.town.${n}`,
    who: 'pet:pet.goose',
    name: 'Goose',
    x,
    y,
    dir: 'left',
    wander: 1,
    says: 'Honk.',
    action: { k: 'quest', questId: GEESE, part: `goose${n}` },
  })
town.thing(34, 29, 'The goose green’s gate, tied shut with string. A sign: NELL’S GEESE. ALL THREE OF THEM. ALLEGEDLY.', { k: 'quest', questId: GEESE, part: 'gate' })
folk(town, 'Nell’s farmhand', 36, 27, 'down', 'Nell’s geese are out again. All three. She’ll want them back on the green before dark.', 0, { k: 'quest', questId: GEESE, part: 'nell' })
town.after('Nell’s farmhand', 'geese', 'All three geese on the green, gate tied. Nell says thank you. The geese say nothing, as usual.')
folk(town, 'Scarecrow fan', 9, 28, 'down', 'That field’s full of things that hide. The scarecrow doesn’t scare any of them. I’ve asked it to try harder.', 1)

/* ---------- Saltpan's land yacht club (25 December 2026) ---------- */

salt.p.rect(39, 9, 1, 3, '=')
home(
  salt,
  house(salt, 36, 5, 8, 3),
  'hub.house.yacht',
  'The land yacht club',
  'Club steward',
  'Members only. There are three members. Two of them are geese. Wren’s, I think.',
)
folk(salt, 'Commodore Pell', 41, 10, 'down', 'Lost a whole yacht in the big blow. Who loses a yacht in a desert? A commodore, that’s who.', 0, {
  k: 'quest',
  questId: YACHT,
  part: 'commodore',
})
salt.after('Commodore Pell', 'yacht', 'The Salt Hog, back on her wheels. Best-kept yacht in any desert. Only yacht in any desert, but still.')
inQuest(saltRaker, 'Salt raker', YACHT, 'sail')
inQuest(hermitHut, 'Hermit', YACHT, 'wheel')
folk(salt, 'Salt-pan walker', 12, 30, 'left', 'The pans go pink in summer. Something in the brine. Something else in the brine eats it.', 1)

/* ---------- Crag End's east end and the lampman (26 December 2026) ---------- */

{
  const lampRoom = home(
    crag,
    house(crag, 42, 4, 6, 2),
    'hub.house.c3',
    'The lamp room',
    'Lampman',
    'Thirty years I lit those caves. Then the dynamo seized.',
    (d) => d.p.set(9, 6, 'k'),
  )
  crag.p.rect(44, 8, 1, 6, 'p')
  inQuest(lampRoom, 'Lampman', LAMPS, 'lampman')
  lampRoom.after('Lampman', 'caves', 'Thirty years I lit those caves, and now they’re lit again. I go down just to look at them.')
}
{
  home(
    crag,
    house(crag, 43, 18, 6, 3),
    'hub.house.c4',
    'The quarry office',
    'Quarry clerk',
    'Tons cut this week: none. Tons cut last week: none. Brannock says the quarry’s for training now. I still fill in the form.',
  )
  crag.p.set(46, 22, 'p')
}
// paths from the gym's and the shop's doors down to the rim road
crag.p.set(7, 22, 'p').set(20, 22, 'p')
inQuest(cragForge!, 'Smith', LAMPS, 'oil')
inQuest(crag, 'Old climber', LAMPS, 'mantles')
folk(crag, 'Block cutter', 7, 28, 'right', 'Brannock had us cut the ledges into steps so the climbers would have somewhere to suffer.', 1)
folk(crag, 'Ledge walker', 30, 34, 'left', 'Back and forth, back and forth, all the way down. Good for the legs. Bad for the temper.', 1)
folk(crag, 'Pool watcher', 20, 40, 'up', 'The rain fills the pit every spring. Something in the pool blinks up at you if you look long enough.')

/* ---------- the Summit's bothy (26 December 2026) ---------- */

{
  const bothy = home(
    peak,
    house(peak, 23, 5, 6, 3),
    'hub.house.p1',
    'The bothy',
    'Bothy keeper',
    'Anyone caught out on the top can sleep here. Nobody’s been caught out since the stove went. They just don’t come up.',
    (d) => d.thing(8, 1, 'The bothy stove.', { k: 'quest', questId: STOVE, part: 'stove' }),
  )
  inQuest(bothy, 'Bothy keeper', STOVE, 'keeper')
  bothy.after('Bothy keeper', 'warm', 'The stove’s going again, so they come up again. I’ve had four riders and a goat this week.')
}
inQuest(peak, 'Summit hiker', STOVE, 'kettle')
peak.p.set(2, 20, 'Z')
peak.thing(2, 20, 'An old supply cache, its lid frozen shut. A label: SUMMIT RESCUE. DO NOT EAT THE TINS.', { k: 'quest', questId: STOVE, part: 'coil' })
folk(peak, 'Windblown rider', 20, 25, 'right', 'Three switchbacks, they said. It’s three switchbacks the way a hog is three pigs.', 1)
folk(peak, 'Cairn builder', 26, 3, 'down', 'Everyone who rides up adds a stone. I add two. One for the rider who said they would and didn’t.')

// Skyhold's bell (quests.ts BELL): the bell keeper by the arch asks, the hut keeper has rope
folk(sky, 'Bell keeper', 36, 9, 'right', 'The bell under the arch hasn’t rung in years. The lights only come when it rings.', 0, { k: 'quest', questId: BELL, part: 'keeper' })
sky.after('Bell keeper', 'aurora', 'The bell rings again, and the lights come every night now. I’ve stopped sleeping. Worth it.')
inQuest(skyHut!, 'Hut keeper', BELL, 'rope')

// Skyhold's keepers' hall, on the citadel below the square
{
  const door = house(sky, 21, 20, 6, 3)
  sky.p.rect(24, 24, 5, 1, 'c').rect(28, 23, 1, 2, 'c')
  home(sky, door, 'hub.house.sky2', 'The keepers’ hall', 'Hall steward', 'Every keeper of Skyhold is painted on these walls. There are eleven. The twelfth frame is empty. It has your size written on it.')
}
// Skyhold's shop, down onto the square
sky.p.rect(19, 13, 1, 2, 'c')
// Spoke Lane's lengthsman, in the cottage by the lane
home(lane, house(lane, 19, 2, 5, 2), 'hub.house.lane', 'The lengthsman’s cottage', 'Lengthsman', 'I keep the lane. The hedges, the ditches, the potholes. Mostly the potholes. Riders have opinions about potholes.')
// Fernhollow's woodcutter, up the west path from the ring
{
  const door = house(fern, 7, 6, 6, 3)
  home(fern, door, 'hub.house.f3', 'The woodcutter’s hut', 'Woodcutter', 'I only cut the ferns that fall over. They never fall over. I haven’t cut anything in eleven years.')
}
// Fernhollow's glowcap ring (quests.ts RING): the herbalist asks, the forager has spores, the tea-maker moss
inQuest(fernHerbalist!, 'Herbalist', RING, 'herbalist')
inQuest(fernTea!, 'Tea-maker', RING, 'moss')
inQuest(fern, 'Forager', RING, 'spores')
// the shop's path down to the lane
fern.p.rect(27, 31, 5, 1, 'p').set(31, 30, 'p')

// snow lying thick on the plateau and thinning down the switchbacks, in drifts with ragged edges (only over bare
// scree, after every building and path is down, so never a path, a wall or a doorstep)
// the shop's step down to the path (set after the shop is built)
peak.p.set(5, 7, 'p')
drifts(peak, 'z', 'y', (y) => (y < 4 ? 0.85 : y < 8 ? 0.5 : y < 15 ? 0.22 : y < 21 ? 0.1 : 0))

/* ---------- all of it ---------- */

const OUTDOORS = [town, lane, mill, gravel, quay, flatsRoad, salt, pines, crag, pass, peak, bramble, fern, frost, sky]
// each town's landmark stands on tiles nobody walks through, and says its piece from the tile under its middle
for (const l of LANDMARKS) {
  const d = OUTDOORS.find((o) => o.id === l.map)
  if (!d) continue
  d.p.rect(l.x, l.y, l.w, l.h, 'X')
  d.thing(
    l.x + Math.floor(l.w / 2),
    l.y + l.h - 1,
    l.says,
    l.kind === 'lighthouse'
      ? { k: 'quest', questId: LAMP, part: 'tower' }
      : l.kind === 'waterwheel'
        ? { k: 'quest', questId: WHEEL, part: 'wheel' }
        : l.kind === 'landyacht'
          ? { k: 'quest', questId: YACHT, part: 'yacht' }
          : l.kind === 'dynamo'
            ? { k: 'quest', questId: LAMPS, part: 'dynamo' }
            : l.kind === 'glowcaps'
              ? { k: 'quest', questId: RING, part: 'ring' }
              : l.kind === 'aurora'
                ? { k: 'quest', questId: BELL, part: 'bell' }
                : undefined,
  )
}

// where Hoggeymon hide besides the long grass: a patch of each habitat the map has
for (const d of OUTDOORS) paintHiding(d, MAP_HABITATS[d.id] ?? [])

// what's left about the place (props.ts): only on plain grass, paving or sand, so none shuts a road, a door or a patch
// where Hoggeymon hide; one that doesn't fit is left out, and town.test.ts says so
for (const pr of PROPS) {
  const d = OUTDOORS.find((o) => o.id === pr.map)
  if (!d) continue
  const [w, h] = PROP_SIZE[pr.kind]
  const rows = d.p.rows()
  let fits = true
  for (let y = pr.y; y < pr.y + h; y++) for (let x = pr.x; x < pr.x + w; x++) if (!'gc_'.includes(rows[y]?.[x] ?? '#')) fits = false
  if (!fits) continue
  d.p.rect(pr.x, pr.y, w, h, 'X')
  if (pr.says) d.thing(pr.x + Math.floor(w / 2), pr.y + h - 1, pr.says)
}

// what hangs on the rooms' walls (inside.ts) says its piece when you face it from the floor under it
for (const bit of WALL_BITS) {
  const d = ROOMS.find((r) => r.id === bit.map)
  if (!d) continue
  // nothing hangs over a window: the wall goes plain behind it (a banner reaches a tile either side)
  for (const x of [bit.x - 1, bit.x, bit.x + 1]) if (d.p.rows()[0]?.[x] === 'x') d.p.set(x, 0, '#')
  if (!bit.says) continue
  if (INSIDE[d.p.rows()[1]?.[bit.x] ?? '#']?.walk) d.thing(bit.x, 0, bit.says)
}

/* ---------- the paddock behind the Pen (paddock.ts): every Hoggeymon you've caught, out at once ---------- */

const paddock = field(PADDOCK_ID, 'The paddock', PADDOCK_W, PADDOCK_H, PADDOCK_IN.x)
{
  const p = paddock.p
  // the gate is a door back into the Pen, first so the paddock belongs to the Pen (and the Pen to the town)
  paddock.door(PADDOCK_IN.x, PADDOCK_H - 1, 'hub.pen', 5, 1, 'down')
  penHome.p.set(5, 0, 'D')
  penHome.door(5, 0, PADDOCK_ID, PADDOCK_IN.x, PADDOCK_IN.y, 'up')
  penHome.thing(5, 1, 'The back door. The paddock’s out there, and so is everyone you’ve caught.')
  // the barn they sleep in, its trough and hay, a pond, a few oaks for shade and a path from the gate
  house(paddock, 3, 2, 7, 3, true)
  p.rect(PADDOCK_IN.x, PADDOCK_H - 4, 1, 2, 'p').rect(3, 6, 7, 1, 'p')
  p.rect(11, 3, 3, 1, 'U').rect(11, 5, 2, 1, 'h')
  p.rect(26, 3, 6, 3, 'w').rect(25, 2, 1, 5, 'F').rect(32, 2, 1, 5, 'F')
  p.set(4, 12, 'O').set(31, 12, 'O').set(8, 18, 'O').set(29, 19, 'O').set(18, 3, 'O')
  p.rect(2, 20, 4, 1, 'F').rect(30, 21, 4, 1, 'F')
  paddock.thing(6, 5, 'The barn. Whoever has no room in the field sleeps in here.')
  paddock.thing(12, 3, 'The water trough. Somebody has been paddling in it.')
  p.set(PADDOCK_IN.x + 1, PADDOCK_H - 3, 's')
  paddock.thing(PADDOCK_IN.x + 1, PADDOCK_H - 3, 'THE PADDOCK. Everyone you’ve caught, out to stretch their legs. Fen asks that you shut the gate.')
}
ROOMS.push(paddock)

/** Every place: the towns, the roads, and every room you can walk into. */
export const PLACES: readonly HubPlace[] = [...OUTDOORS, ...ROOMS].map((d) => d.place())

/** The towns, for the world map and for getting about: where you arrive in each. */
export const TOWNS: readonly { readonly map: string; readonly x: number; readonly y: number }[] = [
  { map: 'hub.town', x: 23, y: 22 },
  { map: 'hub.millbrook', x: 22, y: 21 },
  { map: 'hub.quay', x: 16, y: 10 },
  { map: 'hub.saltpan', x: 19, y: 13 },
  { map: 'hub.crag', x: 21, y: 16 },
  { map: 'hub.peak', x: 14, y: 11 },
  { map: 'hub.fern', x: 25, y: 25 },
  { map: 'hub.sky', x: 23, y: 16 },
]
