import type { BikeLook } from '@core/wardrobe'
import { chariot } from './chariot/chariot'
import { SHOP_RIGS as FIRST, type ShopRig } from './shop-bikes'
import { snowmobile } from './hoarfrost/snowmobile'
import { MORE_SHOP_RIGS } from './shop-bikes-more'
import { MOUNT_RIGS } from './shop-mounts'

// Every Hogbucks shop bike the rig seats the rider on its own way: the first shelf (shop-bikes.ts), the second
// (shop-bikes-more.ts: the office chair, the mower, the hoverboard, the bathtub, the rickshaw) and the mounts
// (shop-mounts.ts: the horse and the war hog). The gold-plated and rocket bikes are road bikes the rig builds itself.
// The Spartan war chariot (chariot/) and Operation Hoarfrost's snowmobile (hoarfrost/) aren't for sale, but seat or
// stand their rider the same way.
export const SHOP_RIGS: Readonly<Partial<Record<BikeLook['frame'], ShopRig>>> = { ...FIRST, ...MORE_SHOP_RIGS, ...MOUNT_RIGS, chariot, snowmobile }
