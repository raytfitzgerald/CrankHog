// Signature moves: only one pet can learn each. Each line: petid>name|kind|power|ask|does
// Carried over word for word from the draft (crankhog.app/draftwork/pet-battles/), where every line was written by hand.
// Ray said put them all in (24 December 2026). Ids are made from names and are save keys: never rename a line's name.

export const SIGNATURES: readonly string[] = [
  `
dustbunny>Under the trainer|G|0|60:00 indoors|Hides under the trainer. Blocks a third and sneezes.
dustbunny>Dust cloud|T|0|10:00 at 80 %|The foe sneezes. Its next move goes last.
dustbunny>Skipped vacuuming|S|45|A week with no rest day|Hit, plus 5 for every day since you last vacuumed. You know how many.
dustbunny>Fluff ball|D|0|5:00 at 75 %|Rolls into a ball. Very fluffy. No effect.
sockrat>Missing in the wash|G|0|30 s at 130 %|Vanishes. The next hit misses. Reappears behind the sofa.
sockrat>Smells fast|S|50|10 s at 150 %|Hit, and the foe's eyes water.
sockrat>Odd pair|T|0|8 s at 140 %|Swaps one of its moves with one of the foe's. Neither match.
sockrat>Sock garter|D|0|5 s at 160 %|Pulls its socks up. They fall down.
gelslug>Sugar rush|S|70|6 s at 170 %|Hit that goes first. Then the crash.
gelslug>Sticky trail|T|0|5:00 at 85 %|The foe's next Spin move sticks. Half damage.
gelslug>Has not stopped since|S|60|30:00 at 80 % without a stop|Hit that grows 5 for every 10 minutes ridden without stopping.
gelslug>Gel wrapper|D|0|2:00 at 85 %|Drops a wrapper. Picks it up. Good slug.
pigeon>Pigeon toes|S|35|20 s at 110 rpm|Light hit, slightly sideways.
pigeon>Coo|T|0|60 s at 105 rpm|The foe relaxes. Its next Strike scores lower.
pigeon>Statue landing|T|0|30 s at 120 rpm|Lands on the foe's head. You know what happens. Next move scores lower.
pigeon>Bread crumb|D|0|2:00 at 95 rpm|Finds a crumb. Eats it. Happy.
spokeworm>Thread the spokes|G|0|60 s at 110 rpm|Weaves through the spokes. Dodges half the next hit.
spokeworm>Thirty-two|S|50|32 pedal strokes at 120 rpm|Hit, 32 tiny pokes.
spokeworm>True the wheel|T|0|2:00 at 95 rpm, power within 3 %|Your next move scores exactly Perfect.
spokeworm>Says it helps|D|0|60 s at 110 rpm|It says it helps. Nothing happens.
tubetoad>Seven patches|G|0|60 s at 105 %, under 70 rpm|Blocks a third. Survives what it shouldn't.
tubetoad>Bad attitude|S|55|45 s at 110 %, under 70 rpm|Hit. The toad is not sorry.
tubetoad>Blowout|S|85|90 s at 110 %|Big hit, and the toad needs another patch.
tubetoad>Slow leak|T|0|3:00 at 95 %|The foe loses 2 % Legs a round for 3 rounds.
prestabeetle>Bent valve|T|0|20 s at 120 rpm|The foe's next move fails to inflate.
prestabeetle>Lock nut|G|0|60 s at 100 rpm|Locks your pet in place. Blocks a quarter, can't be moved.
prestabeetle>Valve core|S|45|30 s at 120 rpm|Hit that lets the air out of a Guard.
prestabeetle>Do not hold it like that|D|0|30 s at 115 rpm|Shouts at the crowd for holding the pump wrong.
lintling>Century fluff|G|0|2:00 at 100 rpm after a ride over 100 km|Blocks a third, oddly soft.
lintling>Belly button|S|35|30 s at 115 rpm|Light hit from an unexpected angle.
lintling>Somehow alive|G|0|60 s at 110 rpm|Can't be knocked out this round. Nobody understands how.
lintling>Static cling|T|0|60 s at 115 rpm|Sticks to the foe. Its next move drags lint.
sweatbee>Minute three|S|55|At minute three of any interval, 10 s at 150 %|Hit that always finds you.
sweatbee>Salt lick|T|0|10 s at 140 %|Steals 2 Grit from the foe's sweat.
sweatbee>Drip in the eye|T|0|8 s at 150 %|The foe can't see. Its next move scores lower.
sweatbee>Buzz off|D|0|5 s at 150 %|Buzzes. Lands. Buzzes. Lands.
chamoismole>Dig in deeper|G|0|90 s at 100 %, under 65 rpm|Blocks half, underground.
chamoismole>Chamois cream|T|0|60 s at 100 %|Your team's next moves cost 1 less. Smoother.
chamoismole>Molehill|S|55|60 s at 105 %|Hit that comes up under the foe.
chamoismole>Will not discuss it|D|0|60 s at 105 %|The foe asks about the chamois. The mole changes the subject.
dog>Sausage roll|S|45|10 s at 150 %|Hit, rolling.
dog>Short legs, big heart|S|70|20 s at 140 %|Hit. Double against a bigger pet.
dog>Fetch|T|0|8 s at 160 %|Brings back your last used move. Use it again for free.
dog>Belly rub|D|0|5 s at 140 %|Rolls over for a belly rub. Gets one.
cleatcricket>Click click|S|40|10 × 3 s at 160 %, 10 s easy between|Hit, ten little clicks.
cleatcricket>Unclip|G|0|Stop for 5 s|Unclips. The foe's next Strike hits an empty pedal.
cleatcricket>Never found|G|0|10 s at 150 % after dark|Hides. Can't be hit next round.
cleatcricket>Night chorus|T|0|20 s at 140 % after 10 pm|The foe can't sleep. Its next move scores lower.
bartapemoth>Unravel|T|0|60 s at 110 rpm|Unravels the foe's Guard.
bartapemoth>The loose end|S|45|30 s at 115 rpm|Hit, starting with the end you never taped.
bartapemoth>Cork tape|G|0|2:00 at 100 rpm|Blocks a quarter. Grippy.
bartapemoth>Lamp love|D|0|60 s at 105 rpm after dark|Flies to the nearest light. Stays there a while.
bonkmouse>Out of cheese|T|0|80 km in one ride|The foe hits the wall too. It loses 3 Grit.
bonkmouse>It is fine|G|0|60 s at 75 % after 3 hours|Your pet can't be knocked out this round. It is not fine.
bonkmouse>Hungry squeak|S|40|5:00 at 85 %|Light hit, tiny voice.
bonkmouse>Last crumb|T|0|Eat on the bike at hour three|3 Grit back.
lycracat>Skinsuit|G|0|30 s at 120 %|Aero. Blocks a quarter and looks fast.
lycracat>Ride to the shops|S|50|10:00 to a shop, in full kit|Hit. Completely overdressed.
lycracat>Pounce on the wheel|S|60|10 s at 150 %|Hit that goes first.
lycracat>Knock it off the table|T|0|5 s at 160 %|Knocks the foe's bottle off the table. It loses 1 Grit.
potholefrog>The one you never see|T|0|10:00 in the rain|The foe's next move hits a pothole. Half damage.
potholefrog>Splash|S|40|30 s at 110 % in the wet|Hit, very wet.
potholefrog>Leap out|S|55|45 s at 110 %, under 70 rpm|Hit that goes first.
potholefrog>Croak in the rain|G|0|5:00 in the rain|Blocks a third. Happy.
feedmonkey>Banana at 40 km/h|T|0|20:00 at 85 %|Your team gets 2 Grit each.
feedmonkey>Peel throw|T|0|3:00 at 80 %|The foe slips. Its next move goes last.
feedmonkey>Musette swing|S|50|10:00 at 85 %|Hit with a full bag.
feedmonkey>Feed zone chaos|M|0|30:00 at 80 %|Grabs a random bag. What's in it does something.
crab>Sideways|G|0|60 s at 100 %|Scuttles sideways. Dodges the next Climb move.
crab>Pincer|S|55|60 s at 105 %, under 70 rpm|Hit that holds the foe still. It goes last next round.
crab>Shell up|G|0|90 s at 100 %|Blocks half.
crab>Tide's out|T|0|2:00 at 95 %|The arena dries out. Diesel moves are weaker for 2 rounds.
rollerbat>Rollers at night|S|50|10:00 at 100 rpm on rollers, after dark|Hit, balanced.
rollerbat>Hang from the bars|G|0|60 s at 110 rpm|Upside down. The next Strike misses half the time.
rollerbat>Echo spin|T|0|2:00 at 105 rpm|Finds the foe in the dark. Your next move goes first.
rollerbat>Wobble|D|0|60 s at 95 rpm|Wobbles on the rollers. Doesn't fall. Phew.
chafehog>Prickly|G|0|60 s at 105 %|Blocks a third, and the foe gets pricked for 10.
chafehog>Bring the cream|T|0|2:00 at 95 %|Your team's next moves are smoother. One step higher.
chafehog>Wrong places|S|50|90 s at 100 %|Hit that ignores Guard. Ouch.
chafehog>Roll up|G|0|60 s at 100 %, under 60 rpm|Rolls into a ball. Blocks half.
tailferret>All the credit|T|0|20 s at 130 % with the wind behind you|Steals the credit for the foe's last hit. You get its Grit.
tailferret>Tailwind dash|S|60|15 s at 140 % with a tailwind|Hit. Double with the wind.
tailferret>Weasel in|S|40|8 s at 150 %|Hit through a gap.
tailferret>Wind check|D|0|5 s at 140 %|Licks a paw and holds it up. Still windy.
wheelleech>Ninety kilometres on|G|0|90 km on one ride with friends out|Blocks every hit until the last round.
wheelleech>At the sign|S|90|20 s at 160 %, last effort of a long ride|Big hit, comes past at the very end.
wheelleech>Suck|T|0|10:00 at 75 % behind someone|Steals 1 Grit a round for 3 rounds.
wheelleech>Never pulls through|D|0|20:00 at 70 %|Your pet will not take a turn. The foe is furious.
segsquirrel>Hoard|T|0|Take a segment best|Banks a move. Use it any time this bout for free.
segsquirrel>Every one remembered|S|65|Ride a segment it's lost before|Hit. Bigger for every time you've lost it.
segsquirrel>Nut throw|S|35|8 s at 150 %|Light hit, acorn.
segsquirrel>Bury it|G|0|10 s at 140 %|Buries the foe's next move. It forgets it.
metromantis>Ninety exactly|G|0|5:00 at exactly 90 rpm|Blocks a third and can't be changed by a Trick.
metromantis>Judgement|T|0|60 s at 90 rpm|The foe's next move scores one step lower if its cadence wobbles.
metromantis>Tick|S|40|2:00 at 90 rpm, power within 3 %|Hit, on the beat.
metromantis>Pray|D|0|60 s at 90 rpm|Folds its arms and prays. To who, nobody knows.
goose>Honk|T|0|5 s at 160 %|The foe panics. Its next move goes last.
goose>Wing slap|S|60|10 s at 150 %|Hit, with a wing.
goose>Chase off|S|75|20 s at 140 %|Hit that chases the foe's next pet out early.
goose>Steal the sandwich|T|0|8 s at 150 %|Takes the foe's Grit, 2 of it, and its lunch.
headhare>Ears flat|G|0|10:00 at 90 % into a headwind|Blocks half of the next Sprint move.
headhare>Since Tuesday|S|70|60:00 into a headwind|Hit. It has been a long week.
headhare>Hare's dash|S|50|30 s at 130 %|Hit that goes first.
headhare>Narrow eyes|T|0|5:00 at 90 %|The foe can't see through the wind. Next move scores lower.
gravelgecko>Little cloud|T|0|10:00 on gravel|The foe can't see. Its next move misses half the time.
gravelgecko>Stick to the wall|G|0|60 s at 110 %|Clings on. Can't be knocked out this round.
gravelgecko>Drop the tail|G|0|30 s at 120 %|Leaves its tail behind. The next hit lands on the tail.
gravelgecko>Washboard|S|55|5:00 on rough gravel|Hit that rattles.
puddlepenguin>Smug|T|0|30:00 in the rain without mudguards|The foe gets splashed. Its next move scores lower.
puddlepenguin>Belly slide|S|55|10:00 in the wet|Hit, sliding in.
puddlepenguin>Huddle|G|0|20:00 in the cold|Your team huddles. Damage spread across all three.
puddlepenguin>Waddle|D|0|5:00 at 70 %|Waddles. Very dignified.
repeatram>Up the hill|S|50|60 s at 110 %|Hit.
repeatram>Down the hill|G|0|60 s at 50 %|Rests. Blocks a quarter.
repeatram>Every Tuesday|S|90|5 × (3:00 at 105 %, ride down) on a Tuesday|Big hit. It's Tuesday.
repeatram>Ram|S|75|30 s at 125 %, under 70 rpm|Big hit, horns first.
kudoskoala>Kudos for everything|T|0|Give 10 kudos in a day|Your team gets 1 Grit each.
kudoskoala>Even your commute|S|35|Commute by bike|Light hit, well done.
kudoskoala>Eucalyptus nap|G|0|30:00 at 60 %|Sleeps through the next hit. Blocks half.
kudoskoala>Koala thumbs|D|0|5:00 at 75 %|A thumbs up for the foe. Very kind.
tubelessturtle>Sealant spray|T|0|10:00 at 90 %|The foe gets covered in sealant. Its next move is sticky.
tubelessturtle>Never flats|G|0|5:00 at 95 %|Your pet can't lose Legs to a Trick for the rest of the bout.
tubelessturtle>Burp|D|0|60 s at 100 %|A tubeless burp. Everyone hears it.
tubelessturtle>Shell bash|S|60|90 s at 105 %|Hit with the shell.
virtualvole>Wireframe|G|0|30:00 indoors|Blocks a third. Partly transparent.
virtualvole>Never seen weather|T|0|60:00 indoors|Weather does nothing to your pet this bout.
virtualvole>Glitch|M|0|10:00 at 100 rpm indoors|Something in the arena glitches. One random thing changes.
virtualvole>Low poly|S|45|5:00 at 100 rpm|Hit with very sharp edges.
pacelemmings>Rotate|G|0|10:00 at 85 %, rotating every 30 s|Damage spread across the three lemmings.
pacelemmings>Nose to tail|S|60|20:00 at 85 %|Three hits in a line.
pacelemmings>Off the cliff|S|90|5:00 at 100 %|Huge hit, and one lemming goes over the edge. It's fine.
pacelemmings>Follow the leader|T|0|10:00 at 80 %|Copies the foe's last move.
ducks>Duckling line|G|0|20:00 at 75 %|The ducklings line up. Blocks a quarter for every duckling.
ducks>Mother's quack|T|0|5:00 at 85 %|The foe is told off. Its next move scores lower.
ducks>Paddle|S|45|10:00 at 80 %|Hit. Calm on top, paddling underneath.
ducks>Bread time|T|0|Stop by water on a ride|Your team gets 2 Grit. Not bread, it's bad for them.
restsloth>All rest days|G|0|A full rest day|Blocks half for the whole next bout.
restsloth>Somehow faster|S|60|Your first ride after two rest days|Hit, bigger than it should be.
restsloth>Hang about|G|0|30:00 at 50 %|Hangs upside down. Can't be hit by a Sprint move.
restsloth>Slow blink|D|0|20:00 at 55 %|Blinks. Slowly. That's the move.
intiguana>Red at the end|S|80|The last interval of a workout|Big hit, red.
intiguana>Colour change|T|0|5 × 30 s at 120 %, 30 s easy between|Changes type for 2 rounds to beat the foe.
intiguana>Camouflage|G|0|60 s at 110 %|Can't be seen. The next Strike misses half the time.
intiguana>Tongue flick|S|30|5 s at 150 %|Tiny hit, goes first.
wattweasel>Steal watts|T|0|10 s at 150 %|Takes 10 power from the foe's next hit and adds it to yours.
wattweasel>When you look away|S|60|10 s at 150 % at a random time|Hit, and nobody saw.
wattweasel>Calibration error|T|0|15 s at 140 %|The foe's next move reads 10 % low.
wattweasel>Weasel words|T|0|10 s at 140 %|Talks the foe out of its Guard.
colmarmot>Whistle|T|0|60 s at 105 % above 2,000 m|Warns your team. Every pet blocks a quarter next round.
colmarmot>Burrow|G|0|90 s at 100 %|Goes underground. Blocks half.
colmarmot>Hairpin watch|T|0|3:00 at 100 % on hairpins|Sees the foe's next move coming.
colmarmot>Sun on a rock|D|0|Stop at a summit for 60 s|Lies on a warm rock. Bliss.
leadlynx>Drop at 200|T|0|30 s at 130 %|Your next pet in goes first with 10 more on its first hit.
leadlynx>Peel off|G|0|20 s at 140 %, then 20 s easy|Swaps out and takes no damage.
leadlynx>No credit|D|0|10 s at 150 %|Does all the work. Nobody claps.
leadlynx>Lynx eye|T|0|15 s at 140 %|Sees the foe's next move.
domdonkey>Six bottles|T|0|10:00 at 85 %|Your team gets 2 Grit each.
domdonkey>Back up the race|S|50|5:00 at 95 %|Hit. Carrying bottles the whole time.
domdonkey>Sometimes complains|D|0|10:00 at 80 %|Hee-haw. Fair enough.
domdonkey>Stubborn|G|0|20:00 at 80 %|Will not move. Blocks half.
`,
  `
drone>Paparazzi flash|T|0|20 s at 120 rpm|Blinds the foe. Its next move scores lower.
drone>Overhead shot|T|0|60 s at 110 rpm|Sees the whole arena. Your next move goes first.
drone>Battery low|D|0|2:00 at 100 rpm|Beeps. Lands. Takes off again.
drone>Propwash|S|50|45 s at 120 rpm|Hit, very windy.
soigneurseal>Towel past the line|G|0|After a hard ride, 10:00 at 50 %|Your pet out of legs gets 5 % back.
soigneurseal>Recovery drink|T|0|Within 30 min of a ride, 10:00 at 55 %|3 Grit back.
soigneurseal>Massage|G|0|20:00 at 60 %|Your next pet in loses no Legs on its first round.
soigneurseal>Flipper clap|D|0|5:00 at 70 %|Claps for everyone. Even the foe.
echeloneel>Diagonal|G|0|10:00 at 88 % in a crosswind|Blocks half the next Sprint move.
echeloneel>Knows the wind|T|0|20:00 at 85 %|Swaps the arena's wind. Your team goes first next round.
echeloneel>Gutter|S|70|10:00 at 95 % in a crosswind|Hit that puts the foe in the gutter. It goes last.
echeloneel>Slippery|G|0|5:00 at 85 %|The next hit slips off. Blocks a third.
bunnyhop>Clear the pothole|G|0|3 × 5 s at 160 %|Hops the next Strike.
bunnyhop>For no reason|D|0|5 s at 170 %|Hops again. No reason.
bunnyhop>Landing|S|50|5 s at 180 %|Hit from above.
bunnyhop>Kerb hop|S|40|4 s at 170 %|Light hit, up and over.
crosscrane>Impossible lean|G|0|2:00 at 100 rpm in a crosswind|Leans out of the next hit. Dodges half.
crosscrane>Long neck|S|50|60 s at 110 rpm|Hit that reaches over a Guard.
crosscrane>Wading|S|40|5:00 at 95 rpm in the wet|Light hit, very patient.
crosscrane>Origami|D|0|60 s at 105 rpm|Folds itself into a paper crane. Unfolds.
cobblearmadillo>Fillings out|S|70|5:00 on cobbles|Hit that rattles every pet in the arena.
cobblearmadillo>Roll up tight|G|0|90 s at 100 %|Blocks half.
cobblearmadillo>Sector five|S|85|Ride 5 cobbled sectors|Big hit. Stars go up.
cobblearmadillo>Crown of the road|G|0|10:00 on cobbles|Rides the crown. Blocks a third.
flammefox>Starts at two|S|75|2 km at 110 %, then 20 s at 160 %|Big hit from much too far out.
flammefox>Red flag|T|0|20 s at 140 %|Waves the flag. The foe thinks it's the end. Its next move fades.
flammefox>Last kilometre|S|90|Last 1 km of a ride at 120 %|Big hit, last round only.
flammefox>Fox trot|S|40|10 s at 150 %|Hit, light on its feet.
lanternfly>Always finishes|G|0|Finish a ride you nearly gave up on|Your pet can't be knocked out for the rest of the round.
lanternfly>Crowd favourite|T|0|Finish last in a group ride|The crowd cheers. Your team gets 2 Grit each.
lanternfly>Glow|G|0|20:00 at 75 % after dark|Blocks a quarter, glowing.
lanternfly>Lantern light|T|0|10:00 at 80 % after dark|Shows the way. Your team's next moves score higher.
ghost>Boo|T|0|10:00 at 80 % after dark|The foe jumps. Its next move goes last.
ghost>Pass through|G|0|20:00 at 75 %|The next Strike passes straight through.
ghost>Friendly haunt|T|0|5:00 at 85 %|Stays with the foe. It loses 1 Grit a round for 3 rounds.
ghost>Rattle chains|S|45|10:00 at 85 %|Hit, rattling.
bidonbadger>Fill the bottles|T|0|Stop for 60 s|Your team gets 2 Grit each.
bidonbadger>Badger flavour|T|0|10:00 at 80 %|The foe drinks from the wrong bottle. Its next move scores lower.
bidonbadger>Sett|G|0|20:00 at 80 %|Goes underground. Blocks half.
bidonbadger>Badger bash|S|60|5:00 at 92 %|Hit. Doesn't care.
switchsnake>Hairpins only|S|60|4 × 60 s at 105 % on hairpins|Hit that curls round a Guard.
switchsnake>No straight lines|G|0|5:00 at 95 %|The foe's next Sprint move can't reach it.
switchsnake>Constrict|T|0|3:00 at 100 %|The foe can't change moves for 2 rounds.
switchsnake>Shed skin|G|0|60 s at 110 %|Leaves a skin behind. The next hit lands on it.
tucktoucan>Owes money|S|80|2:00 descending fast|Big hit, downhill.
tucktoucan>All in the beak|G|0|30 s at 115 %, tucked|Blocks a third. Very aero.
tucktoucan>Fruit loop|T|0|10 s at 150 %|The foe's next move goes round in a loop.
tucktoucan>Beak clack|S|40|8 s at 150 %|Light hit, loud.
discbeetle>Whomp|S|55|60 s at 105 %|Hit. Whomp.
discbeetle>Whomp whomp|S|80|2 × 60 s at 105 %|Two hits. Whomp. Whomp.
discbeetle>Crosswind wobble|D|0|60 s in a crosswind|The disc catches the wind. Your pet wobbles about.
discbeetle>Rolling start|S|45|20 s at 130 %|Hit that keeps rolling.
cassettepillar>Twelve speeds|T|0|12 × 10 s, one gear each|Your pet can use any type's move next round.
cassettepillar>Clunk|S|45|60 s at 100 rpm, shifting|Hit, with a clunk.
cassettepillar>Cocoon|G|0|5:00 at 90 rpm|Blocks half. Something is happening inside.
cassettepillar>Munch|S|35|30 s at 110 rpm|Light hit, nibbling.
derdragonfly>Fix the indexing|T|0|2:00 at 95 rpm, power within 3 %|Your next three moves score one step higher.
derdragonfly>Break it again|T|0|60 s at 110 rpm|The foe's next move skips a gear. Half damage.
derdragonfly>Hover|G|0|60 s at 120 rpm, light|Hovers. The next Climb move misses.
derdragonfly>Limit screw|T|0|90 s at 100 rpm|The foe's Strikes can't go over 80 for 2 rounds.
caveBear>Never leaves|G|0|60:00 indoors|Blocks half. Is not going anywhere.
caveBear>One fan|T|0|30:00 indoors with a fan|Your team gets 1 Grit each. Lovely breeze.
caveBear>Pain cave roar|S|80|5:00 at 105 % indoors|Big hit, echoing.
caveBear>Hibernate|G|0|A week off the bike|Comes back with full Legs. Slowly.
hatchling>Peck|S|30|20 s at 115 %|Tiny hit, keen.
hatchling>First flight|S|50|60 s at 105 %|Hit. Wobbly, but up.
hatchling>Shell bits|G|0|60 s at 100 %|Still has some shell on. Blocks a quarter.
hatchling>Little roar|T|0|30 s at 110 %|The foe goes "aww". Its next move scores lower.
cageparrot>Repeat after me|T|0|2:00 at 100 rpm|Copies the foe's last move.
cageparrot>Louder|S|50|60 s at 110 rpm|Hit, plus whatever the coach just said.
cageparrot>Pretty bird|D|0|30 s at 110 rpm|Says "pretty bird". It is.
cageparrot>Squawk|T|0|20 s at 120 rpm|The foe's next move goes last.
pelopine>Move as one|G|0|20:00 at 85 % with friends out|Blocks a quarter for every friend riding.
pelopine>Brake as one|G|0|Stop for 10 s|Every pet on your team stops. The next hit misses.
pelopine>Quill spray|S|60|10:00 at 90 %|Hit, a hundred little quills.
pelopine>Bunch sprint|S|85|10:00 at 85 %, then 20 s at 150 %|Big hit from the whole bunch.
solowolverine>Kilometre zero|S|80|Attack in the first 10 minutes of a ride, 60 s at 120 %|Big hit, first round only.
solowolverine>Caught at 199|G|0|A ride over 199 km|Your pet holds on until the last round.
solowolverine>Lone wolf|S|70|20:00 at 95 % alone|Hit. Stronger with no friends riding.
solowolverine>Rage|S|90|60 s at 130 %|Big hit, and your pet loses 5 % Legs.
snackraccoon>Pocket raid|T|0|Stop on a ride|Steals 2 Grit from the foe.
snackraccoon>Leaves the wrappers|T|0|10:00 at 80 %|The foe slips on a wrapper. Its next move goes last.
snackraccoon>Bin diving|M|0|Ride past a bin|Finds something in the bin. It does something.
snackraccoon>Bandit mask|G|0|10:00 at 80 % after dark|Can't be identified. Dodges half the next hit.
tempotortoise>Never surges|G|0|30:00 at 85 %, power within 5 %|Can't be affected by Tricks for 3 rounds.
tempotortoise>Never fades|S|60|60:00 at 80 %, power within 5 %|Hit that grows 10 every round.
tempotortoise>Slow and steady|S|90|2 hours at 75 %|Big hit. Arrives eventually.
tempotortoise>Into the shell|G|0|10:00 at 80 %|Blocks half.
kickcheetah>One pedal stroke|S|85|3 s at 200 %|Big hit, instantly.
kickcheetah>Needs a nap|G|0|After a sprint, 10:00 at 50 %|Naps. Blocks half.
kickcheetah>Spot the gap|T|0|10 s at 150 %|Your next move ignores Guard.
kickcheetah>Tail balance|G|0|5 s at 160 %|Swerves. Dodges half the next hit.
ufo>Tractor beam lift|T|0|60 s at 110 rpm|Lifts the foe's Guard away.
ufo>Probe|T|0|60 s at 115 rpm|Learns the foe's moves. Shows you them.
ufo>Crop circle|S|70|3:00 at 105 rpm in a loop|Hit, very neat.
ufo>We come in peace|D|0|60 s at 100 rpm|Says it comes in peace. Means it.
polkaleopard>Red spots|S|60|5:00 at 100 % on a climb|Hit. A spot turns red.
polkaleopard>Never the flat|G|0|10:00 at 95 % uphill|Blocks a third uphill. Sulks on the flat.
polkaleopard>Mountain points|S|80|Three categorised climbs in one ride|Big hit, plus 10 per climb.
polkaleopard>Spotted|T|0|60 s at 110 %|Spots the foe's next move.
pointsmantis>Count out loud|T|0|5 × 10 s at 150 %|Counts your points. Every Sprint move of yours does 5 more this bout.
pointsmantis>Intermediate|S|55|10 s at 150 % halfway through a ride|Hit, plus 10 if it's the middle round.
pointsmantis>Green jersey pose|D|0|5 s at 150 %|Poses in green. Lovely.
pointsmantis>Prey|S|65|10 s at 160 %|Hit that goes first.
stagecamel>Two humps|G|0|60:00 at 75 %|Stores 4 Grit. Comes back over 2 rounds.
stagecamel>Twenty-one days|S|100|Ride 21 days in a row|Huge hit. Very tired.
stagecamel>Desert stage|S|70|90:00 in the heat|Hit. Doesn't need a drink.
stagecamel>Spit|T|0|10:00 at 85 %|The foe's next move scores lower.
alpeibex>Before breakfast|S|70|21 hairpins before 9 am|Hit. Breakfast after.
alpeibex>Cliff stand|G|0|60 s at 110 %|Stands on a cliff. Can't be reached.
alpeibex>Horn lock|S|65|60 s at 115 %, under 65 rpm|Hit that locks the foe's next move.
alpeibex>Show off|D|0|Stop on a summit for 30 s|Stands on a rock. Looks magnificent.
trackstork>Will not unclip|G|0|Hold under 20 rpm for 30 s without stopping|Can't be moved this round.
trackstork>Red light balance|G|0|Track stand at a red light|Blocks the next hit. Didn't put a foot down.
trackstork>One leg|T|0|60 s at 100 rpm, one leg|The foe is impressed. Its next move scores lower.
trackstork>Beak jab|S|45|30 s at 115 rpm|Hit, pointy.
velviper>Sprinters line|S|80|20 s at 130 rpm|Big hit from the line.
velviper>Coil on the banking|G|0|60 s at 110 rpm|Coiled. Blocks half, strikes back for 20.
velviper>Fangs|S|60|10 s at 160 %|Hit that keeps biting for 10 next round.
velviper>Hiss|T|0|20 s at 120 rpm|The foe flinches. Goes last.
hourhorse>Round and round|S|90|60:00 at 92 %, power within 3 %|Big hit, exactly one hour long.
hourhorse>Carrot|T|0|After a ride of exactly an hour|3 Grit back. Crunchy.
hourhorse>Lap counter|T|0|60:00 at 90 %|Every round your pet does 5 more than the last.
hourhorse>Gallop|S|60|10:00 at 100 %|Hit, galloping.
tunnelwalrus>Teardrop|G|0|30 s at 120 %, tucked|Blocks a third. Very slippery.
tunnelwalrus>Savings spent|S|70|20:00 at 95 %|Hit. It was worth it.
tunnelwalrus>Tusk|S|55|60 s at 105 %|Hit, tusk first.
tunnelwalrus>CdA|T|0|10:00 at 95 %, tucked|Every Strike of yours does 5 more this bout.
icebear>Lovely|G|0|An ice bath after a ride|Blocks half. Says it's lovely.
icebear>Brain freeze|T|0|10:00 at 80 % in the cold|The foe's next move freezes. Goes last.
icebear>Bear hug|S|60|10:00 at 90 %|Hit that holds the foe for a round.
icebear>Shiver|D|0|5:00 at 70 %|Shivers. Says it's fine.
hcyak>No category|S|110|A climb too steep to be categorised|Huge hit.
hcyak>Yak hair|G|0|30:00 in the cold|Blocks a third, warm.
hcyak>Headbutt up|S|80|90 s at 115 %, under 60 rpm|Big hit, uphill.
hcyak>Yak yak yak|D|0|20:00 at 80 %|Talks the whole way up.
drake>Ember breath|S|55|60 s at 110 %|Hit, warm.
drake>Wing beat|S|45|30 s at 120 %|Hit, with a gust.
drake>Scales|G|0|90 s at 100 %|Blocks a third.
drake>Growing|T|0|A week of climbing|Your pet gets 10 % more XP from bouts this week.
pavetroll>Toll in teeth|T|0|5:00 on cobbles|The foe pays 2 Grit to pass.
pavetroll>Under the sector|G|0|10:00 on cobbles|Hides under the cobbles. Blocks half.
pavetroll>Cobble throw|S|70|90 s at 110 %|Hit, with a cobble.
pavetroll>Troll laugh|T|0|60 s at 105 %|The foe loses its nerve. Its next move scores lower.
wattrhino>Fifteen hundred|S|120|5 s at 1,500 W or your best|Huge hit.
wattrhino>No plan for after|D|0|After a sprint, stop|Stops. Has no plan.
wattrhino>Horn charge|S|80|15 s at 150 %|Big hit, horn first.
wattrhino>Thick skin|G|0|20 s at 130 %|Blocks a third.
gruppettogorilla>Inside the cut|G|0|A long climbing ride at 70 %|Your whole team survives the next round.
gruppettogorilla>Herd them home|T|0|20:00 at 75 % with friends out|Your pets out of legs come back with 5 % each.
gruppettogorilla>Chest thump|T|0|10:00 at 80 %|Your team does 5 more for 2 rounds.
gruppettogorilla>Big arms|S|65|10:00 at 90 %|Hit.
descentfalcon>Not legal|S|90|3:00 descending fast|Big hit, very fast.
descentfalcon>Not wise|S|110|5:00 descending flat out|Huge hit. Your pet loses 5 % Legs from fright.
descentfalcon>Stoop|S|70|60 s at 50 %, then 10 s at 170 %|Hit from above.
descentfalcon>Talons|S|50|10 s at 150 %|Hit that holds on.
hammerman>Kilometre 140|S|130|140 km into a ride|Massive hit. Everybody meets him.
hammerman>The hammer falls|T|0|3 hours at 75 %|The foe's Legs bar drops by half. Bonk.
hammerman>Waiting|G|0|60:00 at 75 %|Waits. Blocks half.
hammerman>Anvil drop|S|80|20:00 at 90 %|Big hit.
geese>Gang honk|T|0|10 s at 160 %|Every foe pet panics. Next moves go last.
geese>Three-way chase|S|90|3 × 10 s at 160 %|Three big hits.
geese>V formation|G|0|20 s at 140 %|Damage spread across the gang.
geese>Chaos|M|0|15 s at 150 %|The gang does three random things.
snowleopard>Above the snow line|S|80|A climb above 2,000 m|Big hit, cold.
snowleopard>Unbothered|G|0|60:00 under 0 °C|Weather does nothing to it.
snowleopard>Ghost of the mountains|G|0|5:00 at 100 % in the snow|Can't be seen. Dodges half.
snowleopard>Pounce from above|S|70|60 s at 110 %, then 10 s at 160 %|Hit from a rock.
punckraken>Every thorn|T|0|60:00 on rough roads|The foe loses 2 % Legs a round for 4 rounds.
punckraken>Glass shard|S|55|60 s at 115 rpm|Hit that cuts through Guard.
punckraken>Staple|S|35|20 s at 120 rpm|Light hit, sharp.
punckraken>Pinch flat|T|0|30 s at 120 rpm|The foe's next move goes flat. Half damage.
thermcondor>Never pedals|G|0|Coast for 2 min on a climb|Glides. Can't be hit this round.
thermcondor>Warm patch|T|0|60:00 on a hot day|2 Grit back every round it's hot.
thermcondor>Circle|T|0|5:00 at 85 %|Circles the foe. Its next move scores lower.
thermcondor>Dive|S|80|60 s at 50 %, then 15 s at 160 %|Big hit.
echelonorca>Pod of six|S|90|20:00 at 90 % with friends out|Big hit, plus 10 per friend.
echelonorca>Gutter hunt|S|75|10:00 at 95 % in a crosswind|Hit that puts the foe last.
echelonorca>Breach|S|60|30 s at 140 %|Hit, out of nowhere.
echelonorca>Click call|T|0|5:00 at 85 %|Finds the foe's weakness. Next move does double if it beats its type.
bidondjinn>Three bottles|T|0|3:00 at 85 %|Grants your team three Grit. Only Grit.
bidondjinn>Out of the bidon|M|0|10:00 at 80 %|Comes out of a bottle. Grants something.
bidondjinn>Genie smoke|G|0|5:00 at 80 %|Turns to smoke. Dodges half.
bidondjinn>Your wish is my... no|D|0|10:00 at 80 %|You wish for a tailwind. It gives you a bottle.
torqueminotaur>Fifty-three eleven|S|110|3:00 at 105 %, under 50 rpm|Huge hit.
torqueminotaur>Maze|T|0|10:00 on twisty roads|The foe is lost. Skips a round.
torqueminotaur>Horns|S|70|60 s at 115 %|Hit, horns first.
torqueminotaur>Labyrinth|G|0|20:00 at 90 %|Hides in the maze. Blocks half.
pelohydra>Two more come back|G|0|30:00 at 85 % with friends out|When knocked out, comes back with 20 %. Once.
pelohydra>Many heads|S|80|20:00 at 88 %|Hit, then again for half, then again for a quarter.
pelohydra>Swarm the front|S|95|10:00 at 95 %|Huge hit.
pelohydra>Regrow|G|0|60:00 at 70 %|Gets 10 % Legs back. Once a bout.
jaunelion>Yellow every day|G|0|Ride 7 days in a row|Blocks a third for the whole bout.
jaunelion>Roar|T|0|10 s at 150 %|The foe's next move scores two steps lower.
jaunelion>Nobody has the heart|D|0|10 s at 140 %|Wears yellow. Nobody tells it.
jaunelion>King of the arena|S|100|20 s at 160 %|Huge hit.
cadqilin>Hoof at 120|S|70|60 s at 120 rpm|Hit with four hooves.
cadqilin>Tiny cogs|T|0|2:00 at 110 rpm|Leaves cogs on the floor. The foe's next move slips.
cadqilin>Auspicious|M|0|5:00 at 100 rpm|Something lucky happens.
cadqilin>Cloud step|G|0|60 s at 120 rpm|Steps onto a cloud. Dodges half.
dragon>Fire breath|S|90|3:00 at 105 %|Big hit, burning 10 next round.
dragon>Wing storm|S|70|60 s at 115 %|Hit that blows the foe's Guard away.
dragon>Treasure hoard|T|0|A month of riding|Your team gets 3 Grit each.
dragon>Dragon scales|G|0|5:00 at 100 %|Blocks half.
colgriffin>All KOM points|S|90|A climb with a KOM you hold|Big hit.
colgriffin>Half eagle|S|65|60 s at 110 %, then 10 s at 150 %|Hit from above.
colgriffin>Half lion|S|65|90 s at 110 %, under 65 rpm|Hit, roaring.
colgriffin>Talon grip|G|0|90 s at 105 %|Can't be moved this round.
thunderbird>Thunder sprint|S|100|15 s at 170 %|Huge hit. Thunder.
thunderbird>Gloat rain|T|0|After winning, 10 s at 140 %|Rains on the foe. Its next move scores lower.
thunderbird>Lightning wings|S|70|10 s at 160 %|Hit that goes first.
thunderbird>Storm front|T|0|20 s at 140 %|Arena weather turns to storm. Sprint moves do 10 more.
lapleviathan>A million laps|S|120|100 laps of anything|Huge hit.
lapleviathan>Deep velodrome|G|0|60:00 indoors|Blocks half.
lapleviathan>Tidal lap|S|80|20:00 at 90 % in a loop|Big hit that comes round again.
lapleviathan>Never there|M|0|30:00 indoors|A lap that wasn't there does something.
switchsasquatch>Blurry photo|G|0|5:00 at 100 %|The foe can't focus on it. Dodges half.
switchsasquatch>Every record|S|110|Take a climbing segment best|Huge hit.
switchsasquatch>Big feet|S|75|90 s at 110 %, under 60 rpm|Big hit, stamping.
switchsasquatch>Into the woods|G|0|10:00 at 90 % in a forest|Vanishes. Can't be hit next round.
`,
  `
summityeti>Hot drink, no words|T|0|Reach a summit and stop for 60 s|Your team gets 2 Grit each. The yeti nods.
summityeti>Snowball|S|60|90 s at 110 % in the cold|Hit, snowy.
summityeti>Abominable|S|100|8:00 at 103 %|Huge hit.
summityeti>Waiting at the top|G|0|5:00 at 100 % to a summit|Blocks the next hit at the end of the round.
sprintunicorn>Last two hundred|S|120|Last 200 m of a ride at 160 %|Huge hit, last round only.
sprintunicorn>Real after all|G|0|10 s at 150 %|The foe doesn't believe in it. Its next Strike misses.
sprintunicorn>Horn of plenty|T|0|20 s at 140 %|Your team gets 2 Grit each.
sprintunicorn>Rainbow sprint|S|80|3 × 10 s at 160 %|Big hit, colourful.
bonkbasilisk>Legs to stone|T|0|60 s at 115 rpm|The foe can't use a Strike next round.
bonkbasilisk>Eat something|T|0|Eat on the bike|Cures your team of stone. 2 Grit back.
bonkbasilisk>Gaze|T|0|2:00 at 105 rpm|The foe's Legs drain 2 % a round for 3 rounds.
bonkbasilisk>Scale whip|S|65|45 s at 120 rpm|Hit, tail first.
velosphinx>Riddle of the gears|T|0|60:00 at 80 %|Asks the foe a riddle. Wrong answer: it skips a round.
velosphinx>Another lap|T|0|20:00 at 85 % in a loop|The foe has to go round again. Its next move goes last.
velosphinx>Ancient patience|G|0|2 hours at 65 %|Blocks half for 3 rounds.
velosphinx>Paw of stone|S|85|20:00 at 90 %|Big hit.
cogcolossus>Worn out cogs|S|90|10:00 at 100 rpm, every gear|Big hit made of every cog you've worn out.
cogcolossus>Gear mesh|T|0|5:00 at 95 rpm|Locks the foe's next move to your type. You beat it.
cogcolossus>Giant step|S|110|20:00 at 100 rpm, 90 %|Huge hit, slow and enormous.
cogcolossus>Rust|T|0|60:00 in the rain|The foe's Guard rusts. Half as good.
kjkaiju>Five thousand kJ|S|130|A ride over 5,000 kJ|Massive hit.
kjkaiju>Eat the feed zone|T|0|Stop at a café on a long ride|Your team gets 3 Grit each. There is no food left.
kjkaiju>Stomp|S|90|20 s at 160 %|Big hit. The arena cracks.
kjkaiju>Atomic sprint|S|110|30 s flat out|Huge hit, glowing.
tailwyvern>Brings the tailwind|T|0|20:00 with a tailwind|Your team's Sprint moves do 15 more for 3 rounds.
tailwyvern>Takes it away|T|0|20 s at 140 %|The foe's tailwind becomes a headwind.
tailwyvern>Wyvern dive|S|90|60 s at 60 %, then 15 s at 170 %|Big hit.
tailwyvern>Poison tail|S|60|10 s at 160 %|Hit that stings 10 next round.
dompegasus>Bottles to the front|T|0|30:00 at 85 %|Your team gets 2 Grit each, delivered by air.
dompegasus>Ride back|G|0|10:00 at 80 %|Blocks a third, tired wings.
dompegasus>Wings of service|G|0|20:00 at 80 % with friends out|Damage to your team is shared evenly.
dompegasus>Hoof from the sky|S|80|60 s at 50 %, then 15 s at 150 %|Big hit.
tourbehemoth>Three weeks|S|150|21 rides in 23 days|Massive hit.
tourbehemoth>3,400 km|T|0|3,400 km in a year|Your team does 10 more on every move for a week.
tourbehemoth>Rest day|G|0|A rest day after 9 days riding|Blocks half for the next bout.
tourbehemoth>Mountain stage|S|120|A ride with 4,000 m of climbing|Huge hit.
nightkitsune>Ninth tail|S|120|Your ninth ride after dark this month|Huge hit, nine tails.
nightkitsune>Fox fire|T|0|20:00 at 100 rpm after dark|Lights the arena blue. Spin moves do 10 more.
nightkitsune>Trickster|T|0|60 s at 115 rpm|The foe thinks it used its move. It didn't.
nightkitsune>Shape shift|M|0|5:00 at 100 rpm after dark|Turns into a random pet for one move.
elder>Ancient fire|S|150|10:00 at 100 %|Massive hit.
elder>Thousand years|G|0|A ride over 5 hours|Can't be knocked out this round.
elder>Elder wisdom|T|0|60:00 at 75 %|Shows you the foe's next two moves.
elder>Sky darkens|T|0|20:00 at 90 %|The arena goes dark. Every foe move scores lower for 2 rounds.
summitseraph>Last kilometre lift|G|0|Last 1 km of a climb|Your pet can't be knocked out this round. It swears it was its legs.
summitseraph>Halo|G|0|5:00 at 100 % to a summit|Blocks half and glows.
summitseraph>Heavenly climb|S|110|10:00 at 100 %|Huge hit, from above.
summitseraph>Choir|T|0|20:00 at 90 %|Your team gets 2 Grit each. Very beautiful.
ouroboros>Never ends|S|100|60:00 in a loop|Huge hit that comes round again every round.
ouroboros>Bite the tail|T|0|10:00 at 100 rpm in a loop|The foe's last move happens to it.
ouroboros>Before the first bicycle|G|0|2 hours of riding|Blocks a third for the whole bout.
ouroboros>Infinite lap|M|0|20 laps of anything|Something eternal happens.
kraken>Pull every chain|T|0|20:00 at 100 rpm|The foe's chain drops. It skips a round.
kraken>Tentacle spin|S|90|3 × 60 s at 115 rpm|Big hit, eight arms.
kraken>Deep sea|G|0|30:00 at 90 rpm|Sinks. Blocks half.
kraken>Release the kraken|S|130|5:00 at 110 rpm, 95 %|Massive hit.
peaktitan>Mountain walks|S|140|A ride with 2,500 m of climbing|Massive hit.
peaktitan>Bedrock|G|0|20:00 at 95 %|Blocks half for 3 rounds.
peaktitan>Shrug off a landslide|G|0|10:00 at 100 %|Ignores every Trick for the rest of the bout.
peaktitan>Titan fist|S|100|5:00 at 110 %|Huge hit.
hogspirit>Golden glow|G|0|60:00 at 75 %|Your team blocks a quarter for 3 rounds.
hogspirit>Ancient trot|S|90|2 hours at 75 %|Big hit, golden.
hogspirit>They have met|M|0|Ride with Sir Loin on the road|Something happens. Nobody talks about it.
hogspirit>Truffle|T|0|60:00 off the main roads|Finds 3 Grit in the mud.
watthorse>One of four|S|140|20 s flat out|Massive hit.
watthorse>The other three|M|0|60 s at 150 %|Calls one of the other three. Nobody has seen them. Something happens.
watthorse>Pale rider|T|0|10 s at 170 %|The foe's Legs drop by 10 % from fear.
watthorse>End of days|S|160|Your best 1-minute power in 90 days|Massive hit. The arena trembles.
cosmicbike>Between the stars|G|0|60:00 at 95 rpm after dark|Floats out of reach. Blocks half.
cosmicbike>Penny-farthing galaxy|S|150|30:00 at 100 rpm|Massive hit.
cosmicbike>Big bang|S|120|30 s at 140 rpm|Huge hit. Everything starts again.
cosmicbike>Star map|T|0|60:00 at 90 rpm|Your team sees the whole bout. Next moves score higher.
phoenix>Rise from the ashes|G|0|Ride the day after a bad ride|When knocked out, comes back at 30 %. Once.
phoenix>Flame wing|S|110|20 s at 160 %|Huge hit, burning.
phoenix>Rebirth|T|0|A ride after 7 days off|Your pet starts the bout with full Legs and full Grit.
phoenix>Sunfire|S|140|15 s at 180 %|Massive hit.
drizzlenewt>Soaked|G|0|30:00 in the rain|Blocks a third, happily wet.
drizzlenewt>Drip|S|35|20:00 in drizzle|Light hit, drip by drip.
drizzlenewt>Puddle jump|S|50|10:00 at 90 % in the wet|Hit.
drizzlenewt>Looks great soaked|T|0|60:00 in the rain|The foe is charmed. Its next move scores lower.
fogmoth>Never arrive|G|0|20:00 in fog|Can't be hit next round.
fogmoth>Never leave|T|0|30:00 in fog|The foe can't swap pets for 2 rounds.
fogmoth>Grey wings|S|45|60 s at 110 rpm|Hit from nowhere.
fogmoth>Murk|T|0|10:00 at 100 rpm|Hides your team's Legs bars from the foe.
gustgull>Scream into the wind|S|60|20 s at 140 % into the wind|Hit. Very loud.
gustgull>Steal chips|T|0|Stop at a chip shop|Steals 2 Grit and a chip.
gustgull>Hang in the gust|G|0|30 s at 120 % in the wind|Hovers. Dodges half.
gustgull>Dive bomb|S|70|10 s at 160 %|Hit from above.
heatlizard>Push-ups on tarmac|T|0|30:00 over 30 °C|Mocks the foe. It loses 2 Grit.
heatlizard>Mock your sweat|T|0|60 s at 110 % in the heat|The foe's next move scores lower.
heatlizard>Heat haze|G|0|20:00 over 28 °C|The foe can't see straight. Dodges half.
heatlizard>Sunbake|G|0|Stop in the sun for 2 min|2 Grit back.
frostbiteferret>Both gloves|G|0|30:00 under 2 °C|Blocks a third. Toasty paws.
frostbiteferret>Cold snap|S|55|20:00 under 2 °C|Hit, frosty.
frostbiteferret>Ferret away|T|0|10:00 at 85 %|Steals the foe's gloves. Its next move scores lower.
frostbiteferret>Numb fingers|T|0|60:00 under 0 °C|The foe can't change gear. Its next move is its last move again.
hailhog>Bounce off the helmet|S|40|60 s at 110 % in hail|Light hit. Sorry.
hailhog>Does it again|S|50|Twice, 60 s at 110 %|Hit, again. Very sorry.
hailhog>Hailstorm|S|80|5:00 at 100 % in bad weather|Big hit, lots of little stones.
hailhog>Ice coat|G|0|30:00 under 3 °C|Blocks a third.
rainbowcarp>Up the rainbow|S|70|2:00 at 110 rpm after rain|Hit, colourful.
rainbowcarp>Puddle at the top|T|0|60 s at 105 rpm|The foe slips on a puddle. Goes last.
rainbowcarp>Leap the falls|S|90|60 s at 125 rpm, 90 %|Big hit, upstream.
rainbowcarp>Seven colours|M|0|After rain, 7 × 10 s at 120 rpm|Picks one of seven effects.
thunderyak>Thunderclap arrival|S|80|10 s at 170 % in a storm|Big hit.
thunderyak>Check your tyres|T|0|10 s at 150 %|The foe checks its tyres. Skips a round.
thunderyak>Rumble|S|60|20 s at 140 %|Hit that echoes for 10 next round.
thunderyak>Shaggy shield|G|0|10:00 in a storm|Blocks half the weather.
snowangel>Never made|G|0|Ride on a snowy day|Blocks a third, wings spread.
snowangel>Flurry|S|50|20:00 at 85 % in the snow|Hit, soft.
snowangel>Whiteout|T|0|30:00 in the snow|The foe can't see. Its next move misses half the time.
snowangel>Snowfall|G|0|60:00 under 0 °C|Your team blocks a quarter for 2 rounds.
mistralmink>Surf the wind|S|75|20 s at 140 % in strong wind|Big hit.
mistralmink>You as a surfboard|T|0|30 s at 130 % in the wind|Uses the foe to ride the wind. Your next move goes first.
mistralmink>Gale|S|90|60 s at 125 % in wind over 30 km/h|Big hit.
mistralmink>Silky fur|G|0|10 s at 140 %|The next hit slides off. Blocks a third.
moonmoth>Follow the rear light|G|0|20:00 at 100 rpm after dark|Blocks a quarter, follows you home.
moonmoth>Moonbeam|S|60|60 s at 115 rpm under a full moon|Hit, silver.
moonmoth>Moth dust|T|0|60 s at 110 rpm|The foe sneezes. Goes last.
moonmoth>Lunar phase|M|0|After dark|Does something depending on tonight's moon.
insomniowl>Has not slept|T|0|60:00 after midnight|The foe gets tired. Its next move scores lower.
insomniowl>Wide eyes|T|0|10:00 at 105 rpm indoors|Sees the foe's next move.
insomniowl>3 am hoot|S|55|Ride at 3 am|Hit, spooky.
insomniowl>Silent wings|G|0|20:00 at 100 rpm after dark|Can't be heard. Dodges half.
dawnlark>Sunrise song|T|0|Ride at sunrise|Your team gets 2 Grit each.
dawnlark>Louder for snooze|S|70|Ride after pressing snooze|Hit, very loud.
dawnlark>First light|S|50|10 s at 150 % before 7 am|Hit that goes first.
dawnlark>Dawn chorus|T|0|20:00 before 6 am|The foe is woken up. Its next move scores lower.
headlampcrab>USB charge|T|0|Charge your lights|3 Grit back.
headlampcrab>Full beam|T|0|60 s at 105 % after dark|Blinds the foe. Its next move scores lower.
headlampcrab>Old light shell|G|0|5:00 at 95 % after dark|Blocks half.
headlampcrab>Flashing mode|S|45|8 × 5 s at 120 %|Hit, eight flashes.
nightjar>Last gel|T|0|Eat your last gel on a ride|Steals 3 Grit from the foe.
nightjar>In secret|G|0|20:00 at 80 % after dark|Can't be seen. Blocks half.
nightjar>Churr|T|0|10:00 at 80 % after dark|The foe can't concentrate. Next move scores lower.
nightjar>Night snack|S|40|60:00 after dark|Light hit, crunchy.
vampirebat>Electrolytes only|T|0|60:00 after dark, drinking|Steals 2 Grit from the foe.
vampirebat>Hates sunrise|G|0|Ride before sunset|Blocks half, but only until sunrise.
vampirebat>Count's bite|S|60|20 s at 120 rpm after dark|Hit, and 1 Grit back.
vampirebat>Turn to mist|G|0|60 s at 115 rpm|Dodges the next hit.
ghostrider2>7:42 haunt|S|45|Commute at 7:42|Hit, every morning.
ghostrider2>Bike lane chill|T|0|Commute|The foe shivers. Goes last.
ghostrider2>Translucent|G|0|20:00 at 75 % commuting|The next Strike passes through.
ghostrider2>Bell from beyond|T|0|10:00 at 80 %|Ding. The foe looks round. Its next move scores lower.
starsnail>Sky shell|G|0|30:00 at 95 rpm after dark|Blocks half. Full of stars.
starsnail>Slightly slower|S|60|60:00 at 90 rpm|Hit. Arrives slightly later than the stars.
starsnail>Shooting slime|S|45|60 s at 110 rpm|Hit, sparkly.
starsnail>Constellation|T|0|10:00 at 100 rpm after dark|Draws a picture in the sky. Your team scores higher.
switchgoat>Suspicious of straights|G|0|10:00 at 90 % on a flat|Blocks a third, suspicious.
switchgoat>Never seen a straight|S|60|4 × 60 s at 105 % on hairpins|Hit round the bend.
switchgoat>Kid's kick|S|45|20 s at 120 %|Hit, small hooves.
switchgoat>Bleat|T|0|60 s at 105 %|The foe turns round. Its next move scores lower.
everestbear>Same hill|S|150|8,848 m of climbing on one hill|Massive hit.
everestbear>Up again|S|60|Ride the same climb 3 times|Hit, plus 10 for every time up.
everestbear>Bear down|G|0|60 s at 105 %|Blocks a third.
everestbear>Mountain made|T|0|A ride of repeats|Your Climb moves do 10 more this bout.
gradientgnome>Rounds them up|T|0|60 s at 110 %|The foe thinks the climb is steeper. Its Climb moves score lower.
gradientgnome>Paint the road|S|50|2:00 at 100 %|Hit, with a paint pot.
gradientgnome>Garden ornament|G|0|Stop for 30 s|Stands very still. Can't be hit this round.
gradientgnome>Gnome hat|D|0|60 s at 100 %|Adjusts its hat. Very pointy.
summitpuffin>Will not move|G|0|Stop at a summit sign|Blocks half. Will not move.
summitpuffin>Photo block|T|0|60 s at 105 % to a summit|The foe can't take its picture. Loses 1 Grit from annoyance.
summitpuffin>Beak full|S|45|90 s at 105 %|Hit with a beak full of fish.
summitpuffin>Clown face|D|0|Stop for 20 s|Looks like a clown. Looks very pleased.
kidneyslug>Refuses to shift|S|80|3:00 at 100 % in the big ring|Big hit. Refuses to change.
kidneyslug>Refuses to apologise|G|0|60 s at 110 %, under 55 rpm|Blocks half. Is not sorry.
kidneyslug>Slime gear|T|0|2:00 at 95 %|The foe's gears stick. Next move goes last.
kidneyslug>Knee crunch|S|60|90 s at 105 %, under 50 rpm|Hit. Your knees hear it.
descendingdove>Peaceful up|G|0|5:00 at 90 % uphill|Blocks half.
descendingdove>Absolutely not down|S|90|3:00 descending fast|Big hit.
descendingdove>Olive branch|T|0|10:00 at 80 %|Calls a truce for a round. Both pets get 1 Grit.
descendingdove>Coo coo|D|0|5 s at 140 %|Coos. Peacefully.
granfondogolem>Every rock|S|100|A hilly ride over 120 km|Huge hit, rocky.
granfondogolem>Stone body|G|0|60:00 at 80 %|Blocks half.
granfondogolem>Feed station|T|0|Stop 3 times on a long ride|Your team gets 1 Grit per stop.
granfondogolem>Rubble|S|60|5:00 at 100 %|Hit.
crestcrest>Is not flat|T|0|5:00 at 90 % on a false flat|The foe thinks it's flat. Its next move scores lower.
crestcrest>It knows|T|0|10:00 at 90 %|Sees the foe's next move.
crestcrest>Fox grin|S|50|3:00 at 95 %|Hit, sly.
crestcrest>Sneaky gradient|S|65|10:00 at 92 % on a false flat|Hit that ignores Guard.
kommole>Dig under the summit|T|0|A KOM attempt on a climb|Your Climb moves do 10 more this bout.
kommole>Higher finish|S|70|5:00 at 105 %|Hit, a bit higher than it should be.
kommole>Underground|G|0|60 s at 105 %|Blocks half.
kommole>Mole hill|D|0|2:00 at 100 %|Makes a molehill. Very proud.
cablecarcat>Took the lift|G|0|Coast 2 min on a climb|Skips a round. Didn't ride.
cablecarcat>Has the photo|T|0|Stop at a summit for a photo|Proves neither. The foe is confused. Skips a round.
cablecarcat>Purr|T|0|20:00 at 75 %|1 Grit back, purring.
cablecarcat>Claws|S|50|3:00 at 90 %|Hit.
jetjerboa>Never twice|G|0|10 × 4 s at 160 %|Never on the ground. Dodges half.
jetjerboa>Bounce|S|50|10 s at 160 %|Hit, bouncing.
jetjerboa>Jet|S|80|5 s at 200 %|Big hit, gone.
jetjerboa>Big ears|T|0|10 s at 140 %|Hears the foe's next move coming.
peakpowerpika>Tiny furious|S|100|5 s at your best power in 90 days|Huge hit, briefly.
peakpowerpika>Briefly strongest|S|80|10 s at 180 %|Big hit, then a nap.
peakpowerpika>Pika shriek|T|0|5 s at 150 %|The foe jumps. Goes last.
peakpowerpika>Hay pile|G|0|Stop for 60 s|Hides in the hay. Blocks half.
sonicsnail>Slowest until|S|90|20 s at 160 % on a bike|Big hit.
sonicsnail>Shell spin|S|60|10 s at 150 %, cadence over 120|Hit, spinning.
sonicsnail>Slime trail|T|0|60 s at 110 %|The foe slips. Goes last.
sonicsnail>Speed lines|G|0|10 s at 150 %|Leaves speed lines. Dodges half.
tttapir>Aero nose|G|0|20:00 at 95 %, tucked|Blocks a third.
tttapir>Bike fit|T|0|30:00 at 90 %, tucked|Your next three moves score one step higher.
tttapir>Race of truth|S|100|20:00 at 100 %, alone|Huge hit.
tttapir>Snorkel|D|0|5:00 at 90 %|Breathes through its nose. Very aero.
drafthedgehog>Including buses|G|0|10:00 behind something|Blocks half.
drafthedgehog>Tuck behind|T|0|20:00 at 75 % behind a friend|Steals 1 Grit a round for 3 rounds.
drafthedgehog>Spine ball|G|0|5:00 at 80 %|Blocks a third and pricks for 10.
drafthedgehog>Slingshot past|S|60|20:00 at 75 %, then 10 s at 150 %|Hit.
sprintshrimp>Punch harder|S|90|5 s at 190 %|Big hit, much bigger than it looks.
sprintshrimp>Mostly bikes|S|60|8 s at 160 %|Hit that does double to a Spin type.
sprintshrimp>Rainbow eyes|T|0|10 s at 150 %|Sees colours the foe can't. Its next move goes first.
sprintshrimp>Shell crack|S|50|5 s at 170 %|Hit that cracks a Guard.
rocketroo>Roo launch|S|80|From a stop, 10 s at 170 %|Big hit.
rocketroo>Every time|S|60|From a stop, 5 × 6 s at 160 %|Hit, five take-offs.
rocketroo>Pouch|T|0|10 s at 140 %|Keeps a move in the pouch. Use it later for free.
rocketroo>Boxing roo|S|55|8 s at 160 %|Hit, gloves on.
nitronewt>Lit the fuse|S|110|10 s at 180 %|Huge hit. Then nothing.
nitronewt>Forgot the bit after|D|0|After a sprint, stop|Stops. Looks around.
nitronewt>Fizz|S|40|5 s at 160 %|Light hit, sparks.
nitronewt>Boost|T|0|5 s at 170 %|Your next Sprint move does double.
`,
  `
gravelgator>Gravel roll|G|0|20:00 on gravel|Rolls in gravel. Blocks a third, cool.
gravelgator>Mud for fun|T|0|30:00 in mud|Covers the foe in mud. Its next move scores lower.
gravelgator>Death roll|S|90|2:00 at 105 % on gravel|Big hit, rolling.
gravelgator>Swamp lurk|G|0|10:00 at 85 % off road|Can't be seen. Dodges half.
velocisloth>Four hours slow|G|0|4 hours at 60 %|Blocks half all bout.
velocisloth>Nine seconds|S|130|9 s flat out after 4 hours|Massive hit.
velocisloth>Claw hang|G|0|60 s at 50 %|Hangs from the ceiling. Sprint moves miss.
velocisloth>Sloth smile|D|0|30:00 at 55 %|Smiles. Slowly.
powercurvepython>Grows with you|S|70|A new best on any power curve point|Hit, plus 10 for every best this month.
powercurvepython>Squeeze|T|0|20:00 at 88 %|The foe's Strikes can't go over its own best.
powercurvepython>Curve swallow|T|0|60:00 at 75 %|Swallows the foe's last move. It can't use it again.
powercurvepython>Hiss of data|T|0|10:00 at 90 %|Reads the foe's power curve. Your next move beats its type.
ftpfalcon>Number goes up|S|110|A new FTP|Huge hit, the moment it goes up.
ftpfalcon>Swoop|S|70|20:00 at 100 %|Hit from above.
ftpfalcon>Threshold dive|S|90|2 × 20:00 at 95 %|Big hit.
ftpfalcon>Ramp test|S|80|A ramp test to failure|Big hit, rising.
ctlcrocodile>Always climbing|S|60|Fitness up this week|Hit, plus 10 for every point of fitness gained.
ctlcrocodile>Patient jaws|G|0|A week of steady riding|Blocks half.
ctlcrocodile>Chart line|T|0|42 days of riding|Your team does 5 more on every move for a week.
ctlcrocodile>Tail sweep|S|75|60:00 at 80 %|Big hit.
tsstoad>Puff up|G|0|A ride over 150 TSS|Blocks a third for every 50 TSS over 100.
tsstoad>Three hundred|S|120|A ride over 300 TSS|Huge hit.
tsstoad>Overreach|T|0|Three hard days in a row|Both pets lose 5 % Legs. Toads like it.
tsstoad>Croak of fatigue|T|0|60:00 at 85 %|The foe feels tired. Next move scores lower.
zone2zebra>Will not go faster|G|0|90:00 in zone 2|Blocks half. Is fine.
zone2zebra>Stripes|T|0|60:00 in zone 2|The foe is dizzy from the stripes. Goes last.
zone2zebra>Mitochondria|T|0|3 hours in zone 2 this week|Your team's Legs drain slower for a week.
zone2zebra>Gentle kick|S|40|60:00 in zone 2|Light hit, very aerobic.
cadencecuckoo>Every sixty|S|40|60 pedal strokes at 110 rpm, five times|Hit, five little cuckoos.
cadencecuckoo>Check on you|T|0|10:00 at 95 rpm|Your next move scores one step higher. It cares.
cadencecuckoo>Wrong nest|T|0|60 s at 110 rpm|Swaps the foe's next move with one of yours.
cadencecuckoo>Cuckoo|D|0|60 s at 100 rpm|Cuckoo. Cuckoo.
npnarwhal>Suspiciously smooth|G|0|30:00 with NP within 2 % of average|Blocks half. Nobody trusts it.
npnarwhal>Tusk of variability|S|70|20:00 of hard intervals|Hit, bigger the spikier the ride.
npnarwhal>Perfectly normal|T|0|60:00 at 80 %, smooth|Your team's next moves all score Clean, guaranteed.
npnarwhal>Unicorn of the sea|M|0|5:00 at 90 %|Something magical, but smooth.
hrvhamster>As hard as allowed|T|0|A ride on a green HRV day|Your team does 10 more for the bout.
hrvhamster>Red day|G|0|An easy ride on a red HRV day|Blocks half. Listened to its body.
hrvhamster>Wheel run|S|50|20:00 at 80 %|Hit, round and round.
hrvhamster>Cheek pouch|T|0|10:00 at 70 %|Stores 2 Grit for later.
spreadsheetspider>Colour coded|T|0|60:00 at 85 %|Your team's moves this bout are sorted. Next three score higher.
spreadsheetspider>A tab for everything|T|0|10:00 at 100 rpm|Shows every move the foe has.
spreadsheetspider>VLOOKUP|T|0|5:00 at 95 rpm, power within 3 %|Finds the foe's weakest move. It has to use it.
spreadsheetspider>Web of cells|G|0|20:00 at 95 rpm|Blocks a third, neatly.
wkgweevil>Weighs nothing|G|0|5:00 at 110 %|The next hit can't find it. Dodges half.
wkgweevil>Lifts everything|S|90|A new W/kg best|Big hit.
wkgweevil>Smug weevil|T|0|60 s at 115 %|Tells the foe its W/kg. The foe loses 2 Grit.
wkgweevil>Weevil bore|S|55|90 s at 110 %|Hit that bores through Guard.
highfivehyena>High five|T|0|10 s at 150 % with friends out|Your team gets 1 Grit each.
highfivehyena>Laugh at every joke|T|0|20 s at 140 %|The foe is unsettled. Its next move scores lower.
highfivehyena>Crowd surf|S|60|20 s at 140 %|Hit, carried by the crowd.
highfivehyena>Cackle|S|45|8 s at 150 %|Hit, laughing.
kudoskangaroo>Pouch of thumbs|T|0|Get 20 kudos on one ride|Your team gets 2 Grit each.
kudoskangaroo>Kudos punch|S|60|20:00 at 85 %|Hit, plus 1 for every kudos your last ride got, up to 50.
kudoskangaroo>Hop along|S|45|10:00 at 85 %|Hit.
kudoskangaroo>Comment back|D|0|10:00 at 75 %|Replies to every comment. "Thanks mate."
groupridegnu>Herd|G|0|60:00 with 3 friends riding|Damage spread across your team.
groupridegnu>Argue the route|T|0|Ride with friends|The foe joins in. Skips a round.
groupridegnu>Migration|S|100|A ride over 100 km with friends|Huge hit.
groupridegnu>Stampede of gnus|S|80|5:00 at 100 % with friends out|Big hit.
crewcrow>Caw at crew-mates|T|0|Ride with a crew-mate out|Your team does 5 more for 2 rounds.
crewcrow>Every grudge|S|70|Beat a crew-mate's time|Hit, plus 10 for every grudge.
crewcrow>Shiny thing|T|0|60 s at 110 rpm|Takes the foe's shiniest move. It can't use it next round.
crewcrow>Murder|S|90|3:00 at 105 rpm with crew-mates out|Big hit, the whole crew.
bettingbeaver>Chew the odds|T|0|10 s at 150 %|Makes the foe's next move a long shot. Half the time it fails.
bettingbeaver>Dam of IOUs|G|0|20 s at 140 %|Blocks half. Pays it back later.
bettingbeaver>Parlay|S|60|3 × 10 s at 150 %|Hit. All three have to land or none do. If they do, triple.
bettingbeaver>Tail slap|S|50|8 s at 150 %|Hit.
duelduck>Glove slap|T|0|5 s at 160 %|Challenges the foe. Both pets must use a Strike next round.
duelduck>Pistols at dawn|S|90|10 s at 170 % before 7 am|Big hit, first move only.
duelduck>Ten paces|S|70|10 × 3 s at 150 %|Hit, then turn.
duelduck>Quack of honour|D|0|5 s at 140 %|Quacks very formally.
ghostpacer>Old ride|S|60|Ride a friend's old route|Hit.
ghostpacer>Faster on Tuesdays|S|80|A ride on a Tuesday|Big hit.
ghostpacer>Pass through you|G|0|20:00 at 85 %|The next Strike passes through.
ghostpacer>Pace line ghost|T|0|30:00 at 85 %|Copies your last move for free.
wingmanwombat>Always on your left|G|0|20:00 at 80 % with a friend|Blocks a third for your whole team.
wingmanwombat>Spare tube|T|0|Stop to fix a flat|Your pet out of legs gets 10 % back.
wingmanwombat>Burrow wall|G|0|10:00 at 85 %|Blocks half.
wingmanwombat>Cube poo|D|0|10:00 at 80 %|Wombats do this. Nobody knows why.
cheerchinchilla>Allez|T|0|20 s at 115 rpm|Your team does 10 more next round.
cheerchinchilla>Even at the kettle|D|0|60 s at 110 rpm|Shouts "allez" at nothing.
cheerchinchilla>Dust bath|G|0|5:00 at 95 rpm|Rolls in dust. Blocks a third.
cheerchinchilla>Fur fluff|G|0|60 s at 110 rpm|Blocks every hit under 30.
podiumpeacock>Feathers out|T|0|10 s at 150 %|The foe is dazzled. Its next move scores lower.
podiumpeacock>And at the café|D|0|Stop at a café|Shows off its feathers. Nobody asked.
podiumpeacock>Podium kick|S|80|Finish in the top 3 of anything|Big hit.
podiumpeacock>Hundred eyes|T|0|20 s at 140 %|Sees the foe's next move.
chainlube>Wet lube|T|0|60:00 in the wet|The foe's next move slips. Half damage.
chainlube>Dry lube|G|0|60:00 in the dry|Blocks a third, squeak-free.
chainlube>Mostly lube|S|45|30 s at 115 rpm|Hit. Leaves a black mark on the foe's calf.
chainlube>Squeak cure|T|0|2:00 at 100 rpm|Cures your team of every Trick.
spareboxbat>Bite on the tube|T|0|Stop to fix a flat|The foe reaches for its tube and gets bitten. Loses 2 Grit.
spareboxbat>Saddle bag sleep|G|0|60:00 at 90 rpm|Blocks half, tucked up.
spareboxbat>Multi-tool|M|0|5:00 at 100 rpm|Uses a random tool. Something gets fixed or broken.
spareboxbat>Upside down|G|0|60 s at 110 rpm|Hangs upside down. Dodges half.
tyrelevertick>Cling to the rim|G|0|60 s at 110 %|Can't be moved this round.
tyrelevertick>Worst moment pop|S|60|90 s at 105 %|Hit at the worst moment for the foe.
tyrelevertick>Lever|T|0|60 s at 105 %|Prises off the foe's Guard.
tyrelevertick>Snap the lever|S|45|30 s at 120 %|Hit. Snap.
powermeterpanda>Sit to calibrate|T|0|Zero offset before a ride|Your next three moves score exactly as ridden.
powermeterpanda>Very accurate|S|60|20:00 at 90 %, power within 2 %|Hit that always scores Perfect.
powermeterpanda>Very sleepy|G|0|60:00 at 60 %|Naps. Blocks half.
powermeterpanda>Bamboo crunch|T|0|10:00 at 80 %|1 Grit back.
smarttrainersquid>Eight arms of ERG|G|0|30:00 in ERG|Holds steady. Blocks a third.
smarttrainersquid>Spiral|T|0|In ERG, 30 s at 60 rpm|The foe's next move spirals. Half damage.
smarttrainersquid>Ink cloud|G|0|10:00 indoors|Can't be seen. Dodges half.
smarttrainersquid>Resistance up|S|70|In Level, 5:00 at 100 %|Hit.
cleatcockroach>Since 2019|G|0|A ride on any bike, any day|Can't be knocked out. Survived everything.
cleatcockroach>Rattle in the frame|T|0|60:00 at 85 %|The foe hears a rattle. Can't concentrate. Next move scores lower.
cleatcockroach>Thread lock|G|0|10:00 at 90 %|Blocks a third. Stays put.
cleatcockroach>Under the radiator|G|0|Stop for 2 min indoors|Hides. Can't be found.
fanfrog>Croak on high|T|0|30:00 indoors with a fan on high|Your team gets 2 Grit each.
fanfrog>Blow the foe away|S|60|20:00 at 85 % indoors|Hit, breezy.
fanfrog>Tongue lash|S|45|10:00 at 80 %|Hit.
fanfrog>Fan blade|G|0|10:00 at 80 %|Blocks a third.
nbp1>One more|T|0|A ride on a new bike|Your pet learns one more move for this bout.
nbp1>Spreadsheet of reasons|T|0|10:00 at 85 %|Convinces the foe. It skips a round.
nbp1>S minus 1|D|0|A ride on your oldest bike|Your partner sighs. No effect.
nbp1>Tusk of desire|S|60|20:00 at 85 %|Hit.
aerohelmetibis>Wind tunnel head|G|0|20:00 at 95 %, tucked|Blocks a third.
aerohelmetibis>Long beak|S|60|20 s at 140 %|Hit that reaches past Guard.
aerohelmetibis>Pointy|S|45|10 s at 150 %|Hit, very pointy.
aerohelmetibis>Marginal gains|T|0|30:00 at 90 %|Every move of yours does 2 more this bout.
sockheightheron>Correct height|T|0|A ride in socks of the right height|Your team's next moves score one step higher.
sockheightheron>Will tell you|T|0|60 s at 105 rpm|Tells the foe its socks are wrong. It loses 2 Grit.
sockheightheron>Stab|S|55|30 s at 115 rpm|Hit, fishing.
sockheightheron>Wade|G|0|5:00 at 95 rpm|Stands very still. Blocks half.
espressoeel>One shot|S|80|After a coffee, 10 s at 160 %|Big hit.
espressoeel>Another one|S|60|After a second coffee, 10 s at 150 %|Hit, jittery.
espressoeel>Crema|G|0|Stop at a café|Blocks a third, foamy.
espressoeel>Shock|T|0|5 s at 160 %|The foe is jolted. Goes last.
croissantcrab>Flaky|G|0|60 s at 100 %|Blocks a third. Crumbs everywhere.
croissantcrab>Very French|T|0|A ride with a bakery stop|2 Grit back. Butter.
croissantcrab>Pain au pincer|S|55|60 s at 105 %|Hit.
croissantcrab>Crescent claw|S|70|90 s at 110 %|Hit that curves round a Guard.
gelgoblin>Sticky everywhere|T|0|Eat a gel on the bike|The foe gets sticky. Next move goes last.
gelgoblin>Never finishes a pack|T|0|Eat half a gel|1 Grit back, and 1 more later.
gelgoblin>Goblin grin|S|45|10:00 at 85 %|Hit.
gelgoblin>Caffeine gel|S|70|After a caffeine gel, 10:00 at 95 %|Hit, buzzing.
bananabat>Fold into a peel|G|0|60 s at 110 rpm|Blocks half, peeled up.
bananabat>Split|S|60|30 s at 120 rpm|Hit, then again for half.
bananabat>Potassium|T|0|Eat a banana on the bike|2 Grit back.
bananabat>Slip|T|0|60 s at 110 rpm|The foe slips. Its next move goes last.
`,
  `
ricecakeroo>Foil wrap|G|0|60:00 at 75 %|Blocks a third, crinkly.
ricecakeroo>Mostly fits|T|0|Eat a rice cake on the bike|2 Grit back. Some of it fell out.
ricecakeroo>Sticky rice|T|0|20:00 at 80 %|The foe's next move sticks. Goes last.
ricecakeroo>Back pocket hop|S|50|10:00 at 85 %|Hit.
cakestopcat>Biggest slice|T|0|A cake stop on a ride|Your team gets 3 Grit each.
cakestopcat>On the counter|G|0|Stop for 10 min|Sits on the counter. Can't be moved.
cakestopcat>Swipe the slice|T|0|Stop at a café|Steals 2 Grit and a slice.
cakestopcat>Knead|D|0|10:00 at 70 %|Kneads the cushion. Purrs.
pickleturtle>Pickle juice|T|0|A hot ride, drinking|Cures cramp. 2 Grit back.
pickleturtle>Sour face|T|0|60 s at 105 %|The foe makes a face. Its next move scores lower.
pickleturtle>Brine shell|G|0|30:00 over 25 °C|Blocks half, salty.
pickleturtle>Snap jaw|S|55|90 s at 105 %|Hit.
porridgepug>Warm and lumpy|T|0|A ride before 9 am|Your team gets 2 Grit each.
porridgepug>First hill fuel|S|60|The first climb of a morning ride|Hit.
porridgepug>Snore|G|0|20:00 at 65 %|Naps. Blocks half.
porridgepug>Squish face|D|0|10:00 at 75 %|Squishes its face. Very cute.
mochimole>Soft and round|G|0|60 s at 110 rpm|Blocks the next hit under 50 completely.
mochimole>Long way from home|S|70|60:00 at 90 rpm|Hit.
mochimole>Stretchy|G|0|2:00 at 100 rpm|Stretches out of the way. Dodges half.
mochimole>Red bean|T|0|10:00 at 90 rpm|1 Grit back, sweet.
bonkbagel>Hole in the middle|G|0|After 150 km|The next hit goes through the hole. Misses.
bonkbagel>Everything bagel|M|0|60:00 at 80 %|Has everything on it. One random thing happens.
bonkbagel>Toasted|S|60|10:00 at 90 % in the heat|Hit, crunchy.
bonkbagel>Cream cheese|T|0|Eat on the bike|2 Grit back.
newyearnewt>Fortnight of motivation|T|0|A ride in the first 2 weeks of January|Your team does 10 more for the bout.
newyearnewt>Resolution|S|70|10 rides in January|Big hit.
newyearnewt>Lapse|D|0|After 2 weeks off|Very sorry. Will start Monday.
newyearnewt>Fresh start|G|0|The first ride of a month|Your pet starts the bout with full Grit.
valentinevulture>Two birds one bike|G|0|A ride with a friend|Damage spread between your two pets.
valentinevulture>Route argument|T|0|60 s at 105 rpm|Both pets argue. Skip a round.
valentinevulture>Heart spin|S|60|60 s at 110 rpm on 14 February|Hit, lovely.
valentinevulture>Tandem push|S|80|5:00 at 100 rpm with a friend|Big hit, together.
springlamb>Born on cobbles|S|60|5:00 on cobbles in spring|Hit.
springlamb>Fluffier than fast|G|0|60 s at 100 %|Blocks a third, fluffy.
springlamb>Spring bounce|S|45|30 s at 120 %|Hit, bouncing.
springlamb>Baa|D|0|60 s at 100 %|Baa.
solsticesun>Sunrise to sunset|S|140|Ride on the longest day for over 5 hours|Massive hit.
solsticesun>Once a year|T|0|A ride on the summer solstice|Your team does 20 more for the bout.
solsticesun>Sunburst|S|80|10 s at 160 % in sunshine|Big hit.
solsticesun>Long shadow|G|0|A ride at sunset|Blocks a third.
tourtoad>Every stage|S|90|Ride while the Tour is on|Big hit.
tourtoad>Same sofa|G|0|Ride indoors with racing on|Blocks half.
tourtoad>Commentator|T|0|60:00 at 75 %|Calls the foe's next move out loud. You see it.
tourtoad>Snack bowl|T|0|60:00 indoors|2 Grit back.
leafpeeper>Crunch landing|S|50|60 s at 110 rpm in autumn|Hit, crunchy.
leafpeeper>Leaf pile|G|0|20:00 in autumn|Hides in the leaves. Blocks half.
leafpeeper>Gust of leaves|T|0|60 s at 115 rpm in wind|The foe can't see. Next move scores lower.
leafpeeper>Colours turn|M|0|A ride in October|Changes colour, and something with it.
pumpkinpig>Carved grin|T|0|A ride on 31 October|The foe is spooked. Goes last.
pumpkinpig>Pumpkin roll|S|60|90 s at 105 %|Hit, rolling.
pumpkinpig>Candlelit|G|0|20:00 after dark|Blocks a third, glowing.
pumpkinpig>Pie|T|0|60:00 in autumn|3 Grit back.
turkeytrot>Ride early|S|60|A ride before a big meal|Hit.
turkeytrot>Eat later|T|0|A ride before a big meal|Your team gets 3 Grit each. Later.
turkeytrot>Gobble|T|0|10:00 at 85 %|Eats the foe's Grit. 2 of it.
turkeytrot>Stuffed|G|0|60:00 at 70 %|Blocks half. Can't move much.
festivefir>Lights on|T|0|A ride in December after dark|Your team's next moves score higher.
festivefir>Tinsel|G|0|20:00 at 75 %|Blocks a third. Sparkly.
festivefir>Needle drop|S|45|20:00 at 80 %|Hit, a hundred needles.
festivefir>Star on top|S|80|A ride on 25 December|Big hit.
rudolf>Nose on flashing|T|0|20:00 at 100 rpm after dark|Blinds the foe. Its next move scores lower.
rudolf>Lead the sleigh|S|70|60:00 at 95 rpm in December|Hit.
rudolf>Antler toss|S|55|60 s at 110 rpm|Hit.
rudolf>All the other reindeer|T|0|Ride with friends in December|The foe is left out. Skips a round.
toastertoucan>Pop up|S|60|5 s at 170 % at a random moment|Hit at the worst time.
toastertoucan>Smells of toast|T|0|A ride before breakfast|The foe gets hungry. Its next move costs 1 more.
toastertoucan>Burnt|S|80|10 s at 170 %|Big hit, a bit burnt.
toastertoucan>Crumb tray|D|0|10 s at 140 %|Empties the crumbs. Everywhere.
palindromepig>Racecar|S|70|12.21 km in a ride|Hit that comes back the same.
palindromepig>Level|G|0|20:00 at exactly the same power|Blocks a third, perfectly balanced.
palindromepig>Gip|T|0|60 s at 110 rpm|Reverses the foe's next move. It does the opposite.
palindromepig>Golden not Sir Loin|D|0|5:00 at 100 rpm|Insists it is not Sir Loin.
mondaymole>Does not want to be here|G|0|A ride on a Monday|Blocks half. Grumbles.
mondaymole>Shows up anyway|S|60|A ride on a Monday|Hit.
mondaymole>Snooze|G|0|A ride after 9 am on a Monday|Naps. Blocks a third.
mondaymole>Out of coffee|D|0|10:00 at 75 %|Looks for coffee. None.
oddsock>Eight different socks|M|0|60 s at 110 rpm|Picks a sock. Each one does something different.
oddsock>Ink squirt|T|0|30 s at 115 rpm|The foe can't see. Goes last.
oddsock>Tentacle tangle|T|0|60 s at 110 rpm|The foe can't swap pets for 2 rounds.
oddsock>Proud of it|D|0|60 s at 100 rpm|Shows off its socks. Lovely.
traffictortoise>Even green ones|G|0|20:00 in town, stopping a lot|Blocks half.
traffictortoise>Red light|T|0|Stop at a red light|The foe stops too. Skips a round.
traffictortoise>Amber|T|0|10:00 in town|The foe can't decide. Its next move scores lower.
traffictortoise>Shell traffic|G|0|30:00 in town|Blocks a third.
seagullofdoom>Will get your chips|T|0|Ride to the seaside|Steals 3 Grit.
seagullofdoom>Dive for chips|S|80|10 s at 170 % by the sea|Big hit.
seagullofdoom>Doom cry|T|0|10 s at 150 %|The foe panics. Next move goes last.
seagullofdoom>Wings of doom|S|60|8 s at 160 %|Hit.
pothaha>Sits for a week|G|0|7 days of riding|Blocks half for the bout.
pothaha>Council told|T|0|60 s at 105 %|Reports the foe. It loses 2 Grit.
pothaha>Hippo charge|S|90|90 s at 115 %, under 65 rpm|Big hit.
pothaha>Mud wallow|G|0|30:00 in mud|Blocks a third.
catchwords>Steep on the steep bit|T|0|On a steep climb, 60 s at 110 rpm|Says it's steep. The foe agrees. Its next move scores lower.
catchwords>Wet in the rain|T|0|In the rain|Says it's wet. Your team gets 1 Grit.
catchwords>Obviously|S|50|60 s at 110 rpm|Hit. Obviously.
catchwords>State the obvious|D|0|30 s at 110 rpm|"The foe is a pet." Yes.
spaghettisnake>Lost on purpose|M|0|60:00 on new roads|Gets lost. Comes back with something random.
spaghettisnake>Found itself|G|0|After getting lost on a ride|Blocks half, at peace.
spaghettisnake>Tangle|T|0|60 s at 110 rpm|The foe's moves get tangled. Next move is random.
spaghettisnake>Junction strike|S|60|3:00 at 100 rpm, changing direction|Hit from a random direction.
meteorite>Fell from the sky|S|110|30 s at 150 %, cadence over 110|Huge hit.
meteorite>Has not stopped|S|60|10:00 at 100 rpm|Hit, still spinning.
meteorite>Crater|T|0|10 s at 160 %|Leaves a crater. The foe's next move falls in.
meteorite>Hamster cheeks|T|0|10 s at 140 %|Stores 2 Grit.
bigfootcleat>Always in your rear camera|G|0|20:00 with a rear light camera|Blocks half. Blurry.
bigfootcleat>Big footprint|S|80|90 s at 110 %, under 60 rpm|Big hit.
bigfootcleat>Hairy|G|0|60:00 in the cold|Blocks a third, warm.
bigfootcleat>Out of focus|T|0|60 s at 105 %|The foe can't focus. Next move scores lower.
mimicbottle>Do not drink|T|0|Drink from your bottle on a ride|The foe drinks from it instead. Loses 3 Grit.
mimicbottle>Bottle bite|S|60|90 s at 105 %|Hit, with teeth.
mimicbottle>Disguise|G|0|60 s at 100 %|Looks like a bottle. The foe doesn't hit it.
mimicbottle>Cage rattle|T|0|60 s at 105 %|The foe looks for the noise. Goes last.
cosmiccyclops>One eye one rhythm|S|90|10:00 at exactly 100 rpm|Big hit.
cosmiccyclops>Hundred|S|100|100 pedal strokes at 100 rpm, 100 %|Huge hit.
cosmiccyclops>Eye beam|S|70|60 s at 115 rpm|Hit that ignores Guard.
cosmiccyclops>Single blink|G|0|60 s at 100 rpm|Closes its eye. The next hit misses.
ducklingdrafter>Follow whoever|G|0|20:00 at 75 % behind someone|Blocks a third, following.
ducklingdrafter>Today that's you|T|0|Lead a group ride|Your team does 5 more for 2 rounds.
ducklingdrafter>Tiny paddle|S|35|10:00 at 80 %|Light hit, adorable.
ducklingdrafter>Peep|T|0|5:00 at 80 %|The foe goes "aww". Its next move scores lower.
legendaryhog>Pure gold|G|0|A month of riding|Blocks half all bout.
legendaryhog>Golden charge|S|130|3 escapes from the Hogfather|Massive hit.
legendaryhog>Sir Loin won't say|M|0|Ride with Sir Loin on the road|Something golden happens.
legendaryhog>Tusk of gold|S|90|90 s at 115 %|Big hit, gleaming.
beardedvulture>Circle the back|G|0|60:00 at 70 % at the back of a group|Blocks a third. Watching.
beardedvulture>Kind in its way|T|0|Wait for a dropped friend|Your pet out of legs comes back with 10 %.
beardedvulture>Broom sweep|S|60|20:00 at 80 %|Hit.
beardedvulture>Bone drop|S|80|60 s at 50 %, then 10 s at 160 %|Big hit, from very high.
tinytiger>Very fierce|S|80|5 s at 180 %|Big hit for something so small.
tinytiger>Very small|G|0|Ride under 20 minutes|The foe can't find it. Dodges half.
tinytiger>Short ride roar|T|0|A ride under 20 minutes|The foe's next move scores lower.
tinytiger>Kitten pounce|S|50|6 s at 160 %|Hit.
quantumquokka>Riding and not riding|G|0|Open the app|Is both hit and not hit. Takes half.
quantumquokka>Collapse|M|0|Open the app during a ride|Its state collapses. Something happens.
quantumquokka>Superposition|T|0|Ride on two devices at once|Uses two moves at once.
quantumquokka>Smile|D|0|5:00 at 100 rpm|The happiest animal. Smiles. That's all.
lostcomet>Rolling since 1903|S|120|A ride over 190.3 km|Huge hit.
lostcomet>Wheel off|T|0|10 s at 150 %|The foe's wheel comes off. Skips a round.
lostcomet>Spoke trail|S|70|20 s at 150 %|Hit with a long tail.
lostcomet>Hub wobble|D|0|10 s at 140 %|Wobbles. Still rolling.
crankcroc>Crank jaws|S|80|60 s at 110 %, under 60 rpm|Big hit, turning.
crankcroc>Turns everything|T|0|90 s at 105 %|Turns the foe's next move round. It does half.
crankcroc>Death roll crank|S|100|3:00 at 105 %, under 60 rpm|Huge hit.
crankcroc>Crocodile tears|T|0|60 s at 100 %|The foe feels sorry for it. Its next move scores lower.
`,
]
