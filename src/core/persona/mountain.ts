// What the coach says on a mountain climbed on foot, Everest the first (core/journeys/expedition.ts): a line for every
// landmark, up, at the top and down, and something to say on the stretch above or below each. They're about the place,
// so any coach can say them in their own voice, and they take the place of the lines a coach has for towns and borders.
// `place` is the landmark just reached, or last passed; `climb` is up, top or down. Every fact in them is the real
// mountain's.
import type { PersonaPack } from './types'
import { PackBuilder, eq } from './packs/dsl'

const b = new PackBuilder('mountain')
const UP = eq('climb', 'up')
const DOWN = eq('climb', 'down')

/** A landmark's lines: as it's reached, then for the stretch after it. */
function at(place: string, way: typeof UP, reached: readonly string[], after: readonly string[]): void {
  const here = [eq('place', place), way]
  b.add('journey_milestone', reached.map((t) => [1, t] as const), here)
  b.add('idle_banter', after.map((t) => [1, t] as const), here)
}

at(
  'Khumbu Icefall',
  UP,
  ['The Khumbu Icefall. Everything here is moving, so keep moving too.', 'Here’s the icefall. Clip in, follow the rope, and don’t stop to admire the ladders.'],
  ['This ice slides downhill about a metre a day. You’re going the other way, and faster.', 'Climbers cross this before the sun gets to it. Steady legs, steady feet.', 'Ladders ahead. Look at the far side, not at what’s under you.'],
)
at('Camp 1', UP, ['Camp 1. The icefall is behind you. Nobody up here takes that for granted.', 'Camp 1, at the top of the icefall. Good. Now it opens out.'], ['Snow over deep cracks along here. That’s what the rope is for.'])
at(
  'Western Cwm',
  UP,
  ['The Western Cwm. They call it the Valley of Silence. I’ll try.', 'Into the Western Cwm. Walls on three sides, and a long white floor.'],
  ['On a still day this valley cooks. Snow on every side and nowhere for the heat to go.', 'It looks close. It isn’t. Pick a rhythm and keep it.', 'That’s Nuptse on your right and Everest on your left. You’re walking between them.'],
)
at('Camp 2', UP, ['Camp 2. Last proper meal for a while. Have a drink.', 'Camp 2. This is where the climb stops being a walk.'], ['The Lhotse Face is the wall in front of you. You’re going up it.'])
at(
  'Lhotse Face',
  UP,
  ['The Lhotse Face. More than a kilometre of blue ice, and the rope goes straight up it.', 'Here’s the Lhotse Face. Small steps. Lean in and let your legs do it.'],
  ['Kick, step, breathe. Kick, step, breathe. That’s all there is on this wall.', 'Don’t look for the top of this. Look for the next ten steps.', 'Lhotse is the fourth highest mountain there is, and you’re only using it as a ladder.'],
)
at('Camp 3', UP, ['Camp 3. Tents on ledges cut into the ice. Nobody sleepwalks here.', 'Camp 3. From here on, people wear oxygen. You’ve got lungs and a fan.'], ['Most climbers put a mask on about here. You can hear why.', 'The rope bends left soon. That’s the Yellow Band coming.'])
at('Yellow Band', UP, ['The Yellow Band. This rock was the bottom of a sea once.', 'That’s the Yellow Band. Crampons on stone. Listen to them scratch.'], ['You’re climbing old sea floor, more than seven and a half kilometres up. Take a second with that.'])
at('Geneva Spur', UP, ['The Geneva Spur. The Swiss named it in 1952. Up and over.', 'The Geneva Spur. Black rock, short and steep. Then the South Col.'], ['Over this and you’ll see the top for the first time in hours.'])
at(
  'South Col',
  UP,
  ['The South Col. Camp 4. There’s the top, and it still looks far.', 'The South Col. Wind, empty bottles, and the last tents on the route.'],
  ['Just above here is eight thousand metres. Nobody stays long past that, so let’s not.', 'Climbers leave here in the dark to reach the top by morning. You get to do it in daylight.'],
)
at('The Balcony', UP, ['The Balcony. A flat spot the size of a living room. Enjoy it.', 'The Balcony. People change bottles here. You can change your grip.'], ['It’s the ridge from here. One line, all the way up.'])
at('South Summit', UP, ['The South Summit. It feels like the top. It isn’t. Look up.', 'South Summit. One ridge and one rock step to go.'], ['A long way down on both sides. Eyes on the boots in front.'])
at('Hillary Step', UP, ['The Hillary Step. Hillary and Tenzing got up this in 1953. Your turn.', 'The Hillary Step. Hands on the rock and push. The top is right behind it.'], ['No more walls. Just walk. You’re nearly out of mountain.'])

