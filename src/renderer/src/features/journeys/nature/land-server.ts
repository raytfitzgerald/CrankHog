import {
  bakeShade, buildTile, countryOf, decodeLand, Land, noisePicture, plant, plantColours, type Country, type PlantColours, type PlantKind, type RoadPath,
  type Shade, type Tile, type TileKey,
} from '@core/nature'

// Works out a country's ground, light and plants when asked, away from the page
// so a ride never waits for it (land-worker.ts), or on the page where a worker
// won't start.

export type LandAsk =
  | { type: 'load'; courseId: string; file: Uint8Array<ArrayBuffer>; road: RoadPath; golden: boolean }
  /** The light of the day, or of its end: everything planted is for the light it was asked in. */
  | { type: 'light'; golden: boolean }
  | { type: 'tile'; id: number; key: TileKey }
  | { type: 'plant'; id: string; kind: PlantKind; i: number; j: number }

export type LandReply =
  | { type: 'noise'; px: Uint8Array<ArrayBuffer>; size: number }
  | { type: 'light'; golden: boolean; shade: Shade }
  | { type: 'tile'; id: number; tile: Tile }
  | { type: 'plant'; id: string; golden: boolean; plants: Float32Array<ArrayBuffer> }
  | { type: 'failed'; why: string }

const NOISE_PX = 1024

export function landServer(reply: (r: LandReply, handOver: ArrayBuffer[]) => void): (ask: LandAsk) => void {
  let country: Country | null = null
  let land: Land | null = null
  let shade: Shade | null = null
  let golden = false
  let colours: PlantColours | null = null

  const light = (end: boolean) => {
    if (!country || !land) return
    golden = end
    const look = end ? country.golden : country.look
    colours = plantColours(look)
    shade = bakeShade(land.grid, land.n, land.cellM, look.sunAz, look.sunEl)
    // a copy: the plants are shaded from this one
    reply({ type: 'light', golden, shade: { ...shade, px: shade.px.slice() } }, [])
  }

  return (ask) => {
    try {
      if (ask.type === 'load') {
        country = countryOf(ask.courseId)
        if (!country) throw new Error(`No country for ${ask.courseId}`)
        land = new Land(country, decodeLand(ask.file, country.cells, country.boxM / country.cells), ask.road)
        light(ask.golden)
        const px = noisePicture(NOISE_PX)
        reply({ type: 'noise', px, size: NOISE_PX }, [px.buffer])
      } else if (ask.type === 'light') light(ask.golden)
      else if (!land || !country || !shade || !colours) return
      else if (ask.type === 'tile') {
        const tile = buildTile(land, ask.key)
        reply({ type: 'tile', id: ask.id, tile }, [tile.position.buffer, tile.normal.buffer, tile.about.buffer] as ArrayBuffer[])
      } else {
        const plants = plant(ask.kind, ask.i, ask.j, land, shade, golden ? country.golden : country.look, colours)
        reply({ type: 'plant', id: ask.id, golden, plants }, [plants.buffer])
      }
    } catch (e) {
      reply({ type: 'failed', why: e instanceof Error ? e.message : String(e) }, [])
    }
  }
}
