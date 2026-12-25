// Synced kv records that two devices can both change and must not lose either's change to (December 2026, Hoggeymon:
// a win on one device was undone by the other's older copy arriving later, last writer winning the whole pen). For
// these keys a pull that meets a copy changed here too merges the two instead of picking one: the merge is kept here
// and goes up on the next push.
import { mergePens, readPen } from '@core/battles/catching'

export const KV_MERGES: Readonly<Record<string, (local: unknown, remote: unknown) => unknown>> = {
  'battles.pen': (local, remote) => mergePens(readPen(local), readPen(remote)),
}
