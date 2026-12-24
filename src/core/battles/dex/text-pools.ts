// The move dex's type pools. Each line: name|kind|power|ask|does (S strike, G guard, T trick, M mystery, D dud)
// Carried over word for word from the draft (crankhog.app/draftwork/pet-battles/), where every line was written by hand.
// Ray said put them all in (24 December 2026). Ids are made from names and are save keys: never rename a line's name.

export const TYPE_POOLS: readonly (readonly [string, string])[] = [
  [
    'sprint',
    `
Pounce|S|50|10 s at 140 %|Hit. Lands on all four feet.
Lunge|S|45|6 s at 155 %|Hit that reaches past a Guard by a whisker.
Bolt from the blue|S|70|8 s at 170 % with no warning in the 30 s before|Hit that goes first. The foe never saw it coming.
Firecracker|S|35|4 × 5 s at 150 %, 15 s easy between|Four little pops. Each one stops a Trick.
Slingshot start|S|60|Stop for 5 s, then 10 s at 160 %|Hit. Bigger from a dead stop.
Rocket boots|S|75|12 s at 165 %|Big hit, and your pet floats for a moment.
Pocket rocket|S|55|8 s at 150 % on a ride under 30 minutes|Hit. Small pets do 10 more.
Banshee wail|S|65|10 s at 150 %, cadence over 115|Hit, and the foe covers its ears for a round.
Gutter attack|S|70|15 s at 140 % straight after any Guard|Hit along the edge of the arena. Ignores Guard.
Hook and go|S|50|8 s at 150 % in the first minute of a round|Hit that goes first.
Elbow flick|T|0|5 s at 130 %|Tells the foe it's its turn to pull. It believes you.
The long one|S|85|30 s at 125 %|Big hit. The crowd counts it down.
Sucker punch|S|45|6 s at 160 % while the foe is Guarding|Hit that only lands through a Guard.
Lightning legs|S|80|3 × 10 s at 150 %, 20 s easy between|Three hits that get bigger.
Whiplash|S|60|8 s at 160 %, then 8 s at 60 %|Hit, then your pet snaps back to safety.
Downhill dive|S|55|15 s at 120 %, cadence over 110|Hit. Faster if it's raining.
Burnout|S|90|20 s at 150 %|Huge hit, but your pet loses 5 % Legs. Smoke everywhere.
Kick in the pants|S|40|5 s at 170 %|Small hit that makes the foe's next move go last.
Hammer down|S|70|12 s at 150 %, seated|Hit. Seated, so nobody notices it coming.
Moto pace|S|65|30 s at 115 %, then 10 s at 150 %|Hit that ignores weather.
Stampede|S|95|4 × 15 s at 140 %, 30 s easy between|Huge hit. The arena shakes.
Hot foot|S|35|6 s at 150 %|Light hit. Your pet hops about after.
Chaingang|S|55|5 × 10 s at 130 %, 20 s easy between|Hit, plus 5 for each pet on your team.
Nose ahead|S|30|3 s at 180 %|Tiny hit that wins any tie.
Showboat|S|50|10 s at 150 %, then sit up for 5 s|Hit. Your pet celebrates too early. Lose 1 Grit.
Glory leg|S|60|12 s at 145 %, the last effort of your ride|Hit. Only on the last effort of a ride, so you'd better mean it.
Red mist|S|85|20 s at 145 % with heart rate over 90 % of max|Big hit. The arena goes red for a moment.
Spitfire|S|70|2 × 10 s at 160 %, 10 s easy between|Two hits, the second hotter.
Wildfire|S|80|30 s at 130 %|Hit that spreads: the foe's next pet takes a quarter too.
Thunderclap|S|75|10 s at 160 %|Hit, and the crowd ducks.
Flash flood|S|60|15 s at 140 % in the rain|Hit. Double in the rain.
Afterburner|S|65|8 s at 150 %, then 20 s at 110 %|Hit that keeps burning for one more round.
Nitro|S|90|6 s at 190 %|Huge hit. Your pet coughs.
Late lunge|S|55|8 s at 150 % in the last 10 s of a round|Hit that goes last but can't be blocked.
Turbo button|S|60|5 × 6 s at 150 %, 10 s easy between|Hit. The button is just painted on.
Paper plane|S|25|5 s at 140 %|Tiny hit that always lands clean.
Supersonic|S|110|15 s at 160 %|Huge hit. The sound arrives a round later.
Afterimage|S|50|10 s at 150 %, cadence over 110|Hit. The foe hits your afterimage next round.
Jab jab|S|40|2 × 4 s at 170 %, 5 s easy between|Two little hits.
Counterpunch|S|55|8 s at 150 % right after the foe hits you|Hit. Bigger the harder you were hit.
Haymaker|S|100|12 s at 170 %|Huge hit, but goes last.
Uppercut|S|70|6 s at 180 % from under 70 rpm|Hit that knocks the foe's Guard off.
Kangaroo kick|S|65|10 s at 150 %, standing|Hit, and your pet bounces back a step.
Cannonball|S|85|5 s at 200 %|Big hit. Splash damage on the arena floor.
Slapstick|S|30|8 s at 140 %|Light hit. The crowd laughs. The foe loses 1 Grit from embarrassment.
Quickdraw|S|45|5 s at 160 % in the first 10 s of a round|Hit that always goes first.
High noon|S|80|10 s at 160 % at exactly midday|Big hit. Tumbleweed rolls past.
Ricochet|S|50|8 s at 150 %, twice with 30 s between|Hit that bounces off a Guard into the foe anyway.
Pinball|S|40|5 × 5 s at 150 %, 10 s easy between|Hit that bounces about. Lands 1 to 5 times.
Stage dive|S|75|10 s at 150 %, standing the whole time|Hit. The crowd catches your pet.
Mosh|S|55|20 s at 135 %, cadence rough|Hit. Everyone in the front row gets involved.
Breakneck|S|95|15 s at 165 %|Huge hit. Your pet needs a sit down after.
Fast and loose|S|60|10 s at 150 %, any cadence|Hit. Scores one step lower but never misses.
Jet wash|S|50|10 s at 140 % straight after a pet of yours used a Sprint move|Hit. Stronger behind another Sprint.
Sonic boom|S|85|12 s at 160 %|Big hit, and every Spin move on both teams wobbles.
Last-second lunge|S|45|5 s at 170 %|Hit. If it would be a tie, you win it.
Gate crash|S|70|10 s at 155 %|Hit that ends the foe's Guard early.
Overtake|S|55|15 s at 135 %|Hit, and your next move goes before the foe's.
Sideswipe|S|45|8 s at 145 %|Hit that also knocks the foe's next pet a little.
Hip check|S|35|6 s at 140 %|Light hit, and the foe's next Sprint move scores lower.
Head butt|S|60|8 s at 155 %, standing|Hit. Your pet sees stars.
Bullrush|S|80|20 s at 140 %|Big hit. Ignores the first Guard.
Charge|S|70|15 s at 145 %|Hit that goes first.
Rampage|S|105|3 × 15 s at 150 %, 15 s easy between|Huge hit. The arena needs a mop.
Sky hook|S|55|10 s at 150 %, seated, cadence over 100|Hit from above.
Drag race|S|60|12 s at 150 % from a dead stop|Hit. Has a little flag at the end.
Quarter mile|S|75|25 s at 135 %|Big hit, timed by the crowd.
Wheelspin|S|40|5 s at 160 %, cadence over 120|Hit, and smoke where your pet stood.
Burn rubber|S|65|10 s at 160 %|Hit that leaves black marks on the floor for the rest of the bout.
Redline|S|85|15 s at 155 %, cadence over 110|Big hit. Every light in the arena goes red.
Snap back|S|40|8 s at 150 % after a Guard|Hit, and 1 Grit back.
Dash and grab|S|35|6 s at 150 %|Light hit that steals 1 Grit.
Smash and grab|S|60|10 s at 155 %|Hit that steals 2 Grit.
Hit and run|S|50|8 s at 150 %, then stop for 10 s|Hit, and the foe can't hit back this round.
Shortcut|S|45|10 s at 140 %|Hit. Lands a round early.
Through the gap|S|55|8 s at 150 %|Hit that slips past a Guard.
Bunch kick|S|50|10 s at 145 % on a ride with friends out|Hit, plus 10 for each friend riding.
Wind up|S|65|20 s rising from 100 % to 160 %|Hit. The longer the wind up, the bigger the hit.
Tidal kick|S|70|12 s at 150 %|Hit that washes away the foe's weather.
Kick drum|S|45|8 × 3 s at 150 %, 5 s easy between|Light hits in time with the crowd.
Encore|S|55|10 s at 150 %, twice|Hit, then again if the crowd is loud enough.
Bang|S|50|5 s at 180 %|One loud hit.
Crash and burn|S|110|20 s at 160 %|Huge hit. Your pet is out of legs after. Every time.
All in|S|120|30 s flat out|Huge hit. Your pet can't use a move next round.
Pressure cooker|S|75|3 × 10 s at 150 %, 10 s easy between|Hit that gets bigger the longer the bout has run.
Zero to hero|S|60|10 s from 0 to 160 %|Hit. Bigger if your pet is losing.
Heat check|S|45|8 s at 150 %|Hit. If it scores Perfect, you get another go.
Twitch|S|30|3 s at 200 %|Tiny hit, goes first, always.
Flick of the wrist|S|35|5 s at 150 %|Light hit that changes the foe's next move to a random one of its own.
Afterparty|S|40|10 s at 140 % after a bout you won|Hit that only works the bout after a win.
Fast food|S|35|8 s at 140 %, within 30 min of eating|Light hit, and 1 Grit back.
Matchstick|S|45|10 s at 150 %|Hit. You have 3 matches a bout.
Burn a match|S|65|12 s at 160 %|Hit. Costs a match. You had 3.
Last match|S|100|15 s at 160 %|Huge hit, only usable once your other matches are burned.
Sprint finish|S|90|20 s at 150 %, last effort of the ride|Big hit, last round only.
Saddle bounce|S|30|6 s at 140 %, cadence over 130|Light hit. Your pet bounces on the saddle.
Hornet|S|50|10 s at 150 %|Hit that stings for 5 more next round.
Wasp nest|S|70|4 × 8 s at 150 %, 15 s easy between|Hit that stings for 5 more each round for 3 rounds.
Scorpion|S|65|10 s at 160 %|Hit with a tail: 10 more if the foe Guards.
Mamba|S|75|8 s at 170 %|Hit that goes first, from nowhere.
Cobra|S|60|15 s at 140 %, then 5 s at 180 %|Hit. Sways for 15 s first to hypnotise.
Peregrine|S|90|10 s at 175 %|Huge hit from above. Fastest thing in the arena.
Kestrel|S|40|30 s at 100 %, then 5 s at 170 %|Hovers, then a hit.
Swift|S|35|5 s at 160 %|Light hit that goes first.
Swallow dive|S|50|8 s at 150 %, cadence over 110|Hit that skims under a Guard.
Cheetah stretch|S|80|20 s at 145 %|Big hit, then your pet lies down for a round.
Greyhound|S|65|25 s at 130 %|Hit. Chases the foe round the arena first.
Whippet|S|45|8 s at 150 %|Hit. Skinny, quick, gone.
Jackrabbit|S|50|5 × 4 s at 160 %, 10 s easy between|Hit that zigzags.
Mongoose|S|60|6 s at 170 %|Hit that does double to a Spin type. It hates snakes.
Badger rush|S|70|12 s at 150 %|Hit. The badger does not care.
Honey badger|S|85|20 s at 145 %|Big hit. Ignores every Trick on your pet.
Wolverine|S|75|15 s at 150 %|Hit that grows if your pet is under half Legs.
Tasmanian|S|60|30 s at 120 %, cadence over 110|Hit. A whirlwind of fur.
Bull in a china shop|S|80|15 s at 150 %|Big hit, and both pets lose 1 Grit.
Hare start|S|45|8 s at 150 %|Hit that goes first. Gets cocky.
Tortoise trap|T|0|8 s at 140 %|If the foe goes first next round, its move scores one step lower.
Sprint ambush|S|65|Coast for 20 s, then 10 s at 160 %|Hit from behind. Goes first.
Lie in wait|T|0|60 s at 70 %|Your next Sprint move does double.
Jump the wheel|S|55|10 s at 150 %|Hit, and you take the foe's Grit lead.
Come round|S|60|15 s at 140 %|Hit that ignores the foe's first move of the round.
Go long|S|85|40 s at 125 %|Big hit, lands next round.
Late, later, latest|S|70|5 s at 180 % at the end of a 30 s effort at 110 %|Hit that always goes last and always lands.
Bottle rocket|S|40|5 s at 160 %|Hit. Fizzes on the way.
Shoulder charge|S|50|10 s at 145 %, standing|Hit, and the foe's next Guard is weaker.
Push and shove|S|35|8 s at 140 %|Light hit that swaps who goes first.
Burst pipe|S|55|8 s at 150 %|Hit. Floods the arena: Diesel moves slow for a round.
Fizz pop|S|30|5 s at 150 %|Light hit. Smells of lemonade.
Shaken soda|S|80|20 s at 120 %, then 10 s at 170 %|Shakes, then a big hit.
Popcorn|S|45|6 × 3 s at 160 %, 10 s easy between|Hit that pops a random number of times.
Spark plug|S|40|8 s at 150 %|Hit, and your next Diesel move starts sooner.
Jump leads|T|0|10 s at 150 %|Your pet out of legs gets 5 % back. Only works on a pet you could see.
Short circuit|S|50|10 s at 150 %|Hit. The arena lights flicker.
Ignition|S|45|5 s at 170 %|Hit that starts every Sprint move of yours this bout 1 Grit cheaper.
Launch code|S|85|3 × 8 s at 165 %, 20 s easy between|Big hit, if you remember the code.
Countdown|S|70|10 s at 150 % on a 3, 2, 1 from the coach|Hit. The coach counts.
Starting gun|S|55|10 s at 155 % from a dead stop|Hit, first move of the bout only.
False start|T|0|5 s at 150 %, then stop|The foe's next move fires early and scores lower.
Photo bomb|T|0|8 s at 150 %|The foe's next move is ruined by your pet in the background.
Dazzle|T|0|10 s at 140 %|The foe can't see its Legs bar for a round.
Smoke screen|G|0|15 s at 130 %|The foe's next Strike scores one step lower.
Duck and weave|G|0|6 × 4 s at 150 %, 10 s easy between|Dodges half the next hit.
Sidestep|G|0|5 s at 160 %|Dodges the next Strike if it's a Sprint move.
Feint|T|0|8 s at 150 %, then 8 s at 60 %|The foe Guards for nothing.
Fake attack|T|0|5 s at 160 %, then sit up|The foe wastes its Guard.
Bluff|T|0|10 s at 130 %|The foe thinks your next move is big. It Guards.
Poker face|T|0|20 s at exactly 100 %|The foe can't tell what you'll do. Its next move is picked at random.
Pickpocket|T|0|6 s at 150 %|Steals 1 Grit and something from the foe's pocket. It's a key.
Sneak attack|S|55|Coast 30 s, then 8 s at 160 %|Hit that ignores Guard.
Shadow sprint|S|45|10 s at 140 % in the dark|Hit that goes first after dark.
Nightclub|S|50|10 s at 150 % after 10 pm|Hit. Lights strobe.
Stun|T|0|8 s at 170 %|The foe's next move goes last.
Rattle the cage|T|0|10 s at 150 %|The foe's Grit drops by 2.
Distract|T|0|5 s at 150 %|The foe looks at something shiny. Its next move scores lower.
Stopwatch|T|0|8 s at 150 %|Freezes the round's clock for your pet. It moves first next round.
Jinx|T|0|6 s at 150 %|The foe's next Perfect becomes a Clean.
Hex|T|0|10 s at 150 %|The foe's next two moves cost 1 Grit more.
Tripwire|T|0|8 s at 150 %|The foe's next Sprint move trips. Half damage.
Banana peel|T|0|5 s at 150 %|The foe slips. Its next move goes last.
Puncture|T|0|6 s at 160 %|The foe's speed is down for 2 rounds.
Pressure point|T|0|10 s at 150 %|The foe's Guard does nothing next round.
Heckle|T|0|15 s at 130 %|The crowd heckles the foe. It scores one step lower.
Cocky grin|T|0|5 s at 160 %|Your next Strike does 10 more. If it misses, you lose 2 Grit.
War cry|T|0|10 s at 150 %|Every pet on your team does 5 more for 2 rounds.
Psych out|T|0|20 s at 130 %|The foe's next move is swapped for its weakest.
Head start|T|0|10 s at 140 %|Your next move goes first.
Sprint Grit|T|0|8 s at 150 %|2 Grit back.
Pep talk|T|0|10 s at 140 %|Your next pet in starts with 2 extra Grit.
Tunnel vision|T|0|15 s at 140 %|Your pet ignores every Trick for 2 rounds.
Adrenaline|T|0|6 s at 180 %|Your next Strike costs nothing.
Second gear|T|0|5 × 5 s at 150 %, 10 s easy between|Your next Sprint move counts as a Climb move too.
Fast twitch|T|0|8 × 3 s at 170 %, 10 s easy between|Your Sprint moves go first for 2 rounds.
Pre-load|T|0|20 s at 120 %|Your next hit does 15 more.
Snatch|T|0|6 s at 160 %|Steals the foe's next weather.
Quick hands|T|0|5 s at 150 %|Swaps your pet in and out without losing a round.
Tag out|T|0|10 s at 140 %|Swap pets. The new one goes first.
Relay baton|T|0|15 s at 140 %|Your next pet in keeps this one's Grit.
Wheel change|T|0|Stop for 10 s, then 10 s at 150 %|Swap your pet, and the new one gets a clean start.
Cut the corner|T|0|8 s at 150 %|Skips a round of the foe's Trick.
Quick swap|T|0|5 s at 150 %|Swap two of your moves this bout.
Brake check|G|0|Coast for 5 s|The foe runs into the back of your pet. It takes a little damage instead.
Bump and grind|G|0|10 s at 140 %|Blocks a third and the foe loses 1 Grit.
Fend off|G|0|8 s at 150 %|Blocks half a Sprint move.
Stiff arm|G|0|10 s at 140 %|Blocks a third, and 1 Grit back.
Brace|G|0|6 s at 150 %|Blocks a quarter for 2 rounds.
Hop over|G|0|3 × 5 s at 160 %, 10 s easy between|Jumps the next Strike. It misses on a Clean or worse.
Blink|G|0|3 s at 200 %|The next hit misses. Once a bout.
Duck|G|0|5 s at 140 %, seated|Ducks the next hit. Works on half of them.
Shield bash|G|0|10 s at 150 %|Blocks a third and hits back for 15.
Bounce back|G|0|8 s at 150 %|Sends back a quarter of the next hit.
Rubber band|G|0|15 s at 130 %, then 5 s at 170 %|Absorbs the next hit and fires half back next round.
Spring trap|G|0|10 s at 150 %|The foe's next Strike hits a spring. Half comes back.
Slip the punch|G|0|5 s at 160 %|Dodges the next Strike if your effort scores Perfect.
Roll with it|G|0|20 s at 120 %|Takes the next hit, but your pet gets 2 Grit from it.
Flinch|G|0|4 s at 160 %|Blocks a fifth. Instinct.
Buckle up|G|0|10 s at 140 %|Your pet can't be knocked out by the next hit.
Crash pad|G|0|8 s at 150 %|Your pet out of legs comes off softly. The next one goes first.
Airbag|G|0|5 s at 170 %|Blocks the whole of the next hit over 80.
Bumper car|G|0|10 s at 140 %|Blocks a third, and both pets spin round.
Mosquito net|G|0|6 s at 150 %|Blocks every hit under 30.
Lightning rod|G|0|8 s at 160 %|Draws the foe's next Sprint move to a rod. It does nothing.
Smash the clock|M|0|10 s at 150 %|Something happens to time. You'll know.
Rabbit hole|M|0|15 s at 140 %|Your pet goes down a rabbit hole and comes up with something.
Jack in the box|M|0|8 s at 150 %|Pops up. Does whatever is in the box today.
Party popper|M|0|5 s at 160 %|Streamers everywhere. One of them is magic.
Blind date|M|0|10 s at 150 %|Brings a pet you've never met into the arena for one move.
Coin in the fountain|M|0|10 s at 150 %|Makes a wish. The arena decides if it comes true.
Spin the bottle|M|0|8 s at 150 %|The bottle picks a pet. That pet does something.
Hot potato|M|0|5 s at 160 %|Hands the foe a hot potato. One of you is holding it when it goes off.
Lucky sevens|M|0|7 s at 170 %|Rolls three dice. Three sevens is a 777 hit. It has happened once.
Speed dating|M|0|3 × 5 s at 150 %|Swaps a move with the foe for one round. You don't pick which.
Scratchcard|M|0|10 s at 140 %|Scratches off three boxes. Matching three wins something.
Fortune teller|M|0|8 s at 150 %|Tells you what the foe will do next. Is right half the time.
Pinata swing|M|0|5 × 4 s at 160 %|Hits a pinata. Whatever falls out lands on the foe.
Bag of tricks|M|0|15 s at 140 %|Uses a random Trick from the whole dex.
Spin cycle|M|0|20 s at 130 %, cadence over 120|Everything goes round. When it stops, two random things have swapped.
Shrug it off|D|0|8 s at 150 %|Your pet shrugs. Nothing happens.
Pull a face|D|0|5 s at 150 %|Your pet pulls a face at the foe. The foe pulls one back.
Victory salute|D|0|8 s at 150 %, hands off the bars (please don't)|Your pet celebrates. Nothing has been won.
Check Strava mid-sprint|D|0|10 s at 140 %|Your pet looks down. Still loading.
Shout "on your left"|D|0|5 s at 150 %|Nobody is on your right.
Rev the engine|D|0|5 s at 150 %, cadence over 130|Vroom. It's a bicycle.
Stretch the hammies|D|0|10 s at 120 %|Your pet's hamstrings feel great.
Kiss the bicep|D|0|5 s at 170 %|Your pet kisses its bicep. The crowd is unsure.
Air guitar|D|0|10 s at 140 %|A face-melting solo. Nobody can hear it.
Sprint at nothing|D|0|10 s at 150 %|Your pet sprints for a sign that isn't there.
Look behind|D|0|5 s at 140 %|Nobody is there. Never has been.
Flex the calves|D|0|8 s at 150 %|The calves are shaved. The crowd notices.
Slap the top tube|D|0|5 s at 150 %|A satisfying slap. That's all.
Strike a pose|D|0|8 s at 150 %|Your pet strikes a pose. The judges give it a 9.
Drop the bottle|D|0|6 s at 160 %|Your pet drops its bottle. Rolls under the foe.
Count to ten|D|0|10 s at 140 %|One, two, three... your pet loses count.
Practice sprint|D|0|8 s at 150 %|Just a practice. Doesn't count.
Polish the medal|D|0|5 s at 150 %|Your pet polishes a medal from a race it didn't win.
`,
  ],
  [
    'climb',
    `
Haul up|S|55|60 s at 100–105 %, under 70 rpm|Steady hit.
Ten percent|S|60|90 s at 100 %, under 65 rpm|Hit. Stronger the steeper your road really was.
Hairpin hook|S|50|30 s at 115 %, under 70 rpm|Hit that curls round a Guard.
Ridge line|S|70|3:00 at 100 %|Hit, and your pet can see the whole arena from up here.
Summit fever|S|85|4:00 at 100–105 %|Big hit. Your pet plants a little flag.
Grind it out|S|65|2:00 at 102 %, under 65 rpm|Hit that ignores Rattle.
Seated siege|S|75|3:00 at 100 %, seated the whole time|Hit that grows every round the foe Guards.
Rock face|S|45|60 s at 110 %, under 60 rpm|Hit. Your pet doesn't even blink.
Landslide|S|95|5:00 at 100–105 %|Huge hit that buries the foe's next Trick.
Avalanche|S|110|8:00 at 98–103 %|Huge hit. Starts small, gets very big.
Rockfall|S|60|3 × 30 s at 115 %, 30 s easy between|Three hits. One of them is a big rock.
Boulder roll|S|70|2:00 at 105 %, under 60 rpm|Hit that rolls on into the foe's next pet.
Pickaxe|S|50|45 s at 110 %, under 65 rpm|Hit that chips the foe's Guard down a step.
Crampon|S|40|30 s at 110 %, under 60 rpm|Hit. Your pet doesn't slip next round.
Ice axe|S|65|90 s at 105 % in the cold|Hit. Double below freezing.
Belay|G|0|2:00 at 95 %|Your pet can't drop below 10 % Legs this round.
Abseil|G|0|60 s at 60 %, cadence over 90|Your pet slides out of the next hit. Half of it, anyway.
Base camp|G|0|5:00 at 80 %|Your team rests. Guard up for 3 rounds.
Sherpa|T|0|4:00 at 90 %|Your next pet in carries 3 more Grit.
Oxygen|T|0|3:00 at 95 % above 1,500 m|2 Grit back. Thin air everywhere else.
Thin air|T|0|5:00 at 95 %|The foe's moves cost 1 Grit more for 3 rounds.
Rope team|G|0|3:00 at 90 %|Damage to your pet is shared across your team.
Granite|G|0|90 s at 100 %, under 65 rpm|Blocks half. Your pet becomes a rock for a round.
Cliffhanger|G|0|30 s at 120 %|If the next hit would knock your pet out, it hangs on at 1 %.
Overhang|G|0|60 s at 110 %|Your pet hides under a rock. Blocks a third.
Rock solid|G|0|3:00 at 95 %, power within 5 %|Blocks a third for 3 rounds.
Stone wall|G|0|2:00 at 100 %, under 60 rpm|Blocks the next Sprint move entirely.
Mountain shadow|G|0|4:00 at 90 %|The foe's Spin moves can't see your pet. They miss half the time.
Snow drift|G|0|2:00 at 95 % in the cold|Blocks half. The foe's next move sinks a little.
Scree slope|T|0|60 s at 105 %, cadence rough|The foe's next move slides. It goes last.
Switchback trap|T|0|4 × (20 s at 115 %, 20 s at 85 %)|The foe goes the wrong way. Skips a round.
Fog bank|T|0|3:00 at 90 %|The foe can't pick a Strike next round.
Altitude sickness|T|0|5:00 at 98 %|The foe loses 1 Grit each round for 3 rounds.
Rockslide warning|T|0|60 s at 105 %|The foe Guards out of fear. You go first.
Summit pass|T|0|2:00 at 100 %|Your next move skips the foe's Guard.
Gradient shock|T|0|30 s at 125 %, under 60 rpm|The foe's next Spin move fails.
Chain gang up|T|0|3:00 at 95 %, with a friend riding|Every pet on your team does 5 more next round.
Slow burn|S|80|10:00 at 90–95 %|Big hit that took a while.
Death march|S|100|20:00 at 90 %|Huge hit. The crowd is very quiet.
Hill of shame|S|45|60 s at 105 %|Hit. Bigger if you've walked up this hill before.
Wall street|S|90|2:00 at 115 %, under 60 rpm|Big hit. Costs the foe 2 Grit too.
Mur|S|85|90 s at 115 %, under 55 rpm|Big hit. Named after a wall, because it is one.
Côte|S|60|2:00 at 105 %|Hit. Feels French.
Berg|S|65|90 s at 110 %, cobbled|Hit. Feels Belgian.
Puerto|S|75|5:00 at 100 %|Hit. Feels Spanish and long.
Passo|S|80|6:00 at 100 %|Big hit. Feels Italian and has hairpins.
Pass of pain|S|95|12:00 at 95–100 %|Huge hit. You remember every metre.
Lactic acid|S|55|60 s at 115 %|Hit. Burns the foe for 5 more next round.
Steep pitch|S|50|45 s at 115 %, under 60 rpm|Hit that goes first on a steep road.
Gear grinder|S|70|2:00 at 105 %, under 55 rpm|Hit. Something in the drivetrain complains.
Torque wrench|S|60|90 s at 105 %, under 60 rpm|Hit that undoes the foe's Guard.
Shoulder to the wheel|S|55|2:00 at 100 %|Hit, and 1 Grit back.
Headbanger|S|45|30 s at 120 %, standing|Hit. Your pet's head goes side to side.
Out of saddle climb|S|60|60 s at 110 %, standing|Hit that goes first.
Paperboy|S|50|3:00 at 95 %, zigzagging|Hit. Takes the long way up.
Tacking|S|55|4 × 30 s at 110 %, 30 s at 90 %|Hit that zigzags past a Guard.
Gruppetto grind|S|50|8:00 at 88 %|Hit. Your whole team inside the time cut.
Tempo climb|S|65|6:00 at 95 %|Hit that can't miss.
Ramp it|S|70|3:00 rising from 90 % to 115 %|Hit. Gets bigger as it goes.
Step function|S|75|3 × 60 s at 95, 105 and 115 %|Hit in three steps.
Mountain pass|S|80|8:00 at 95 %|Big hit, and your pet sees a marmot.
Summit finish|S|120|10:00 at 100 %, the last climb of your ride|Huge hit, last round only.
Queen stage|S|140|60:00 with 1,500 m of climbing|Massive hit. Once a week, if you're lucky.
Rouleur's climb|S|60|5:00 at 92 %|Hit. Steady, sensible, effective.
Grimpeur|S|75|3:00 at 110 %, light|Hit. Small pets do 15 more.
Polka dots|S|70|4:00 at 105 %|Hit, and a polka dot appears on your pet.
Hors de combat|S|105|8:00 at 103 %|Huge hit. The foe needs a lie down.
Climbing wall|S|45|5 × 20 s at 120 %, 20 s easy between|Hit, handhold by handhold.
Ladder|S|55|5 steps of 60 s from 90 % to 110 %|Hit, rung by rung.
Bouldering|S|50|6 × 15 s at 130 %, under 70 rpm, 45 s easy between|Hit. Lots of chalk.
Mantle|S|40|20 s at 130 %|Hit, and your pet climbs on top of something.
Sheer face|S|85|3:00 at 110 %|Big hit, no handholds.
Free solo|S|100|5:00 at 105 %, no stops, no music|Huge hit. Nothing to hold on to.
Rack and pinion|S|65|4:00 at 100 %, under 60 rpm|Hit. Clicks as it goes up.
Funicular|S|55|5:00 at 95 %, cadence exactly 70|Hit that can't be stopped once it starts.
Cog railway|S|60|3:00 at 100 %, power within 3 %|Hit. Clank clank clank.
Chairlift|T|0|Coast for 60 s|Your pet takes the lift. Skips a round. Nobody saw.
Gondola|T|0|90 s at 60 %|Your next pet in arrives at the top, rested.
Ski jump|S|70|60 s at 105 %, then 10 s at 170 %|Hit from a height.
Rope tow|T|0|2:00 at 75 %|Your next move gets pulled along, 1 Grit cheaper.
Cairn|G|0|60 s at 100 %, stopping at the top for 10 s|Your pet builds a cairn. Blocks a quarter for the rest of the bout.
Trig point|T|0|2:00 at 100 % to the highest point of your ride|Your pet knows exactly where it is. Next move scores one step higher.
Contour line|G|0|5:00 at 90 %, steady grade|Blocks a quarter. Very level-headed.
Watershed|T|0|3:00 at 100 % over a summit|Swaps the arena's weather to the other side.
Glacier|S|90|20:00 at 85 %|Huge hit that took a century.
Moraine|G|0|10:00 at 85 %|Your pet hides behind rubble. Blocks half.
Crevasse|T|0|60 s at 110 %|The foe's next Strike falls in a crevasse.
Yodel|T|0|3:00 at 95 %|Echoes round the arena. The foe can't hear its coach for a round.
Alpenhorn|T|0|4:00 at 90 %|Your team gets 1 Grit each. Very loud.
Lederhosen|D|0|60 s at 100 %|Your pet wears lederhosen. No effect, great look.
Edelweiss|G|0|2:00 at 100 % above 1,000 m|Blocks a quarter, and your pet smells nice.
Goat path|S|55|90 s at 110 %, under 65 rpm|Hit that goes along a narrow ledge.
Bighorn|S|80|60 s at 120 %, standing|Big hit, horns first.
Chamois leap|S|60|30 s at 125 %|Hit that jumps the first Guard.
Yak track|S|50|10:00 at 85 %|Hit. Very hairy.
Llama spit|T|0|30 s at 115 %|The foe's next move scores one step lower, and it's wet.
Condor glide|G|0|90 s at 60 %|Your pet circles above the next hit. Dodges half.
Eagle eye|T|0|2:00 at 100 %|You see the foe's next move before it happens.
Hawk stoop|S|75|60 s at 100 %, then 10 s at 160 %|Hit from above.
Raven's call|T|0|60 s at 105 %|The foe's luck is down for 2 rounds.
Owl on the col|T|0|After 9 pm, 3:00 at 95 %|Your pet sees in the dark. Next move scores higher.
Marmot whistle|T|0|60 s at 105 %|Warns your team. Your next pet in Guards first.
Pine needle|S|35|30 s at 115 %|Light hit that sticks.
Pine cone|S|45|45 s at 110 %|Hit. Drops on the foe's head.
Tree line|G|0|5:00 at 95 %|Your pet hides in the trees. Blocks a third.
Above the tree line|S|85|8:00 at 100 %|Big hit, nothing to hide behind.
Bald summit|S|70|5:00 at 100 %|Hit. No shade anywhere.
Mountain hut|G|0|Stop for 2:00 at the top of a climb|Your pet has a hot chocolate. Guard up for 2 rounds.
Hot chocolate|T|0|Ride a climb in the cold, then stop for 60 s|2 Grit back. Marshmallows.
Rescue dog|T|0|5:00 at 90 %|Your next pet out of legs gets 10 % back.
Rescue helicopter|T|0|20:00 on a climbing ride|A pet out of legs comes back at 20 %. Once a season.
Cable car rescue|T|0|3:00 at 85 %|Swap your pet. The new one arrives fresh.
Fixed rope|G|0|4:00 at 95 %, steady|Your pet can't be knocked out this round.
Carabiner|G|0|60 s at 100 %|Clips your pet to the wall. Blocks a quarter, can't be moved.
Pitons|S|50|4 × 20 s at 120 %|Hit, hammered in.
Chalk bag|T|0|30 s at 110 %|Your next Climb move scores one step higher.
Grip strength|G|0|90 s at 105 %, under 60 rpm|Your pet won't let go. Blocks a third.
Iron will|G|0|10:00 at 95 %|Your pet can't be scared by Tricks for the rest of the bout.
Iron legs|S|85|15:00 at 95 %|Big hit, and your pet's Legs bar turns iron grey.
Mountain legs|T|0|A ride with 1,000 m of climbing|Your next three Climb moves cost 1 Grit less.
Altitude camp|T|0|A week of climbing rides|Your team does 5 more on Climb moves for a week.
Thermal|G|0|Coast 60 s downhill|Your pet glides on warm air. Blocks a quarter.
Dragonback|S|90|6:00 at 100 % on a road with five ups and downs|Big hit, five bumps.
Sawtooth|S|60|5 × (30 s at 115 %, 30 s at 80 %)|Hit with teeth.
Rolling hills|S|50|10:00 with grade changing|Hit that rolls up and down.
Kicker|S|40|20 s at 130 %|Small hit, steep.
Wall of fire|S|85|90 s at 120 %, under 60 rpm|Big hit. Burns 5 a round after.
Heartbreak hill|S|75|3:00 at 105 %, after a long ride|Hit. Your pet is sad but it lands.
Last switchback|S|60|60 s at 115 % at the end of a climb|Hit, last round only.
Tough as boots|G|0|20:00 at 90 %|Blocks a third for the rest of the bout.
Hard yards|S|65|5:00 at 98 %|Hit. Every metre counted.
Bonk wall|T|0|60 s at 100 % after 3 hours|The foe hits the wall too. Its next move is weaker.
Second summit|S|80|Two climbs of 3:00 at 100 % in one ride|Big hit, the second time round.
Double header|S|90|Two climbs of 5:00 in one ride|Two hits.
Triple crown|S|120|Three climbs of 5:00 in one ride|Three hits, crowned.
Descender's reward|G|0|5:00 at 50 % downhill|Rests. Your pet can't be hit next round.
Ratchet|S|50|5 × 30 s at 105 %, 15 s easy between|Hit that clicks one step tighter each round.
Crowbar|S|60|60 s at 110 %, under 60 rpm|Hit that prises the foe's Guard off.
Jackhammer|S|70|5 × 10 s at 130 %, under 70 rpm|Hit that rattles the floor.
Bulldozer|S|90|5:00 at 105 %, under 60 rpm|Big hit that pushes through every Guard.
Steamroller|S|85|10:00 at 95 %|Big hit, flattens the foe's weather.
Forklift|T|0|60 s at 100 %|Lifts your pet out of the next Trick.
Crane lift|G|0|2:00 at 95 %|Lifts your pet above the next Sprint move.
Pile driver|S|75|60 s at 115 %, under 60 rpm|Hit that goes in deep.
Anvil|S|80|90 s at 110 %|Big hit, dropped from a height.
Lead boots|T|0|3:00 at 95 %|The foe's next Sprint move is slow.
Sandbag|T|0|5:00 at 85 %|Your pet pretends to be tired. Its next move scores one step higher.
Climbing gears|T|0|60 s at 100 %, under 55 rpm|Your next move costs 2 Grit less but goes last.
Granny ring|G|0|3:00 at 90 %, under 60 rpm|Blocks a quarter, and nobody judges.
Big ring hero|S|80|3:00 at 100 %, under 55 rpm|Big hit. Your knees have opinions.
Steep and deep|S|70|2:00 at 110 %|Hit that buries itself.
Mud season|T|0|10:00 on gravel or mud|The foe's Spin moves stick for 2 rounds.
Quarry|S|65|4:00 at 100 %|Hit with a rock from the quarry.
Rock garden|G|0|5:00 on rough ground|The foe's next move trips on the rocks.
Mountain goat bleat|D|0|30 s at 110 %|Your pet bleats. A goat answers from far away.
Summit selfie stick|D|0|60 s at 105 %|Your pet takes a selfie at the top. The lighting is perfect.
Admire the hairpins|D|0|2:00 at 100 %|Your pet counts the hairpins below. 21.
Pretend to drink|D|0|60 s at 105 %|Your pet pretends to drink so it can breathe for a second.
Look at the Garmin|D|0|90 s at 100 %|Still 12 %. Still 12 %. Still 12 %.
Stop for a photo|D|0|Stop for 30 s on a climb|It's for the view. Not for the legs.
Talk about weight weenie stuff|D|0|5:00 at 90 %|Your pet tells the foe how much its bottle cage weighs. 11 g.
Read the road paint|D|0|3:00 at 100 %|Someone painted a name on the road. Not yours.
Fake mechanical|D|0|Stop for 20 s|Your pet looks at its chain. It is fine.
Zigzag for no reason|D|0|2:00 at 100 %|Your pet zigzags. The road was not that steep.
Wave at a hiker|D|0|60 s at 100 %|The hiker waves back. That's nice.
Read the plaque|D|0|Stop at a summit for 20 s|Your pet reads about the person who built the road. Good for them.
Mountain mystery|M|0|5:00 at 100 %|Something comes down the mountain. It's on someone's side.
Yeti sighting|M|0|3:00 at 100 % in the snow|A yeti appears. It does one random thing and leaves.
Echo|M|0|2:00 at 100 %|Repeats the last move anyone used. Anyone at all.
Fog of the col|M|0|5:00 at 95 %|Nobody can see. When it clears, something is different.
Landslide lottery|M|0|90 s at 110 %|Rocks fall. They hit a random pet.
Avalanche roulette|M|0|3:00 at 105 %|Either a 140 hit on the foe or a snowman on your pet.
Cave entrance|M|0|60 s at 100 % into a tunnel|Your pet goes into a cave and comes out with something.
Lost shepherd|M|0|10:00 at 85 %|A shepherd asks the way. Helping him does something.
Old map|M|0|20:00 on a road you've never ridden|Your pet finds an old map. It leads somewhere.
Mountain spirit|M|0|One ride with 2,000 m of climbing|The mountain decides. It's in a good mood usually.
`,
  ],
  [
    'diesel',
    `
Cruise control|S|50|5:00 at 85–90 %, power within 5 %|Hit that can't miss.
Freight|S|80|10:00 at 90 %|Big hit, delivered next round.
Steam engine|S|70|8:00 at 88 %|Hit that keeps going for 5 more next round.
Locomotive|S|95|15:00 at 90 %|Huge hit. Toot toot.
Overnight sleeper|S|60|20:00 at 75 %|Hit that lands while the foe sleeps.
Grind the miles|S|55|30:00 at 70 %|Hit, and 1 Grit back.
Flywheel|S|65|6:00 at 92 %, power within 3 %|Hit. Gets stronger the longer it spins.
Piston|S|50|10 × 30 s at 95 %, 15 s at 80 %|Hit in rhythm.
Turbine|S|75|10:00 at 90 %, smooth|Hit, and the arena hums.
Coal shovel|S|45|5:00 at 88 %|Hit. Keeps the fire going.
Furnace|S|85|12:00 at 92 %|Big hit, and the arena gets warmer.
Boiler room|S|70|8:00 at 92 % indoors|Hit. Very sweaty.
Barge|S|60|30:00 at 72 %|Hit that pushes through a Guard slowly.
Tanker|S|90|20:00 at 85 %|Huge hit. Takes three rounds to stop.
Supertanker|S|130|60:00 at 80 %|Massive hit. Can't change direction.
Juggernaut|S|110|20:00 at 90 %|Huge hit that can't be blocked.
Convoy|S|65|15:00 at 85 % with a friend riding|Hit, plus 10 for each friend riding now.
Road train|S|80|30:00 at 80 %|Big hit, three trailers long.
Haulage|S|55|10:00 at 85 %|Hit, and your next pet in carries 1 Grit more.
Long haul|S|90|90:00 at 70 %|Huge hit, lands next round.
Diesel engine|S|60|6:00 at 90 %, slow start|Hit. Takes a round to warm up.
Tractor beam|S|50|10:00 at 85 %|Hit that drags the foe to go last.
Tractor pull|S|70|8:00 at 92 %, under 80 rpm|Hit. Very loud.
Combine harvester|S|75|20:00 at 80 %|Hit that cuts down the foe's Guard.
Ploughshare|S|55|10:00 at 85 %|Hit that turns over the foe's weather.
Bulk carrier|S|85|40:00 at 75 %|Big hit, full of grain.
Steady state|S|45|20:00 at 75–80 %|Hit. Nothing exciting. Exactly as planned.
Metronome|S|40|10:00 at 88 %, power within 3 %|Hit that always scores Clean.
Clockwork|S|55|12:00 at 90 %, power within 3 %|Hit that goes at the same moment every round.
Grandfather clock|S|65|30:00 at 78 %, power within 5 %|Hit on the hour. Bong.
Pendulum|S|45|10 × 60 s alternating 90 % and 80 %|Hit that swings back next round for half.
Mile eater|S|70|60:00 at 72 %|Hit. Ate the miles. Wants more.
Odometer|S|60|100 km in one ride|Hit, plus 5 for every 10 km over 100.
Century|S|100|160 km in one ride|Huge hit. Your pet gets a patch.
Metric century|S|75|100 km in one ride|Big hit.
Double century|S|160|320 km in one ride|Massive hit. Your pet has gone a bit quiet.
Audax|S|110|200 km at any pace, with a café stop|Huge hit, stamped at every checkpoint.
Brevet|S|120|300 km within 20 hours|Huge hit. Your pet has a card full of stamps.
Randonneur|T|0|A ride over 200 km|Your team does 10 more for the rest of the week.
Long slow distance|S|60|3 hours at 65 %|Hit. Felt like nothing. Was something.
Engine room|G|0|10:00 at 85 %|Blocks a third. Below decks, where it's warm.
Ballast|G|0|15:00 at 85 %|Your pet can't be knocked off balance. Blocks a quarter for 3 rounds.
Anchor|G|0|10:00 at 80 %|Your pet can't be moved. Blocks half a Trick.
Keel|G|0|20:00 at 78 %, smooth|Your pet stays upright. Blocks wind and weather.
Hull|G|0|30:00 at 75 %|Blocks a third for 4 rounds.
Bulkhead|G|0|8:00 at 90 %|Blocks a hit over 60 down to 60.
Fuel tank|G|0|10:00 at 80 %|3 Grit back, slowly over 3 rounds.
Reserve tank|G|0|60 s at 85 % with your pet under 20 % Legs|Your pet can't be knocked out for a round.
Spare tyre|G|0|5:00 at 80 %|Your pet's next lost Legs come back at the end of the round. Once.
Draft line|G|0|10:00 at 80 % with friends out|Blocks a quarter for every friend riding, up to all of it.
Windbreak|G|0|8:00 at 88 % into a headwind|Blocks half of the next Sprint move.
Hedge shelter|G|0|5:00 at 85 %|Your pet tucks behind a hedge. Blocks a third.
Lee side|G|0|6:00 at 85 %|Blocks every weather effect for 3 rounds.
Caravan|G|0|20:00 at 75 %|Your team travels together. Damage spread across all three.
Wagon circle|G|0|15:00 at 80 %|Blocks a quarter for every pet still in on your team.
Shelter in place|G|0|10:00 at 75 %|Blocks the next two Tricks.
Patience|T|0|30:00 at 70 %|Your next move scores one step higher.
Long game|T|0|60:00 at 70 %|At the end of round 6, your pet does 50.
Slow fuse|T|0|10:00 at 85 %|In 3 rounds, a hit of 80 lands on the foe.
Time bomb|T|0|20:00 at 85 %|In 4 rounds, a hit of 120 lands. Unless the bout ends first.
Compound interest|T|0|10:00 at 80 %|Every Diesel move of yours does 5 more than the last.
Savings account|T|0|20:00 at 75 %|Bank 3 Grit. It comes back with 1 more later.
Pension|T|0|90:00 at 70 %|Your pet gets 1 Grit every round for the rest of the bout.
Pay day|T|0|60:00 ride on a Friday|4 Grit back.
Fuel stop|T|0|Stop for 5 min on a long ride|2 Grit back. Crisps.
Petrol station|T|0|Stop at a petrol station on a ride|3 Grit back. A Scotch egg.
Café stop|T|0|Stop at a café on a ride|Your team gets 1 Grit each. Your pet has a cake.
Musette|T|0|3:00 at 80 %|Grabs a musette. 2 Grit and a sandwich.
Pocket sandwich|T|0|2 hours at 70 %|2 Grit back. It's squashed.
Banana break|T|0|90:00 ride|1 Grit back. Your pet throws the peel at the foe.
Bottle swap|T|0|60 s stopped|Your team swaps Grit evenly.
Saddle sore|T|0|4 hours in the saddle|The foe's next move costs 2 more Grit. It feels your pain.
Tired legs|T|0|Ride the day after a hard day|Your pet's moves cost 1 Grit less but score one step lower. Fair trade.
Back to back|T|0|Ride two days in a row|Your team's Diesel moves do 10 more for a day.
Block week|T|0|5 rides in 7 days|Every move of yours does 5 more this week.
Base miles|T|0|10 hours at 60–75 % in a week|Your team's Legs drain slower for a week.
Training block|T|0|Three weeks of rides building up|Your pets learn faster. 10 % more XP for a week.
Taper|T|0|A week with half your normal riding|Your team starts its next bout with full Grit.
Recovery ride|G|0|30:00 at 50–60 %|Your pet's next lost Legs are halved.
Active recovery|G|0|20:00 at 55 %|Blocks a quarter and 1 Grit back.
Spin out the legs|G|0|10:00 at 55 %, cadence over 95|Your pet loosens up. Next Strike against it scores lower.
Cool down|G|0|10:00 at 50 % after a hard ride|Your pet can't be hit by a Strike over 100 next round.
Long pull home|S|70|20:00 at 85 % on the way home|Hit, with a tailwind.
Headwind home|S|80|20:00 at 88 % into the wind|Big hit. Every rider has had this ride.
Mud guards|G|0|60:00 in the rain|Blocks rain and splash. Your pet stays dry.
Rain cape|G|0|30:00 in the rain|Blocks weather for 3 rounds.
Wet ride|S|55|45:00 in the rain|Hit. Double damage in the rain.
Grim day|S|65|60:00 in rain under 8 °C|Hit. The foe respects you more.
Winter miles|S|75|90:00 under 5 °C|Big hit, and your pet has frosty eyebrows.
Hard man|S|85|2 hours under 3 °C|Big hit. Your pet does not mention the cold.
Wool jersey|G|0|60:00 under 10 °C|Blocks a quarter. Itchy.
Thermal bib|G|0|60:00 under 5 °C|Blocks a third, toasty.
Overshoe|G|0|30:00 in the cold|Your pet's feet stay warm. Blocks a quarter.
Puddle splash|S|35|10:00 in the wet|Light hit, splashes the foe.
Road spray|T|0|20:00 in the rain behind a friend|The foe can't see. Its next move scores lower.
Fenderless|T|0|30:00 in the rain|Your pet gets a stripe up its back. The foe laughs. It loses a round.
Mileage muncher|S|60|5 hours of riding in a week|Hit. Hungry for more.
Engine of the bunch|S|80|30:00 at 85 % with friends out|Big hit. Everyone sits on your wheel.
Front of the bunch|S|65|10:00 at 92 %|Hit, and your team blocks a quarter next round.
Workhorse|S|70|40:00 at 80 %|Hit, and your pet doesn't tire.
Packhorse|S|60|20:00 at 80 % with a heavy bike|Hit, plus 5 for every kilo over 10 on the bike.
Cargo bike|S|55|30:00 at 75 %|Hit, carrying a cargo of something.
Touring bike|S|65|3 hours with luggage|Hit, and a pannier falls on the foe.
Bike packer|S|85|An overnight ride|Big hit. Your pet smells of campfire.
Bivvy|G|0|Ride, sleep outside, ride again|Blocks a third for the whole next bout.
Dawn to dusk|S|120|Ride from sunrise to sunset|Huge hit, lit gold.
Midnight oil|S|60|60:00 after 10 pm|Hit, goes first in the dark.
Insomnia ride|S|50|60:00 between 1 and 4 am|Hit. Nobody else is awake.
Early bird|S|45|60:00 before 6 am|Hit that goes first.
Lunch ride|S|40|45:00 between 12 and 2|Light hit, and your pet has a sandwich.
Commuter|S|35|20:00 each way to work|Light hit, twice a day.
Bike to work|T|0|10 commutes in a month|Your team gets 1 Grit each at the start of every bout.
Cargo run|T|0|Ride to the shops and back|Your pet carries 2 Grit home.
Errand|T|0|20:00 to anywhere useful|1 Grit back. Milk.
Rush hour traffic|G|0|30:00 in town|Blocks a quarter. Lots of stopping.
Tram lines|T|0|20:00 in a city|The foe's next Spin move gets stuck in the tram lines.
Bus lane|S|45|10:00 at 85 % in a city|Hit. Allowed. Probably.
Ring road|S|55|20:00 at 85 % in a loop|Hit that comes back round.
Bypass|T|0|20:00 at 80 %|Your pet skips the foe's next Trick.
Motorway bridge|S|50|10:00 at 85 %, over a motorway|Hit. Trucks honk.
Level crossing|T|0|Stop for 60 s|Both pets wait for a train. Then yours goes first.
Railway path|S|50|30:00 at 75 %, flat and straight|Hit. No hills, no fuss.
Canal towpath|S|45|30:00 at 70 %, flat|Hit. A heron watches.
Lock gate|G|0|Stop for 60 s by water|Your pet waits for the water to level. Blocks the next hit over 50.
Narrowboat|S|40|60:00 at 60 %|Light hit, eventually.
Riverbank|G|0|20:00 by water|Blocks a quarter, peacefully.
Harbour wall|G|0|10:00 at 80 % on the coast|Blocks half the next weather.
Lighthouse beam|T|0|20:00 at 80 % on the coast at dusk|The foe is blinded for a round.
Seafront|S|50|20:00 at 80 % by the sea|Hit, with a bracing wind.
Pier end|D|0|Ride to the end of a pier|Your pet looks at the sea. The sea looks back.
Chip shop|T|0|Ride to a chip shop|2 Grit back. Salt and vinegar.
Ice cream van|T|0|Stop for 2 min on a hot ride|Your team gets 1 Grit. Your pet gets a flake.
Village green|G|0|Stop for 60 s|Your pet sits on the green. Blocks a quarter.
Pub lunch|T|0|Stop for 30 min on a ride|3 Grit back. Your pet is very slow next round.
Tea room|T|0|Stop at a tea room|2 Grit back and a scone. Jam first.
Cream tea|T|0|Stop at a tea room in summer|Your team gets 2 Grit each. Cream first.
Garage sale|M|0|Ride past one|Your pet buys something. It might be useful.
Car boot|M|0|Ride on a Sunday morning|Your pet finds a move at a car boot sale. Random.
Second-hand bike|M|0|A ride on a different bike|Your pet's next move becomes a random move of its type.
Lost property|M|0|60:00 ride|Your pet finds something on the road. It is random.
Postcode lottery|M|0|A ride through three postcodes|One of them wins something.
Weather vane|M|0|30:00 into a changing wind|The wind decides your next move's type.
Wind farm|S|70|30:00 at 85 % near turbines|Hit powered by the wind. Bigger on windy days.
Solar panel|T|0|60:00 in sunshine|1 Grit back every round it's sunny.
Hydro dam|S|90|20:00 at 85 % by a reservoir|Big hit, released all at once.
Power station|S|100|30:00 at 90 %|Huge hit. The arena's lights dim.
Grid|G|0|10:00 at 85 %|Your team shares one Legs bar for a round. Nobody goes out.
Generator|T|0|15:00 at 85 %|Makes 1 Grit a round for 3 rounds.
Battery|T|0|20:00 at 75 %|Stores 3 Grit for later. Comes back when you need it.
Charger|T|0|10:00 at 70 %|Your next pet in starts fully charged.
Extension lead|T|0|15:00 at 80 %|Your next move reaches the foe's next pet too.
Jump start|T|0|5:00 at 90 %|A pet out of legs gets 5 % back. Once a bout.
Long division|S|55|20:00 at 80 %|Hit that splits across two rounds.
Spreadsheet|T|0|10:00 at 85 %, power within 3 %|Your next move scores exactly Clean, no more, no less.
Excel model|T|0|20:00 at 85 %|Predicts the foe's next move. Shows it to you.
Pivot table|T|0|10:00 at 80 %|Turns the foe's last move round. It does half the damage.
Rounding error|T|0|60 s at 99 %|The foe's next hit is rounded down by 10.
Tax return|T|0|60:00 ride on a weekday|You get back the Grit you spent last round.
Paperwork|D|0|30:00 at 75 %|Your pet fills in a form. Nothing happens.
Out of office|D|0|60:00 on a weekday|Your pet sets an out of office. Nobody reads it.
Reply all|D|0|10:00 at 80 %|Your pet replies to everyone. The crowd groans.
Meeting that could be an email|D|0|60:00 at 60 %|Very long. Nothing happens.
Read the manual|D|0|20:00 at 75 %|Your pet reads the trainer's manual. Page 1 of 300.
Mow the lawn|D|0|30:00 at 70 %|Your pet mows a stripe in the arena floor. Lovely stripes.
Wash the bike|D|0|Stop for 10 min after a ride|The bike sparkles. Nothing else.
Lube the chain|D|0|Stop for 2 min|Your pet lubes its chain. Smells nice.
Check the forecast|D|0|10:00 at 75 %|Your pet checks the forecast. It changed again.
Count sheep|D|0|30:00 at 65 %|Your pet counts sheep. Gets to 412.
Dad joke|D|0|20:00 at 75 %|Your pet tells a dad joke. The foe groans. That's all.
Philosophise|D|0|60:00 at 65 %|Your pet ponders why we ride. It doesn't decide.
Hum the theme tune|D|0|20:00 at 80 %|You know the one.
Overthink it|D|0|10:00 at 85 %|Your pet overthinks its next move. It's still the same move.
Wait for the gruppetto|D|0|Stop for 60 s|Your pet waits. Nobody comes.
Talk about tyre pressure|D|0|15:00 at 80 %|For a whole round. Hookless. Tubeless. Psi. Bar.
Explain FTP to a relative|D|0|20:00 at 85 %|Nobody understood. Including your pet.
Slow puncture|M|0|30:00 at 80 %|Something is slowly happening to one pet. You find out which later.
Diesel fumes|M|0|20:00 at 85 %|A random pet coughs and loses its next move.
Crossroads|M|0|30:00 at 80 %|Your pet picks a road. Each road does something different.
Mystery tour|M|0|A ride where you don't plan the route|Your pet comes back with something random.
Lost in the lanes|M|0|90:00 on roads you haven't ridden|Your pet gets lost and comes back stronger or confused.
Signpost|M|0|60:00 ride|The sign points somewhere. Your pet goes. Something happens there.
`,
  ],
  [
    'spin',
    `
Twirl|S|35|20 s at 110 rpm|Light hit, with a little curtsy.
Pirouette|S|50|30 s at 115 rpm, 80 %|Hit that turns to face whoever goes first.
Vortex|S|75|60 s at 115 rpm, 85 %|Hit that pulls the foe's Grit down by 1.
Tornado|S|95|90 s at 115 rpm, 88 %|Huge hit that blows away every weather.
Typhoon|S|110|2:00 at 110 rpm, 90 %|Huge hit, soaking.
Dust devil|S|45|30 s at 120 rpm|Hit. Leaves a little cloud.
Waterspout|S|65|60 s at 115 rpm in the rain|Hit. Double in the rain.
Whirlpool|S|60|45 s at 115 rpm, 85 %|Hit that drags the foe's next move to last.
Maelstrom|S|100|3 × 45 s at 120 rpm, 30 s easy between|Huge hit. The arena floor turns.
Spinning top|S|40|30 s at 125 rpm, steady|Hit. Keeps going until it falls over next round for 10 more.
Gyroscope|G|0|2:00 at 100 rpm, power within 3 %|Your pet can't be knocked over. Blocks a quarter.
Propeller|S|55|45 s at 120 rpm|Hit that lifts your pet off the floor for a round.
Rotor wash|T|0|60 s at 110 rpm|Blows the foe's Guard away.
Ceiling fan|G|0|5:00 at 95 rpm|Cools your team. Blocks a quarter for 2 rounds.
Desk fan|T|0|2:00 at 100 rpm|1 Grit back. Hair blows about.
Wind turbine|S|70|5:00 at 100 rpm, 80 %|Hit, bigger when it's windy.
Windmill|S|50|2:00 at 95 rpm|Hit. Four sails, four little hits.
Pinwheel|S|30|20 s at 120 rpm|Tiny hit. Colourful.
Catherine wheel|S|65|30 s at 130 rpm|Hit, sparks flying everywhere.
Firework spin|S|80|3 × 15 s at 130 rpm, 15 s easy between|Big hit, oohs and aahs.
Carousel|S|45|3:00 at 100 rpm|Hit that comes back round for 15 next round.
Merry-go-round|T|0|2:00 at 105 rpm|Rotates your team. Each pet swaps a move with the next.
Teacups|T|0|60 s at 115 rpm|Both pets are dizzy. Their next moves score lower.
Waltzer|T|0|90 s at 110 rpm|The foe spins out. Skips a round.
Roundabout ride|T|0|60 s at 120 rpm|Your next three moves come in a random order.
Hamster wheel|S|40|5:00 at 105 rpm|Light hit, but it never stops.
Treadmill|S|35|10:00 at 100 rpm indoors|Light hit that repeats every round for 3 rounds.
Washing machine spin|T|0|60 s at 130 rpm|Shuffles the foe's moves.
Tumble dryer|T|0|3:00 at 110 rpm|The foe's next move is fluffy. Half damage.
Salad spinner|T|0|30 s at 130 rpm|Shakes the weather off your pet.
Whisk|S|35|20 s at 125 rpm|Light hit that softens the foe's Guard.
Egg whisk|S|45|30 s at 130 rpm|Hit. Peaks form.
Food processor|S|70|45 s at 130 rpm, 85 %|Hit that chops the foe's next move into small pieces.
Smoothie|T|0|60 s at 120 rpm|2 Grit back. Banana and berry.
Milkshake|T|0|90 s at 115 rpm|Your team gets 1 Grit each. Thick.
Candy floss|G|0|60 s at 120 rpm|Blocks a third. Sticky.
Pottery wheel|G|0|3:00 at 95 rpm, power within 3 %|Your pet makes a pot. Blocks a quarter for 3 rounds.
Lathe|S|55|2:00 at 105 rpm, steady|Hit that shapes the foe's Guard down.
Drill bit|S|60|45 s at 125 rpm, 85 %|Hit that bores through a Guard.
Power drill|S|80|60 s at 125 rpm, 90 %|Big hit that ignores Guard.
Screwdriver|S|40|30 s at 115 rpm|Hit that loosens the foe's next Guard.
Spanner|T|0|60 s at 110 rpm|Tightens your pet's Guard. Next block is a quarter bigger.
Torque setting|T|0|2:00 at 100 rpm, power within 3 %|Your next move scores exactly Perfect if the ask is met.
Ball bearing|G|0|60 s at 110 rpm, smooth|The foe's next hit rolls off. Blocks a third.
Freehub buzz|T|0|Coast for 20 s|Your pet buzzes. The foe is annoyed. Its next move costs 1 more.
Hub whine|T|0|Coast for 30 s|An expensive hub noise. The foe is jealous. It scores lower.
Chain whip|S|50|30 s at 120 rpm|Hit that swaps the foe's next move.
Derailleur shuffle|T|0|60 s, changing gear every 5 s|Your next move counts as any type you like.
Cassette shift|T|0|90 s, cadence held at 100 rpm while power changes|Your next move changes type to beat the foe.
Indexing|T|0|60 s at 95 rpm, power within 2 %|Your next three moves all score one step higher.
Gear inches|T|0|3:00 at 90–100 rpm|Your pet does the maths. Next move costs 1 less.
Single speed|S|55|5:00 at one gear|Hit. No changing your mind.
Fixed gear|S|65|10:00 without coasting|Hit that can't be stopped once it starts.
Track pursuit|S|90|4:00 at 105 rpm, 100 %|Huge hit. Starts on the other side of the arena.
Team pursuit|S|100|4:00 at 105 rpm with friends out|Huge hit, four pets in a line.
Madison|S|70|10 × 30 s at 120 rpm, sling between|Hit, and swap pets with a hand sling.
Points race|S|60|10 × 20 s at 120 rpm, 40 s easy between|Hit, plus 5 for every lap scored.
Scratch race|S|55|10:00 at 100 rpm, ending in 20 s at 130 rpm|Hit that lands last but hardest.
Keirin|S|75|3:00 behind a pacer, then 20 s at 130 rpm|Big hit after the motorbike leaves.
Flying lap|S|60|30 s at 130 rpm, flying start|Hit. Timed to the thousandth.
Standing start|S|65|Stop, then 20 s up to 130 rpm|Hit from nothing.
Banking|G|0|60 s at 110 rpm|Your pet rides high on the banking. Dodges half the next hit.
Blue line|G|0|5:00 at 100 rpm, power within 3 %|Your pet stays on the line. Can't be moved.
Sprinter's lane|S|50|20 s at 125 rpm|Hit that goes along the inside.
Derny|T|0|5:00 at 100 rpm|Your next pet in comes in at speed. Goes first.
Velodrome roof|M|0|10:00 indoors|Something falls from the roof. Lands on a random pet.
Cadence lock|G|0|3:00 at exactly 90 rpm|Your pet's next move can't be changed by a Trick.
Leg blender|S|85|60 s at 135 rpm|Big hit. Your knees are fine. Probably.
Hummingbird hover|G|0|60 s at 125 rpm, 60 %|Your pet hovers. The next Climb move misses it.
Butterfly|G|0|90 s at 100 rpm, light|Floats. Blocks a quarter, stings a little.
Dragonfly|S|50|30 s at 125 rpm|Hit that changes direction mid-air.
Bee sting|S|40|15 s at 130 rpm|Light hit that stings 5 more next round.
Bumblebee|S|45|60 s at 110 rpm, wobbling|Hit. Shouldn't be able to fly.
Wasp spin|S|55|30 s at 125 rpm|Hit, then again for 10.
Moth to a flame|T|0|60 s at 110 rpm in the dark|The foe is drawn in. It goes first and gets hit first.
Firefly|T|0|60 s at 110 rpm after dark|Lights up your team. Everyone's next move scores higher.
Glow worm|G|0|3:00 at 95 rpm after dark|Blocks a quarter, glowing.
Twinkle toes|S|35|20 s at 130 rpm|Light hit, very light on its feet.
Tap dance|S|45|8 × 5 s at 130 rpm|Hit in eight little taps.
Ballet|G|0|2:00 at 100 rpm, power within 3 %|Your pet dodges gracefully. Blocks a third.
Breakdance|S|60|30 s at 130 rpm, standing|Hit that spins on its head.
Moonwalk|T|0|60 s at 90 rpm, very light|Your pet goes backwards. The foe's next move misses.
Disco|T|0|3:00 at 110 rpm|The arena turns into a disco. Spin moves do 10 more for 2 rounds.
Dance floor|G|0|2:00 at 105 rpm|Everyone dances. Nobody gets hit this round. Mostly.
Conga line|T|0|3:00 at 100 rpm with friends out|Your team lines up. Every pet does 5 more.
Rave|S|70|5:00 at 110 rpm, 85 %|Hit with lasers.
Glow stick|T|0|60 s at 115 rpm after dark|1 Grit back. Green.
DJ scratch|T|0|60 s, cadence going up and down|The foe's next move skips.
Turntable|T|0|90 s at 100 rpm|Reverses the order of the next round.
Vinyl|G|0|3:00 at 95 rpm|Your pet plays a record. Blocks a quarter. Warm sound.
Mixtape|M|0|5:00 at 100 rpm|Plays a random track. The track picks the effect.
Jukebox|M|0|2:00 at 105 rpm|Your pet picks a song. It's a random move.
Hula hoop|G|0|60 s at 110 rpm|Your pet spins a hoop. Blocks the next Sprint move.
Yo-yo|S|40|4 × 15 s at 125 rpm, 15 s easy between|Hit that comes back next round.
Boomerang|S|50|60 s at 110 rpm|Hit that comes back next round for half. Catch it.
Frisbee|S|35|20 s at 115 rpm|Light hit that curves.
Spinning plates|T|0|3:00 at 100 rpm, power within 5 %|Keeps your Guard, Trick and weather all going for one more round.
Juggling|T|0|2:00 at 105 rpm|Your pet keeps three moves in the air. Picks one next round.
Plate spinner|T|0|5:00 at 95 rpm|Every effect on your team lasts one round longer.
Roulette wheel|M|0|60 s at 115 rpm|Spins. Red or black. Something happens.
Wheel of fortune|M|0|90 s at 110 rpm|Lands on one of eight effects. One of them is bankrupt.
Slot machine|M|0|30 s at 125 rpm|Three in a row wins a 150 hit. Otherwise a little something.
Fidget spinner|D|0|60 s at 120 rpm|Your pet spins a fidget spinner. Calming.
Spin the globe|M|0|2:00 at 105 rpm|Wherever its finger lands, the arena's weather goes there.
Planet spin|S|90|10:00 at 100 rpm|Huge hit. Took a day.
Orbit|S|60|5:00 at 100 rpm|Hit that comes back round next round.
Satellite|T|0|10:00 at 95 rpm|Your pet sees the whole arena. Next move scores higher.
Space station|G|0|20:00 at 95 rpm|Your pet floats above it all. Blocks a third for 3 rounds.
Galaxy|S|120|30:00 at 100 rpm|Massive hit, very far away.
Spiral arm|S|55|3:00 at 105 rpm|Hit that swings in from the side.
Black hole|T|0|60 s at 125 rpm|Pulls the foe's Guard into nothing.
Event horizon|G|0|3:00 at 110 rpm|Nothing gets past your pet this round.
Comet tail|S|50|60 s at 115 rpm|Hit that leaves a tail for 5 more.
Meteor shower|S|75|5 × 15 s at 125 rpm|Hit, five little rocks.
Shooting star|M|0|20 s at 130 rpm after dark|Make a wish. Sometimes it's granted.
Northern lights|T|0|3:00 at 100 rpm after dark in winter|The arena glows green. Your team's next moves score higher.
Aurora|G|0|5:00 at 100 rpm, after dark|Blocks a third, beautiful.
Silk thread|S|35|60 s at 100 rpm, power within 3 %|Light hit that can't be blocked.
Silk road|S|65|10:00 at 95 rpm|Hit, very smooth.
Velvet glove|G|0|2:00 at 100 rpm, power within 3 %|Blocks a third and the foe doesn't notice.
Satin|T|0|90 s at 100 rpm, smooth|The foe slides. Its next move goes last.
Feather|G|0|60 s at 110 rpm, 55 %|Blocks the next hit under 40.
Featherweight|S|40|30 s at 125 rpm, light|Hit, lighter than air.
Dandelion clock|M|0|60 s at 110 rpm|Blows away. Where the seeds land, something grows.
Thistledown|G|0|90 s at 105 rpm|Floats over the next Strike. Dodges half.
Soap bubble|G|0|60 s at 115 rpm|Your pet floats in a bubble. Blocks the next hit, then pops.
Bubble wrap|G|0|90 s at 110 rpm|Blocks a third. Pop pop pop.
Lava lamp|T|0|5:00 at 95 rpm|The foe is mesmerised. Skips a round.
Kaleidoscope|T|0|2:00 at 105 rpm|The foe sees eight pets. Its next move hits the wrong one.
Hypnotise|T|0|3:00 at 100 rpm|The foe uses its weakest move next.
Mesmerise|T|0|2:00 at 110 rpm, steady|The foe copies your next move.
Dizzy spell|T|0|60 s at 130 rpm|Both pets are dizzy. Their next moves go in a random order.
Vertigo|T|0|90 s at 120 rpm|The foe's next Climb move fails.
Spin doctor|T|0|2:00 at 100 rpm|Turns the foe's last hit into good news. You get 2 Grit.
Spin the story|T|0|3:00 at 100 rpm|The crowd thinks you're winning. Your team scores one step higher.
Head spin|T|0|60 s at 125 rpm|The foe can't tell which pet is which.
Spinning class|S|60|45:00 at 90–100 rpm indoors|Hit. The instructor shouts.
Instructor's shout|T|0|30 s at 125 rpm|Your team does 5 more next round.
Crank arm|S|45|60 s at 100 rpm, 90 %|Hit with a crank.
Pedal flick|S|30|15 s at 130 rpm|Tiny hit, fast.
Toe clip|G|0|60 s at 100 rpm|Your pet is locked in. Can't be knocked off by a Trick.
Clipless|G|0|2:00 at 95 rpm, smooth|Blocks a quarter, clicks in.
Pedal stroke perfect|S|65|3:00 at 95 rpm, power within 2 %|Hit that always scores Perfect.
Round circles|S|50|5:00 at 90 rpm, smooth|Hit. No dead spots.
Squares|D|0|2:00 at 60 rpm|Your pet pedals in squares. It works, just about.
Pedal backwards|D|0|10 s backwards|Your pet pedals backwards. The chain falls off. Back on.
Spin to win|S|80|60 s at 130 rpm, 85 %|Big hit, and the crowd chants.
Spin to lose|D|0|60 s at 130 rpm, 40 %|Your pet spins very fast and goes nowhere.
Hamster sprint|S|50|30 s at 130 rpm|Hit. Cheeks full.
Run on the spot|D|0|60 s at 120 rpm, 40 %|Your pet runs on the spot. Feels good.
Tick tock|S|40|60 s at 120 rpm, steady|Hit that lands on the tick.
Cuckoo clock|S|35|Every 60 s for 5 min, 5 s at 130 rpm|Light hit that pops out at random.
Sand timer|T|0|3:00 at 95 rpm|The foe has one round to act. Then its move is gone.
Clock hands|T|0|12:00 at 95 rpm|Turns the round back. Undo the last hit.
Time loop|M|0|10:00 at 100 rpm|The last round happens again. It might go differently.
Rewind|M|0|60 s at 115 rpm|Takes back one random thing from the bout.
Fast forward|T|0|60 s at 130 rpm|Skips to the next round. The foe's slow moves don't land.
Slow motion|G|0|3:00 at 70 rpm, 70 %|Everything slows. Your pet dodges half the next hit.
Freeze frame|G|0|30 s at 120 rpm, then stop for 10 s|Your pet freezes. Can't be hit this round. Can't hit either.
Pause button|D|0|Stop for 30 s|Nothing happens. On purpose.
Loading spinner|D|0|60 s at 110 rpm|Your pet spins. Still loading. Still loading.
Buffering|D|0|90 s at 100 rpm|Your pet buffers. The crowd waits.
Spinning beachball|D|0|60 s at 115 rpm|Your pet becomes a beachball. Nobody can do anything for a moment. Including you.
Try turning it off and on|M|0|Stop, then 30 s at 120 rpm|Your pet restarts. Comes back as itself, or not.
Blue screen|M|0|60 s at 110 rpm|Everything stops. When it starts again, something has changed.
`,
  ],
  [
    'sprint',
    `
Tax the finish|S|70|15 s at 150 % on the last day of a month|Hit, and the foe pays 1 Grit in duty.
Paperclip catapult|S|35|4 s at 170 %|Light hit, office supplies.
Trebuchet|S|95|60 s at 90 %, then 10 s at 180 %|Huge hit, flung from very far away.
Cannon from the hip|S|75|8 s at 180 %, seated|Big hit, sideways.
Champagne cork|S|60|5 s at 190 % after a win|Hit. Pop. Fizz everywhere.
Shaken not stirred|S|55|10 s at 150 %, cadence over 115|Hit, very suave.
Mic drop|S|80|10 s at 170 % as your last move|Big hit. Your pet walks off.
Spatula flip|S|45|6 s at 160 %|Hit that flips the foe's next move upside down.
Golf clap|T|0|5 s at 150 %|The crowd claps politely. The foe loses its nerve.
Leaf blower|S|40|20 s at 130 %|Light hit that blows away a weather.
Fire alarm|T|0|10 s at 160 % at a random moment|Everyone leaves the arena for a round. Your pet comes back first.
Sneeze attack|S|30|3 s at 200 %|Tiny hit. Bless you.
Hiccup sprint|S|50|6 × 4 s at 150 %, random gaps|Hit, at random.
Shopping trolley|S|55|20 s at 130 %, wobbly cadence|Hit that veers left.
Boxing day sale|S|70|15 s at 150 % on 26 December|Hit. Everyone rushes in.
Black Friday|S|65|10 × 8 s at 150 %, 10 s easy between|Hit, ten deals.
Tumbleweed|D|0|10 s at 140 %|A tumbleweed rolls through the arena.
Duck, duck, goose|M|0|3 × 8 s at 150 %|Picks a pet. If it says goose, things happen.
Jelly bean|M|0|5 s at 160 %|Eats a jelly bean. Flavour decides the effect.
Pop quiz|T|0|10 s at 150 %|Asks the foe a question. It gets it wrong. Loses 1 Grit.
Speed bump|T|0|8 s at 150 %|The foe's next Sprint move goes over a bump. Half damage.
Elastic band|S|35|5 s at 160 %|Light hit, ping.
Water balloon|S|40|6 s at 150 % on a hot day|Light hit, splashy.
Snowball fight|S|45|5 × 5 s at 150 % in the cold|Hit, five snowballs.
Pillow fight|S|20|10 s at 130 %|Feathers everywhere. Barely a hit.
Foam finger|T|0|10 s at 140 %|Points at the foe. The crowd boos it.
Hand grenade of glitter|S|60|8 s at 170 %|Hit. Glitter for the rest of the bout.
Confetti cannon|T|0|10 s at 150 %|The foe can't see through the confetti. Its next move scores lower.
Party horn|D|0|5 s at 150 %|Parp.
Cymbal crash|S|50|5 s at 180 %|Hit, loud.
Drum roll|T|0|10 s rising to 160 %|Your next move does 20 more. Builds suspense.
Trumpet fanfare|T|0|8 s at 150 %|Your team does 5 more next round.
Kazoo|D|0|10 s at 140 %|Plays a song on the kazoo. Nobody knows it.
Banjo|D|0|20 s at 130 %|A banjo plays. Nobody asked.
Tap shoes|S|35|8 × 3 s at 160 %|Light hit, eight taps.
Pogo stick|S|45|6 × 5 s at 150 %, standing|Hit, bouncing.
Space hopper|G|0|10 s at 140 %|Bounces out of the way. Dodges half.
Roller skate|S|50|15 s at 140 %, cadence over 110|Hit, rolling.
Skateboard ollie|G|0|5 s at 170 %|Ollies the next Strike.
Unicycle|T|0|20 s at 130 %, perfectly smooth|Your pet balances. Can't be moved by Tricks.
Penny-farthing|S|70|30 s at 130 %, cadence under 70|Hit, from very high up.
BMX tailwhip|S|55|6 s at 170 %, standing|Hit, very cool.
Wheelie popper|S|45|5 s at 170 %|Hit, front wheel up.
Stoppie|G|0|Stop hard from a sprint|Stops dead. The foe overshoots.
Manual|G|0|10 s at 130 %, smooth|Rolls on the back wheel. Dodges half.
Endo|D|0|5 s at 160 %, then stop|Goes over the bars. Gets up. Fine.
Starting block|S|55|From a stop, 8 s at 170 %|Hit that goes first.
Photo radar|T|0|10 s at 160 % past a speed sign|The foe gets a ticket. Loses 2 Grit.
Speed trap|T|0|5 s at 170 %|The foe's next Sprint move is caught. It goes last.
Zoomies|S|60|5 × 10 s at 150 %, any order|Hit, all over the arena.
`,
  ],
  [
    'climb',
    `
Stairmaster|S|60|10 × 30 s at 110 %|Hit, step by step.
Escalator|G|0|3:00 at 80 %, steady|Rides up without trying. Blocks a quarter.
Lift out of order|T|0|2:00 at 110 %|The foe has to take the stairs. Its next move costs 2 more.
Loft ladder|S|40|60 s at 110 %|Light hit, dusty.
Beanstalk|S|90|10:00 at 100 %|Big hit. There's a giant at the top.
Jack's giant|M|0|10:00 at 100 % on a long climb|Something comes down the beanstalk.
Rapunzel|T|0|5:00 at 100 %|Lowers a rope. Your next pet in arrives at once.
Tower of Babel|S|100|10:00 at 105 %|Huge hit. Nobody understands each other after.
Leaning tower|G|0|3:00 at 100 %, leaning|Leans out of the next hit. Dodges half.
Pyramid scheme|T|0|5 × 60 s at 105 %|Your team gets 1 Grit each. The foe gets nothing.
Sandcastle|G|0|60 s at 100 % at the beach|Blocks half. The tide is coming.
Snowman|G|0|2:00 at 100 % in the snow|Blocks a third, with a carrot nose.
Igloo|G|0|5:00 at 95 % under 0 °C|Blocks half, cosy.
Grandfather mountain|S|85|20:00 at 95 %|Big hit, very old.
Mole's revenge|S|55|90 s at 105 %|Hit, from underground.
Tunnel boring machine|S|80|8:00 at 100 %, under 60 rpm|Big hit that goes through anything.
Hole in one|S|70|60 s at 110 %, one effort, no stops|Hit. Never been done twice.
Bunker|G|0|2:00 at 100 %|Hides in a sand trap. Blocks half.
Hill of beans|D|0|60 s at 100 %|Doesn't amount to one.
Making a mountain|S|60|60 s at 100 % on a molehill|Hit. Much bigger than it should be.
Stepladder|S|45|3 × 30 s at 110 %|Hit, three steps.
Upstairs neighbour|T|0|3:00 at 100 %|Stomps about. The foe can't sleep. Next move scores lower.
Cuckoo on the col|T|0|60 s at 110 %|Swaps a move with the foe's pet. It doesn't notice.
Slippery slope|T|0|2:00 at 100 % in the wet|The foe's next move slides. Goes last.
Uphill both ways|S|90|60:00 with more climbing than distance suggests|Big hit. Tells the story every time.
Steep learning curve|T|0|A climb you've never ridden|Your pet learns faster. 10 % more XP from this bout.
Over the hill|D|0|A ride on your birthday|Your pet is over the hill. Still climbing it.
King of the castle|S|80|Take a KOM|Big hit. You're the dirty rascal.
Castle walls|G|0|5:00 at 100 %|Blocks half for 2 rounds.
Drawbridge|G|0|Stop for 30 s at the bottom of a climb|Pulls up the bridge. The next Strike can't reach.
Moat|G|0|10:00 near water|The foe has to swim. Its next move goes last.
Siege tower|S|110|10:00 at 102 %, under 65 rpm|Huge hit over the walls.
Battering ram|S|90|2:00 at 115 %, under 60 rpm|Big hit that breaks a Guard.
Rolling boulder|S|75|3:00 at 105 %|Big hit, keeps rolling.
Mountain echo|T|0|2:00 at 100 %|Your last move happens again for half.
Hermit's cave|G|0|20:00 at 85 %, alone|Hides. Blocks half.
Hermit|T|0|60:00 alone with no music|Your pet becomes wise. Next move scores two steps higher.
Monastery bells|T|0|A climb to a church or monastery|Your team gets 2 Grit each.
Vow of silence|G|0|10:00 at 95 %, coach muted|Blocks a third. Says nothing.
Gargoyle|G|0|Stop on a summit for 60 s|Turns to stone. Can't be hit.
Stone circle|M|0|A ride past standing stones|Something ancient happens.
Ley line|M|0|20:00 at 90 %, dead straight|Taps the earth. Something hums.
Dragon's back ridge|S|95|5 × 2:00 at 105 %|Huge hit, five bumps.
Giant's causeway|S|80|10 × 60 s at 105 %|Big hit, step by hexagon step.
Crow's nest|T|0|2:00 at 100 % to a high point|Sees the foe's next move.
Lookout tower|T|0|3:00 at 100 % to a viewpoint|Sees the foe's next two moves.
Fire lookout|G|0|5:00 at 95 %|Spots the next hit. Blocks a third.
Bell tower|S|60|2:00 at 105 %, then a bell|Hit. Bong.
Hilltop fort|G|0|5:00 at 100 %, then stop|Blocks half for 2 rounds.
Mountain rescue|T|0|20:00 on a climbing ride|Your pet out of legs comes back with 10 %.
`,
  ],
  [
    'diesel',
    `
Pizza delivery|S|50|30:00 at 80 %, three stops|Hit. 30 minutes or it's free.
Milk float|S|35|20:00 at 70 %, before 7 am|Light hit, clinking.
Ice cream truck|T|0|20:00 at 75 % playing music|The foe is distracted. Goes last.
Bin lorry|S|60|30:00 at 80 %, stopping often|Hit, beeping as it reverses.
Hearse|S|90|60:00 at 70 %, very slow|Big hit. Very respectful.
Removal van|T|0|20:00 at 80 %|Moves the foe's Guard somewhere else.
Ferry crossing|G|0|Stop for 10 min by water|Your team rests. Blocks half next round.
Container ship|S|110|90:00 at 75 %|Huge hit, stuck in a canal for a week first.
Lighthouse keeper|G|0|60:00 alone by the sea|Blocks half. Very lonely.
Night watchman|G|0|60:00 after 10 pm|Blocks a third all night.
Postal round|S|45|40:00 with 20 stops|Hit, signed for.
Paper round|S|35|30:00 before 7 am|Light hit, thrown at the door.
Bread van|T|0|20:00 at 80 % before 8 am|2 Grit back. Still warm.
Coal train|S|80|60:00 at 80 %|Big hit, sooty.
Snowplough|S|70|30:00 at 85 % in the snow|Hit that clears every weather.
Gritter|T|0|30:00 under 2 °C|Your team can't slip for the rest of the bout.
Combine at harvest|S|85|60:00 at 80 % in August|Big hit, golden.
Hay bale|G|0|20:00 at 75 % in the country|Blocks a third, scratchy.
Scarecrow|T|0|10:00 at 80 % past a field|The foe is scared. Its next move scores lower.
Sheepdog|T|0|20:00 at 85 % with friends out|Rounds up your team. Everyone does 5 more.
Cattle drive|S|75|60:00 at 75 % in the country|Big hit, a whole herd.
Tractor queue|G|0|20:00 at 70 % behind a tractor|Blocks half. Very patient.
Village fete|T|0|Ride to a village|Your team gets 1 Grit each and a raffle ticket.
Tombola prize|M|0|Ride to a village fete|Wins a prize from the tombola. It's a random move.
Allotment|T|0|Stop at an allotment|2 Grit back and a marrow.
Marrow|S|40|20:00 at 80 %|Light hit, with a marrow.
Prize leek|S|60|30:00 at 80 %|Hit. Prize-winning.
Hedgerow|G|0|30:00 on country lanes|Blocks a third, full of birds.
Cattle grid rattle|T|0|Ride over a cattle grid|The foe's teeth rattle. Its next move scores lower.
Country lane|S|45|30:00 at 75 % on lanes|Hit. Grass down the middle.
Single track road|T|0|20:00 on a single track|Only one pet can move next round. Yours.
Passing place|G|0|Stop on a single track road|Lets the next hit go past.
Toll bridge|T|0|Ride over a bridge|The foe pays 2 Grit to cross.
Swing bridge|M|0|Ride over a swing bridge|The bridge swings. One pet ends up on the other side.
Long tunnel|G|0|5:00 in a tunnel|Your pet is hidden. Can't be hit next round.
Viaduct|S|65|10:00 at 85 % over a viaduct|Hit, high up.
Aqueduct|S|55|10:00 at 80 % by water|Hit, very Roman.
Roman road|S|70|20:00 at 85 %, dead straight|Hit that can't be turned.
All roads lead|T|0|60:00 at 80 %|Every move of yours lands this round.
Milestone|T|0|Every 10 km on a ride|1 Grit back for every 10 km, up to 5.
Mile marker|S|40|1 mile at 90 %|Light hit, marked.
Road sign|T|0|20:00 at 80 %|Points the foe the wrong way. Its next move misses.
Diversion|T|0|A ride off your normal route|The foe's next move goes the long way. Goes last.
Roadworks|G|0|20:00 at 75 % through roadworks|Cones everywhere. Blocks half.
Traffic cone|G|0|10:00 at 80 %|Puts a cone in the foe's path. Blocks a third.
Lollipop lady|T|0|Stop for 30 s at a crossing|Both pets stop. Then yours goes first.
Zebra crossing|T|0|Stop at a crossing|The foe has to wait. Skips a round.
Hump-back bridge|S|50|10:00 at 85 % over bumps|Hit with a little jump.
Bus stop|G|0|Stop for 60 s|Waits. Blocks a third.
Late bus|D|0|Stop for 2 min|The bus doesn't come.
`,
  ],
  [
    'spin',
    `
Hand mixer|S|50|45 s at 125 rpm|Hit, all the way to stiff peaks.
Spaghetti twirl|S|40|60 s at 110 rpm|Light hit, twirled on a fork.
Pizza toss|S|45|30 s at 125 rpm|Hit, spinning dough.
Rolling pin|S|50|2:00 at 100 rpm|Hit that flattens the foe's Guard.
Cotton reel|G|0|2:00 at 105 rpm|Wraps your pet in thread. Blocks a third.
Knitting|G|0|10:00 at 95 rpm, power within 3 %|Knits a jumper. Blocks a quarter for 3 rounds.
Sewing machine|S|60|60 s at 130 rpm, steady|Hit, a neat line of stitches.
Spinning wheel|S|55|5:00 at 95 rpm|Hit. Spun into gold, nearly.
Rumpelstiltskin|M|0|5:00 at 95 rpm|Guess its name. If you can't, something happens.
Wind-up toy|S|35|30 s at 120 rpm, then coast|Light hit, walks into a wall.
Music box|T|0|2:00 at 95 rpm, steady|The foe is soothed. Its next move scores lower.
Clockwork mouse|S|40|30 s at 125 rpm|Light hit, goes in circles.
Gramophone|T|0|5:00 at 78 rpm... sorry, 78 % at 90 rpm|An old song plays. The foe is nostalgic. Skips a round.
Cassette rewind|T|0|60 s at 120 rpm, then 60 s at 60 rpm|Rewinds the last round. With a pencil.
CD skip|T|0|30 s at 120 rpm with a wobble|The foe's next move skips.
Record scratch|T|0|20 s at 130 rpm, then stop|Everything stops. The foe has to explain itself.
Centrifuge|S|90|60 s at 135 rpm, 85 %|Big hit, separates everything.
Particle accelerator|S|120|3:00 at 120 rpm, 90 %|Huge hit. Something new is discovered.
Atom split|S|100|30 s at 140 rpm|Huge hit, splits in two.
Electron cloud|G|0|2:00 at 110 rpm|Your pet is everywhere at once. Dodges half.
Magnet|T|0|60 s at 110 rpm|Pulls the foe's next move towards your Guard.
Compass spin|M|0|60 s at 115 rpm|The needle spins. Where it stops decides.
Spirograph|S|55|3 × 60 s at 110 rpm, different power each|Hit in a lovely pattern.
Hypnotic spiral|T|0|2:00 at 105 rpm|The foe stares. Its next move is its weakest.
Barber's pole|T|0|5:00 at 95 rpm|The foe can't tell if it's going up or down. Goes last.
Lighthouse lamp|T|0|3:00 at 100 rpm after dark|Sweeps the arena. Your next move goes first.
Revolving door|G|0|60 s at 110 rpm|The next hit goes in and comes straight back out.
Ferris wheel|G|0|5:00 at 95 rpm|Your pet goes up. Can't be hit from the ground.
Big wheel|S|70|10:00 at 100 rpm|Hit, very slowly, very big.
Waltzer spin|T|0|60 s at 120 rpm|The foe is spun. Skips a round.
Tilt-a-whirl|T|0|90 s at 115 rpm|Both pets are dizzy. Moves go in random order.
Dodgems|G|0|60 s at 110 rpm, changing cadence|Dodges half the next hit.
Swingboats|T|0|2:00 at 100 rpm, power up and down|The foe feels sick. Its next move scores lower.
Helter skelter|S|55|60 s at 60 %, cadence over 110|Hit, spiralling down.
Coconut shy|M|0|3 × 10 s at 130 rpm|Throws three balls. Hits decide the prize.
Hook a duck|M|0|60 s at 110 rpm|Hooks a duck. Every duck is a different move.
Candy apple|T|0|60 s at 110 rpm at a fair|2 Grit back. Sticky.
Ghost train|M|0|5:00 at 100 rpm in the dark|Something jumps out. On someone's side.
Hall of mirrors|T|0|2:00 at 105 rpm|The foe sees five of your pet. Its next move hits the wrong one.
Fortune machine|M|0|60 s at 110 rpm|A card comes out. It says what happens.
Pinball flipper|S|45|10 × 3 s at 130 rpm|Hit, flipped.
Tilt|T|0|30 s at 130 rpm, wobbly|The foe's machine tilts. Its next move does nothing.
Arcade high score|S|80|A new best 1-minute cadence|Big hit. Three letters on the board.
Insert coin|M|0|60 s at 110 rpm|Costs 1 Grit. Plays a random move from the dex.
Game over|T|0|3 × 20 s at 130 rpm|The foe's pet under 10 % Legs goes out.
Extra life|G|0|5:00 at 100 rpm|Your pet out of legs gets 5 % back. Once.
Power-up|T|0|30 s at 130 rpm|Your next move does double.
Warp pipe|T|0|60 s at 120 rpm|Skips your pet to the next round.
Boss music|T|0|60 s at 115 rpm, rising|Your team does 10 more against a higher-level foe.
Credits roll|D|0|5:00 at 90 rpm|The credits roll. Your pet reads every name.
`,
  ],
  [
    'diesel',
    `
The two thousandth move|S|100|2,000 km in a year|Huge hit. Took a while to write.
Long story short|S|50|60:00 at 75 %|Hit. It was not short.
Are we nearly there|T|0|90:00 at 70 %|The foe asks too. It loses 1 Grit from asking.
Packed lunch|T|0|Eat on the bike after 2 hours|3 Grit back. Cheese and pickle.
Sat nav says left|M|0|60:00 on a planned route|Turns left. Something is down there.
Postcode of doom|M|0|A ride through a postcode you've never visited|Something there notices your pet.
Thermos|T|0|60:00 under 5 °C|2 Grit back, and steam.
Flask of soup|T|0|90:00 under 5 °C|Your team gets 2 Grit each. Tomato.
Wind chill|T|0|30:00 under 3 °C in wind|The foe's next move freezes. Goes last.
Weatherproof|G|0|2 hours in bad weather|Weather does nothing to your team this bout.
`,
  ],
  [
    'climb',
    `
Peak bagger|S|90|Three named summits in one ride|Big hit, three flags.
Trig bagging|T|0|Ride past a trig point|Your next move scores one step higher.
Zigzag trail|G|0|5:00 at 95 % on a zigzag road|Dodges half, taking the long way.
Rope ladder|S|50|6 × 30 s at 110 %|Hit, swinging.
Summit cairn stone|T|0|Reach a summit|Adds a stone. 1 Grit back.
`,
  ],
]
