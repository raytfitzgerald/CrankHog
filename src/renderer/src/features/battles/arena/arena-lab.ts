// The arena lab (dev only, /arena-lab.html on `npm run dev:web`): any two pets in any arena, playing any move, with no
// bout behind it. The address picks what's shown (?theme=ice&me=pet.dog&foe=pet.dragon, meName=… for a long name,
// fill=1 for the town's window), so a view can be opened again.
import '../../../brand/fonts'
import '../../../styles.css'
import type { ArenaPet } from '@core/battles/arena-script'
import { MOVES } from '@core/battles/moves'
import { EVERY_KIND as PET_KINDS, petKind } from '@core/battles/pets'
import { ARENA_THEMES } from './arenas'
import { stagePet } from './pet-sprite'
import { createArena } from './stage'

const q = new URLSearchParams(location.search)
const pick = (key: string, fallback: string) => q.get(key) ?? fallback
const theme = pick('theme', 'pen')
const pet = (key: string, fallback: string, pct: number): ArenaPet => {
  const k = petKind(pick(key, fallback)) ?? PET_KINDS[0]!
  return {
    id: k.id,
    name: q.get(`${key}Name`) ?? k.name,
    type: k.type,
    level: 20,
    pct,
  }
}
const me = pet('me', 'pet.dog', 100)
const foe = pet('foe', 'pet.dragon', 72)

const root = document.getElementById('root')!
const canvas = document.createElement('canvas')
canvas.className = 'block aspect-video'
canvas.style.width = `${pick('w', '896')}px`
root.append(canvas)

// ?fill=1 draws it as the town's fight window does: raised over the box, the name cards smaller
const fill = q.get('fill') === '1'
const stage = createArena(canvas, {
  theme,
  ...(fill ? { lift: 24, plateScale: 0.68 } : {}),
  petView: stagePet,
  moveName: (id) => MOVES.find((m) => m.id === id)?.name,
})
stage.setPets(stagePet(me), stagePet(foe))

const bar = document.createElement('div')
bar.className = 'flex flex-wrap gap-2 p-2 text-ink'
root.append(bar)
const choose = (key: string, options: readonly { id: string; name: string }[], value: string) => {
  const s = document.createElement('select')
  s.className = 'bg-panel text-ink'
  for (const o of options) s.add(new Option(o.name, o.id, false, o.id === value))
  s.onchange = () => {
    q.set(key, s.value)
    location.search = q.toString()
  }
  bar.append(s)
}
choose('theme', ARENA_THEMES, theme)
choose('me', PET_KINDS, me.id)
choose('foe', PET_KINDS, foe.id)
const play = (move: string, side: 'a' | 'b' = 'a') =>
  stage.play(
    [
      {
        k: 'move',
        side,
        move,
        clean: 1,
        hits: [{ damage: 24, eff: 1, blocked: false, pct: 48 }],
        reflect: null,
        heal: null,
        effects: [],
      },
    ],
    'a',
  )
for (const m of MOVES) {
  const b = document.createElement('button')
  b.className = 'rounded bg-panel px-2 text-sm'
  b.textContent = m.name
  b.onclick = () => void play(m.id)
  bar.append(b)
}
Object.assign(window, { arenaLab: { play, moves: MOVES.map((m) => m.id) } })
