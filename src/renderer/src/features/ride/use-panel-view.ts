import { isExpedition } from '@core/journeys/expedition'
import { courseTickOf, useRide, viewTickOf } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { panelChoice, panelViews, realMapAllowed, type PanelView } from './ride-views'

/**
 * The views this ride can show, the one on screen (null: nothing to show), whether its map is the real one (`tiles`), and
 * whether its 3D is made up on the device (`made`, where the choice is kept as `madeView`).
 */
export function usePanelView(): { views: PanelView[]; shown: PanelView | null; tiles: boolean; made: boolean } {
  const chosen = useSettings((s) => s.journeys.view)
  const madeView = useSettings((s) => s.journeys.madeView)
  const realMap = useSettings((s) => s.journeys.realMap)
  // a journey, or a route ride of a real road: its course, once the ride's first tick has put the rider on it
  const course = useRide((s) => (courseTickOf(s) ? s.journeyCourse : null))
  // a mountain climbed on foot has no road to ride along: only its own country in 3D
  const rideAlong = useSettings((s) => s.coach.rideAlong !== 'off') && !(course && isExpedition(course))
  // every ride has a road to draw in 3D, once it's started
  const road = useRide((s) => viewTickOf(s) !== null)
  // a nature route is on no map: only its own country in 3D, and the Pixel Road
  const nature = course?.kind === 'nature'
  const tiles = course !== null && !nature && realMapAllowed(realMap, course.id, course.public)
  const { views, shown, made } = panelChoice({ views: panelViews({ rideAlong, journey: course !== null && !nature, road }), tiles, nature, view: chosen, madeView, rideAlong })
  return { views, shown, tiles, made }
}
