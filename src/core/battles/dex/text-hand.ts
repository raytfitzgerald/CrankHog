// The move dex: the draft's own list past the 16 core moves. name|type|kind|power|ask|does
// Carried over word for word from the draft (crankhog.app/draftwork/pet-battles/), where every line was written by hand.
// Ray said put them all in (24 December 2026). Ids are made from names and are save keys: never rename a line's name.

export const HAND_MOVES = `
Attack off the front|sprint|Strike|85|20 s at 140 %, then 40 s at 105 %|Hit, then your pet can't be hit until the foe's next move lands twice.
Kick for the line|sprint|Strike|110|12 s flat out, last of the bout|Only usable when either pet is under 20 % Legs. Huge hit.
Track stand|sprint|Guard|0|Hold 20–40 rpm for 15 s without stopping|The foe's next Strike misses. Nobody knows how.
Lead-out|sprint|Trick|0|30 s at 120 %|Your next pet in gets a free Snap when it comes in.
Bike throw|sprint|Strike|50|5 s at 170 % or more|Hits for double if the foe was going to win this round.
Sling shot|sprint|Strike|70|40 s at 60 %, then 10 s at 160 %|Hit. Stronger the easier the first part was.
Jam|sprint|Strike|60|3 × 6 s at 160 %, 10 s easy between|Three small hits that each stop a Guard.
Gap shut|sprint|Trick|0|10 s at 140 %|Cancels the foe's Breakaway if it's coming.
Out of the saddle|sprint|Strike|55|10 s standing at 130 %|Hit. Your pet looks great doing it.
Sprinter's tantrum|sprint|Strike|95|15 s flat out, cadence over 110|Big hit, and your pet loses 5 % Legs from shouting.
Photo finish|sprint|Trick|0|8 s at 150 %|If both pets would go out this round, yours stays in on 1 %.
Hairpin exit|sprint|Strike|65|6 s at 160 % from under 60 rpm|Hit that goes first.
Town sign|sprint|Strike|60|10 s at 150 % at a random moment in the next minute|Hit. You don't get to choose when.
Bonk recovery|climb|Guard|0|90 s at 70 % right after any move|Foe's next hit only does a third.
Granny gear|climb|Guard|0|60 s at 90–100 %, under 60 rpm|Blocks a third, and your pet takes a little nap.
False flat|climb|Trick|0|2:00 at 95 %|The foe thinks it's winning. Its next move costs 3 Grit more.
Hors catégorie|climb|Strike|150|5:00 at 100–105 %, under 70 rpm|Takes two rounds to land. Then it really lands.
Summit sign selfie|climb|Trick|0|60 s at 105 %, then 10 s stopped|Heals nothing. Grants 1 Grit for the memories.
Wheel suck|climb|Guard|0|90 s at 75–85 %|Copies the foe's last Guard back at it.
Mountain goat|climb|Strike|85|3 × 30 s at 115 %, under 65 rpm|Hit, foe's Spin moves down a step.
Out of the hairpin|climb|Strike|60|15 s at 130 %, under 70 rpm|Hit that ignores Guard.
Cobbles|climb|Strike|70|60 s at 100 %, cadence never steady|Hit. The rougher your cadence, the bigger it is.
Stubborn mule|climb|Guard|0|3:00 at 90–95 %, under 65 rpm|Your pet can't be knocked out this round. It refuses.
Altitude|climb|Trick|0|4:00 at 90 %|Every Strike this bout costs both pets 1 more Grit. Thin air.
Grade crusher|climb|Strike|120|3:00 at 105 %, under 70 rpm|Big hit, ignores Guard.
Switchback squared|climb|Trick|0|6 × (10 s at 120 %, 10 s at 90 %)|Foe's Snap and Jump both down for 3 rounds.
Breakaway of one|diesel|Strike|100|5:00 at 95–100 %|Huge hit, but only if your pet is alone on your team.
Motorpace|diesel|Strike|80|3:00 at 90 %, power within 3 %|Hit. Can't miss.
Kettle on|diesel|Trick|0|2:00 at 75 %|At the start of the next round both pets have a cup of tea. Nothing else happens.
Rouleur|diesel|Strike|70|4:00 at 88–94 %|Hit, and 2 Grit back.
Freight train|diesel|Strike|130|8:00 at 92–98 %|Massive hit that grows each round it takes to land.
Echelon|diesel|Guard|0|2:00 at 80 %, smooth|Blocks half, and the foe's next Strike hits its own team a little.
Paceline|diesel|Guard|0|3 × 60 s at 90 %, 30 s at 70 %|Spread the next hit across your whole team.
Sweeper van|diesel|Trick|0|10:00 at 70 %|Brings a pet that's out of legs back with 10 %. Once a bout.
Time trial|diesel|Strike|110|10:00 at 95–100 %, alone|Huge hit. Nobody can Guard against a time trial.
Domestique|diesel|Guard|0|5:00 at 80–85 %|Your next pet in starts with full Grit.
Bottle run|diesel|Trick|0|2:00 at 85 %|Your team gets 2 Grit each. The domestique gets nothing.
Long way home|diesel|Strike|90|20:00 at 75–80 %|Hit. Has to be started 20 minutes before you need it.
Cadence storm|spin|Strike|120|3 × 10 s at 125 rpm|Three hits of 40.
Eggbeater|spin|Strike|60|20 s at 130 rpm|Hit, and your pet's ears flap.
Washing machine|spin|Trick|0|60 s at 110 rpm, then 60 s at 60 rpm|Shuffles the foe's moves. It has to pick blind next round.
Hummingbird|spin|Strike|55|45 s at 120 rpm or more|Hit that goes first.
Pedal stroke|spin|Guard|0|2:00 at 90–95 rpm, power within 3 %|Guard up for 3 rounds.
Spin class|spin|Strike|70|60 s at 100 rpm, standing for the last 20 s|Hit. A playlist starts in the arena.
Blender|spin|Strike|90|30 s at 130 rpm or more, 85 %|Big hit, but the foe's next hit on you is bigger too.
Fixie|spin|Trick|0|2:00 never under 80 rpm|Neither pet can Guard for 2 rounds. No brakes.
Velodrome|spin|Strike|100|3 × 45 s at 115 rpm, 90 %|Hit that comes back round once more next round.
Leg speed|spin|Trick|0|5 × 6 s at 140 rpm|Your next three moves go first.
Supple|spin|Guard|0|90 s at 100 rpm, 65 %|Your pet can't lose more than 15 % Legs from one hit this round.
Pedal flutter|spin|Strike|40|15 s at 140 rpm|Small hit that always lands clean.
Mystery box|sprint|Mystery|0|10 s at 150 %|Opens on landing. Could be anything.
Rummage|diesel|Mystery|0|3:00 at 80 %|Your pet rummages in its saddlebag and uses whatever it finds.
Wild card|spin|Mystery|0|30 s at 115 rpm|Uses a random move from every move in the dex.
Coin toss|climb|Mystery|0|60 s at 100 %|Heads: a 120 hit. Tails: your pet trips over the coin.
The thing in the hedge|climb|Mystery|0|2:00 at 95 %, under 70 rpm|Something comes out of the hedge. It might be on your side.
Fortune cookie|diesel|Mystery|0|2:00 at 85 %|Reads a fortune out loud. Sometimes the fortune is true.
Pocket lint|sprint|Mystery|0|8 s at 140 %|Throws pocket lint. Has a 1 in 50 chance of ending the bout.
Weather report|spin|Mystery|0|60 s at 100 rpm|Changes the arena's weather for 3 rounds. Rain helps Diesel, wind hurts Sprint.
Gearbox roulette|climb|Mystery|0|60 s at any power, cadence changing every 10 s|Rolls a type. Your next move counts as that type.
Lucky dip|diesel|Mystery|0|90 s at 80 %|Picks a pet from your field. It wanders into the arena for one round.
Unboxing|sprint|Mystery|0|15 s at 135 %|Opens a parcel. The crowd goes quiet.
Strava segment|climb|Mystery|0|Ride a segment you hold the top 10 on|If you set a best on it today, a 150 hit. If not, nothing, and everyone knows.
Unknown Kudos|sprint|Mystery|0|10 s at 150 %|A stranger gives your pet a kudos. Effect varies with how many friends you have.
Black box|spin|Mystery|0|60 s at 105 rpm|Its effect is only revealed after the bout. It did something. Probably.
Stare|sprint|Dud|0|10 s at 150 %|Your pet stares at the foe. The foe stares back. That's it.
Apologise|diesel|Dud|0|2:00 at 80 %|Your pet says sorry for something it didn't do.
Admire the view|climb|Dud|0|3:00 at 100 %, under 70 rpm|Your pet stops and looks at the view. Worth it.
Check the map|diesel|Dud|0|60 s at 85 %|Your pet checks a map. It is still in the arena.
Adjust saddle|climb|Dud|0|45 s at 95 %|Your pet adjusts its saddle by 2 mm. Feels better.
Lycra snap|sprint|Dud|0|6 s at 160 %|Snaps its own lycra. Ow.
Tan lines|spin|Dud|0|2:00 at 100 rpm|Your pet's tan lines become visible. The crowd notices.
Pose for the camera|sprint|Dud|0|10 s at 150 %|A camera flashes. Your pet looks fantastic.
Forget the bottle|diesel|Dud|0|90 s at 80 %|Your pet realises it left its bottle at home.
Clip out|climb|Dud|0|20 s at 110 %, then stop|Clips out, wobbles, clips back in.
Count the spokes|spin|Dud|0|3:00 at 95 rpm|Your pet counts its spokes. 32. Correct.
Wave at a cow|diesel|Dud|0|60 s at 75 %|Waves at a cow. The cow does not wave back.
Talk about gear|diesel|Dud|0|5:00 at 85 %|Your pet talks about its gear for a whole round. Nobody asked.
Ring the bell|spin|Dud|0|20 s at 110 rpm|Ding.
Dramatic sigh|climb|Dud|0|90 s at 100 %|A long sigh. The foe feels a little bad.
Upload to Strava|sprint|Dud|0|Any 8 s effort|Your pet tries to upload the bout. It fails, then succeeds twice.
Do a wheelie|sprint|Dud|0|5 s at 180 %|Does a wheelie. Lands it. Nothing changes but morale.
Read the comments|diesel|Dud|0|2:00 at 80 %|Your pet reads the comments. Big mistake.
Coffee stop|diesel|Trick|0|Stop pedalling for 60 s, any time in the next 10 minutes|Both pets skip a round. Comes with a pastry.
Mechanical|climb|Trick|0|Stop for 30 s|The foe has to wait. Is it really a mechanical? Nobody can prove it isn't.
Neutral zone|diesel|Guard|0|5:00 at 60–70 %|No Strikes for either pet for 2 rounds.
Feed zone|diesel|Trick|0|60 s at 70 %|Your pet grabs a musette. 3 Grit back.
Rain jacket|diesel|Guard|0|90 s at 80 %|Blocks the next weather effect, and a little of the next hit.
Aero tuck|sprint|Guard|0|30 s at 110 %, cadence over 100|Blocks a third. Looks fast.
Gel|sprint|Trick|0|10 s at 130 %|Your next Strike gets 20 power. Then the stomach.
Chain drop|climb|Trick|0|30 s at 100 %, then 10 s under 40 rpm|The foe's next move fails to engage.
Bunny hop|sprint|Guard|0|4 × 5 s at 150 %|Hops over the foe's next Strike. Half the time.
Peloton|diesel|Guard|0|4:00 at 80–88 %|Every pet on your team blocks a quarter for 2 rounds.
King of the mountains|climb|Strike|140|8:00 at 100–105 %|Huge hit, and your pet wears a polka dot hat for the rest of the bout.
Green jersey|sprint|Strike|90|5 × 10 s at 150 %|Hit, plus 10 for every Sprint move used this bout.
Lanterne rouge|diesel|Trick|0|Last place of the bout|Only usable when your team is losing. The next hit you land counts triple.
Yellow jersey|diesel|Strike|160|Win 5 rounds in a row first|Huge hit. The crowd stands up.
Bidon flick|sprint|Strike|30|6 s at 150 %|Small, rude hit.
Hand sling|sprint|Trick|0|10 s at 140 %|Your next pet in gets its first move for free.
Crosswind|diesel|Strike|85|3:00 at 95 %, power within 5 %|Hit that ignores Guard if it's windy.
Tailwind|spin|Trick|0|60 s at 105 rpm, 75 %|Your next two moves cost 2 Grit less.
Headwind|diesel|Trick|0|3:00 at 95 %|The foe's moves cost 2 more Grit for 2 rounds.
Pothole|climb|Trick|0|20 s at 115 %|The foe's next Spin move trips.
Cattle grid|spin|Strike|50|30 s at 120 rpm, rough|Hit. Your teeth rattle.
Descent|spin|Guard|0|2:00 at 50–60 %, cadence over 90|Rest. Your pet takes a quarter less damage for 2 rounds.
Hairpin bend|climb|Guard|0|60 s at 95 %, under 60 rpm|The foe's next Strike goes wide.
Gravel|climb|Strike|75|3:00 at 95 %, cadence rough|Hit. Leaves dust over everything.
Roundabout|spin|Trick|0|3 × 20 s at 110 rpm|Your next move goes first, second and third. Mostly first.
Traffic lights|sprint|Trick|0|Stop for 10 s, then 10 s at 160 %|Both pets wait a round. Then yours goes first.
School run|diesel|Strike|45|15:00 at 70 %|Light hit, but it happens every day.
Commute|diesel|Strike|60|20:00 at 70–80 %, outdoors|Hit, and it was free.
Rush hour|sprint|Strike|70|6 × 8 s at 150 %, 20 s stopped between|Six tiny hits.
Shop ride|diesel|Guard|0|30:00 at 65 %|Your team gossips. Guard up for the rest of the bout.
Café racer|sprint|Strike|80|15 s at 150 %, no later than the 20th minute|Hit. Then everyone stops for coffee.
Sunday best|diesel|Strike|90|60:00 ride on a Sunday|Big hit, and your pet's Legs come back 5 %.
Midnight special|spin|Strike|70|Any ride after midnight, 30 s at 115 rpm|Hit that goes first in the dark.
Dawn patrol|diesel|Strike|80|Ride before 6 am, 3:00 at 90 %|Hit, and the foe yawns.
Turbo trainer|diesel|Guard|0|60:00 indoors|Your pet's sweat floods the arena. The foe slips.
Zone two forever|diesel|Guard|0|90:00 at 60–70 %|Very little happens for a very long time. Then your pet can't lose Legs for a round.
Threshold blast|climb|Strike|150|2:00 at 100–105 %|150 power, ignores Guard.
Breakaway|sprint|Strike|130|15 s flat out, 90 % of your 90-day best|130 power, always goes first.
Second wind|diesel|Guard|0|2:00 at 75–85 %|Every pet on your team gets 40 % of its Legs back.
Wall of legs|climb|Guard|0|60 s at 105 %, under 70 rpm|Blocks every hit for 2 rounds.
Night shift|spin|Trick|0|60 s at 88–95 %|Foe can't score better than Clean for 2 rounds.
Ghost ride|spin|Mystery|0|60 s at exactly the power you did a year ago today|Last year's you turns up and does something.
Borrowed legs|diesel|Mystery|0|5:00 at a friend's FTP percentage|Uses a random move from a friend's pet.
Goose problem|sprint|Mystery|0|10 s at 160 %|A goose appears. It is not on anyone's side.
Do not press|spin|Mystery|0|Press it|Nobody has pressed it.
Sir Loin's blessing|diesel|Mystery|0|Ride with Sir Loin on the road for 10 minutes|Something wonderful happens. He won't say what.
Fill the bottle|diesel|Dud|0|60 s stopped|Your pet fills its bottle. Hydration is important.
Pump the tyres|climb|Dud|0|30 s stopped|Pumps to 80 psi. Perfect.
Fiddle with the computer|spin|Dud|0|20 s at 100 rpm|Changes the screen to a different screen.
Pretend to have a puncture|climb|Dud|0|Stop for 20 s|Nobody believes it.
Thumbs up|sprint|Dud|0|5 s at 150 %|A thumbs up. It means a lot.
`
