// The things people leave about that make a place feel lived in (Ray, 25 December 2026: "make the map look better
// please. more world building like"): market stalls and benches in a square, barrels by the shop, tables outside the
// café, washing on a line, a well, a cart, and out on the farms a windmill, hay, goats and a scarecrow. Like the
// landmarks, each stands on tiles nobody walks through (world.ts marks them), and the renderer draws them in the
// picture's depth by their bottom row (features/battles/town/props.ts). A prop only goes where the ground is plain
// grass, paving or sand, so one can never shut a road or a door; town.test.ts checks every one went in.

export type PropKind =
  | 'stall'
  | 'bench'
  | 'barrels'
  | 'crates'
  | 'table'
  | 'washing'
  | 'well'
  | 'cart'
  | 'windmill'
  | 'haybale'
  | 'scarecrow'
  | 'goat'
  | 'beehive'
  | 'milestone'
  // the harbour city's own (Saltmarsh Quay): tall warehouses, a terrace of townhouses, cranes, boats and the beach
  | 'warehouse'
  | 'terrace'
  | 'crane'
  | 'boatstocks'
  | 'netpoles'
  | 'lobsterpots'
  | 'beachhuts'
  | 'deckchair'
  | 'beachboat'

/** Each kind's footprint, in tiles. */
export const PROP_SIZE: Readonly<Record<PropKind, readonly [number, number]>> = {
  stall: [2, 2],
  bench: [2, 1],
  barrels: [1, 1],
  crates: [1, 1],
  table: [1, 1],
  washing: [3, 1],
  well: [2, 2],
  cart: [2, 1],
  windmill: [2, 3],
  haybale: [1, 1],
  scarecrow: [1, 1],
  goat: [1, 1],
  beehive: [1, 1],
  milestone: [1, 1],
  warehouse: [5, 4],
  terrace: [6, 4],
  crane: [2, 3],
  boatstocks: [3, 2],
  netpoles: [3, 1],
  lobsterpots: [1, 1],
  beachhuts: [6, 2],
  deckchair: [1, 1],
  beachboat: [2, 1],
}

export interface Prop {
  readonly map: string
  readonly kind: PropKind
  readonly x: number
  readonly y: number
  /** What it says when you face it, if anything. */
  readonly says?: string
  /** A stall's awning, a cart's load: which of a few looks. */
  readonly look?: number
}

const P = (map: string, kind: PropKind, x: number, y: number, says?: string, look?: number): Prop => ({
  map,
  kind,
  x,
  y,
  ...(says ? { says } : {}),
  ...(look !== undefined ? { look } : {}),
})

