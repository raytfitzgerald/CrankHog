import {
  bakeShade, bakeSun, buildTile, countryOf, coverPicture, decodeLand, Land, landBytes, lookAt, noisePicture, plant, plantColours, type Builder, type Country, type CountryHour, type Cover, type PlantColours, type PlantKind, type RoadPath,
  type Part, type Shade, type Tile, type TileKey,
} from '@core/nature'

// Works out a country's ground, light and plants when asked, away from the page
// so a ride never waits for it (land-worker.ts), or on the page where a worker
// won't start.

export type LandAsk =
  | { type: 'load'; courseId: string; file: Uint8Array<ArrayBuffer>; rock?: Uint8Array<ArrayBuffer>; road: RoadPath; hour: CountryHour }
  /** The light of another hour: everything planted is for the light it was asked in. */
  | { type: 'light'; hour: CountryHour }
  /** The sun's gone on a little: where its shadows fall now. */
  | { type: 'sun'; hour: CountryHour; az: number; el: number; softM?: number }
  | { type: 'tile'; id: number; key: TileKey }
  | { type: 'plant'; id: string; kind: PlantKind | (string & {}); i: number; j: number }
  /** A piece of the country's own scenery (countries.ts `builds`). */
  | { type: 'part'; id: string }

export type LandReply =
  | { type: 'noise'; px: Uint8Array<ArrayBuffer>; size: number }
  | { type: 'light'; hour: CountryHour; shade: Shade }
  | { type: 'sun'; hour: CountryHour; lit: Uint8Array<ArrayBuffer> }
  | { type: 'cover'; cover: Cover }
  | { type: 'tile'; id: number; tile: Tile }
  | { type: 'plant'; id: string; hour: CountryHour; plants: Float32Array<ArrayBuffer> }
  | { type: 'part'; id: string; hour: CountryHour; part: Part | null }
  | { type: 'failed'; why: string }

const NOISE_PX = 1024
const COVER_PX = 1024

export function landServer(reply: (r: LandReply, handOver: ArrayBuffer[]) => void): (ask: LandAsk) => void {
  let country: Country | null = null
  let land: Land | null = null
  let shade: Shade | null = null
  let hour: CountryHour = 'day'
  let colours: PlantColours | null = null
  let build: Builder | null = null

  const light = (at: CountryHour) => {
    if (!country || !land) return
    hour = at
    const look = lookAt(country, hour)
    colours = plantColours(look)
    shade = bakeShade(land.grid, land.n, land.cellM, look.sunAz, look.sunEl, look.low?.softM ?? country.softM)
    // a copy: the plants are shaded from this one
    reply({ type: 'light', hour, shade: { ...shade, px: shade.px.slice() } }, [])
  }

  return (ask) => {
    try {
      if (ask.type === 'load') {
        country = countryOf(ask.courseId)
        if (!country) throw new Error(`No country for ${ask.courseId}`)
        const extra = country.unpack?.(ask.file.subarray(landBytes(country.cells))) ?? null
        land = new Land(country, decodeLand(ask.file, country.cells, country.boxM / country.cells), ask.road, extra)
        build = ask.rock && country.builds ? country.builds(ask.rock, land) : null
        light(ask.hour)
        const px = noisePicture(NOISE_PX)
        reply({ type: 'noise', px, size: NOISE_PX }, [px.buffer])
        const cover = coverPicture(land, COVER_PX)
        if (cover) reply({ type: 'cover', cover }, [cover.px.buffer])
      } else if (ask.type === 'light') light(ask.hour)
      else if (ask.type === 'sun') {
        if (!land) return
        const lit = bakeSun(land.grid, land.n, land.cellM, ask.az, ask.el, ask.softM)
        reply({ type: 'sun', hour: ask.hour, lit }, [lit.buffer])
      }
      else if (!land || !country || !shade || !colours) return
      else if (ask.type === 'tile') {
        const tile = buildTile(land, ask.key)
        reply({ type: 'tile', id: ask.id, tile }, [tile.position.buffer, tile.normal.buffer, tile.about.buffer, ...(tile.index ? [tile.index.buffer] : [])] as ArrayBuffer[])
      } else if (ask.type === 'part') {
        const part = build?.(ask.id, lookAt(country, hour)) ?? null
        reply({ type: 'part', id: ask.id, hour, part }, part ? [part.pos.buffer, part.nor.buffer, part.along.buffer, part.about.buffer, part.index.buffer] : [])
      } else {
        const look = lookAt(country, hour)
        const plants = country.grows
          ? country.grows.plant(ask.kind, ask.i, ask.j, land, shade, look)
          : plant(ask.kind as PlantKind, ask.i, ask.j, land, shade, look, colours)
        reply({ type: 'plant', id: ask.id, hour, plants }, [plants.buffer])
      }
    } catch (e) {
      reply({ type: 'failed', why: e instanceof Error ? e.message : String(e) }, [])
    }
  }
}
