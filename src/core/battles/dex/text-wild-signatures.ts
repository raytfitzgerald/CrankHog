// The wild Hoggeymon's own moves, four each, and the five that hours of riding bring. Only that one can learn them, and
// one that evolves keeps what it held and starts on its new four (evolve.ts). Written by hand; an effect is said in the
// same words every time (moves.ts effectsOf reads them). Each line: id>name|kind|power|ask|does. Ids are made from names
// and are save keys: never rename a line's name.

export const WILD_SIGNATURES: readonly string[] = [
  `
sogsprat>Sad flop|S|30|60 s at 80 %|It flops. Something gets hit, probably by accident.
sogsprat>Remember this|T|0|45 s at 85 %|It writes your name down, wetly. Punch up.
sogsprat>Gawp|D|0|60 s at 70 %|It opens its mouth. It closes its mouth. That was the move.
sogsprat>Lucky slap|S|55|60 s at 90 %|Tail first, eyes shut, somehow perfect. Goes first.
dreadpike>Every single laugh|S|110|75 s at 95 %|It has kept count since level two.
dreadpike>The list|T|0|60 s at 88 %|It reads out a name. It is the foe’s name. Foe’s Punch down.
dreadpike>Old scales|G|0|60 s at 90 %|Thirty levels of being hit left it hard to hit. Takes half damage, and 2 Grit back.
dreadpike>Surface at last|S|130|30 s at 90 %, then 40 s at 108 %|Up from the bottom with its mouth already open. Ignores a Guard.
bidotter>Belly drum|S|35|30 s at 100 rpm|A brisk solo on your stolen bottle.
bidotter>Hold paws|T|0|45 s at 90–95 rpm|It holds its own paw. It helps. A quarter of its Legs back.
bidotter>Crack it on a rock|S|50|20 s at 110 rpm|The bottle did nothing wrong. Foe’s Guard down.
bidotter>Float past|G|0|45 s at 95–100 rpm|The hit goes by. So does the otter. Blocks half the next hit.
weirwarden>Open the sluice|S|80|45 s at 105 rpm|Everything upstream arrives at once.
weirwarden>Overdue bottle|T|0|40 s at 100–105 rpm|There is a fine. It is payable in Grit. Foe’s next move costs 2 more Grit.
weirwarden>Whiskers down|G|0|60 s at 95–100 rpm|It lies flat on the weir and lets the water take the hit. Guard up.
weirwarden>Over the weir you go|S|95|2 × 25 s at 112 rpm, 15 s easy between|Down once, then down again on the way back. Hits twice.
jellybidon>Slosh|S|35|40 s at 95 rpm|A soft hit, slightly lemon.
jellybidon>Half a sachet|T|0|50 s at 90–95 rpm|Sodium, potassium and a wobble. A quarter of its Legs back.
jellybidon>Shaken bidon|S|55|20 s at 115 rpm|Never open one of these indoors. Goes first.
jellybidon>See-through|G|0|45 s at 100 rpm|The hit goes in one side and comes out the other. Blocks half the next hit.
monsoonbell>First drop|S|65|30 s at 108 rpm|Just the one. Look up. Goes first.
monsoonbell>Ring it in|T|0|45 s at 100–105 rpm|Everybody runs for the café awning. Foe’s Snap down.
monsoonbell>Rain on the just|S|90|60 s at 102 rpm|And on the unjust, and on your washing.
monsoonbell>Eye of the bell|G|0|60 s at 95–100 rpm|It is oddly calm right in the middle. Takes half damage, and 2 Grit back.
splotch>Startled|S|50|6 s at 160 %|Ink everywhere. It says sorry in ink. Goes first.
splotch>Blot|T|0|8 s at 140 %|The foe’s route sheet is now one large black dot. Foe’s Snap down.
splotch>Eight elbows|S|65|3 × 6 s at 145 %, 10 s easy between|It has no elbows. It hit you with them anyway. Hits twice.
splotch>Inkwell nap|G|0|15 s at 125 %|Goes back in the pot and puts the lid on. Blocks half the next hit.
deepwriter>Chapter one|S|85|12 s at 155 %|It begins with you losing.
deepwriter>Strike it out|T|0|10 s at 150 %|One of the foe’s better ideas has a line through it. Foe’s Punch down.
deepwriter>Footnote|S|100|8 s at 170 %|You did not see it at the bottom of the page. Ignores a Guard.
deepwriter>In eight copies|S|115|4 × 7 s at 155 %, 10 s easy between|Signed, dated and delivered at speed. Hits twice.
skimray>Glide by|S|50|12 s at 140 %|It hardly touched you. It hardly had to.
skimray>Flat as a plate|G|0|20 s at 120 %|Turns sideways and is not there. Blocks half the next hit.
skimray>Riverbed slap|S|70|10 s at 155 %|Sounds expensive. Foe’s Guard down.
skimray>Look at it go|T|0|15 s at 130 %|So graceful the foe forgets whose turn it is. Foe’s Snap down.
tidecloak>Going out|S|80|15 s at 145 %|The whole floor moves and takes the foe with it.
tidecloak>Hem of the sea|G|0|20 s at 125 %|It pulls the cloak round and the hit gets wet. Sends back a quarter of the hit.
tidecloak>Coming back in|S|95|8 s at 140 %, then 10 s at 165 %|You had just started looking for shells.
tidecloak>Spring tide|T|0|10 s at 150 %|Twice a month, and today. Snap up.
bollardcrab>Tie up here|S|35|45 s at 100 %, under 70 rpm|Rope burn, mostly.
bollardcrab>Hold fast|G|0|45 s at 95 %, under 70 rpm|It held a ferry once. It can hold this. Blocks half the next hit.
bollardcrab>Rusty nip|S|50|30 s at 108 %, under 70 rpm|Get a tetanus shot. Foe’s Guard down.
bollardcrab>Barnacle grip|T|0|60 s at 92 %|Good luck moving it. Good luck moving at all. Foe’s Snap down.
harbourmaster>No mooring|S|80|45 s at 108 %, under 70 rpm|It was on the sign. It is also on your shin.
harbourmaster>Harbour dues|T|0|60 s at 98 %, under 70 rpm|Payable on arrival, in Grit, exact change. Foe’s next move costs 2 more Grit.
harbourmaster>Breakwater|G|0|60 s at 95 %|The sea has been trying since 1840. Guard up.
harbourmaster>Cast off|S|95|30 s at 118 %|Your rope, its claw, the open water.
clampet>Snap shut|S|40|30 s at 105 %|It was not listening after all. Goes first.
clampet>Not at home|G|0|60 s at 90 %|Knock as much as you like. Blocks half the next hit.
clampet>Grit in the shell|T|0|60 s at 92 %, under 70 rpm|Give it a few years and that is a pearl. 1 Grit back.
clampet>Slow pinch|S|50|60 s at 98 %|You have time to move. You will not move.
pearlguard>Priceless|S|85|45 s at 110 %|Insured for more than you are.
pearlguard>Polish|T|0|60 s at 95 %|Another layer over whatever hurt it. A quarter of its Legs back. Guard up.
pearlguard>The vault|G|0|60 s at 98 %, under 70 rpm|It shuts. That is the end of the conversation. Takes half damage, and 2 Grit back.
pearlguard>Kept finger|S|100|40 s at 115 %, under 70 rpm|It has a collection. Foe’s Punch down.
kelpony>Trot on the tide|S|50|60 s at 88 %|Clip, clop, splosh.
kelpony>Weed round the ankles|T|0|60 s at 85 %|A lot of weed and no sensible way out of it. Foe’s Snap down.
kelpony>Sway|G|0|60 s at 82 %|It leans with the water, and the hit leans with it. Blocks half the next hit.
kelpony>Side-saddle kick|S|65|50 s at 95 %|From the side nobody was watching. Ignores a Guard.
riptidecourser>Undertow|S|80|60 s at 94 %|You are not where you were. Foe’s Snap down.
riptidecourser>Hold the pace|T|0|75 s at 88 %|It settles in. It could do this until Thursday. A quarter of its Legs back.
riptidecourser>Against the flood|S|95|45 s at 104 %|Upstream, in the dark, without breathing hard.
riptidecourser>Foam mane|G|0|60 s at 90 %|All you hit was spray. Blocks half the next hit.
pricklebuoy>Mind the spines|S|35|45 s at 100 %|You were told. There is a sign on the chart.
pricklebuoy>Bob|G|0|60 s at 90 %|It goes down. It comes up. It is in the same place. Sends back a quarter of the hit.
pricklebuoy>Spike in the sandal|S|50|20 s at 118 %|Hop about as much as you like. Foe’s Snap down.
pricklebuoy>Channel marker|T|0|50 s at 95 %|Keep to the left of it or else. Foe’s Guard down.
fivespoke>Cartwheel in|S|35|20 s at 110 rpm|Five points, five little slaps.
fivespoke>Grow it back|T|0|50 s at 90–95 rpm|Lost a leg on Monday, had it back by Friday. A quarter of its Legs back.
fivespoke>Point made|S|50|15 s at 118 rpm|And the other four. Goes first.
fivespoke>Suckers on|G|0|45 s at 95 rpm|It is a starfish. This is most of what it does. Blocks half the next hit.
canalcroc>Bath time|S|55|40 s at 105 %|It remembers the taps.
canalcroc>Log impression|G|0|60 s at 92 %|You hit a log. The log is smiling. Blocks half the next hit.
canalcroc>Outgrew the tub|T|0|45 s at 100 %, under 70 rpm|It only ever gets bigger from here. Punch up.
canalcroc>Towpath tax|S|70|30 s at 115 %, under 70 rpm|One ankle per person. Foe’s Punch down.
sluicejaw>Mostly closes|S|85|45 s at 112 %, under 70 rpm|The gates, and also the teeth.
sluicejaw>Lower the water|T|0|60 s at 98 %|The foe is suddenly standing in a very deep hole. Foe’s Guard down.
sluicejaw>Lock-keeper|G|0|60 s at 95 %, under 70 rpm|Nothing comes through until it says so. Guard up.
sluicejaw>Whole boat|S|105|35 s at 120 %|It has done a narrowboat. It did not need sauce.
drainpipeeel>Down the spout|S|50|15 s at 115 rpm|Straight down and out at the bottom. Goes first.
drainpipeeel>Flicker|T|0|30 s at 105 rpm|The lights go. When they come back, it has moved. Foe’s Snap down.
drainpipeeel>Wet socket|S|65|2 × 15 s at 118 rpm, 15 s easy between|You really should have called somebody. Hits twice.
drainpipeeel>Bend in the pipe|G|0|40 s at 100 rpm|The hit gets stuck about halfway. Blocks half the next hit.
ferryheron>Exact fare|S|55|60 s at 90 %|No notes. No contactless. Foe’s next move costs 2 more Grit.
ferryheron>Stand on one side|G|0|60 s at 85 %|It can wait. It has waited for longer than you. Takes half damage, and 2 Grit back.
ferryheron>Spear a tiddler|S|70|40 s at 100 %|One long pause, then no pause at all. Goes first.
ferryheron>Last crossing|T|0|75 s at 85 %|Everybody aboard. Mind the gap. Mind the beak. A quarter of its Legs back.
anchorback>Drag anchor|S|95|75 s at 94 %|It brings most of the seabed along. Foe’s Snap down.
anchorback>Hull like that|G|0|60 s at 92 %|Ships break on it. It hums. Takes half damage, and 2 Grit back.
anchorback>Forty fathoms|T|0|60 s at 90 %|Everything is heavier down here. Foe’s Punch down.
anchorback>Outlast the fleet|S|115|30 s at 90 %, then 45 s at 104 %|One by one they went home. It did not.
oldfathom>Deeper than that|S|115|90 s at 95 %|You reach for the bottom. There is not one.
oldfathom>What the lake knows|T|0|75 s at 92 %|It tells the foe something quiet. The foe sits down. Foe’s Punch down. Foe’s Snap down.
oldfathom>Before there was water|G|0|75 s at 92 %|It has always been here. The hit is only passing through. Takes half damage, and 2 Grit back.
oldfathom>Up it comes|S|130|30 s at 90 %, then 50 s at 108 %|The lake is suddenly much shallower. Ignores a Guard.
mudlet>Splat|S|30|45 s at 88 %|There is no technique.
mudlet>Stuck to your frame|T|0|60 s at 80 %|You will be finding bits of it for weeks. Foe’s Snap down.
mudlet>Dry out|G|0|60 s at 75 %|Goes crusty. Surprisingly tough when crusty. Blocks half the next hit.
mudlet>Down the back|S|45|50 s at 92 %|Cold, wet and well aimed. Foe’s Guard down.
wallowmaw>Sit in it|S|80|60 s at 94 %|The bog goes up. So does everybody near it.
wallowmaw>Lovely and warm|T|0|75 s at 82 %|Ten minutes in the wallow and it is a new beast. A quarter of its Legs back.
wallowmaw>Hide like a doormat|G|0|60 s at 88 %|Wipe your feet on the way out. Blocks half the next hit.
wallowmaw>Bog standard|S|95|75 s at 98 %|It is the standard by which bogs are measured. Foe’s Snap down.
rutworm>Ruin the line|S|35|45 s at 100 %|There was one good line. There was.
rutworm>Follow the groove|T|0|60 s at 92 %, under 70 rpm|Once it is in, it is in. Punch up.
rutworm>Down a hole|G|0|45 s at 95 %|Technically still in the arena. Blocks half the next hit.
rutworm>Front wheel grab|S|50|30 s at 110 %, under 70 rpm|You go one way. The bike has other plans. Foe’s Snap down.
trenchwyrm>Undermine|S|90|45 s at 110 %, under 70 rpm|The floor was load-bearing. Foe’s Guard down.
trenchwyrm>Not on the map|T|0|60 s at 98 %|The organisers would like to apologise. Foe’s Snap down.
trenchwyrm>Dug in deep|G|0|75 s at 95 %, under 70 rpm|Two metres down and quite comfortable. Guard up.
trenchwyrm>Course change|S|115|40 s at 118 %, under 70 rpm|The route now goes through you.
peatfrog>Tongue out|S|35|6 s at 150 %|Two thousand years of aim. Goes first.
peatfrog>Well preserved|G|0|15 s at 120 %|It has kept beautifully. Blocks half the next hit.
peatfrog>Peaty burp|T|0|10 s at 130 %|Smoky, with a long finish. Foe’s Punch down.
peatfrog>Big old hop|S|50|10 s at 145 %|Lands on something. You, usually.
quagbaron>Collect the rent|S|80|12 s at 150 %|In person, by the ankle. Foe’s next move costs 2 more Grit.
quagbaron>Croak from the throne|T|0|10 s at 145 %|Everybody in the bog stops what they are doing. Foe’s Guard down.
quagbaron>Bow lower|S|95|8 s at 170 %|You are now eye level with the mud.
quagbaron>Lily pad guard|G|0|15 s at 130 %|One of his many, many loyal pads. Takes half damage, and 2 Grit back.
splatsnail>Delighted arrival|S|35|60 s at 88 %|Straight in for the hug, dripping.
splatsnail>Trail of it|T|0|60 s at 80 %|The foe is now also covered in it. Foe’s Snap down.
splatsnail>Back indoors|G|0|75 s at 80 %|Leaves the mess outside for once. Blocks half the next hit.
splatsnail>Belly slap|S|50|45 s at 95 %|It has only got the one foot. It is a big one.
fenhouse>Soup’s on|T|0|75 s at 82 %|Leek, potato and something from the fen. A quarter of its Legs back.
fenhouse>Front door|S|60|50 s at 96 %|It opens outwards. Quickly. Goes first.
fenhouse>Come in out of the rain|G|0|75 s at 85 %|There is room. There is always room. Takes half damage, and 2 Grit back.
fenhouse>House moves|S|75|75 s at 95 %|You were standing where the kitchen goes.
clodfoot>One big stomp|S|50|40 s at 105 %, under 70 rpm|Size twelve in every direction.
clodfoot>Three fields deep|G|0|60 s at 92 %|It is mostly field in there. Blocks half the next hit.
clodfoot>Pick up more mud|T|0|60 s at 95 %, under 70 rpm|A bit from here, a bit from there. Guard up.
clodfoot>Boot scraper|S|70|30 s at 115 %|You are the scraper. Foe’s Guard down.
mirecolossus>Lost and found|S|95|45 s at 112 %, under 70 rpm|It returns every shoe at once.
mirecolossus>Up to the axles|T|0|60 s at 98 %, under 70 rpm|You pedal. Nothing happens. You pedal. Foe’s Snap down.
mirecolossus>Swallowed whole field|G|0|75 s at 95 %|It took the hedge as well. Takes half damage, and 2 Grit back.
mirecolossus>Size 44 left|S|115|40 s at 118 %|The right one is still in there somewhere.
marshlight>This way|S|50|20 s at 112 rpm|It was not this way.
marshlight>Quick way through|T|0|40 s at 100 rpm|Forty minutes longer and there is a bull. Foe’s next move costs 2 more Grit.
marshlight>Blink out|G|0|30 s at 105 rpm|You swing at where it was. Blocks half the next hit.
marshlight>Wet feet|S|65|15 s at 120 rpm|By the time you notice, it is over the ankles. Foe’s Snap down.
willothewheel>Never let it go|S|90|45 s at 110 rpm|You followed it down here. You did this.
willothewheel>Lovely steady pace|T|0|60 s at 98–102 rpm|So smooth you forget to look up. Foe’s Punch down.
willothewheel>Gone round the bend|G|0|45 s at 105 rpm|It was right there. It is always right there. Takes half damage, and 2 Grit back.
willothewheel>The last wheel|S|115|2 × 20 s at 120 rpm, 15 s easy between|You take the wheel. The bog takes you. Ignores a Guard.
mirecroc>Not a log|S|60|8 s at 160 %|Told you. Goes first.
mirecroc>Look like a log|G|0|20 s at 120 %|Moss, bark, a small knot. Very good. Blocks half the next hit.
mirecroc>Snap a hub|S|75|12 s at 150 %|Front or rear, it does not mind. Foe’s Guard down.
mirecroc>Low in the water|T|0|15 s at 130 %|Only the eyes. Only just the eyes. Snap up.
bogmidge>Up the nose|S|30|15 s at 115 rpm|Every time. How does it know.
bogmidge>Bring everybody|T|0|30 s at 105 rpm|It was never just the one. Foe’s Punch down.
bogmidge>Through the vest|S|45|20 s at 118 rpm|Straight past the good jersey and the base layer. Ignores a Guard.
bogmidge>Impossible to swat|G|0|30 s at 110 rpm|You hit yourself instead. Blocks half the next hit.
muddobbin>Broom wagon|S|65|75 s at 92 %|It is right behind you with the door open.
muddobbin>Nobody climbs in|T|0|60 s at 88 %|It looks at you kindly. You find another gear. A quarter of its Legs back.
muddobbin>Plough on|S|85|60 s at 97 %|The field had it coming. Foe’s Guard down.
muddobbin>Mudguard|G|0|75 s at 85 %|It is not a pun, it is a lifesaver. Guard up.
grandmothermire>She was talking|S|115|45 s at 112 %, under 70 rpm|You interrupted. There is a price for that.
grandmothermire>Come here, let me look at you|T|0|75 s at 95 %|She holds your chin. You feel about six. Foe’s Punch down. Foe’s Snap down.
grandmothermire>Under her shawl|G|0|75 s at 95 %|Moss, lichen, and a smell of tea. Takes half damage, and 2 Grit back.
grandmothermire>What the bog keeps|S|130|50 s at 115 %, under 70 rpm|Your bike from 1998, handlebars first. Foe’s Snap down.
driplet>Every nine seconds|S|30|60 s at 85 %|Nine seconds.
driplet>Drip again|S|45|60 s at 92 %|Nine more seconds. You knew it was coming. Goes first.
driplet>Puddle up|T|0|60 s at 78 %|It pulls itself together from the floor. A quarter of its Legs back.
driplet>Hold it in|G|0|60 s at 82 %|A long, worrying silence. Blocks half the next hit.
stalagmaw>Ten thousand years|S|80|75 s at 95 %|Slow to grow. Quick to shut.
stalagmaw>Top meets bottom|S|95|60 s at 100 %|There was a gap. You were in it. Foe’s Guard down.
stalagmaw>Mineral deposit|T|0|75 s at 88 %|One more layer never hurt. Guard up.
stalagmaw>Column|G|0|75 s at 90 %|Now it is holding the roof up. Be careful. Takes half damage, and 2 Grit back.
dynamobat>Flap harder|S|35|20 s at 112 rpm|Lights up like a cheap Christmas tree.
dynamobat>In the eyes|T|0|30 s at 105 rpm|Two hundred lumens, no warning. Foe’s Snap down.
dynamobat>Upside-down nap|T|0|45 s at 90–95 rpm|All the blood goes to its best ideas. A quarter of its Legs back.
dynamobat>Hair tangle|S|50|15 s at 118 rpm|It is as unhappy about it as you are. Foe’s next move costs 2 more Grit.
vaultwing>Low hum|S|70|45 s at 105 rpm|You feel it in your fillings. Foe’s Guard down.
vaultwing>The chamber hums back|S|90|2 × 20 s at 115 rpm, 15 s easy between|Once from the front. Once from everywhere. Hits twice.
vaultwing>Fold the dark round|G|0|45 s at 100–105 rpm|Two big wings, no gaps. Takes half damage, and 2 Grit back.
vaultwing>Turn out the stars|T|0|40 s at 108 rpm|You did not notice there were any until now. Foe’s Snap down.
lampworm>Come and see|S|35|45 s at 98 %|You came and saw.
lampworm>Soft little light|T|0|60 s at 90 %|So warm. So close to the teeth. Foe’s Guard down.
lampworm>Wick down|G|0|45 s at 95 %|It turns itself off and hopes. Blocks half the next hit.
lampworm>Chomp the curious|S|50|30 s at 110 %|Every time. They never learn. Goes first.
tunnelregent>Royal progress|S|90|45 s at 112 %, under 70 rpm|It is coming through. It is not going round.
tunnelregent>Helmet off|T|0|60 s at 98 %|You forgot your manners, and then your Guard. Foe’s Guard down.
tunnelregent>Long live the tunnel|T|0|75 s at 95 %|A thousand small lamps nod. A quarter of its Legs back. Punch up.
tunnelregent>Cave-in by appointment|S|115|40 s at 118 %, under 70 rpm|She did send a card. Ignores a Guard.
spokespinner>Lace it up|S|50|25 s at 110 rpm|Thirty-two of them, all round your legs. Foe’s Snap down.
spokespinner>Sticky true|T|0|40 s at 100–105 rpm|Straight as a die and twice as gluey. Snap up.
spokespinner>Pluck a spoke|S|65|15 s at 120 rpm|It goes ping. You go ow. Goes first.
spokespinner>Dew on the web|G|0|45 s at 98–102 rpm|Pretty. Also a net. Blocks half the next hit.
wheelweaver>Three-cross|S|80|45 s at 108 rpm|Over, over, under you.
wheelweaver>Never out of true|G|0|60 s at 98–102 rpm|A tenth of a millimetre is a scandal. Sends back a quarter of the hit.
wheelweaver>Bind the axle|T|0|40 s at 108 rpm|Nothing on the foe turns any more. Foe’s Snap down.
wheelweaver>Ride through it, then|S|95|2 × 20 s at 118 rpm, 15 s easy between|You were warned about the web. Hits twice.
quartzling>Ping|S|50|6 s at 160 %|High, clear and right between the eyes. Goes first.
quartzling>Chip off|S|65|12 s at 145 %|A small piece of it goes a long way. Foe’s Guard down.
quartzling>Hates being tapped|G|0|15 s at 125 %|Tap it and see. Sends back a quarter of the hit.
quartzling>Catch the light|T|0|10 s at 135 %|For a second it is the only thing in the cave. Snap up.
prismarch>All seven colours|S|95|3 × 8 s at 155 %, 12 s easy between|Indigo is the one that hurts. Hits twice.
prismarch>Bend the light|G|0|15 s at 130 %|It is standing about a metre from where it is standing. Takes half damage, and 2 Grit back.
prismarch>White again|S|115|15 s at 160 %|It puts the colours back, all of them, all at once.
prismarch>Facet by facet|T|0|12 s at 145 %|Every side of it is the sharp side. Punch up. Snap up.
echonewt>Hello|S|35|60 s at 88 %|Hello. Hello. Hello.
echonewt>Listen harder|T|0|60 s at 80 %|It heard you decide to do that. Snap up.
echonewt>Soft frill|T|0|75 s at 78 %|Three quiet minutes under a wet rock. A quarter of its Legs back.
echonewt>Say it again|S|50|50 s at 94 %|It repeats your own mistake back to you. Foe’s Punch down.
palewyrm>What is a sun|S|85|75 s at 95 %|It is a real question. It asks it with its whole weight.
palewyrm>Feel along the wall|T|0|60 s at 88 %|Slowly, slowly, and there you are. Foe’s Guard down.
palewyrm>Cold blood|G|0|75 s at 85 %|It hardly notices. It hardly notices anything. Takes half damage, and 2 Grit back.
palewyrm>Something moved|S|100|45 s at 104 %|You breathed. That was enough. Goes first.
gloomcap>Bonk of spores|S|35|45 s at 98 %|A soft thump and a cough.
gloomcap>Damp corner|T|0|60 s at 90 %|It does its best growing in your worst places. A quarter of its Legs back.
gloomcap>Lid on|G|0|45 s at 95 %, under 70 rpm|Hat down, lights out. Blocks half the next hit.
gloomcap>Cloud of doubt|T|0|45 s at 98 %|Did you lock the car, though. Foe’s Punch down.
sporewarden>Breathe out|S|80|60 s at 104 %|The air goes green, then the foe does. Foe’s Punch down.
sporewarden>Ring of the small|G|0|60 s at 95 %|They come up all round it, shoulder to shoulder. Guard up.
sporewarden>Down through the roots|S|95|45 s at 112 %, under 70 rpm|It was under you the whole time. Ignores a Guard.
sporewarden>Once a season|T|0|75 s at 95 %|It is spring down here now. A quarter of its Legs back.
minecartmoll>No brakes|S|70|10 s at 155 %|She did mention it. She was shouting it. Goes first.
minecartmoll>Round the bend on two|S|90|15 s at 150 %|Two wheels, one scream, no plan.
minecartmoll>Coal in the lamp|T|0|12 s at 140 %|A bit more light and a lot more speed. Snap up.
minecartmoll>Gone through you|G|0|15 s at 125 %|Cold. A bit sooty. Blocks half the next hit.
gemback>Pinch to order|S|65|40 s at 108 %|Would sir like the left or the right.
gemback>Appraisal|T|0|60 s at 95 %|It has priced the foe. It was not flattering. Foe’s Guard down.
gemback>Hard as they come|G|0|60 s at 95 %, under 70 rpm|Nine and a half on the scale. Guard up.
gemback>Crown jewels|S|85|45 s at 112 %|Low blow. Very expensive. Foe’s Punch down.
sootmoth>Smudge|S|50|20 s at 110 rpm|On the white one. Obviously.
sootmoth>Flap of ash|T|0|30 s at 105 rpm|Everybody blinks at once. Foe’s Snap down.
sootmoth>Drawn to the lamp|S|65|15 s at 120 rpm|It headbutts the light until the light gives up. Goes first.
sootmoth>Settle on the shelf|G|0|45 s at 95–100 rpm|You could not hit it without breaking something. Blocks half the next hit.
potholer>Squeeze through|S|35|8 s at 145 %|Breathe out. More. There. Ignores a Guard.
potholer>Knock on the helmet|G|0|15 s at 120 %|It is what the helmet is for. Blocks half the next hit.
potholer>Just one more passage|T|0|12 s at 130 %|It said that four hours ago. Snap up.
potholer>Rope trick|S|50|10 s at 145 %|It comes down on you like a small, cheerful piano.
thelowlight>A lamp left on|S|115|45 s at 112 rpm|You swam towards it. Everybody does.
thelowlight>Lake under the lake|T|0|60 s at 98–102 rpm|You look down and there is more down. Foe’s Snap down. Foe’s Punch down.
thelowlight>No ripples|G|0|60 s at 100 rpm|Whatever you threw, the water closed over it. Takes half damage, and 2 Grit back.
thelowlight>Something is home|S|130|2 × 25 s at 120 rpm, 15 s easy between|The light goes out. That was the warning. Ignores a Guard.
underking>Sitting on one|S|115|45 s at 114 %, under 70 rpm|The mountain moves over. You are where it moves to.
underking>Seven dead lamps|T|0|60 s at 98 %|One by one, the lights behind you go. Foe’s Guard down. Foe’s Snap down.
underking>Under all of it|G|0|75 s at 95 %, under 70 rpm|There is a whole range on its shoulders already. Takes half damage, and 2 Grit back.
underking>Rise|S|130|60 s at 112 %, under 70 rpm|It has not stood up since the ice.
`,
  `
grassnip>Ankle nip|S|30|5 s at 150 %|Right on the sock line.
grassnip>Verge dash|T|0|8 s at 135 %|Off into the long stuff and out again somewhere else. Snap up.
grassnip>Win at once|S|50|6 s at 165 %|It has declared victory. It may have a point. Goes first.
grassnip>Hide in a tuft|G|0|12 s at 120 %|One ear is showing. Do not say anything. Blocks half the next hit.
meadowmane>Run the field|S|80|15 s at 148 %|The whole meadow leans on you.
meadowmane>Seed on the wind|T|0|10 s at 145 %|It is in the foe’s eyes, and ears, and socks. Foe’s Snap down.
meadowmane>Summer coat|T|0|15 s at 135 %|An hour in the sun does what a week of rest does not. A quarter of its Legs back.
meadowmane>No wind at all|S|95|9 s at 170 %|Then why is the grass moving. Goes first.
nettlekin>Wants a hug|S|35|30 s at 105 %|Everyone still talks about it.
nettlekin>Itch|T|0|45 s at 95 %|It gets worse if you think about it. You are thinking about it. Foe’s Punch down.
nettlekin>Prickle up|G|0|45 s at 95 %|All of them, all at once. Sends back a quarter of the hit.
nettlekin>Second hug|S|45|40 s at 108 %|It really did mean well. Foe’s Snap down.
stingbriar>Over the bike rack|S|60|40 s at 110 %, under 70 rpm|The bikes are fine.
stingbriar>You can’t have them|G|0|60 s at 95 %|It has decided. Blocks half the next hit.
stingbriar>Grow a bit|T|0|60 s at 92 %|A week’s growth while you were tying your shoe. A quarter of its Legs back. Punch up.
stingbriar>Snag|S|75|30 s at 118 %|That was a good pair of bibs. Foe’s Guard down.
thornmonarch>Long live the hedge|S|95|45 s at 112 %, under 70 rpm|The maze has one rule now.
thornmonarch>Dead end|T|0|60 s at 98 %|You have been here before. You have been here twice. Foe’s Snap down.
thornmonarch>Ring of briars|G|0|75 s at 95 %|The way in is the same as the way out, which is no. Sends back a quarter of the hit.
thornmonarch>Off with their socks|S|115|40 s at 120 %|A royal decree, with thorns. Foe’s Guard down.
dandyclock>Puff|S|30|40 s at 95 rpm|What o’clock is it. It is hit o’clock.
dandyclock>Make a wish|T|0|45 s at 90–95 rpm|It cannot tell you what it was. A quarter of its Legs back.
dandyclock>Off on the breeze|G|0|30 s at 105 rpm|Most of it is over there now. Blocks half the next hit.
dandyclock>Tickle the nose|S|45|20 s at 112 rpm|The foe sneezes and hits itself. Foe’s Punch down.
seedstorm>Every lawn in the county|S|80|45 s at 108 rpm|They will be up by Thursday.
seedstorm>White-out in June|T|0|40 s at 105 rpm|Can anybody see the road. Can anybody see anything. Foe’s Snap down.
seedstorm>Ten thousand small parachutes|S|95|3 × 12 s at 118 rpm, 12 s easy between|They land one after another, for ages. Hits twice.
seedstorm>Root in|T|0|60 s at 95–100 rpm|Wherever it lands is home. A quarter of its Legs back. Guard up.
ladybrake>Count to seven|S|35|25 s at 108 rpm|Seven spots, seven little taps.
ladybrake>Feather it|G|0|40 s at 95–100 rpm|Two fingers, no panic. Blocks half the next hit.
ladybrake>Shell open|T|0|20 s at 112 rpm|Tidy red doors, and off she goes. Snap up.
ladybrake>Full stop|S|50|15 s at 118 rpm|Right in front of you, on purpose. Foe’s Snap down.
balehop>Rolls and means it|S|35|60 s at 88 %|Downhill, on purpose, honestly.
balehop>String round the middle|G|0|60 s at 82 %|Holds everything in, including the hit. Blocks half the next hit.
balehop>Itchy back|T|0|60 s at 80 %|It is in your collar. It will always be in your collar. Foe’s Punch down.
balehop>Off the trailer|S|50|45 s at 96 %|The one bale nobody tied down. Goes first.
haystalker>Count again|S|85|60 s at 96 %|Ten. Goes first.
haystalker>Stand very still|G|0|75 s at 85 %|It has been a bale all day. It can be a bale now. Takes half damage, and 2 Grit back.
haystalker>Harvest supper|T|0|75 s at 85 %|Bread, cheese and a long look at the foe. A quarter of its Legs back.
haystalker>Pitchfork practice|S|95|45 s at 104 %|It learned from the farmer. The farmer moved.
cowpatbeetle>Push it|S|35|60 s at 90 %|Not far. Not fast. Right at you.
cowpatbeetle>Will not be told|T|0|60 s at 82 %|You can explain it all you like. Punch up.
cowpatbeetle>Behind the ball|G|0|60 s at 80 %|Nobody wants to hit that. Blocks half the next hit.
cowpatbeetle>It rolled back|D|0|75 s at 80 %|All the way to the bottom. It starts again.
dungchariot>Over the hill at last|S|95|60 s at 98 %|Thirty levels of pushing, all going the other way.
dungchariot>Nobody stands downwind|T|0|60 s at 88 %|The foe is breathing through its sleeve. Foe’s Punch down. Foe’s next move costs 2 more Grit.
dungchariot>Scarab shell|G|0|75 s at 88 %|People used to worship this. It sees why. Takes half damage, and 2 Grit back.
dungchariot>Momentum|S|110|30 s at 92 %, then 45 s at 105 %|It cannot stop either. Ignores a Guard.
hushhopper>All go quiet|T|0|20 s at 112 rpm|The foe suddenly feels it has said something wrong. Foe’s Snap down.
hushhopper>Long back legs|S|50|15 s at 118 rpm|From a standing start, from inside a tuft. Goes first.
hushhopper>Chirp about it|S|65|30 s at 110 rpm|It tells everyone. It tells them twice. Hits twice.
hushhopper>Between the blades|G|0|40 s at 100 rpm|Green on green on green. Blocks half the next hit.
larkspurt>Up at five|S|35|6 s at 150 %|You were asleep. Goes first.
larkspurt>Up at five again|S|50|8 s at 150 %|You had only just got back to sleep. Goes first.
larkspurt>Straight up singing|T|0|10 s at 130 %|Higher, louder, somehow higher. Snap up.
larkspurt>Drop into the corn|G|0|12 s at 120 %|It was in the sky a second ago. Blocks half the next hit.
skyclarion>One long note|S|80|15 s at 145 %|The windows go. Then the glasses. Then you. Foe’s Guard down.
skyclarion>Sound the attack|T|0|10 s at 145 %|Everyone sits up. Nobody has eaten. Punch up. Snap up.
skyclarion>Dive on the chorus|S|95|8 s at 170 %|It comes in on the beat.
skyclarion>Above the noise|G|0|15 s at 125 %|You can hit the song. The bird is elsewhere. Blocks half the next hit.
strawman>Wrong turn|T|0|60 s at 85 %|It points with real confidence. You are in a farmyard. Foe’s Snap down.
strawman>Flap the sleeves|S|55|60 s at 92 %|More arm than you were expecting.
strawman>Full of straw|G|0|60 s at 82 %|Nothing in there to hurt. Blocks half the next hit.
strawman>Straight on, 1987|S|70|45 s at 100 %|The race went that way. So does the arm. Goes first.
hollowharvest>The crows asked|S|95|75 s at 95 %|They come when it nods.
hollowharvest>Candle in the head|T|0|60 s at 92 %|Something behind the eyes flares up. Punch up. 1 Grit back.
hollowharvest>Row upon row|G|0|75 s at 88 %|You hit one. They were all it. Takes half damage, and 2 Grit back.
hollowharvest>Bring it in|S|115|45 s at 106 %|Scythe’s out. Weather’s turning. Foe’s Punch down.
bramblefox>Gap in the hedge|S|55|8 s at 155 %|It was through before you saw it was a gap. Goes first.
bramblefox>Close it behind|T|0|10 s at 140 %|It knew it would. You did not. Foe’s Snap down.
bramblefox>Blackberry stop|T|0|15 s at 125 %|Purple whiskers and no regrets. A quarter of its Legs back.
bramblefox>Snatch and gone|S|70|10 s at 155 %|Check your back pocket. Foe’s next move costs 2 more Grit.
thistledrake>Hardest line|S|90|45 s at 112 %|It chose the steep side to make a point.
thistledrake>What kept you|T|0|60 s at 98 %|It has already had a coffee. Foe’s Punch down.
thistledrake>Quill coat|G|0|60 s at 95 %, under 70 rpm|Every bit of it is the bit you should not touch. Sends back a quarter of the hit.
thistledrake>Purple crown|S|110|35 s at 120 %|Downwards, from a height, spikes first. Foe’s Guard down.
clovercalf>Little bunt|S|35|45 s at 98 %|Head down, tail up, eyes shut.
clovercalf>Eat a lucky one|T|0|60 s at 92 %|Tastes the same as the others. A quarter of its Legs back.
clovercalf>Bell round the neck|T|0|45 s at 98 %|You heard it coming. That is worse. Foe’s Snap down.
clovercalf>Stubborn feet|G|0|60 s at 92 %, under 70 rpm|It is not moving until it has finished chewing. Blocks half the next hit.
fourleafbull>Out of luck|S|85|45 s at 110 %, under 70 rpm|Yours, specifically. Foe’s Guard down.
fourleafbull>Fence to starters|S|95|40 s at 115 %, under 70 rpm|Posts and all.
fourleafbull>Four leaves up|T|0|75 s at 95 %|It had one saved behind its ear. A quarter of its Legs back. Punch up.
fourleafbull>Field boundary|G|0|60 s at 98 %|It ends where the bull says. Guard up.
thelongmeadow>Breathe in|T|0|75 s at 92 %|Every hedge for a mile goes tight. A quarter of its Legs back. Guard up.
thelongmeadow>You are on its back|S|115|75 s at 96 %|You have been for about an hour.
thelongmeadow>Skylarks and all|G|0|75 s at 88 %|The hit lands somewhere near the pond. Takes half damage, and 2 Grit back.
thelongmeadow>Roll over|S|130|45 s at 92 %, then 45 s at 106 %|The horizon changes places with the sky. Foe’s Snap down.
twigby>Poke|S|30|30 s at 104 %|It is a stick. It poked you.
twigby>Wait for it|S|50|45 s at 104 %|No, definitely a stick. Ow. Goes first.
twigby>Play dead wood|G|0|60 s at 90 %|A very convincing stick. Blocks half the next hit.
twigby>New leaf|T|0|60 s at 90 %|Just the one. It is very proud. A quarter of its Legs back.
timberwake>Eighty years of carts|S|80|45 s at 110 %, under 70 rpm|It gives them all back in one go.
timberwake>Handed in its notice|T|0|60 s at 98 %|Whatever was standing on it is not now. Foe’s Guard down.
timberwake>Good oak pegs|G|0|75 s at 95 %|Not one nail in it. Guard up.
timberwake>Collapse politely|S|100|40 s at 116 %, under 70 rpm|It gave plenty of creaks first. Foe’s Snap down.
acornet>Conk|S|35|45 s at 92 %|From a height, on the crown of the head.
acornet>Cap down|G|0|60 s at 80 %|Smallest helmet in the wood. Blocks half the next hit.
acornet>Think about being big|T|0|75 s at 80 %|It has a hundred years. It is not worried. Punch up.
acornet>Bury itself|T|0|60 s at 78 %|A squirrel will forget where. It usually works out. A quarter of its Legs back.
oakfather>First hundred years|T|0|75 s at 88 %|Growing. Do not rush it. A quarter of its Legs back. Guard up.
oakfather>Second hundred years|G|0|75 s at 88 %|Standing. Go round. Takes half damage, and 2 Grit back.
oakfather>Third hundred years|S|95|75 s at 96 %|And now it would like a word.
oakfather>Everything with roots|S|115|60 s at 104 %|The path gets up as well. Ignores a Guard.
barkmoth>Too polite to say|T|0|45 s at 95–100 rpm|You leaned on it for an hour. It let you. Foe’s Punch down.
barkmoth>Flutter off the bark|S|50|20 s at 112 rpm|Half the tree just left. Goes first.
barkmoth>Look like lichen|G|0|45 s at 98–102 rpm|Fourth patch from the left. Or fifth. Blocks half the next hit.
barkmoth>Dusty wings|S|65|15 s at 120 rpm|It is all over your glasses. Foe’s Snap down.
lunarveil>Moonrise|S|80|45 s at 106 rpm|Slow, white and straight at you.
lunarveil>Follow your rear light|T|0|40 s at 105 rpm|It has decided you are the moon. Snap up.
lunarveil>Draw the veil|G|0|60 s at 98–102 rpm|There is nothing behind it. There was a moment ago. Takes half damage, and 2 Grit back.
lunarveil>Pull of the moon|S|95|2 × 20 s at 118 rpm, 15 s easy between|Twice a day, like the tide. Hits twice.
fawnwheel>Legs everywhere|S|35|10 s at 140 %|It does not know which one hit you either.
fawnwheel>Freeze|G|0|15 s at 120 %|If it does not move, you cannot see it. That is the theory. Blocks half the next hit.
fawnwheel>Skitter|T|0|8 s at 140 %|On ice, on leaves, on nothing at all. Snap up.
fawnwheel>Learned to gallop|S|50|8 s at 155 %|About four seconds ago. Goes first.
stagbreaker>Through the lights|S|80|10 s at 160 %|They were red. He was not interested. Goes first.
stagbreaker>Clash|S|95|12 s at 158 %|You can hear it two valleys away. Foe’s Guard down.
stagbreaker>October|T|0|15 s at 140 %|He gets like this every October. Punch up.
stagbreaker>Head down, stand still|G|0|15 s at 130 %|Twelve points, all facing you. Sends back a quarter of the hit.
rollerlouse>Worry about hills|S|35|60 s at 88 %|The hill was right to be worried about it.
rollerlouse>Tuck in the feet|G|0|60 s at 80 %|The world is outside. It is inside. Good. Blocks half the next hit.
rollerlouse>Under the log|T|0|75 s at 78 %|Cool, dark, nobody asking anything. A quarter of its Legs back.
rollerlouse>Marble run|S|50|50 s at 95 %|Clack, clack, clack, clack, you.
siegelouse>Fourteen plates|G|0|75 s at 88 %|It checked every one this morning, twice. Takes half damage, and 2 Grit back.
siegelouse>Batter the gate|S|80|60 s at 97 %|Backwards, because it cannot look. Foe’s Guard down.
siegelouse>Portcullis|T|0|60 s at 88 %|Down it comes. Nobody is going anywhere. Foe’s Snap down.
siegelouse>Worry, but armoured|S|95|45 s at 105 %|Fear is a powerful engine.
toadstooltim>Lick of Tim|S|35|20 s at 110 rpm|You were told not to. Foe’s Punch down.
toadstooltim>See colours|T|0|30 s at 102 rpm|The foe is looking at its hands. Foe’s Snap down.
toadstooltim>Button up|G|0|45 s at 95 rpm|He tucks himself in under his own hat. Blocks half the next hit.
toadstooltim>Spotty shoulder|S|50|15 s at 118 rpm|White spots, red face, straight in.
dewweaver>Hundred mirrors|T|0|60 s at 96 %|The foe sees itself a hundred times. It is not a good angle. Foe’s Guard down.
dewweaver>Silk at dawn|S|65|45 s at 106 %|You ride into it face first, like everyone does. Foe’s Snap down.
dewweaver>Gone by breakfast|G|0|45 s at 98 %|There was a web here. Look, the drops are still falling. Takes half damage, and 2 Grit back.
dewweaver>Anchor thread|S|85|40 s at 114 %, under 70 rpm|One line, no give at all.
hootenant>Salute the bins|S|50|60 s at 90 %|Smartly, and with a wing.
hootenant>As you were|T|0|60 s at 84 %|Stand easy. That is an order. A quarter of its Legs back.
hootenant>Night watch|G|0|75 s at 82 %|Nothing gets by. A fox got by. Nothing else. Blocks half the next hit.
hootenant>Turn the head right round|S|65|45 s at 100 %|It was looking at you the whole time. Goes first.
coloneldusk>Where you were last night|S|85|60 s at 97 %|It has a small notebook about it. Foe’s next move costs 2 more Grit.
coloneldusk>Not a sound|S|95|50 s at 103 %|Soft feathers, hard feet. Ignores a Guard.
coloneldusk>Troops, wheel left|T|0|60 s at 90 %|Eleven small owls you had not noticed. Foe’s Punch down.
coloneldusk>Fold the wings|G|0|75 s at 88 %|Like two good coats. Takes half damage, and 2 Grit back.
pinemarvin>Owes you nuts|S|55|8 s at 155 %|He pays in one go, at speed, from above. Goes first.
pinemarvin>Up the tree|G|0|15 s at 120 %|He will be down when you have calmed down. Blocks half the next hit.
pinemarvin>Tail for balance|T|0|12 s at 132 %|Forty centimetres of confidence. Snap up.
pinemarvin>Trunk to trunk|S|70|3 × 6 s at 150 %, 10 s easy between|He never touches the floor. He touches you. Hits twice.
loosebearing>Grind|S|75|45 s at 108 %, under 70 rpm|It has been getting worse for weeks. Foe’s Guard down.
loosebearing>Pick up the bin|S|90|35 s at 118 %|Your lunch was in there.
loosebearing>Back against the bark|T|0|60 s at 95 %|Oh, that is the spot. A quarter of its Legs back.
loosebearing>Do not run|T|0|45 s at 102 %|You ran. It is so much quicker than you. Foe’s Snap down.
thewooditself>You are already in it|S|115|45 s at 112 %, under 70 rpm|You have been in it since the gate.
thewooditself>Every path bends|T|0|60 s at 98 %|Same stump. Same stump again. Foe’s Snap down. Foe’s next move costs 2 more Grit.
thewooditself>A hundred thousand trunks|G|0|75 s at 95 %|You hit one. Well done. Takes half damage, and 2 Grit back.
thewooditself>The clearing closes|S|130|60 s at 110 %, under 70 rpm|There was sky a moment ago. Foe’s Guard down.
`,
  `
pebblet>In your shoe|S|30|45 s at 98 %|Left heel. Every step.
pebblet>Free ride up|T|0|60 s at 90 %|All the way to the top without a turn of the pedals. A quarter of its Legs back.
pebblet>Just sit there|G|0|60 s at 90 %, under 70 rpm|It is extremely good at this. Blocks half the next hit.
pebblet>Skim|S|45|20 s at 116 %|One, two, three, four, forehead.
tumbledown>On purpose|S|60|40 s at 110 %, under 70 rpm|It looked you in the eye and came down.
tumbledown>Loose cobble|S|70|30 s at 116 %|Third one along. You always hit the third one along. Foe’s Snap down.
tumbledown>Dry stone|G|0|60 s at 95 %|No mortar. Pure stubbornness. Blocks half the next hit.
tumbledown>Stack back up|T|0|60 s at 94 %, under 70 rpm|Big ones at the bottom this time. A quarter of its Legs back. Guard up.
landslip>Road closed|T|0|60 s at 98 %|There is a sign now. It is under the rocks. Foe’s Snap down.
landslip>Half a hillside|S|100|45 s at 112 %, under 70 rpm|The other half is thinking about it.
landslip>Still settling|G|0|75 s at 95 %, under 70 rpm|Do not lean on anything. Takes half damage, and 2 Grit back.
landslip>The other half|S|120|40 s at 120 %, under 70 rpm|It has finished thinking. Foe’s Guard down.
skree>Downhill sideways|S|35|8 s at 145 %|With great style and no steering.
skree>Kick up dust|T|0|10 s at 130 %|Cough. Where did it go. Cough. Foe’s Snap down.
skree>Loose footing|G|0|12 s at 122 %|You swung and slid straight past. Blocks half the next hit.
skree>Lizard sprint|S|50|6 s at 165 %|Back legs only, elbows out. Goes first.
cliffdrake>Roll over in its sleep|S|85|12 s at 155 %|Off the ledge, onto you, still snoring.
cliffdrake>A hand wide|G|0|15 s at 130 %|There is only room for one of you up here. Blocks half the next hit.
cliffdrake>Fold and fall|S|100|8 s at 172 %|A thousand metres in no time at all. Goes first.
cliffdrake>Warm rock|T|0|20 s at 125 %|Twenty minutes in the sun and it is ready again. A quarter of its Legs back. Snap up.
cragkid>Standing on you|S|35|40 s at 104 %|It was the highest thing nearby.
cragkid>Eat the map|T|0|45 s at 98 %|The foe was using that. Foe’s Snap down.
cragkid>Tiny ledge|G|0|60 s at 92 %, under 70 rpm|Four hooves on a coin. Blocks half the next hit.
cragkid>Bleating height|S|50|30 s at 112 %|From above, with noise.
corniceram>Made a col|S|90|40 s at 116 %, under 70 rpm|Where you were standing, geographers now go on holiday.
corniceram>Snow lip|T|0|60 s at 98 %|The foe is standing on nothing and has just looked down. Foe’s Guard down.
corniceram>Thick skull|G|0|60 s at 98 %|There is a brain in there somewhere, well protected. Sends back a quarter of the hit.
corniceram>Run-up|S|100|15 s at 100 %, then 30 s at 120 %|It goes back a long way first. Goes first.
flintbeak>Strike a light|S|50|15 s at 118 rpm|First peck, every time. Goes first.
flintbeak>Picnic’s over|T|0|30 s at 106 rpm|Third one this summer. Foe’s next move costs 2 more Grit.
flintbeak>Sharp side|S|65|2 × 12 s at 120 rpm, 12 s easy between|Both sides are the sharp side. Hits twice.
flintbeak>Cold stone|G|0|45 s at 98–102 rpm|It goes very still and very hard. Blocks half the next hit.
obsidiancondor>A minute early|S|90|40 s at 112 rpm|The shadow lands first. Then it does. Goes first.
obsidiancondor>Black glass|G|0|45 s at 105 rpm|You see your own face, then your own punch. Sends back a quarter of the hit.
obsidiancondor>Circle once|T|0|60 s at 100–105 rpm|It only ever needs to circle once. Foe’s Punch down. Foe’s Snap down.
obsidiancondor>Night comes down|S|115|2 × 20 s at 122 rpm, 15 s easy between|Three metres of wing and no moon.
mossback>Plans to|T|0|75 s at 78 %|Any minute now. Punch up.
mossback>Slow shoulder|S|35|60 s at 88 %|You had all afternoon to move.
mossback>North side|G|0|75 s at 80 %|That is where the moss is thickest. Blocks half the next hit.
mossback>Actually moved|S|50|60 s at 95 %|Nobody was ready. Nobody has ever been ready. Goes first.
cairntortoise>One stone each|T|0|75 s at 86 %|It is up to nine hundred. Guard up.
cairntortoise>Carry the hill|S|85|75 s at 96 %|And now it puts it down.
cairntortoise>Shelter in the lee|T|0|75 s at 82 %|Flask, sandwich, back to the wind. A quarter of its Legs back.
cairntortoise>Point the way|S|100|60 s at 102 %|Down. The way is down. Foe’s Snap down.
lichenlad>A millimetre a year|T|0|45 s at 95–100 rpm|He would like to tell you about this one. Foe’s Snap down.
lichenlad>Patch of him|S|50|25 s at 110 rpm|He got on you somehow. He will be there for decades.
lichenlad>Orange bit|S|65|20 s at 118 rpm|That is the oldest part. It bites. Foe’s Guard down.
lichenlad>Part of the rock|G|0|45 s at 98–102 rpm|He has been practising since the ice went. Blocks half the next hit.
standingstone>Turn round|S|70|60 s at 98 %|It has never done that before. Goes first.
standingstone>Four thousand sunrises|T|0|75 s at 88 %|It remembers a good one. A quarter of its Legs back.
standingstone>Lean|S|85|75 s at 94 %|It has been about to for centuries.
standingstone>Not from round here|G|0|75 s at 86 %|Nobody knows who put it up. Nobody has ever knocked it down. Takes half damage, and 2 Grit back.
grandfatherscree>Every climb you ever did|S|115|45 s at 112 %, under 70 rpm|He felt all of them. This is what they felt like.
grandfatherscree>Boots off my knee|T|0|60 s at 98 %|You have been standing on it since breakfast. Foe’s Snap down. Foe’s Guard down.
grandfatherscree>Lie back down|G|0|75 s at 95 %, under 70 rpm|And there is the skyline again. Takes half damage, and 2 Grit back.
grandfatherscree>Sit up|S|130|60 s at 112 %, under 70 rpm|The valley is on the other side now.
flurrkin>Throws itself|S|30|20 s at 108 rpm|It threw itself. It had feelings about it.
flurrkin>Roll about|T|0|40 s at 95–100 rpm|Bigger every time round. Guard up.
flurrkin>Down the neck|S|45|15 s at 116 rpm|Cold, precise, unforgivable. Foe’s Snap down.
flurrkin>Melt a bit|G|0|45 s at 95 rpm|The hit goes in and comes out as water. Blocks half the next hit.
whiteout>Front wheel, gone|S|90|45 s at 110 rpm|And the back one. And your hands.
whiteout>Flat light|T|0|40 s at 105 rpm|Up, down and sideways are now all the same white. Foe’s Snap down. Foe’s Guard down.
whiteout>Nothing to hit|G|0|45 s at 102 rpm|You are swinging at weather. Takes half damage, and 2 Grit back.
whiteout>All of it at once|S|115|2 × 20 s at 122 rpm, 15 s easy between|It had been saving some. Ignores a Guard.
frostnip>Fingers first|S|35|6 s at 152 %|You cannot feel that. You will. Goes first.
frostnip>Then the toes|S|50|10 s at 148 %|It is working its way in. Foe’s Snap down.
frostnip>Glaze|G|0|12 s at 122 %|A thin, clear, very hard coat. Blocks half the next hit.
frostnip>Black ice|T|0|8 s at 140 %|It was there the whole time. Foe’s Guard down.
glaciersaint>A metre a year|S|95|15 s at 155 %|It has saved up a few hundred of them.
glaciersaint>Blue heart|G|0|15 s at 132 %|Older than the valley, and it made the valley. Takes half damage, and 2 Grit back.
glaciersaint>Calve|S|115|10 s at 175 %|A piece the size of a church lets go. Foe’s Guard down.
glaciersaint>Quiet blessing|T|0|20 s at 128 %|Everything hot in it goes still. A quarter of its Legs back. Foe’s Punch down.
sledpup>Pull anything|S|35|60 s at 88 %|Including your legs out from under you.
sledpup>Shake it off|T|0|60 s at 78 %|Mostly over you. A quarter of its Legs back.
sledpup>Sofa on a rope|S|50|60 s at 95 %|It arrives a second after the dog does.
sledpup>Dig a snow hole|G|0|60 s at 82 %|Nose under tail, tail over everything. Blocks half the next hit.
avalanchehound>Bring one down|S|85|60 s at 98 %|It barked. That was all it took.
avalanchehound>Brandy barrel|T|0|75 s at 85 %|For emergencies. This looks like one. A quarter of its Legs back.
avalanchehound>Follow one down|S|100|45 s at 105 %|Front paws surfing, having the time of its life. Foe’s Snap down.
avalanchehound>Curl up in it|G|0|75 s at 88 %|Two metres of snow and a wagging tail. Takes half damage, and 2 Grit back.
drifter>Under the door|S|55|60 s at 94 %|There was a gap. There is always a gap. Ignores a Guard.
drifter>By morning|T|0|60 s at 86 %|You will not get the car out. Foe’s Snap down.
drifter>Knee deep|G|0|75 s at 84 %|Whatever you swing, it stops halfway. Blocks half the next hit.
drifter>Off the roof|S|70|45 s at 102 %|Three days of it in one go.
iceskua>Eats what you drop|S|55|8 s at 155 %|You had not dropped it yet. Foe’s next move costs 2 more Grit.
iceskua>Mob|S|70|3 × 6 s at 152 %, 10 s easy between|It is one bird. It feels like more. Hits twice.
iceskua>Low over the ice|T|0|10 s at 140 %|Belly to the floor, eyes on your lunch. Snap up.
iceskua>Turn on a wingtip|G|0|12 s at 125 %|You hit the place it used to be. Blocks half the next hit.
ptarmac>Wrong colour|S|35|40 s at 104 %|White bird, brown hill, surprise all round.
ptarmac>Feather boots|G|0|60 s at 92 %|Snow shoes, as standard. Blocks half the next hit.
ptarmac>Burst out of the heather|S|50|25 s at 114 %|From right under your front wheel. Goes first.
ptarmac>Moult|T|0|60 s at 90 %|Last season’s damage falls right off. A quarter of its Legs back.
ptarmageddon>The P is silent|S|85|40 s at 114 %|You are not. Goes first.
ptarmageddon>End of days, with feathers|S|105|35 s at 122 %|Small bird. Very big finish.
ptarmageddon>Last white feather|T|0|60 s at 98 %|It lands. The room goes cold. Foe’s Punch down. Foe’s Snap down.
ptarmageddon>Dig into the drift|G|0|60 s at 96 %|One eye out, burning. Takes half damage, and 2 Grit back.
mitten>Slap with itself|S|35|20 s at 110 rpm|Soft, warm and very fast.
mitten>There were two|T|0|30 s at 104 rpm|The foe is now looking for the other one. Foe’s Guard down.
mitten>Up your sleeve|G|0|40 s at 98–102 rpm|You cannot hit it without hitting you. Blocks half the next hit.
mitten>Cold nose|S|50|15 s at 118 rpm|Back of the neck. No mercy. Foe’s Snap down.
erminecount>Good evening|S|80|40 s at 108 rpm|He bows. It was a feint. Goes first.
erminecount>Black tail tip|T|0|40 s at 102 rpm|You watch the tail. Everyone watches the tail. Foe’s Snap down.
erminecount>Turn the collar up|G|0|60 s at 98–102 rpm|It is the best fur in the room and it knows. Takes half damage, and 2 Grit back.
erminecount>Dance card|S|95|3 × 12 s at 120 rpm, 12 s easy between|You are down for this one, and the next. Hits twice.
coldsnap>Pipes first|S|60|40 s at 108 %|There will be a puddle by Thursday. Foe’s Guard down.
coldsnap>Overnight|T|0|60 s at 95 %|You went to bed and it was fine. Foe’s Punch down.
coldsnap>Hard frost|G|0|60 s at 95 %, under 70 rpm|Nothing gets a spade into it. Blocks half the next hit.
coldsnap>Overnight snap|S|75|25 s at 120 %|It is in the name. Goes first.
aurorox>Shake the snow off|S|115|45 s at 112 %|The sky goes green, then the foe does.
aurorox>Colours over the ridge|T|0|75 s at 95 %|Everybody stops and looks up. Good. Foe’s Snap down. A quarter of its Legs back.
aurorox>Ox shoulder|G|0|75 s at 95 %, under 70 rpm|The wind leans on it all winter and gets nowhere. Takes half damage, and 2 Grit back.
aurorox>The sky comes down|S|130|50 s at 116 %, under 70 rpm|All of the colours, and then the ox. Foe’s Guard down.
grainling>Everywhere|S|30|60 s at 86 %|Eyes, ears, chain, sandwich.
grainling>In the chain|T|0|60 s at 80 %|That noise will not go away now. Foe’s Snap down.
grainling>Trickle away|G|0|60 s at 78 %|You cannot punch sand. You can, but look. Blocks half the next hit.
grainling>Sandpaper hug|S|45|50 s at 94 %|It is a very thorough hug. Foe’s Guard down.
dunelurker>Over there a minute ago|S|85|60 s at 98 %|It is over here now. Goes first.
dunelurker>Slip face|T|0|60 s at 90 %|Two steps up, three steps down. Foe’s Snap down.
dunelurker>Swallow the road|S|100|60 s at 102 %|There was a road on the map.
dunelurker>Bury itself deep|G|0|75 s at 86 %|Cooler down here, too. Takes half damage, and 2 Grit back.
scuttlesting>In your shoe, though|S|35|6 s at 152 %|You did check. You checked the other one. Goes first.
scuttlesting>Tail up|T|0|8 s at 138 %|It is all the warning you get. Punch up.
scuttlesting>Little pincers|S|50|3 × 5 s at 145 %, 8 s easy between|Snip, snip, and the bit you forgot about. Hits twice.
scuttlesting>Under a stone|G|0|15 s at 118 %|Do not turn it over. Blocks half the next hit.
stingmarshal>It goes first|S|80|8 s at 168 %|That is the order. It is the only order. Goes first.
stingmarshal>Neutralised zone|T|0|12 s at 140 %|Nobody attacks until the tail drops. Foe’s next move costs 2 more Grit.
stingmarshal>Arrest that man|S|95|12 s at 158 %|Both claws, then the paperwork. Foe’s Guard down.
stingmarshal>Plate of the flats|G|0|15 s at 130 %|The sun has been hammering it for years. Sends back a quarter of the hit.
pricklypete>First rule|S|35|40 s at 102 %|Distance. The first rule was distance.
pricklypete>Open arms|G|0|45 s at 95 %|Go on then. Sends back a quarter of the hit.
pricklypete>Drink once a month|T|0|60 s at 90 %|That will do it until spring. A quarter of its Legs back.
pricklypete>One bright flower|T|0|45 s at 95 %, under 70 rpm|The foe feels bad about hitting it now. Foe’s Punch down.
constablecactus>Both arms up|S|65|40 s at 110 %|And both of them come down.
constablecactus>You’re nicked|S|75|30 s at 118 %|In several places. Foe’s Guard down.
constablecactus>Move along|T|0|60 s at 96 %|Nothing to see here, and no water either. Foe’s Snap down.
constablecactus>Never once surrendered|G|0|60 s at 96 %, under 70 rpm|It has looked like this since 1911. Guard up.
tumblewheel>Gone quiet|T|0|30 s at 102 rpm|Too quiet. Snap up.
tumblewheel>Blow through town|S|35|20 s at 112 rpm|It does not stop. It does not even look.
tumblewheel>Snag on the fence|G|0|45 s at 95–100 rpm|It is mostly gaps. Blocks half the next hit.
tumblewheel>Bounce, bounce, face|S|50|15 s at 118 rpm|It took a while, but it got there.
mirage>Two kilometres|T|0|40 s at 100 rpm|And two after that. Foe’s next move costs 2 more Grit.
mirage>Shimmer|G|0|30 s at 106 rpm|Something is standing there. Probably. Blocks half the next hit.
mirage>Cold drink, just there|S|55|20 s at 114 rpm|You reached for it with both hands. Mistake. Foe’s Guard down.
mirage>Has edges after all|S|65|15 s at 120 rpm|It has edges after all. Ignores a Guard.
fatamorgana>Lovely sprint|S|90|45 s at 110 rpm|You had your arms up and everything.
fatamorgana>One more kilometre|T|0|60 s at 100–105 rpm|She says that every kilometre. Foe’s Punch down. Foe’s next move costs 2 more Grit.
fatamorgana>City upside down|G|0|45 s at 104 rpm|You hit a cathedral that is in another country. Takes half damage, and 2 Grit back.
fatamorgana>The crowd was real|S|115|2 × 20 s at 122 rpm, 15 s easy between|And they were on her side. Hits twice.
sunskink>Before eleven|G|0|15 s at 118 %|It is not open yet. Blocks half the next hit.
sunskink>After eleven|S|50|6 s at 165 %|There it is. Goes first.
sunskink>Bake|T|0|20 s at 122 %|Belly on a hot stone. Do not disturb. A quarter of its Legs back. Punch up.
sunskink>Tail comes off|S|35|8 s at 142 %|You have got the tail. Well done. It has got you.
sailbackrex>Broadside|S|95|15 s at 152 %|All sail, all teeth.
sailbackrex>Rides away from everybody|T|0|12 s at 145 %|It waited for the corner, then it waited for the wind. Snap up.
sailbackrex>Warm the blood|T|0|20 s at 130 %|Side on to the sun, ten minutes, no talking. A quarter of its Legs back.
sailbackrex>Split the echelon|S|115|10 s at 174 %|There are now two groups. You are in neither. Foe’s Guard down.
saltflamingo>One-leg drill|S|50|60 s at 92 %|The left one. It is always the left one.
saltflamingo>Never swapped|T|0|75 s at 84 %|The other leg is purely for show. Punch up.
saltflamingo>Filter feed|T|0|60 s at 82 %|Upside down, mouth open, dignified somehow. A quarter of its Legs back.
saltflamingo>Pink elbow|S|65|50 s at 100 %|It folds in places you did not expect. Goes first.
oasistoad>Not sharing|S|70|60 s at 97 %|You bent down for a drink. Goes first.
oasistoad>The only water for miles|T|0|75 s at 85 %|It gets in up to the chin. A quarter of its Legs back.
oasistoad>Date palm|S|85|50 s at 103 %|The tree was part of it. Foe’s Guard down.
oasistoad>Cool in here|G|0|75 s at 86 %|Shade, reeds and no reason to come out. Takes half damage, and 2 Grit back.
thenoon>No shade|S|115|12 s at 165 %|There is nowhere to stand that is not under it.
thenoon>Straight overhead|T|0|15 s at 145 %|Your shadow has gone. It has it. Foe’s Punch down. Foe’s next move costs 2 more Grit.
thenoon>Too bright to look|G|0|15 s at 132 %|You swing with your eyes shut. Takes half damage, and 2 Grit back.
thenoon>Race you|S|130|10 s at 185 %|It was always going to win this. Goes first.
binjamin>Tuesday|S|35|60 s at 88 %|He goes out with a bang.
binjamin>Out by Wednesday|T|0|60 s at 80 %|Nobody knows how. He seems refreshed. A quarter of its Legs back.
binjamin>Lid down|G|0|60 s at 82 %|Try the recycling. Blocks half the next hit.
binjamin>Bin juice|S|45|50 s at 94 %|There are worse ways to lose. Not many. Foe’s Punch down.
skiplord>Kingdom of rubbish|S|80|60 s at 97 %|A sofa, a sink, half a wardrobe.
skiplord>Bow before the mattress|T|0|60 s at 88 %|It is damp. You are still bowing. Foe’s Guard down.
skiplord>Tarpaulin|G|0|75 s at 86 %|Roped down at all four corners. Blocks half the next hit.
skiplord>No parking|S|95|50 s at 104 %|It has been in your space for a month. Foe’s Snap down.
conekitten>Asleep in the lane|T|0|15 s at 122 %|The tailback is at four kilometres. Foe’s Snap down.
conekitten>Bat it off the table|S|35|6 s at 150 %|It looked at you while it did it.
conekitten>Hide under the cone|G|0|12 s at 120 %|There is a tail sticking out. Say nothing. Blocks half the next hit.
conekitten>Pounce on the cat’s eyes|S|50|8 s at 155 %|Every one of them, all the way down the road. Goes first.
roadworkslion>Follow the yellow signs|T|0|12 s at 140 %|Follow the yellow signs. There are no yellow signs. Foe’s next move costs 2 more Grit.
roadworkslion>Digging it up again|S|80|12 s at 152 %|It was only resurfaced last week. Foe’s Guard down.
roadworkslion>Hi-vis mane|T|0|15 s at 135 %|Nobody can say they did not see it. Punch up.
roadworkslion>Overrun by six months|S|95|15 s at 155 %|Delays possible. Delays certain.
kerbsnail>Both tubes|S|35|40 s at 102 %|Both tubes. You had one spare.
kerbsnail>Too low to see|T|0|45 s at 96 %|You will only find it with the front wheel. Foe’s Guard down.
kerbsnail>Granite all through|G|0|60 s at 92 %, under 70 rpm|The council has tried to move it twice. Blocks half the next hit.
kerbsnail>Buckle a rim|S|50|30 s at 112 %|There goes the wheel, and there goes the weekend. Foe’s Snap down.
streetlampstork>Off when you get there|T|0|40 s at 100 rpm|Every single time. It is watching for you. Foe’s Snap down.
streetlampstork>On at dusk|S|55|20 s at 114 rpm|Straight in the eyes.
streetlampstork>Moths about it|G|0|45 s at 98–102 rpm|There is a small crowd in the way. Blocks half the next hit.
streetlampstork>Long orange beam|S|65|15 s at 122 rpm|It finds you wherever you stand. Foe’s Guard down.
shedspider>Behind the bell|S|35|40 s at 103 %|You rang it. You know what you did. Goes first.
shedspider>It lives on it now|T|0|60 s at 92 %|Squatters’ rights, eight legs of them. Foe’s Punch down.
shedspider>Corner of the shed|G|0|45 s at 95 %|Behind the paint, under the thing, near the other thing. Blocks half the next hit.
shedspider>Down on a thread|S|50|30 s at 110 %|Slowly, to eye level.
guttergoldfish>Big sad eyes|T|0|40 s at 92–97 rpm|Won at a fair. Look at it. How could you. Foe’s Punch down.
guttergoldfish>Aim for the shoes|S|30|20 s at 106 rpm|It aimed for the shoes.
guttergoldfish>Three-second plan|S|45|15 s at 115 rpm|It has forgotten what it was. It worked, though. Goes first.
guttergoldfish>Swim in a circle|D|0|45 s at 95 rpm|What a lovely puddle. What a lovely puddle.
drainshark>Loose cover|S|90|40 s at 110 rpm|You stepped on the one it had been checking. Goes first.
drainshark>Fin along the kerb|T|0|45 s at 104 rpm|It goes past slowly. It turns round. Foe’s Guard down. Foe’s Snap down.
drainshark>Down the grate|G|0|45 s at 100–105 rpm|Everything you throw goes the way of your keys. Takes half damage, and 2 Grit back.
drainshark>Bigger puddle needed|S|115|2 × 20 s at 122 rpm, 15 s easy between|It has done really well for itself.
pillarboxer>Quarter past five|S|70|40 s at 112 %|Last collection. Goes first.
pillarboxer>First class|S|85|30 s at 120 %|It arrives the next day and you feel it for a week.
pillarboxer>Return to sender|G|0|60 s at 96 %|Insufficient postage. Sends back a quarter of the hit.
pillarboxer>Slot shut|T|0|60 s at 95 %, under 70 rpm|It has stopped accepting anything. Guard up.
sootkin>Sneeze|S|35|20 s at 110 rpm|Redecorated. Foe’s Snap down.
sootkin>Up the flue|G|0|40 s at 98 rpm|You will need a longer brush. Blocks half the next hit.
sootkin>Little cough|T|0|40 s at 95–100 rpm|Better out than in. A quarter of its Legs back.
sootkin>Handprint on the wall|S|50|15 s at 118 rpm|It does not have hands. That is the worrying part.
chimneywraith>Takes your heat|S|80|40 s at 108 rpm|The fire is still lit. It just is not warm. Foe’s Punch down.
chimneywraith>Knock in the flue|T|0|40 s at 104 rpm|Birds. It is probably birds. Foe’s Snap down.
chimneywraith>Smoke has no ribs|G|0|45 s at 100–105 rpm|You went right through and now you smell of kippers. Takes half damage, and 2 Grit back.
chimneywraith>Down the stack|S|95|2 × 20 s at 118 rpm, 15 s easy between|Bricks, then soot, then the rest of it. Hits twice.
courierchimp>In a hedge|S|55|8 s at 152 %|He did ring. He rang very quietly.
courierchimp>Alley cut|T|0|10 s at 140 %|There is no alley there. There is now. Snap up.
courierchimp>Both feet up|G|0|20 s at 120 %|Both feet up, not a wobble, eating a banana. Blocks half the next hit.
courierchimp>Sign here|S|70|10 s at 158 %|And here. And here. Goes first.
dispatchsilverback>Talk to me, forty-one|T|0|12 s at 142 %|The radio crackles. Forty-one is behind you. Snap up. Punch up.
dispatchsilverback>Next job|S|95|12 s at 158 %|You are the next job.
dispatchsilverback>Desk|S|115|15 s at 160 %|He throws the desk. He has another desk. Foe’s Guard down.
dispatchsilverback>Clipboard|G|0|15 s at 130 %|Whatever it is, it is not on the sheet. Takes half damage, and 2 Grit back.
pennyfarthing>When it was all cobbles|S|115|75 s at 97 %|And it was faster then.
pennyfarthing>Mount from the back|T|0|75 s at 88 %|Two steps, a hop, and the whole street looks up. A quarter of its Legs back. Punch up.
pennyfarthing>Six-foot wheel|G|0|75 s at 90 %|You can only reach the bottom of it. Takes half damage, and 2 Grit back.
pennyfarthing>Header|S|130|45 s at 92 %, then 45 s at 107 %|Over the front. It has done this to better riders than you. Ignores a Guard.
firstlight>Before the alarm|S|80|30 s at 108 rpm|The sun was not due for another hour. Goes first.
firstlight>Warm the road|T|0|60 s at 95–100 rpm|The frost goes, then the ache goes. A quarter of its Legs back.
firstlight>You meant it|G|0|45 s at 100–105 rpm|It sits down in front of you and does not move. Takes half damage, and 2 Grit back.
firstlight>Every morning since|S|105|2 × 20 s at 120 rpm, 15 s easy between|It has never missed one. Hits twice.
galecrest>Thanked it once|T|0|10 s at 148 %|So it came back. Snap up. Punch up.
galecrest>It was training you|S|95|15 s at 152 %|All those headwinds. That was homework.
galecrest>Wall of air|G|0|15 s at 132 %|You know this one. You have ridden into it. Takes half damage, and 2 Grit back.
galecrest>Tail and then head|S|115|3 × 8 s at 165 %, 12 s easy between|It turns round halfway, as it always did. Hits twice.
centurion>Kneels to nobody|G|0|75 s at 96 %, under 70 rpm|You have seen what happens when it kneels. Takes half damage, and 2 Grit back.
centurion>Hundred teeth|S|105|45 s at 112 %, under 70 rpm|One for every hour you gave it. Foe’s Guard down.
centurion>Form up|T|0|60 s at 98 %|Every hour you rode stands behind it in a line. Punch up. Guard up.
centurion>Hold the pass|S|120|60 s at 110 %, under 70 rpm|It has done it before, against worse, alone.
longroad>Carried you|T|0|75 s at 88 %|It was never a road. A quarter of its Legs back. Guard up.
longroad>White line fever|S|110|75 s at 97 %|Dash, dash, dash, dash.
longroad>No end in sight|T|0|60 s at 92 %|The foe looks down it and sits down. Foe’s Punch down. Foe’s Snap down.
longroad>All the way home|S|130|45 s at 92 %, then 45 s at 107 %|Two hundred and fifty hours, in one go. Ignores a Guard.
perpetua>Never stopped|S|115|45 s at 112 rpm|Not once, not since the very first push.
perpetua>Every kilometre|T|0|60 s at 100–105 rpm|It shows the foe all of them. Foe’s Punch down. Foe’s next move costs 2 more Grit.
perpetua>Wheel within wheel|G|0|60 s at 102 rpm|You hit one ring. There are more rings. Takes half damage, and 2 Grit back.
perpetua>And round again|S|130|2 × 25 s at 122 rpm, 15 s easy between|It always comes round again. Hits twice.
`,
]