b.add(
  'journey_milestone',
  [
    [1, 'That’s it. There is no more up. You’re standing on the highest place on Earth.'],
    [1, 'The summit of Everest. Look around. Everything you can see is below you.'],
    [1, 'The top of the world, on your own legs. Take it in. Then we get you home.'],
  ],
  [eq('milestoneKind', 'summit')],
)
b.add(
  'journey_milestone',
  [
    [1, 'Base Camp. Up Everest and back down in one ride. I’ve got nothing to add to that.'],
    [1, 'You’re back. Base Camp, all in one piece. Sit down. You’ve earned the chair.'],
    [1, 'Back at Base Camp. The mountain’s still there. You just don’t have to be.'],
  ],
  [eq('milestoneKind', 'finish')],
)
b.add('idle_banter', [[1, 'The top is only halfway. Getting down is the other half.'], [1, 'Down the same rope, slowly. Nobody gets a medal for rushing this bit.']], [eq('climb', 'top')])

at('Hillary Step', DOWN, ['Back down the Hillary Step. Face the rock and feel for each foothold.', 'The Hillary Step again. It’s harder to see your feet this way round.'], ['Stay tight to the rope on this ridge.'])
at('South Summit', DOWN, ['South Summit, going down. The hard part’s done. The long part isn’t.', 'The South Summit again. There’s more air with every step from here.'], ['Tired legs trip. Keep them turning and keep them tidy.'])
at('The Balcony', DOWN, ['The Balcony, on the way down. Breathe. It’s already getting easier.', 'Back at the Balcony. Same flat spot, better mood.'], ['That’s the South Col down there, with the tents. Aim for it.'])
at('South Col', DOWN, ['The South Col again. Camp 4. Every breath has more in it now.', 'South Col. You could stop here. Let’s not.'], ['You’re under eight thousand metres again. Your body has noticed.'])
at('Geneva Spur', DOWN, ['The Geneva Spur, top first this time. Mind the rock.', 'Down the Geneva Spur. Short steps, weight back.'], ['Lhotse’s wall is next, all of it, downhill.'])
at('Yellow Band', DOWN, ['The Yellow Band, from above. Crampons on stone again.', 'Yellow Band. Back down to the sea floor.'], ['Steep and icy from here. Let the rope do some of it.'])
at('Camp 3', DOWN, ['Camp 3, going down. Those ledges look even smaller from up here.', 'Camp 3. Halfway down the wall. Keep it steady.'], ['The valley floor’s getting closer. Don’t race it.'])
at('Camp 2', DOWN, ['Camp 2. Off the wall. Flat ground never felt so good.', 'Camp 2 again. Someone’s got soup on. Keep walking.'], ['It’s a long gentle walk out now. Spin it easy and look up at what you did.'])
at('Western Cwm', DOWN, ['The Western Cwm again, and downhill this time. Lovely.', 'Back through the Valley of Silence. You’re allowed to sing.'], ['Everest’s over your shoulder. You were up there.'])
at('Camp 1', DOWN, ['Camp 1. One more obstacle, and it’s the one that moves.', 'Camp 1, going down. Drink something before the icefall.'], ['Icefall next. It’s had time to rearrange itself.'])
at('Khumbu Icefall', DOWN, ['The top of the icefall. Last hard thing. Quick and careful.', 'The Khumbu Icefall, downhill. Same ladders. Don’t rush them.'], ['Nearly everyone is tired here, and the ice doesn’t care. Stay sharp.', 'You can see the tents at Base Camp from here. That’s home.'])
at('Foot of the icefall', DOWN, ['Out of the icefall. You can breathe out now.', 'That’s the icefall done, both ways. Base Camp’s just over there.'], ['A few hundred metres of rubble, and then tea.'])

// before the first landmark, and anywhere
b.add('idle_banter', [[1, 'Base Camp to the top is a long way up. Start slower than you want to.'], [1, 'This is the warm-up. The mountain doesn’t count it, but your legs will.']], [eq('climb', 'start')])
for (const way of [UP, DOWN])
  b.add(
    'idle_banter',
    [
      [1, 'In Nepal it’s Sagarmatha. In Tibet it’s Chomolungma. Today it’s yours.'],
      [1, 'Hillary and Tenzing stood on top on the 29th of May, 1953. No trainer, no fan.'],
      [1, 'There are sea fossils in the rock at the top of this mountain. It used to be under water.'],
      [1, 'Look behind you now and then. You don’t get this view from a couch.'],
      [1, 'One rope, one step, one breath. Same as ten minutes ago. Still works.'],
      [1, 'If you’re cold, pedal harder. If you’re hot, well, you’re pedaling.'],
      [1, 'How’s the breathing? Slow it down. Long breaths out.'],
      [1, 'Have a drink. Thin air dries you out, and so does a trainer.'],
    ],
    [way],
  )

export const MOUNTAIN: PersonaPack = {
  meta: { id: 'mountain', name: 'The mountain', tagline: 'What any coach says on Everest.' },
  lines: b.build(),
}
