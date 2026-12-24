// The moves the wild places teach (Ray, 24 December 2026: "a shitload of new moves"): a wild Hoggeymon learns from its
// habitat's list as well as its type's (learnset.ts), so one from the mud fights like one from the mud. They're of every
// type, so a Hoggeymon's fifth move can cover what its own type can't. Written by hand; an effect is said in the same
// words every time (moves.ts effectsOf reads them). Each line: type|name|kind|power|ask|does. Ids are made from names
// and are save keys: never rename a line's name.

import type { Habitat } from '../habitats'

export const HABITAT_MOVES: Readonly<Record<Habitat, string>> = {
  water: `
sprint|Skip a stone|S|40|3 × 5 s at 145 %, 8 s easy between|Three good ones and then a plop. Hits twice.
sprint|Belly flop|S|50|8 s at 145 %|Maximum surface area.
sprint|Tow-rope whip|S|70|10 s at 155 %|Somebody let go of the other end. Foe’s Snap down.
sprint|Weir jump|S|75|12 s at 150 %|There is a gap in the railings and a lot of confidence.
sprint|Bow wave|S|95|20 s at 145 %|Everything on the bank gets wet.
sprint|Quick dip|T|0|8 s at 138 %|In, out, shivering, ready. Snap up.
sprint|Splash back|G|0|12 s at 122 %|You started it. Sends back a quarter of the hit.
sprint|Water in the bottom bracket|T|0|10 s at 135 %|It is going to make that noise all day. Foe’s Snap down.
climb|Wade upstream|S|45|45 s at 102 %, under 70 rpm|Knee deep and pushing.
climb|Mill race|S|65|45 s at 108 %, under 70 rpm|The narrow bit, where it all goes at once.
climb|Shut the lock gate|G|0|60 s at 95 %, under 70 rpm|Forty tonnes, leaning on you politely. Blocks half the next hit.
climb|Tide wall|G|0|60 s at 97 %|High-water mark to be decided. Guard up.
climb|Ballast tanks|T|0|60 s at 95 %, under 70 rpm|Lower, heavier, happier. Punch up.
climb|Undertow drag|T|0|60 s at 98 %|The harder it pulls away, the further out it gets. Foe’s Punch down.
climb|Wall of green water|S|90|50 s at 112 %|It has a surfer in it. He is fine. Foe’s Guard down.
climb|Hold your breath|T|0|45 s at 100 %|A whole minute down there, thinking. A quarter of its Legs back.
diesel|Pedalo|S|45|60 s at 88 %|Stately, and coming right for you.
diesel|Slow barge|S|65|75 s at 92 %|Four miles an hour and no way to stop.
diesel|Canal holiday|T|0|75 s at 80 %|Tea on the roof, feet over the side. A quarter of its Legs back.
diesel|Low tide|T|0|60 s at 86 %|All the foe’s energy goes out past the pier. Foe’s next move costs 2 more Grit.
diesel|Oilskins on|G|0|60 s at 85 %|Yellow, crackly, completely waterproof. Blocks half the next hit.
diesel|Long swell|S|80|75 s at 95 %|You do not see it until you are on top of it.
diesel|Fill both bottles|T|0|60 s at 82 %|One for now, one for the last climb. A quarter of its Legs back.
diesel|Flood plain|S|95|60 s at 104 %|Nobody should have built here. Foe’s Snap down.
spin|Down the plughole|S|70|45 s at 106 rpm|Round, round, down.
spin|Paddle steamer|S|50|40 s at 102 rpm|Splosh, splosh, splosh, whistle.
spin|Duck dive|G|0|30 s at 106 rpm|It is under there somewhere, facing the other way. Blocks half the next hit.
spin|Ripple effect|S|40|2 × 15 s at 110 rpm, 15 s easy between|A small one, then a bigger one behind it. Hits twice.
spin|Reed screen|G|0|45 s at 95–100 rpm|You can hear it. You can hear it laughing. Takes half damage, and 2 Grit back.
spin|Spray in the eyes|T|0|30 s at 106 rpm|Contact lenses, too. Cruel. Foe’s Snap down.
spin|Synchronised swim|T|0|45 s at 98–102 rpm|Nose clip on, smile fixed. Snap up.
spin|Rinse cycle|T|0|60 s at 92–97 rpm|Comes out clean and slightly smaller. A quarter of its Legs back.
spin|Fish tornado|S|90|2 × 20 s at 118 rpm, 15 s easy between|A tornado, but it has a fish in it. Hits twice.
spin|Algae bloom|T|0|45 s at 102 rpm|Slippery, green and all over the foe’s good footing. Foe’s Guard down.
climb|Barnacled fist|S|55|30 s at 112 %, under 70 rpm|Exfoliating. Foe’s Punch down.
sprint|Riptide start|S|55|6 s at 165 %|Gone before the gun. Goes first.
diesel|Buoyancy|T|0|60 s at 84 %|Push it under. Go on. Up it comes. Guard up.
spin|Message in a bidon|S|60|15 s at 120 rpm|It says duck. Goes first.
`,
  mud: `
sprint|Flick of the wheel|S|40|6 s at 148 %|Straight up the back, like a stripe on a badger.
sprint|Slide tackle|S|55|10 s at 145 %|Two-footed, four yards late. Foe’s Snap down.
sprint|Slip and grip|T|0|8 s at 138 %|Mostly slip. Then suddenly grip. Snap up.
sprint|Bog leap|S|70|10 s at 156 %|It looked narrower from the other side.
sprint|Mud in the eye|T|0|10 s at 136 %|Cheers. Foe’s Punch down.
sprint|Skid mark|S|60|8 s at 155 %|A long brown one. Goes first.
sprint|Shoulder the bike|G|0|15 s at 125 %|It is lighter to carry the thing than clean it. Blocks half the next hit.
sprint|Cross race in January|S|95|3 × 8 s at 155 %, 12 s easy between|Cowbells, mittens, and somebody shouting at you in Flemish.
climb|Suck at the shoes|T|0|45 s at 98 %, under 70 rpm|There goes the left one. Foe’s Snap down.
climb|Trench foot|S|45|45 s at 100 %, under 70 rpm|Slow, damp, and it lingers.
climb|Clay boots|T|0|60 s at 94 %, under 70 rpm|Two kilos on each foot, all of it useful. Punch up.
climb|Dig the line|S|65|45 s at 108 %, under 70 rpm|It found the firm bit. It put you in the other bit.
climb|Bank it up|G|0|60 s at 95 %|A neat wall, patted flat with a spade. Guard up.
climb|Run-up at the bank|S|75|30 s at 118 %|On foot, bike on shoulder, swearing.
climb|Bury the kerb|T|0|60 s at 97 %|The foe reaches for the edge. There is no edge. Foe’s Guard down.
climb|Hog the good line|S|90|45 s at 112 %, under 70 rpm|There is only one, and it is on it. Foe’s Guard down.
diesel|Wallow|T|0|75 s at 78 %|Do not rush a wallow. A quarter of its Legs back.
diesel|Slurry tanker|S|50|60 s at 90 %|You smell it a good minute before it arrives.
diesel|Ploughed field|S|70|75 s at 92 %|Every furrow, sideways. Foe’s Snap down.
diesel|Tractor pace|S|60|60 s at 95 %|Nobody has ever got past it.
diesel|Field drain|T|0|60 s at 85 %|All the Grit runs out of the bottom. Foe’s next move costs 2 more Grit.
diesel|Clag|G|0|60 s at 84 %|Nothing gets through it, including air. Blocks half the next hit.
diesel|Mud pack|T|0|60 s at 80 %|Two slices of cucumber as well. A quarter of its Legs back.
diesel|Whole peloton of it|S|95|60 s at 104 %|One hundred and seventy riders, all the same colour.
spin|Spin it off|T|0|40 s at 102 rpm|It goes everywhere else instead. Snap up.
spin|Clogged brakes|T|0|45 s at 98–102 rpm|You pull the lever. You keep going. Foe’s Snap down.
spin|Pat-a-cake|S|40|2 × 15 s at 110 rpm, 15 s easy between|Squelch, squelch. Hits twice.
spin|Pressure washer|S|75|30 s at 112 rpm|It takes the mud off, then the paint. Foe’s Guard down.
spin|Puddle hop|S|50|20 s at 112 rpm|It knew how deep that one was. You did not. Goes first.
spin|Mudguard rattle|G|0|45 s at 95–100 rpm|Annoying, effective. Blocks half the next hit.
spin|Mud larking|T|0|45 s at 92–97 rpm|A clay pipe, a coin, half a sandwich. A quarter of its Legs back.
spin|Churn|S|85|45 s at 108 rpm|The field was a field this morning.
spin|Slick tyres|G|0|30 s at 106 rpm|It slides out from under the hit. Takes half damage, and 2 Grit back.
diesel|Peat bank|G|0|75 s at 82 %|Soft, deep, a thousand years thick. Takes half damage, and 2 Grit back.
climb|Stuck to the axle|S|55|30 s at 112 %, under 70 rpm|Everything stops but you. Foe’s Punch down.
sprint|Bunny out of the bog|T|0|8 s at 142 %|Pop. Punch up.
diesel|Gumboot dance|T|0|60 s at 86 %|Slap, stamp, slap, and up it comes. Punch up.
`,
  cave: `
sprint|Drop from the ceiling|S|50|6 s at 160 %|You looked everywhere but up. Goes first.
sprint|Headlamp off|T|0|8 s at 138 %|It knows the way. You do not. Foe’s Snap down.
sprint|Slip through a crack|G|0|12 s at 122 %|A gap you would not post a letter through. Blocks half the next hit.
sprint|Chip of flint|S|40|8 s at 145 %|Small, old and extremely sharp.
sprint|Echo dash|S|65|3 × 5 s at 152 %, 8 s easy between|It ran past once. You heard it three times. Hits twice.
sprint|Cave paint|T|0|12 s at 132 %|It has drawn the foe very small and itself very big. Foe’s Punch down.
sprint|Blind corner|S|75|10 s at 160 %|Nobody rings a bell down here. Goes first.
sprint|Cathedral drop|S|95|12 s at 160 %|It takes a while to land.
climb|Rock the boulder|S|45|45 s at 100 %, under 70 rpm|Back, forth, back, over.
climb|Weight of the hill|S|70|45 s at 108 %, under 70 rpm|There are two hundred metres of it above you.
climb|Pit props|G|0|60 s at 95 %|Creaking is good. It is when they stop. Guard up.
climb|Crawl on your belly|G|0|45 s at 98 %, under 70 rpm|The hit goes over the top. Blocks half the next hit.
climb|Chimney climb|T|0|60 s at 96 %|Back on one wall, feet on the other. Punch up.
climb|Loose ceiling|T|0|45 s at 100 %|Do not cough. Foe’s Guard down.
climb|Pickaxe swing|S|60|30 s at 114 %, under 70 rpm|Mind out behind. Foe’s Guard down.
climb|Sinkhole|S|90|45 s at 112 %, under 70 rpm|The café used to be there. Foe’s Snap down.
diesel|Drip by drip|S|45|60 s at 88 %|It got through limestone. It will get through you.
diesel|Underground river|S|70|75 s at 93 %|You hear it for an hour before it finds you.
diesel|Steady dark|G|0|75 s at 82 %|Your eyes will not get used to it. Takes half damage, and 2 Grit back.
diesel|Mineral water|T|0|60 s at 82 %|Filtered for nine thousand years. Slightly eggy. A quarter of its Legs back.
diesel|Lost the way out|T|0|75 s at 84 %|The foe has started counting its sandwiches. Foe’s next move costs 2 more Grit.
diesel|Long hibernation|T|0|75 s at 76 %|Wake it in March. A quarter of its Legs back.
diesel|Slow collapse|S|95|60 s at 104 %|It starts at the far end and it takes its time.
diesel|Bedrock shoulder|S|60|60 s at 95 %|There is nothing under this but planet.
spin|Bat out of there|S|50|20 s at 112 rpm|Several bats, in fact. Goes first.
spin|Sonar|T|0|40 s at 100–105 rpm|Ping. There you are. Snap up.
spin|Flutter storm|S|70|2 × 15 s at 118 rpm, 15 s easy between|A thousand wings and one wrong exit. Hits twice.
spin|Crystal hum|T|0|45 s at 98–102 rpm|Every tooth in the foe’s head joins in. Foe’s Guard down.
spin|Glow-worm ceiling|T|0|45 s at 95–100 rpm|You could lie here all night. A quarter of its Legs back.
spin|Cobweb curtain|G|0|30 s at 106 rpm|Do not breathe in. Blocks half the next hit.
spin|Shadow on the wall|T|0|30 s at 106 rpm|It is only small. The shadow is not small. Foe’s Punch down.
spin|Spiral stair|S|60|40 s at 106 rpm|Two hundred steps, no handrail.
spin|Dynamo hum|T|0|40 s at 102 rpm|The faster it goes, the more it can see. Snap up. Punch up.
spin|Lights out down there|S|90|45 s at 110 rpm|You did not hear it, because it was behind you. Ignores a Guard.
climb|Stalactite|S|85|35 s at 118 %|It has been aiming since the ice age.
diesel|Candle stub|T|0|60 s at 84 %|It gets one more hour out of it. Guard up.
sprint|Pocket the gem|T|0|10 s at 140 %|Finders keepers. Punch up.
climb|Backs to the wall|G|0|60 s at 97 %, under 70 rpm|Three sides covered, one to watch. Sends back a quarter of the hit.
`,
  grass: `
sprint|Out of the long stuff|S|50|6 s at 160 %|There was a rustle. You ignored the rustle. Goes first.
sprint|Grass stain|S|40|8 s at 145 %|It is never coming out.
sprint|Zigzag|G|0|12 s at 124 %|Left, right, left, left. Nobody expects the second left. Blocks half the next hit.
sprint|Hay fever|T|0|10 s at 134 %|The foe is one long sneeze. Foe’s Punch down.
sprint|Kick the anthill|S|60|10 s at 150 %|You will feel it in a second. And another second.
sprint|Dash for the gate|S|70|10 s at 156 %|Bull in this field.
sprint|Burst of clover|T|0|12 s at 132 %|A quick mouthful and off. Snap up.
sprint|Whole field bolts|S|95|20 s at 145 %|Something spooked them. You are in the way. Foe’s Snap down.
climb|Tussock trip|S|45|40 s at 104 %, under 70 rpm|Every hill has one, and it is always that one. Foe’s Snap down.
climb|Stile hop|S|60|30 s at 112 %|Shin, shin, over.
climb|Rooted|G|0|60 s at 94 %, under 70 rpm|Down it goes, a metre or so. Guard up.
climb|Thorn hedge|G|0|60 s at 96 %|Come in, why don’t you. Sends back a quarter of the hit.
climb|Electric fence|S|75|30 s at 118 %|Tick. Tick. Tick. Goes first.
climb|Pull like a weed|T|0|45 s at 98 %, under 70 rpm|Out it comes, Guard and all. Foe’s Guard down.
climb|Uphill meadow|S|65|60 s at 104 %|Pretty, and nine per cent.
climb|Charge from the far corner|S|90|45 s at 112 %|It was a long way off. It is not a long way off.
diesel|Graze|T|0|75 s at 78 %|Head down. No hurry. Lovely. A quarter of its Legs back.
diesel|Cud|T|0|60 s at 80 %|It is having the same lunch again. A quarter of its Legs back.
diesel|Combine at night|S|85|75 s at 95 %|Two big lights and a noise like the end of August.
diesel|Lie of the land|G|0|60 s at 84 %|It lies. The hit rolls down the other side. Blocks half the next hit.
diesel|Herd instinct|S|55|60 s at 90 %|If one goes, they all go.
diesel|Ninety small hills|S|70|75 s at 92 %|They look gentle. There are ninety of them.
diesel|Pollen count|T|0|60 s at 86 %|Very high. Foe’s next move costs 2 more Grit.
diesel|Cross-country|S|50|60 s at 88 %|Straight over the lot, hedges included.
spin|Grasshopper kick|S|50|15 s at 118 rpm|Backwards, which is the good way.
spin|Buttercup under the chin|T|0|40 s at 98 rpm|It likes butter. Everybody likes butter. Foe’s Punch down.
spin|Butterfly net|T|0|30 s at 106 rpm|The foe is inside it. Foe’s Snap down.
spin|Dandelion fluff|G|0|40 s at 98–102 rpm|You swing. It all lifts off and settles again. Blocks half the next hit.
spin|Swarm the picnic|S|70|2 × 15 s at 118 rpm, 15 s easy between|They start on the jam. They move on to you. Hits twice.
spin|Lark’s lift|T|0|30 s at 106 rpm|Straight up on a warm bit of air. Snap up.
spin|Daisy chain|T|0|45 s at 95–100 rpm|Each one holds the next one up. Guard up.
spin|Strimmer|S|80|30 s at 114 rpm|Ankle height. Foe’s Guard down.
spin|Crop spin|S|60|40 s at 106 rpm|By morning there will be a pattern, and a documentary.
spin|Nap in the sun|T|0|60 s at 90–95 rpm|Straw hat over the face. A quarter of its Legs back.
climb|Gatepost|S|55|45 s at 102 %, under 70 rpm|It did not move. You did. Foe’s Guard down.
sprint|Tall poppy|T|0|10 s at 138 %|Head and shoulders above. Punch up.
diesel|Country mile|S|95|60 s at 104 %|It is longer than the other kind.
sprint|Duck under the wire|G|0|10 s at 126 %|It left a bit of fur there, that is all. Takes half damage, and 2 Grit back.
`,
  wood: `
sprint|Acorn sling|S|40|3 × 5 s at 145 %, 8 s easy between|Thwack, thwack, giggle. Hits twice.
sprint|Snapped twig|T|0|8 s at 136 %|Something is behind the foe. Probably nothing. Foe’s Snap down.
sprint|Out of the tree|S|55|6 s at 162 %|Gravity did most of it. Goes first.
sprint|Swing on a branch|S|70|10 s at 155 %|Both feet, chest height.
sprint|Bark up|G|0|12 s at 122 %|The right tree, for once. Blocks half the next hit.
sprint|Nettle whip|S|60|8 s at 152 %|It wore gloves. You wore shorts. Foe’s Punch down.
sprint|Scurry|T|0|10 s at 134 %|Round the trunk before you have turned your head. Snap up.
sprint|Singletrack|S|90|15 s at 150 %|Handlebar-wide, roots across it, no brakes.
climb|Root across the path|T|0|45 s at 98 %, under 70 rpm|It has been waiting there since before bikes. Foe’s Snap down.
climb|Trunk swing|S|70|40 s at 108 %, under 70 rpm|A whole one, held at the thin end.
climb|Splinter|S|45|35 s at 106 %|It will be under your nail until you die. Foe’s Guard down.
climb|Heartwood|G|0|60 s at 96 %, under 70 rpm|The bit in the middle, where it is hardest. Guard up.
climb|Woodpile|G|0|60 s at 94 %|Stacked for winter, two rows deep. Blocks half the next hit.
climb|Lumber up|T|0|60 s at 95 %, under 70 rpm|Bends, stretches, and one enormous creak. Punch up.
climb|Timber|S|95|45 s at 113 %, under 70 rpm|You are supposed to shout before, not after.
climb|Log on the shoulder|S|60|45 s at 104 %, under 70 rpm|Turns round to see who called. Oh dear.
diesel|Leaf mulch|T|0|75 s at 78 %|Autumn on top, spring underneath. A quarter of its Legs back.
diesel|Birch syrup|T|0|60 s at 80 %|A hundred litres down to one spoon. A quarter of its Legs back.
diesel|Sleepers|S|55|60 s at 92 %|Every one of them, all the way down the line.
diesel|Slow growth|T|0|75 s at 82 %|One more ring. Guard up.
diesel|Moss coat|G|0|60 s at 84 %|It does not even hear the hit. Blocks half the next hit.
diesel|Bear left|S|75|60 s at 98 %|You went left. There was a bear.
diesel|Deep litter|G|0|75 s at 80 %|Kick through it and it just fills in again. Takes half damage, and 2 Grit back.
diesel|Forest road|S|85|75 s at 95 %|Gravel, gates and no signal for forty kilometres.
spin|Sycamore spinner|S|50|25 s at 110 rpm|Round and round and right in your eye.
spin|Cuckoo in the nest|T|0|40 s at 100 rpm|That was the foe’s dinner. Foe’s next move costs 2 more Grit.
spin|Woodpecker|S|65|2 × 12 s at 120 rpm, 12 s easy between|Twenty a second. It gets headaches. Hits twice.
spin|Dapple|G|0|40 s at 98–102 rpm|Light, shade, light, shade, where. Blocks half the next hit.
diesel|Blackberry bush|T|0|60 s at 82 %|Fingers, chin and jersey, all purple. Worth it. A quarter of its Legs back.
spin|Fungus ring|T|0|45 s at 98–102 rpm|Step inside. Lose a week. Foe’s Punch down.
spin|Firefly dance|T|0|30 s at 106 rpm|You are supposed to follow just one. Try. Foe’s Snap down.
spin|Hollow tree|G|0|45 s at 95–100 rpm|Plenty of room in here, and a nice smell. Takes half damage, and 2 Grit back.
spin|Moth to a headtorch|S|75|30 s at 114 rpm|Yours is the only light for miles. Goes first.
spin|Leaf blower at eight|S|60|30 s at 110 rpm|On a Sunday, at eight.
spin|Birdsong at four|T|0|40 s at 96–100 rpm|It has had a lovely sleep. You have not. Foe’s Guard down.
diesel|Wood pigeon thump|S|45|60 s at 88 %|It fell off the branch. It meant to.
sprint|Fox at the bins|T|0|12 s at 136 %|Up on two legs, bold as you like. Punch up.
climb|Uproot|S|85|40 s at 114 %, under 70 rpm|Whatever the foe was holding on to, that too. Foe’s Guard down.
spin|Out of the canopy|S|90|45 s at 110 rpm|Something very quiet with a two-metre span. Goes first.
`,
  rock: `
sprint|Pebble dash|S|40|3 × 5 s at 146 %, 8 s easy between|A handful of small ones, thrown hard. Hits twice.
sprint|Crag jump|S|60|8 s at 155 %|Do not look down. It is looking at you.
sprint|Loose stone|T|0|8 s at 138 %|The foe trod on it. They always do. Foe’s Snap down.
sprint|Dynamic move|S|70|6 s at 168 %|Both hands off, full commitment, chalk everywhere. Goes first.
sprint|Lizard on a wall|G|0|12 s at 122 %|It went flat. It is just wall now. Blocks half the next hit.
sprint|Flat stone, hot sun|T|0|20 s at 122 %|Ten minutes on this and it could do anything. Punch up.
sprint|Scree run|S|75|12 s at 152 %|One step for every four metres.
sprint|Off the arete|S|95|10 s at 170 %|Thin edge, thin air, thick skull.
climb|First a click|S|65|45 s at 106 %, under 70 rpm|First a click.
climb|Bouldering fist|S|50|35 s at 106 %, under 70 rpm|Taped fingers and bad intentions.
climb|Granite chin|G|0|60 s at 95 %, under 70 rpm|Hit it. Hold your hand afterwards. Sends back a quarter of the hit.
climb|Belay on|G|0|60 s at 97 %|It has got you. It has got itself, anyway. Blocks half the next hit.
climb|Crux|S|90|40 s at 116 %, under 70 rpm|This is the bit everybody falls off. Foe’s Guard down.
climb|Summit push|T|0|60 s at 98 %|It has left its bag here and it is going. Punch up.
climb|Nothing in the air|T|0|60 s at 97 %|The foe is breathing, but nothing is coming in. Foe’s Punch down.
climb|Weather side|G|0|60 s at 94 %|A million winters have hit it here. It shrugs. Guard up.
diesel|Millstone|S|55|60 s at 90 %|It turns slowly and it has never stopped for anybody.
diesel|Boulder field|S|70|75 s at 93 %|No path. Every step a decision. Foe’s Snap down.
diesel|Quarry load|S|80|60 s at 98 %|Twelve tonnes, tipped.
diesel|Sit on the cairn|T|0|75 s at 80 %|Flask out. What a view. A quarter of its Legs back.
diesel|Rock pool|T|0|60 s at 82 %|A shrimp and some peace and quiet. A quarter of its Legs back.
diesel|Long haul up|S|45|60 s at 88 %|One foot, other foot, you.
diesel|Erosion|T|0|75 s at 86 %|Give it time. It has time. Foe’s Guard down.
diesel|Bivvy under the overhang|G|0|60 s at 82 %|Rain on three sides, dry in here. Takes half damage, and 2 Grit back.
spin|Gravel spin|S|50|20 s at 112 rpm|Wheel up, stones out.
spin|Grit in the gears|T|0|40 s at 102 rpm|Every turn costs the foe a bit more. Foe’s next move costs 2 more Grit.
spin|Tumbler|S|65|45 s at 104 rpm|In with the stones for a fortnight. Out comes a gem.
spin|Kestrel hover|T|0|30 s at 108 rpm|Head perfectly still. Everything else is working very hard. Snap up.
spin|Cable car|G|0|45 s at 96–101 rpm|It passes over the whole problem. Blocks half the next hit.
spin|Lichen tea|T|0|45 s at 92–97 rpm|Tastes of roof. Works. A quarter of its Legs back.
spin|Flint spark|S|75|15 s at 122 rpm|There was a smell of gunpowder and then there was you. Goes first.
spin|Whistle from the rocks|T|0|30 s at 106 rpm|Everyone looks up at once. Mistake. Foe’s Guard down.
spin|Closing circle|S|85|2 × 20 s at 116 rpm, 15 s easy between|It is older than you, and it is closing in. Hits twice.
diesel|Landmass|S|95|60 s at 104 %|Coming this way at two centimetres a year. It started early.
climb|Via ferrata|T|0|45 s at 98 %|Clip, clip, up it goes. Snap up.
sprint|Goat on a ledge|G|0|10 s at 126 %|That is not a ledge. That is a line. Takes half damage, and 2 Grit back.
climb|Two up, one down|T|0|45 s at 96 %, under 70 rpm|Two up, one down, the foe is going nowhere. Foe’s Snap down.
diesel|Dry-stone patience|G|0|75 s at 84 %|One on two, two on one. Guard up.
`,
  snow: `
sprint|Snowball to the ear|S|40|6 s at 148 %|There was a bit of ice in it. Oops.
sprint|Tea tray|S|55|10 s at 150 %|It is not a sledge. It is quicker than a sledge.
sprint|Patch of ice|T|0|8 s at 136 %|The foe does the splits. Foe’s Snap down.
sprint|Off the big hill|S|80|8 s at 165 %|Arms by its sides, chin out, silence.
sprint|Frozen gel|S|60|8 s at 152 %|You could knock a nail in with it. Foe’s Guard down.
sprint|Snow plough stop|G|0|12 s at 122 %|Knees in, toes in, eyes wide. Blocks half the next hit.
sprint|Sprint for the hut|T|0|12 s at 134 %|There is soup in the hut. Snap up.
sprint|Bobsleigh|S|95|15 s at 155 %|Four of them, one of it, same noise. Goes first.
climb|Post-hole|T|0|45 s at 98 %, under 70 rpm|Up to the thigh, every single step. Foe’s Snap down.
climb|Pointy end|S|55|30 s at 112 %, under 70 rpm|The pointy end. Foe’s Guard down.
climb|Slab release|S|70|45 s at 108 %, under 70 rpm|You heard a whumpf. That is the word for it.
climb|Snow bridge|T|0|45 s at 98 %|It held the first one. The foe is the second one. Foe’s Guard down.
climb|Embarrassingly round|G|0|60 s at 95 %|Surprisingly warm, embarrassingly round. Takes half damage, and 2 Grit back.
climb|Rope up|G|0|60 s at 96 %|If one goes, they all hold. Guard up.
climb|Cornice|S|90|40 s at 116 %, under 70 rpm|It looked like ground.
climb|Alpine start|T|0|60 s at 96 %|Two in the morning, porridge, off. Punch up.
diesel|Slow thaw|T|0|75 s at 80 %|It comes back a drip at a time. A quarter of its Legs back.
diesel|Little marshmallows|T|0|60 s at 78 %|With the little marshmallows. It is not embarrassed. A quarter of its Legs back.
diesel|Gritting lorry|S|55|60 s at 90 %|Orange lights and a hail of salt.
diesel|Snowed in|T|0|60 s at 84 %|Nobody is going anywhere, least of all the foe. Foe’s next move costs 2 more Grit.
diesel|Down jacket|G|0|60 s at 82 %|All puff. The hit gets lost in there. Blocks half the next hit.
diesel|Pack ice|S|75|75 s at 94 %|It closes a bit more every time you look away.
diesel|Husky team|S|65|60 s at 95 %|Eight of them, all shouting.
diesel|Hard winter|S|95|60 s at 104 %|The kind your grandparents go on about. Foe’s Punch down.
spin|Blizzard spin|S|60|40 s at 106 rpm|Snow, going sideways, in a circle.
spin|Powder cloud|G|0|30 s at 106 rpm|Glittery, and no help to you at all. Blocks half the next hit.
spin|Figure of eight|S|50|25 s at 110 rpm|Judges, please.
spin|Frost on the glasses|T|0|40 s at 102 rpm|The foe takes them off. That was worse. Foe’s Snap down.
spin|Snow angel|T|0|45 s at 92–97 rpm|It lies down, flaps, and gets up better. A quarter of its Legs back.
spin|Feels like minus losing|T|0|40 s at 104 rpm|It is minus four. It feels like minus losing. Foe’s Punch down.
spin|Hailstones|S|70|3 × 10 s at 120 rpm, 10 s easy between|The small ones are just to get your attention. Hits twice.
spin|Northern light|T|0|45 s at 98–102 rpm|Quietly, all over the ceiling. Snap up.
spin|Whirl of white|S|90|45 s at 110 rpm|Up is wherever it hits you from.
spin|Icicle row|S|45|2 × 12 s at 114 rpm, 12 s easy between|Tink. Tink. Hits twice.
sprint|Numb thumbs|T|0|10 s at 134 %|The foe cannot find its brakes. Foe’s Punch down.
diesel|Wool vest|T|0|60 s at 82 %|Granny knitted it. Nothing gets through Granny. Guard up.
climb|Kick steps|S|45|45 s at 100 %, under 70 rpm|Toe in, stand up, on your foot.
sprint|Ear flaps down|T|0|10 s at 138 %|It cannot hear you being discouraging. Punch up.
`,
  sand: `
sprint|Sand in the face|T|0|6 s at 142 %|Not very sporting. Very sandy. Foe’s Snap down.
sprint|Hot feet|S|45|3 × 5 s at 145 %, 8 s easy between|Ow, ow, ow, kick. Hits twice.
sprint|Dune jump|S|65|10 s at 154 %|All four off the ground, sun behind it.
sprint|Sidewinder|S|55|8 s at 152 %|It was going over there. Now it is here. Goes first.
sprint|Under the parasol|G|0|12 s at 120 %|Shade is a kind of armour. Blocks half the next hit.
sprint|Lizard skitter|T|0|8 s at 140 %|So quick it does not burn its feet. Snap up.
sprint|Flash of noon|S|80|10 s at 160 %|Straight in the eyes, straight in the ribs. Foe’s Guard down.
sprint|Desert storm front|S|95|18 s at 148 %|A brown wall, five kilometres high, with teeth in it.
climb|Soft sand|T|0|45 s at 97 %, under 70 rpm|You push. It all goes somewhere else. Foe’s Snap down.
climb|Buried to the neck|S|70|45 s at 108 %, under 70 rpm|It left you a hat.
climb|Row of sandbags|G|0|60 s at 94 %, under 70 rpm|Low effort. Very effective. Blocks half the next hit.
climb|Cactus hug|S|50|35 s at 106 %|Long, warm and full of regret.
climb|Mesa|G|0|60 s at 96 %|Flat on top, sheer on every side. Guard up.
climb|Heat of the climb|T|0|60 s at 97 %|The tarmac is melting and so is the foe. Foe’s Punch down.
climb|Camel spit|S|60|30 s at 113 %|Range, four metres. Accuracy, total. Foe’s Guard down.
climb|Bottom of the pyramid|S|90|45 s at 112 %, under 70 rpm|You are at the bottom of it.
diesel|Shifting dune|S|50|60 s at 89 %|It moved in the night. It is on your tent.
diesel|Mirage lake|T|0|60 s at 84 %|The foe has poured its bottle away. Foe’s next move costs 2 more Grit.
diesel|Hump day|T|0|75 s at 80 %|There is plenty in there for later. A quarter of its Legs back.
diesel|Long flat nothing|S|70|75 s at 93 %|The road does not bend until tomorrow.
diesel|Salt crust|G|0|60 s at 84 %|Dried on, shirt-stiff, hard as a plate. Takes half damage, and 2 Grit back.
diesel|Oasis stop|T|0|60 s at 80 %|Dates, water, one very smug toad. A quarter of its Legs back.
diesel|Caravan of it|S|85|75 s at 96 %|Forty camels, one after another, over you.
diesel|Sun-baked|T|0|75 s at 84 %|Two hundred years in the kiln. Guard up.
spin|Dust whirl|S|50|25 s at 110 rpm|Small, brown and full of crisp packets.
spin|Tumbleweed roll|G|0|30 s at 106 rpm|The hit goes in one side and gets bored. Blocks half the next hit.
spin|Running out of sand|T|0|45 s at 98–102 rpm|The foe watches it run out. Foe’s next move costs 2 more Grit.
spin|Shimmer step|T|0|30 s at 106 rpm|There are two of it. Pick one. Wrong. Snap up.
spin|Rattle first|S|65|20 s at 116 rpm|It did rattle. It is only polite. Goes first.
spin|Hot air balloon|G|0|45 s at 95–100 rpm|Up it goes, burner roaring, waving. Blocks half the next hit.
spin|Sandblast|S|80|30 s at 114 rpm|Takes you back to bare metal. Foe’s Guard down.
spin|Night in the desert|T|0|60 s at 92–97 rpm|Cold, clear and full of stars. A quarter of its Legs back.
spin|Belly of the storm|S|95|2 × 20 s at 118 rpm, 15 s easy between|You are inside it now.
climb|Oven door|S|75|35 s at 115 %|Somebody opened it and there you were. Foe’s Punch down.
sprint|Mad dash for shade|T|0|12 s at 136 %|It has gone. It is under the lorry. Punch up.
diesel|Beach wind|S|60|60 s at 95 %|There goes your windbreak. There go you.
spin|Snake charm|T|0|40 s at 100 rpm|It sways. The foe sways. The foe forgets. Foe’s Punch down.
sprint|Sand trap|S|70|10 s at 156 %|Bring a wedge. Foe’s Snap down.
`,
  town: `
sprint|Off the kerb|S|45|6 s at 152 %|Up, over, onto your foot.
sprint|Amber gambler|S|60|8 s at 158 %|It was definitely still amber. Goes first.
sprint|Alleyway|G|0|12 s at 122 %|In one end, over the bins, out the other. Blocks half the next hit.
sprint|Doorbell and run|S|50|3 × 5 s at 150 %, 8 s easy between|You opened it. You always open it. Hits twice.
sprint|Dash through the market|S|70|12 s at 150 %|Oranges everywhere.
sprint|Off the bus shelter|S|90|10 s at 164 %|Nobody waiting saw a thing.
sprint|Last orders|T|0|12 s at 138 %|It drinks up and squares up. Punch up.
sprint|Bag of chips|T|0|15 s at 122 %|Salt, vinegar, a small wooden fork. A quarter of its Legs back.
climb|Cobbled hill|S|55|45 s at 104 %, under 70 rpm|Pretty. Wet. Eighteen per cent.
climb|Sleeping policeman|T|0|45 s at 97 %, under 70 rpm|The foe did not see it. The foe’s sump did. Foe’s Snap down.
climb|Scaffolding|G|0|60 s at 95 %|It has been up for two years. Nobody knows why. Guard up.
climb|Garden wall|G|0|45 s at 96 %, under 70 rpm|Broken glass along the top and everything. Sends back a quarter of the hit.
climb|Wheelie bin charge|S|70|30 s at 116 %|Full. It is always full.
climb|Manhole|S|85|40 s at 113 %, under 70 rpm|You were there. Now you are lower. Foe’s Guard down.
climb|Skip dive|T|0|60 s at 94 %|Look at this. There is nothing wrong with this. A quarter of its Legs back.
climb|Fourth-floor flat|S|65|60 s at 106 %, under 70 rpm|No lift. Your bike is on your shoulder.
diesel|Bus replacement service|S|55|75 s at 88 %|It is on its way. It has been on its way since nine.
diesel|Traffic jam|T|0|60 s at 84 %|Nobody is going anywhere and everyone is hooting. Foe’s Snap down.
diesel|Bench by the river|T|0|75 s at 78 %|Five minutes. Ten minutes. Oh, go on. A quarter of its Legs back.
diesel|Silent milk float|S|50|60 s at 88 %|Silent, slow and suddenly on your toe.
diesel|Net curtains|G|0|60 s at 82 %|It can see you. You cannot see it. Blocks half the next hit.
diesel|Missed the exit|S|75|75 s at 94 %|Round again. You missed the exit.
diesel|Standing order|T|0|60 s at 85 %|A bit of the foe’s Grit, on the first of every month. Foe’s next move costs 2 more Grit.
diesel|Lorry on a narrow street|S|95|60 s at 104 %|Mirrors in, everybody.
spin|Round the revolving door|G|0|30 s at 106 rpm|In goes the hit. Out comes the hit. Sends back a quarter of the hit.
spin|You heard the tune|T|0|45 s at 95–100 rpm|You heard the tune. You cannot leave now. Foe’s Guard down.
spin|Launderette|S|65|45 s at 104 rpm|Sixty degrees and a heavy load.
spin|Pigeon scatter|S|50|20 s at 112 rpm|All of them, all at once, all in your hair.
spin|Lamppost lean|T|0|40 s at 98 rpm|It has all night. Guard up.
spin|Car alarm|T|0|30 s at 106 rpm|Nobody is coming. It just goes on. Foe’s Punch down.
spin|Rooftop run|T|0|30 s at 108 rpm|Slates, gutters, somebody’s washing. Snap up.
spin|Smart doorbell|T|0|40 s at 100 rpm|It has forty clips of the foe scratching itself. Foe’s Punch down.
spin|Umbrella inside out|S|60|15 s at 120 rpm|The wind did that. Then the spokes did this. Goes first.
spin|Night bus|S|85|2 × 20 s at 116 rpm, 15 s easy between|Upstairs, at the back, singing. Hits twice.
spin|Step onto the stripes|G|0|40 s at 98–102 rpm|You have to stop. It is the law. Takes half damage, and 2 Grit back.
diesel|Kebab at midnight|T|0|60 s at 82 %|A bad idea that works every time. A quarter of its Legs back.
sprint|Nick the hubcaps|T|0|10 s at 136 %|You are now sitting on bricks. Foe’s Guard down.
climb|Statue in the square|G|0|60 s at 96 %, under 70 rpm|Bronze, on a horse, covered in pigeons. Blocks half the next hit.
`,
}