export const PROPS: readonly Prop[] = [
  // Pen Town: a market in the square, somewhere to sit by the fountain, and the back gardens
  P('hub.town', 'stall', 17, 13, 'Fresh fruit, and a sign: BANANAS, FOR AFTER. Someone has crossed out AFTER and written DURING.', 0),
  P('hub.town', 'stall', 29, 13, 'Spare inner tubes, chain lube and a jar of lost bar-end plugs. Help yourself to a plug.', 1),
  P('hub.town', 'bench', 20, 19, 'A bench with a plaque: FOR NAN, WHO NEVER ONCE CAUGHT ME ON A CLIMB.'),
  P('hub.town', 'bench', 26, 19),
  P('hub.town', 'barrels', 22, 6),
  P('hub.town', 'crates', 18, 6, 'Crates stamped HOG BALLS: THIS WAY UP. One is upside down. It’s fine.'),
  P('hub.town', 'table', 28, 6),
  P('hub.town', 'table', 32, 6, 'A café table. Someone has left a half-eaten slice of carrot cake. It’s still warm.'),
  P('hub.town', 'washing', 39, 14, 'Bib shorts, three jerseys and a single sock, drying in the wind.'),
  P('hub.town', 'well', 3, 24, 'The old well. A sign says the water’s fine. Another, newer sign says don’t.'),
  P('hub.town', 'washing', 11, 25),
  P('hub.town', 'cart', 32, 9, 'A handcart full of firewood. The café burns through a load a week.', 0),
  P('hub.town', 'bench', 42, 25),
  // Saltpan
  P('hub.saltpan', 'cart', 17, 9, 'A cart of raked salt, waiting for a buyer. The buyer is a rider who just licked it.'),
  P('hub.saltpan', 'table', 8, 10),
  P('hub.saltpan', 'barrels', 36, 10, 'Barrels of fresh water for the club. Out here that’s worth more than the yachts.'),
  P('hub.saltpan', 'crates', 37, 10),
  P('hub.saltpan', 'bench', 24, 14, 'A bench facing the flats. From here you can watch Wren ride out at dawn, for about an hour.'),
  P('hub.saltpan', 'deckchair', 45, 30),
  P('hub.saltpan', 'milestone', 17, 3, 'QUAY 9. PEN TOWN 21. NOWHERE ELSE, FOR MILES.'),
  // the farm
  P('hub.town', 'windmill', 1, 33, 'The farm’s windmill. It pumps water to the trough, slowly, and only when it feels like it.'),
  P('hub.town', 'haybale', 22, 34),
  P('hub.town', 'haybale', 22, 35, 'Hay for the winter. Nell has written GYM on one bale and FARM on the other.'),
  P('hub.town', 'beehive', 25, 34),
  P('hub.town', 'beehive', 25, 36, 'Farmer Hale’s bees. They work the gardens and the crop field, and leave the geese well alone.'),
  P('hub.town', 'goat', 45, 30, 'A goat, staring at the goose green over the fence. Nobody knows whose. The geese have accepted it.'),
  P('hub.town', 'cart', 14, 38, 'A farm cart, a crate of eggs on it, one of them with a note: GOOSE. DO NOT EAT.'),
  // Gravel Run: a goat farm with its windmill, and the road's milestones
  P('hub.route2', 'windmill', 8, 5, 'The farm’s windmill. It pumps water for the goats, and creaks a tune if you stand still long enough.'),
  P('hub.route2', 'haybale', 23, 9),
  P('hub.route2', 'haybale', 24, 10),
  P('hub.route2', 'haybale', 24, 9, 'Hay, for the goats. The goats would rather eat your gloves.'),
  P('hub.route2', 'goat', 21, 11, 'A goat. It stares at your bike like it owes it money.', 0),
  P('hub.route2', 'goat', 24, 13, 'Another goat, chewing something that used to be a bidon.', 1),
  P('hub.route2', 'scarecrow', 22, 15, 'A scarecrow in an old team jersey. The crows sit on its arms and watch you ride by.'),
  P('hub.route2', 'beehive', 34, 2, 'Beehives. The honey goes to the café in Pen Town, and some of it goes on toast at the gyms.'),
  P('hub.route2', 'beehive', 35, 2),
  P('hub.route2', 'cart', 39, 13, 'A cart of turnips with a wheel off. The farmer says he’ll fix it after one more ride.', 1),
  P('hub.route2', 'milestone', 2, 8, 'A milestone. PEN TOWN 1, SALTMARSH QUAY 4. The 4 has been rubbed nearly smooth by riders hoping.'),
  // Saltmarsh Quay, the harbour city: the fish market in the square, the boatyard's clutter, and the quays and beach
  P('hub.quay', 'stall', 12, 17, 'Fish on ice, and a sign: CAUGHT THIS MORNING. The sign has a date on it from last spring.', 0),
  P('hub.quay', 'stall', 26, 16, 'Crab sticks, cockles in vinegar and a basket of sea glass. The sea glass is the only thing not for eating.', 1),
  P('hub.quay', 'barrels', 28, 12, 'Barrels of salted herring. The smell has its own postcode.'),
  P('hub.quay', 'crates', 29, 13),
  P('hub.quay', 'bench', 14, 19, 'A bench facing the market. Somebody has carved WAIT FOR ME, SPRINT FINISH IN 5 into the back.'),
  P('hub.quay', 'milestone', 3, 11, 'A milestone. SALTMARSH QUAY 0. Someone has added: YOU MADE IT.'),
  P('hub.quay', 'cart', 40, 6, 'A cart loaded with oars. Nobody remembers which boat they belong to.', 1),
  P('hub.quay', 'crates', 52, 6, 'Crates stencilled BOAT BITS. That’s the whole label.'),
  P('hub.quay', 'barrels', 53, 6),
  P('hub.quay', 'barrels', 55, 8, 'Tar barrels. The boatyard cat sleeps on the warm one.'),
  P('hub.quay', 'crates', 56, 10, 'Lobster pots, stacked. One has a crab in it that looks very, very calm about it.'),
  P('hub.quay', 'barrels', 51, 24, 'Rook’s barrels. One is labelled CRAB FOOD and one is labelled NOT CRAB FOOD. They smell the same.'),
  P('hub.quay', 'well', 3, 27, 'An old well. Coins at the bottom, and what looks like a bike bell.'),
  P('hub.quay', 'washing', 7, 28, 'Washing on a line: jerseys, bibs and one enormous pair of waders.'),
  P('hub.quay', 'washing', 27, 38),
  P('hub.quay', 'bench', 44, 39, 'A bench on the sand. A plaque: FOR SID, WHO SAID HE COULD RIDE ON SAND. HE COULDN’T.'),
  P('hub.quay', 'table', 37, 40, 'A table outside the beach hut. The menu says CHIPS. Just that.'),
  P('hub.quay', 'table', 39, 40),
  P('hub.quay', 'barrels', 61, 35, 'Lamp oil, from before the keeper’s dynamo. Empty, every one.'),
  // the harbour front: warehouses over the boatyard, cranes on the quay, a boat being built, nets and pots drying
  P('hub.quay', 'warehouse', 34, 1, 'HERRING & SONS. The sons sold up. The herring stayed.', 0),
  P('hub.quay', 'warehouse', 40, 1, 'A bonded store. Through the slats: crates of bar tape, all one colour.', 1),
  P('hub.quay', 'warehouse', 46, 1, 'The sail loft. Someone up there is singing, badly, about wind.', 2),
  P('hub.quay', 'netpoles', 51, 3, 'More nets drying, and a sign: ICE HOUSE ROUND THE BACK. There is no back.'),
  P('hub.quay', 'crane', 37, 9, 'A harbour crane. A sign on it: DO NOT LIFT BIKES. Underneath, in pen: AGAIN.'),
  P('hub.quay', 'crane', 51, 9, 'The big crane. It lifted Rook’s gym onto the pier, the crane man says. Nobody believes him.'),
  P('hub.quay', 'boatstocks', 45, 5, 'A boat up on stocks, half painted. The name on her bow so far is FAST BU.'),
  P('hub.quay', 'netpoles', 35, 7, 'Nets drying between poles. A Hoggeymon feather is caught in one.'),
  P('hub.quay', 'lobsterpots', 48, 7),
  P('hub.quay', 'lobsterpots', 49, 7, 'Lobster pots. Each one has a name painted on it. One says GERALD.'),
  // a terrace of townhouses up the west side of the square
  P('hub.quay', 'terrace', 3, 12, 'Townhouses, three to a terrace. The doors are locked; there’s a note: GONE RIDING, BACK FOR TEA.', 0),
  P('hub.quay', 'terrace', 3, 17, 'More townhouses. A bike is chained to every railing.', 1),
  // the beach: huts in a row, deckchairs, and a boat pulled up on the sand
  P('hub.quay', 'beachhuts', 46, 38, 'Beach huts, each painted its own colour. One has a turbo trainer in it, facing the sea.', 0),
  P('hub.quay', 'beachhuts', 63, 40, 'More beach huts. The end one is the lifeguard’s; the lifeguard is asleep.', 1),
  P('hub.quay', 'deckchair', 36, 44, 'A deckchair, still warm.', 0),
  P('hub.quay', 'deckchair', 38, 44, undefined, 1),
  P('hub.quay', 'deckchair', 52, 44, undefined, 2),
  P('hub.quay', 'deckchair', 54, 44, 'A deckchair with a towel saved on it since dawn.', 0),
  P('hub.quay', 'beachboat', 66, 45, 'A rowing boat pulled up on the sand. Oars in, ready for anyone brave.'),
  // Millbrook, the river town: the market, the green, the café's tables, the mill yard, washing behind the cottages
  P('hub.millbrook', 'stall', 26, 23, 'Apples from the orchard, pears from the orchard, and a sign: NOT FROM THE ORCHARD (THE PLUMS).', 0),
  P('hub.millbrook', 'stall', 31, 23, 'Bread from the bakery, which comes from the next town over, until the mill turns again.', 1),
  P('hub.millbrook', 'bench', 27, 20, 'A bench with a plaque: FOR GRANDAD, WHO SAID THE MILL WOULD TURN AGAIN.'),
  P('hub.millbrook', 'well', 14, 22, 'The green’s well. Someone has dropped a bike bell down it. You can hear it ring when the wind blows.'),
  P('hub.millbrook', 'bench', 6, 25, 'A bench facing the green, worn smooth by everyone who ever sat here to watch Mags win.'),
  P('hub.millbrook', 'table', 6, 14),
  P('hub.millbrook', 'table', 9, 14, 'A café table. Soup, half finished, and a note: BACK IN 5, GONE TO BONK.'),
  P('hub.millbrook', 'barrels', 49, 8),
  P('hub.millbrook', 'crates', 49, 10, 'Crates of empty flour sacks, folded, waiting for the mill to fill them.'),
  P('hub.millbrook', 'cart', 41, 9, 'A miller’s cart with a sack still on it. The sack has been there so long it’s grown a mushroom.'),
  P('hub.millbrook', 'haybale', 43, 10),
  P('hub.millbrook', 'washing', 4, 33, 'An apron, flour on it, and four tea towels, all with the mill on them.'),
  P('hub.millbrook', 'washing', 12, 33),
  P('hub.millbrook', 'cart', 52, 20, 'An empty grain cart. Its wheels are new. The wheelwright says so, often.'),
  P('hub.millbrook', 'beehive', 60, 15),
  P('hub.millbrook', 'beehive', 60, 17, 'Beehives by the granary. The bees work the orchard. The granary keeper takes the credit.'),
  P('hub.millbrook', 'terrace', 53, 22, 'Mill cottages, a terrace of them, built for the millers when there were millers.', 1),
  P('hub.millbrook', 'milestone', 24, 41, 'A milestone. PEN TOWN 2. BRAMBLE WAY 1. OTTO 0.'),
]

export const propsOf = (map: string): readonly Prop[] => PROPS.filter((p) => p.map === map)
