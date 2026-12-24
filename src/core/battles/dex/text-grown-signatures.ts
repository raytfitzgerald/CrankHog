// The own moves of the Hoggeymon you can only grow (text-grown.ts), four each, and of the ten first stages that came with
// them. Written by hand; an effect is said in the same words every time (moves.ts effectsOf reads them). Each line:
// id>name|kind|power|ask|does. Ids are made from names and are save keys: never rename a line's name.

export const GROWN_SIGNATURES = `
postmaster>Second class post|S|50|40 s at 98 rpm|It gets there. Eventually. In the ribs.
postmaster>Sorry we missed you|G|0|45 s at 95–100 rpm|It was in. It watched you leave the card. Blocks half the next hit.
postmaster>Signed for|T|0|40 s at 102 rpm|It needs a name and a date, right now, mid-bout. Foe’s next move costs 2 more Grit.
postmaster>Express delivery|S|75|20 s at 114 rpm|Before nine or your money back. Goes first.
peregrand>From the clouds|S|105|15 s at 118 rpm, then 30 s at 104 rpm|You hear the whistle after it lands. Goes first.
peregrand>Town square no more|T|0|45 s at 100–105 rpm|It remembers every sandwich it was chased away from. Punch up.
peregrand>Wing over|G|0|50 s at 98–103 rpm|Folds up small. There is nothing there to aim at. Takes half damage, and 2 Grit back.
peregrand>Kingdom of ledges|S|120|60 s at 106 rpm|Every rooftop you can see is its rooftop. Ignores a Guard.
frankfurther>Front half attack|S|55|12 s at 140 %|The back half will be along shortly.
frankfurther>Back half attack|S|70|2 × 8 s at 145 %, 14 s easy between|Here it is. Hits twice.
frankfurther>Under the sofa|G|0|40 s at 85 %|Most of it fits. Blocks half the next hit.
frankfurther>Long goodbye|T|0|45 s at 88 %|It is still leaving. It has been leaving for a minute. Foe’s Snap down.
daschhund>Full runway|S|125|8 s at 130 %, then 12 s at 165 %|Nose to tail takes four seconds. Get clear.
daschhund>Low and lower|G|0|45 s at 88 %|It rides under the wind, and under the hit. Takes half damage, and 2 Grit back.
daschhund>Scent of the line|T|0|30 s at 105 %|It can smell a finish from eleven kilometres. Snap up.
daschhund>Pack of one|S|100|3 × 8 s at 150 %, 14 s easy between|Long enough to surround you alone. Foe’s Guard down.
pinchpress>A hundred psi|S|60|50 s at 96 %, under 70 rpm|Firm. Very firm. Ping.
pinchpress>Valve open|T|0|45 s at 92 %, under 70 rpm|Pssss. That was yours. Foe’s Punch down.
pinchpress>Sideways out of it|G|0|60 s at 88 %, under 70 rpm|It was never where the front of it was pointing. Blocks half the next hit.
pinchpress>Big claw, little claw|S|80|2 × 20 s at 106 %, 15 s easy between|One to hold you, one to make the point. Hits twice.
crustacean>Shut like a vice|S|120|45 s at 108 %, under 70 rpm|Three turns past tight. Foe’s Guard down.
crustacean>Tide mark|G|0|75 s at 90 %, under 70 rpm|The sea has been trying for years. Sends back a quarter of the hit.
crustacean>Hold the seabed|T|0|60 s at 92 %, under 70 rpm|Eight legs down. Nothing moves it but it. Guard up.
crustacean>Claw over claw|S|105|60 s at 100 %, under 70 rpm|It climbs the wall the way it climbs everything: slowly, then onto you. Ignores a Guard.
sinkhole>Pothole barrier|T|0|60 s at 90 %, under 70 rpm|There is a barrier. There is always a barrier now. Foe’s Snap down.
sinkhole>Straight down|S|115|50 s at 106 %, under 70 rpm|One wheel, then the other, then the bus.
sinkhole>Filled in, badly|G|0|70 s at 88 %, under 70 rpm|A bit of tarmac and a wave. Holds, somehow. Guard up.
sinkhole>From underneath|S|100|40 s at 104 %, under 70 rpm|You did wonder what was down there. Ignores a Guard.
wheelbaron>Come through|S|70|75 s at 92 %|It says it to you. It has never once done it.
wheelbaron>After you, I insist|G|0|75 s at 84 %|Somebody else takes the wind. Somebody is you. Takes half damage, and 2 Grit back.
wheelbaron>Free ride|T|0|60 s at 86 %|A hundred watts saved is a hundred watts eaten. A quarter of its Legs back.
wheelbaron>Round you on the line|S|105|50 s at 88 %, then 15 s at 125 %|Forty kilometres of nothing and then this.
galehare>Ears back|G|0|70 s at 86 %|Half the frontal area, all of the attitude. Guard up.
galehare>The wind is with me|S|85|70 s at 93 %|It has an arrangement.
galehare>Dust to dust|T|0|60 s at 88 %|It used to live under a trainer. It has not forgotten the smell. Foe’s Punch down.
galehare>March the whole field|S|100|2 × 35 s at 98 %, 15 s easy between|One gust to split them, one to finish. Hits twice.
laundrat>Twelve hundred revs|S|60|15 s at 140 %|Twelve hundred revs with your arm in it.
laundrat>Hot wash|S|80|2 × 10 s at 145 %, 15 s easy between|Sixty degrees. You will come out smaller. Hits twice.
laundrat>Softener|T|0|40 s at 88 %|Lovely smell. Terrible fight. Foe’s Punch down.
laundrat>One left over|G|0|45 s at 86 %|There is always one left over. It hides behind it. Blocks half the next hit.
goldenpresta>Tiny lock nut|T|0|40 s at 98 rpm|Quarter of a turn. You are not going anywhere. Foe’s Snap down.
goldenpresta>Bent it again|S|65|25 s at 110 rpm|You always bend it.
goldenpresta>Gold standard|G|0|45 s at 95–100 rpm|The hit slides off and leaves no mark. Guard up.
goldenpresta>Full pressure|S|85|15 s at 112 rpm, then 25 s at 106 rpm|All of it, through a hole two millimetres wide. Ignores a Guard.
feltgiant>Static|S|55|30 s at 108 rpm|A jumper, a carpet, a door handle. Goes first.
feltgiant>Warm pile|T|0|50 s at 94 rpm|Straight out of the drum. Lie down in it. A quarter of its Legs back.
feltgiant>Clogged|T|0|45 s at 100 rpm|Something soft has got into everything. Foe’s next move costs 2 more Grit.
feltgiant>Tumble dry high|S|90|2 × 25 s at 111 rpm, 15 s easy between|Round, thud. Round, thud. Hits twice.
queenwatt>Salt sting|S|65|10 s at 150 %|Tastes like a hundred intervals.
queenwatt>The hive counts you in|T|0|30 s at 100 %|Three. Two. Snap up.
queenwatt>Royal jelly|T|0|45 s at 86 %|Do not read the label. A quarter of its Legs back.
queenwatt>Swarm to the line|S|95|3 × 8 s at 155 %, 12 s easy between|All of them, all at once, all furious. Foe’s Guard down.
undermiller>Pit prop|G|0|60 s at 88 %, under 70 rpm|A timber, a grunt, a very low ceiling. Blocks half the next hit.
undermiller>Chamois off|T|0|45 s at 90 %, under 70 rpm|It has dug through worse than you. Foe’s Punch down.
undermiller>Paw over paw down|S|75|60 s at 98 %, under 70 rpm|Two paws, one gear.
undermiller>Daylight|S|95|40 s at 107 %, under 70 rpm|It comes up exactly where you are standing. Goes first.
reelmoth>Tug the loose end|S|60|30 s at 106 rpm|Tug the loose end. Go on.
reelmoth>End plug|G|0|40 s at 96–101 rpm|A small rubber thing. It is always missing, except now. Blocks half the next hit.
reelmoth>Wrap you up|T|0|45 s at 100 rpm|Under, over, under, and a bit of tape to finish. Foe’s Snap down.
reelmoth>Double wrapped|S|90|2 × 20 s at 114 rpm, 15 s easy between|Extra grip, extra slap. Hits twice.
bonkquake>Lights out|S|75|60 s at 95 %|One minute you are fine.
bonkquake>Everything I have left|S|105|40 s at 90 %, then 30 s at 106 %|It is not much. It is all of it.
bonkquake>Emergency biscuit|T|0|60 s at 80 %|Found in a jersey pocket from last spring. A quarter of its Legs back.
bonkquake>Seeing double|G|0|60 s at 85 %|You hit the other one. Blocks half the next hit.
nightderby>Elbow out|S|60|25 s at 108 rpm|Perfectly legal. Look it up.
nightderby>Mirror ball|T|0|45 s at 102 rpm|A thousand little lights and none of them you. Foe’s Punch down.
nightderby>Whip round|S|90|40 s at 106 rpm, then 10 s at 118 rpm|Grab a wing, let go at the top of the bend. Goes first.
nightderby>Up on the ceiling|G|0|50 s at 95–100 rpm|It is on the ceiling. You are not. Takes half damage, and 2 Grit back.
burnmark>Hour five|S|80|75 s at 94 %, under 70 rpm|You felt it at hour two. You said nothing.
burnmark>Rub it in|T|0|60 s at 90 %, under 70 rpm|Slowly. Then a bit more slowly. Foe’s Guard down.
burnmark>Stand up and shuffle|G|0|60 s at 88 %, under 70 rpm|A small, dignified adjustment. Guard up.
burnmark>Third day running|S|100|60 s at 102 %, under 70 rpm|It was sore on Friday.
segmentbaron>Tailwind attempt|S|75|20 s at 138 %|It checked the forecast for nine days.
segmentbaron>Flag it|T|0|35 s at 95 %|That was obviously a car. Foe’s next move costs 2 more Grit.
segmentbaron>Local legend|G|0|45 s at 88 %|It has done this one four hundred times. Guard up.
segmentbaron>Take the crown|S|100|15 s at 125 %, then 10 s at 160 %|You will get the email in about a minute. Goes first.
grandnome>On the beat|S|70|45 s at 100 rpm|Tick.
grandnome>Off the beat|S|85|2 × 18 s at 114 rpm, 15 s easy between|Tick, tick. Hits twice.
grandnome>Hold the tempo|T|0|60 s at 95–100 rpm|The whole room starts breathing in time. Snap up.
grandnome>Dead stop|G|0|50 s at 98–103 rpm|Silence is also a beat. Sends back a quarter of the hit.
moraine>Loose surface|T|0|60 s at 90 %, under 70 rpm|The ground has other plans. Foe’s Snap down.
moraine>Spit stones|S|70|3 × 12 s at 112 %, 15 s easy between|One, two, windscreen.
moraine>Belly to the ground|G|0|75 s at 86 %, under 70 rpm|Low, flat, wide and unbothered. Takes half damage, and 2 Grit back.
moraine>Tail of a landslide|S|100|55 s at 104 %, under 70 rpm|The front of it walked past ages ago. Foe’s Guard down.
emperorpuddle>Royal belly slide|S|75|70 s at 92 %|Dignity is for land.
emperorpuddle>Imperial huddle|G|0|75 s at 84 %|Ten thousand subjects, one warm spot, his. Guard up.
emperorpuddle>Stand on my feet|T|0|60 s at 82 %|It is what he does for the ones he likes. A quarter of its Legs back.
emperorpuddle>The deep end|S|100|60 s at 100 %|It only looked shallow.
sealantshell>Self healing|T|0|60 s at 88 %, under 70 rpm|Shake well. Rotate. Ignore the puddle. A quarter of its Legs back.
sealantshell>Tubeless burp|S|70|45 s at 100 %, under 70 rpm|The noise is worse than the damage. The damage is also bad.
sealantshell>Plugged|G|0|70 s at 88 %, under 70 rpm|Shove a bacon strip of rubber in and carry on. Sends back a quarter of the hit.
sealantshell>Rim to the ground|S|95|60 s at 102 %, under 70 rpm|It rode home like this once. Uphill.
voleplayer>Lag|T|0|45 s at 100 rpm|It is somewhere else by the time you see it. Foe’s Snap down.
voleplayer>Weight doping|S|70|30 s at 110 rpm|Read the profile again. Slowly.
voleplayer>Disconnect|G|0|45 s at 96–101 rpm|It was never in this ride. Takes half damage, and 2 Grit back.
voleplayer>Saved power-up|S|95|15 s at 118 rpm, then 20 s at 110 rpm|It had been saving that. Goes first.
runawaybunch>Smooth turns|S|75|75 s at 92 %|One does thirty seconds. Then another one does.
runawaybunch>Cliff ahead|G|0|70 s at 85 %|Everybody stops. This is new. Blocks half the next hit.
runawaybunch>All together now|T|0|60 s at 88 %|You can hear them counting. Punch up.
runawaybunch>Full gas, no brakes|S|100|2 × 35 s at 98 %, 15 s easy between|A small brown blur, and then the rest of it. Hits twice.
regatta>Bread tax|T|0|60 s at 86 %|Hand it over and nobody gets quacked. Foe’s Punch down.
regatta>In formation|G|0|75 s at 84 %|Try hitting just one of them. Guard up.
regatta>Wake wash|S|75|70 s at 93 %|Four small boats, one large wave.
regatta>Regatta day|S|105|45 s at 90 %, then 30 s at 105 %|Somebody fired the starting pistol. They were ready.
slumberjack>Eleven hours|T|0|75 s at 76 %|And a nap on top. A quarter of its Legs back.
slumberjack>Do not wake it|S|110|60 s at 100 %|You woke it.
slumberjack>Horizontal|G|0|80 s at 78 %|You cannot knock over what is lying down. Takes half damage, and 2 Grit back.
slumberjack>Sleepwalk|S|95|75 s at 92 %|It has no idea it is winning. Ignores a Guard.
trampolinx>Both wheels up|S|75|6 s at 170 %|No run-up. Just up. Goes first.
trampolinx>Over your head|G|0|35 s at 85 %|You hit where it was. It says hello from up there. Blocks half the next hit.
trampolinx>Hang time|T|0|40 s at 90 %|It can read a magazine up here. Snap up.
trampolinx>Come down hard|S|105|10 s at 130 %, then 8 s at 175 %|Everything that goes up.
twentyoneturns>Turn seven|S|80|45 s at 104 %, under 70 rpm|There is an orange crowd on it. They are not on your side.
twentyoneturns>Coil the road|T|0|60 s at 92 %, under 70 rpm|You passed that tree already. Foe’s Snap down.
twentyoneturns>Inside line|S|110|60 s at 104 %, under 70 rpm|Steepest way round, shortest way through. Ignores a Guard.
twentyoneturns>Kilometre to go|G|0|75 s at 88 %, under 70 rpm|The sign says one. The sign lies. Guard up.
nachtlicht>Last and lit|S|75|75 s at 90 %|Somebody has to be. It chose to.
nachtlicht>Wait for me|T|0|60 s at 84 %|Nobody gets left. That is the whole job. A quarter of its Legs back.
nachtlicht>Glow of shame|T|0|60 s at 88 %|It is a very bright light and it is pointing at you. Foe’s Guard down.
nachtlicht>Inside the time cut|S|105|50 s at 92 %, then 25 s at 108 %|With four seconds to spare. As planned.
grandhaunt>Boo, but kindly|T|0|60 s at 88 %|It feels terrible about this. Foe’s Punch down.
grandhaunt>Walk through you|S|105|70 s at 96 %|Cold for a second, then very cold. Ignores a Guard.
grandhaunt>Unfinished business|G|0|75 s at 84 %|It cannot leave until this bout is over either. Takes half damage, and 2 Grit back.
grandhaunt>Every light in the house|S|115|45 s at 92 %, then 30 s at 106 %|On, off, on, off, on.
finalkilometre>Under the arch|S|75|15 s at 140 %|From here it is only legs.
finalkilometre>Fox in the bunch|T|0|35 s at 95 %|Third wheel, on the left, looking innocent. Snap up.
finalkilometre>Jersey open, zip up|G|0|40 s at 86 %|Presentable for the photo, and quite hard to hit. Blocks half the next hit.
finalkilometre>The last thousand metres|S|110|20 s at 112 %, then 12 s at 160 %|Sixty seconds. It takes forty. Goes first.
coffinbeak>Nose on the stem|G|0|45 s at 84 %|Nothing to see, nothing to hit. Takes half damage, and 2 Grit back.
coffinbeak>Ninety an hour|S|80|25 s at 128 %|The beak arrives and then there is some bird.
coffinbeak>Not allowed|S|100|2 × 10 s at 155 %, 15 s easy between|The rule has a picture of it. Foe’s Guard down.
coffinbeak>Bill the wind|T|0|40 s at 92 %|It cuts a hole and lives in it. Snap up.
scarabdisc>Whum|S|80|25 s at 125 %|There it is again.
scarabdisc>Side wind|T|0|40 s at 90 %|It moves over a lane. So do you. Foe’s Snap down.
scarabdisc>Full carbon|G|0|45 s at 86 %|Tap it. Go on. Expensive, isn’t it. Sends back a quarter of the hit.
scarabdisc>Roll the sun up|S|110|15 s at 120 %, then 12 s at 160 %|Every morning, dead on time, flat out.
oracleparrot>Repeat that|S|75|45 s at 103 rpm|It repeats it. It repeats it. It repeats it.
oracleparrot>Leaked tactics|T|0|45 s at 100 rpm|It knows who is going on the next climb. Foe’s Guard down.
oracleparrot>Static on the line|G|0|45 s at 97–102 rpm|Say again? You are breaking up. Blocks half the next hit.
oracleparrot>Go go go go|S|105|15 s at 112 rpm, then 20 s at 118 rpm|Four words. Same word. Goes first.
quillwall>Nobody through|G|0|80 s at 84 %|The road is full. Sends back a quarter of the hit.
quillwall>Bristle|S|90|70 s at 95 %|All at once and in every direction.
quillwall>Elbows|T|0|60 s at 90 %|It is only tapping you. Repeatedly. Foe’s Punch down.
quillwall>The bunch closes|S|115|40 s at 94 %, then 35 s at 104 %|There was a gap. There was.
banquetbandit>Musette swipe|S|85|65 s at 95 %|Over the shoulder and gone.
banquetbandit>Second lunch|T|0|70 s at 80 %|And a small coffee. A quarter of its Legs back.
banquetbandit>Mask on|G|0|70 s at 85 %|It could have been anyone. It could have been a cat. Blocks half the next hit.
banquetbandit>Clean out the car|S|110|50 s at 92 %, then 25 s at 108 %|Gels, cakes, spare wheel, the driver’s hat. Foe’s next move costs 2 more Grit.
perpetualshell>Same again|S|90|80 s at 93 %|And again.
perpetualshell>Just under the line|T|0|75 s at 88 %|One watt less than trouble. Guard up.
perpetualshell>Shut the lid|G|0|80 s at 82 %|It does this mid-effort. Its watts do not change. Takes half damage, and 2 Grit back.
perpetualshell>Caught you, hare|S|110|80 s at 98 %|It always was going to. That is the story.
wattquake>Horn on|S|110|10 s at 170 %|Straight line only. It is a long horn.
wattquake>Ground shakes|T|0|30 s at 110 %|You feel it in your bottle cage. Foe’s Guard down.
wattquake>Hide like a door|G|0|45 s at 86 %|A big door. A barn door. Guard up.
wattquake>Two thousand|S|135|6 s at 140 %, then 8 s at 180 %|It says so on the screen. The screen has gone.
pendulumsteed>Lap by lap|S|90|80 s at 93 %|Seventeen seconds. Seventeen seconds. Seventeen seconds.
pendulumsteed>Minute fifty-one|T|0|75 s at 90 %|This is where it hurts, and it knows the way. Punch up.
pendulumsteed>Bell on the last lap|S|120|60 s at 96 %, then 20 s at 112 %|It never needed the bell.
pendulumsteed>Clock stands still|G|0|80 s at 84 %|For everyone but the horse. Takes half damage, and 2 Grit back.
wallbasilisk>Stone legs|T|0|45 s at 102 rpm|From the knee down, for now. Foe’s Snap down.
wallbasilisk>The stare|S|105|50 s at 106 rpm|It blinks once an hour.
wallbasilisk>Shed the crown|G|0|50 s at 98–103 rpm|It grows another. It has a drawer. Sends back a quarter of the hit.
wallbasilisk>Kilometre one-sixty|S|125|30 s at 108 rpm, then 20 s at 116 rpm|You know the one. Ignores a Guard.
monsoonewt>Cold drop down the collar|S|60|60 s at 92 %|One cold drop, perfectly placed.
monsoonewt>Bin bag jacket|G|0|70 s at 85 %|Three holes and some dignity. Guard up.
monsoonewt>Rooster tail|T|0|50 s at 90 %|Straight off the back wheel, into your open mouth. Foe’s Punch down.
monsoonewt>Sideways rain|S|95|70 s at 95 %|Nobody has a word for how wet this is.
peasouper>Hand out in front|T|0|45 s at 100 rpm|Feels like a hedge. Is a hedge. Foe’s Snap down.
peasouper>Grey on grey|G|0|50 s at 95–100 rpm|It is roughly over there somewhere. Takes half damage, and 2 Grit back.
peasouper>Foghorn|S|75|30 s at 107 rpm|Low, long and right behind you.
peasouper>Out of nowhere|S|100|20 s at 115 rpm, then 20 s at 108 rpm|It was here all along. Goes first.
galegull>Chip theft|T|0|30 s at 98 %|Hot, salted, gone. Foe’s next move costs 2 more Grit.
galegull>Gust|S|60|12 s at 145 %|It leaned. You swerved.
galegull>Hang on the wind|G|0|45 s at 85 %|Not moving a feather. It is almost rude. Blocks half the next hit.
galegull>Force ten|S|100|3 × 8 s at 152 %, 15 s easy between|Hold your hat. Not that hat. That is gone.
meltdownlizard>Hot air shimmer|G|0|60 s at 88 %, under 70 rpm|You are aiming at hot air. Takes half damage, and 2 Grit back.
meltdownlizard>Sticky road|T|0|60 s at 90 %, under 70 rpm|Your tyres are making a noise like tape. Foe’s Snap down.
meltdownlizard>Forty in the shade|S|85|60 s at 98 %, under 70 rpm|There is no shade.
meltdownlizard>Melt the switchback|S|110|50 s at 106 %, under 70 rpm|It was a bend this morning. Foe’s Guard down.
permafrost>Numb hands|T|0|60 s at 88 %|Try to change gear. Go on. Foe’s Punch down.
permafrost>It was only wet|S|80|50 s at 94 %|You looked straight at it and it still worked. Foe’s Snap down.
permafrost>Fourth pair of gloves|G|0|75 s at 84 %|It cannot feel that. It cannot feel anything. Guard up.
permafrost>Deep freeze|S|105|60 s at 100 %|It starts at the toes and it has a plan.
hailmarshal>Golf ball|S|75|40 s at 104 %, under 70 rpm|That is how the news measures them.
hailmarshal>Dent every car|S|100|3 × 12 s at 112 %, 15 s easy between|All down one side of the street. Foe’s Guard down.
hailmarshal>Under the bus shelter|G|0|70 s at 86 %, under 70 rpm|There is room for one. It is a big one. Blocks half the next hit.
hailmarshal>Tin roof|T|0|60 s at 90 %, under 70 rpm|Nobody can hear themselves think. Foe’s next move costs 2 more Grit.
doublerainbow>Seven stripes|S|80|40 s at 106 rpm|One for each day you will feel it.
doublerainbow>All the way across|T|0|45 s at 101 rpm|It is so beautiful that you forget to pedal. Foe’s Guard down.
doublerainbow>Pot of gold|T|0|50 s at 96–101 rpm|There is one. It drank it. A quarter of its Legs back.
doublerainbow>Second arch|S|115|2 × 22 s at 115 rpm, 15 s easy between|You thought there was only the one. Hits twice.
thundercolossus>One elephant|S|95|10 s at 160 %|Two eleph Goes first.
thundercolossus>Smell of tin|T|0|35 s at 95 %|Every hair on your arms agrees with it. Punch up.
thundercolossus>Anvil cloud|G|0|45 s at 88 %|Eleven kilometres high and flat on top. Sends back a quarter of the hit.
thundercolossus>Direct strike|S|130|6 s at 150 %, then 10 s at 170 %|We will still not say well done.
blizzardangel>Hush|T|0|60 s at 86 %|All the sound goes out of the world. Foe’s Snap down.
blizzardangel>White wings|G|0|75 s at 84 %|You could sleep in there. Do not sleep in there. Guard up.
blizzardangel>Powder day|S|85|75 s at 93 %|Knee deep, then hip deep.
blizzardangel>Fall on them softly|S|110|60 s at 100 %|And on them. And on them. Foe’s Guard down.
sirocco>Two hours of this|S|85|30 s at 115 %|And it was going to be a tailwind home.
sirocco>Turn with you|T|0|35 s at 95 %|You changed direction. How funny, so did it. Foe’s Snap down.
sirocco>Sand in the coat|G|0|45 s at 86 %|It hit something. It was mostly Sahara. Sends back a quarter of the hit.
sirocco>Door off the shed|S|110|10 s at 140 %, then 10 s at 160 %|It is in the next village.
lunarmonarch>Silver hour|T|0|45 s at 98 rpm|Everything goes silver and slightly too quiet. A quarter of its Legs back.
lunarmonarch>Pull of the tide|T|0|45 s at 102 rpm|You are leaning towards it. You cannot help it. Foe’s next move costs 2 more Grit.
lunarmonarch>Dust of the wings|S|70|35 s at 106 rpm|It gets in the drivetrain.
lunarmonarch>Full and low|S|105|50 s at 104 rpm, then 10 s at 118 rpm|So close you could touch it. It touches you.
wideawowl>Ceiling stare|S|85|45 s at 103 rpm|Hours of it.
wideawowl>What was that noise|T|0|45 s at 100 rpm|Nothing. It was nothing. Was it? Foe’s Punch down.
wideawowl>Give up and ride|S|115|20 s at 110 rpm, then 25 s at 116 rpm|If nobody is sleeping, nobody is safe.
wideawowl>Head right round|G|0|50 s at 98 rpm|It saw that coming. It sees everything coming. Sends back a quarter of the hit.
sunlark>Up before your alarm|S|70|12 s at 150 %|You were not even up. Goes first.
sunlark>One bird chorus|T|0|35 s at 95 %|It is one bird. It sounds like forty. Foe’s next move costs 2 more Grit.
sunlark>Worth getting up for|T|0|40 s at 86 %|It is worth getting up for. Once. A quarter of its Legs back.
sunlark>Drag the sun up|S|105|20 s at 118 %, then 12 s at 155 %|It is heavier than it looks.
lighthousecrab>Dip your beam|T|0|60 s at 90 %, under 70 rpm|Dip it. Dip it, please. Foe’s Punch down.
lighthousecrab>Two thousand lumens|S|75|50 s at 102 %, under 70 rpm|You are looking at the road. It is looking at you.
lighthousecrab>Seventy-one steps up|G|0|70 s at 86 %, under 70 rpm|Nobody has ever reached the lamp. Guard up.
lighthousecrab>Rocks here|S|105|55 s at 106 %, under 70 rpm|It did try to warn you. Foe’s Guard down.
owlcatcher>Half a dream|T|0|60 s at 84 %|It keeps the good half. Foe’s Punch down.
owlcatcher>Night churr|S|80|70 s at 92 %|Nobody has ever found where it is coming from.
owlcatcher>Eyes nearly shut|G|0|75 s at 82 %|It is a log. You are hitting a log. Takes half damage, and 2 Grit back.
owlcatcher>Lid off|S|115|55 s at 96 %, then 15 s at 112 %|All of them at once, and yours is in there.
cadulathegrand>Good evening, neck|T|0|45 s at 101 rpm|It is, for one of you. Foe’s Snap down.
cadulathegrand>Rise at ninety|S|90|45 s at 98–103 rpm|Smoothly, from a horizontal position, arms crossed.
cadulathegrand>Mist and a cape|G|0|50 s at 97 rpm|There was a bat there. There was definitely a bat. Takes half damage, and 2 Grit back.
cadulathegrand>Hundred and ten a minute|S|125|30 s at 110 rpm, then 20 s at 116 rpm|Your pulse. It can hear it. Ignores a Guard.
overtimeghost>Reply to everybody|T|0|60 s at 86 %|Four hundred people know now. Foe’s next move costs 2 more Grit.
overtimeghost>Working late|S|75|75 s at 90 %|Still here. Still here. Still here.
overtimeghost>Out of office till Monday|G|0|75 s at 82 %|It will respond to your hit on Monday. Blocks half the next hit.
overtimeghost>The last train|S|105|50 s at 92 %, then 25 s at 106 %|It is leaving. It is always leaving.
nebulasnail>Light years|S|90|60 s at 102 rpm|It set off before you were born. It has just landed.
nebulasnail>Goes round twice|G|0|50 s at 96–101 rpm|The hit goes round it, twice, and comes home. Sends back a quarter of the hit.
nebulasnail>Slow and very large|T|0|50 s at 98 rpm|You have never felt so far from anything. Foe’s Guard down.
nebulasnail>Star nursery|S|125|25 s at 112 rpm, then 20 s at 118 rpm|Something in there has just switched on.
summitibex>Kick off the bend|S|60|50 s at 98 %, under 70 rpm|Four hooves, one very small ledge.
summitibex>Straight up the inside|S|90|45 s at 106 %, under 70 rpm|Twenty per cent, in the gutter, chewing. Ignores a Guard.
summitibex>Balance on nothing|G|0|60 s at 88 %, under 70 rpm|There is a ledge there. There must be. Guard up.
summitibex>King of ten|T|0|60 s at 90 %, under 70 rpm|It counts them out loud so you know how many are left. Foe’s Punch down.
gradientgiant>Twenty-two per cent|S|80|45 s at 106 %, under 70 rpm|Front wheel light, back wheel worried.
gradientgiant>Move the sign|T|0|60 s at 90 %, under 70 rpm|Only two hundred metres to go, it says here. Foe’s next move costs 2 more Grit.
gradientgiant>Sit on the road|G|0|75 s at 86 %, under 70 rpm|It is a steep road with an ogre on it. Guard up.
gradientgiant>Wall of a village|S|110|50 s at 108 %, under 70 rpm|There are people watching from both sides.
stormpuffin>Eleven sprats|S|80|55 s at 100 %, under 70 rpm|Eleven sprats, sideways, all of them cross.
stormpuffin>A third less air|T|0|60 s at 90 %, under 70 rpm|There is a third less of it. It took it. Foe’s next move costs 2 more Grit.
stormpuffin>Cliff nest|G|0|70 s at 86 %, under 70 rpm|You would have to want it very badly. Guard up.
stormpuffin>All hands|S|110|50 s at 108 %, under 70 rpm|The whole colony comes over the col at once. Foe’s Guard down.
bigringtitan>Forty-two rpm|S|85|75 s at 95 %, under 70 rpm|Its knees filed a complaint. It has no knees.
bigringtitan>Grind on|T|0|75 s at 92 %, under 70 rpm|It gets there. That is the bad news. Punch up.
bigringtitan>Too thick to stop|G|0|75 s at 85 %, under 70 rpm|You hit it. It is still arriving. Takes half damage, and 2 Grit back.
bigringtitan>Crush the ramp|S|110|60 s at 104 %, under 70 rpm|One pedal stroke. Then, in a while, another.
stoopdove>Chin on the bar|G|0|45 s at 85 %|There is no bird, there is only a line. Takes half damage, and 2 Grit back.
stoopdove>No brakes, just faith|S|85|20 s at 135 %|They were there. It simply did not touch them. Goes first.
stoopdove>Olive branch delivery|T|0|40 s at 88 %|It drops it off on the way past. A quarter of its Legs back.
stoopdove>Terminal velocity|S|120|8 s at 150 %, then 10 s at 172 %|Beyond here it cannot fall any quicker. It tries.
grandtourtitan>Third pass of five|S|90|75 s at 95 %, under 70 rpm|The café at the bottom was a mistake.
grandtourtitan>Cut-off time|T|0|60 s at 90 %, under 70 rpm|It stands in the road and looks at its wrist. Foe’s Snap down.
grandtourtitan>Built of climbs|G|0|80 s at 86 %, under 70 rpm|Three thousand metres of it, stacked. Sends back a quarter of the hit.
grandtourtitan>The last wall|S|130|60 s at 106 %, under 70 rpm|It saved the steep one for the end.
falsesummit>Nearly there|T|0|60 s at 88 %|It has said this eight times. Foe’s Punch down.
falsesummit>One more rise|S|80|75 s at 93 %|And behind it, look, another one.
falsesummit>Looks flat to me|G|0|75 s at 84 %|You swing at the horizon. The horizon tilts. Blocks half the next hit.
falsesummit>There it is|S|105|50 s at 94 %, then 25 s at 106 %|It was behind you. Foe’s Guard down.
komunderlord>Tunnel to the banner|S|80|55 s at 102 %, under 70 rpm|It never saw the climb. It counted anyway.
komunderlord>Ten points on offer|T|0|60 s at 90 %, under 70 rpm|You wanted them. It wanted them more. Foe’s next move costs 2 more Grit.
komunderlord>Hill on its back|G|0|75 s at 86 %, under 70 rpm|There is a whole mountain in the way. Guard up.
komunderlord>Up through the paint|S|105|45 s at 107 %, under 70 rpm|The line cracks. A paw comes out. Goes first.
funicat>Next cabin in four minutes|T|0|60 s at 86 %|You will just have to wait there. Foe’s Snap down.
funicat>Eight persons maximum|S|85|75 s at 93 %|Or one of it.
funicat>Doors closing|G|0|75 s at 84 %|Mind your fingers. Mind the hit. Blocks half the next hit.
funicat>Cable snap|S|115|40 s at 92 %, then 30 s at 106 %|That is a noise you never want to hear.
turbojerboa>Thousand watt hop|S|75|6 s at 175 %|Up. Goes first.
turbojerboa>Wobbling air|G|0|35 s at 85 %|The air behind it is wobbling. So are you. Blocks half the next hit.
turbojerboa>Relight|T|0|25 s at 110 %|There is a click, and then there is a very big noise. Punch up.
turbojerboa>Sound barrier|S|115|8 s at 150 %, then 8 s at 180 %|It heard that later.
peakzilla>Five seconds of fame|S|65|5 s at 180 %|It was all over before the photo.
peakzilla>Scream at the screen|T|0|25 s at 110 %|The number went up. It may be connected. Punch up.
peakzilla>Chest out|G|0|40 s at 86 %|Fluffed up to nine times its size. Guard up.
peakzilla>New all-time best|S|105|2 × 6 s at 185 %, 20 s easy between|It does it again so you know it was real. Hits twice.
mach1snail>Blue flash|S|95|20 s at 138 %|You blinked. That was the whole move. Goes first.
mach1snail>Shell first|G|0|45 s at 86 %|Aerodynamically, it is a teardrop with opinions. Takes half damage, and 2 Grit back.
mach1snail>Slipstream of slime|T|0|35 s at 95 %|You are behind it. You are regretting it. Foe’s Snap down.
mach1snail>Hypersnail|S|130|15 s at 130 %, then 10 s at 170 %|Science has asked it to stop.
chronotapir>Start ramp|S|85|15 s at 145 %|Five, four, three.
chronotapir>On the rivet|T|0|35 s at 98 %|Any further forward and it would be in front of the bike. Punch up.
chronotapir>Nothing flapping|G|0|45 s at 86 %|Not a crease on it for you to grab. Takes half damage, and 2 Grit back.
chronotapir>Caught your minute man|S|115|45 s at 108 %, then 10 s at 140 %|And the one before that.
echidnatrain>Tuck in|G|0|75 s at 83 %|There are nine of them in there and it is lovely. Takes half damage, and 2 Grit back.
echidnatrain>Your turn on the front|T|0|60 s at 88 %|You thought you had just done one. Foe’s next move costs 2 more Grit.
echidnatrain>Rolling roadblock|S|80|70 s at 93 %|Two abreast, chatting, prickly.
echidnatrain>Split in the crosswind|S|105|2 × 35 s at 98 %, 15 s easy between|If you are behind it, you are out of it. Hits twice.
pistolprawn>Left|S|90|6 s at 175 %|You did not see it. Nobody sees it. Goes first.
pistolprawn>Right|S|105|8 s at 165 %|It has two.
pistolprawn>Sixteen colours|T|0|30 s at 105 %|It sees twelve more than you, and none of them look good on you. Foe’s Guard down.
pistolprawn>Peekaboo|G|0|40 s at 86 %|Two big fists in front of two little eyes. Sends back a quarter of the hit.
starshiproo>Stage separation|S|75|3 × 6 s at 165 %, 14 s easy between|Bits keep falling off and it keeps going up.
starshiproo>Pouch check|T|0|40 s at 88 %|Snacks: yes. Oxygen: snacks. A quarter of its Legs back.
starshiproo>Escape velocity|S|110|10 s at 145 %, then 8 s at 175 %|Eleven kilometres a second, give or take a hop.
starshiproo>Weightless|G|0|45 s at 84 %|You cannot hit it down. There is no down. Blocks half the next hit.
tntsalamander>Shake it|S|80|30 s at 115 %|One whole minute of this and something will give.
tntsalamander>Short fuse|T|0|25 s at 110 %|Ffffffff. Snap up.
tntsalamander>Drop of it|S|105|45 s at 108 %, then 8 s at 160 %|One drop. It did the one drop. Foe’s Guard down.
tntsalamander>Fireproof|G|0|45 s at 86 %|Being on fire already does save time. Sends back a quarter of the hit.
gravelkaiser>Forty millimetre teeth|S|85|60 s at 100 %, under 70 rpm|Tubeless. Low pressure. Very grippy.
gravelkaiser>White road dust|T|0|60 s at 90 %, under 70 rpm|You are eating what it is making. Foe’s Punch down.
gravelkaiser>Washboard back|G|0|70 s at 86 %, under 70 rpm|It rattles the hit to bits. Sends back a quarter of the hit.
gravelkaiser>Gravel death roll|S|115|3 × 18 s at 108 %, 12 s easy between|Over and over and over again.
slothstorm>Keep waiting|T|0|45 s at 84 %|Keep waiting. Punch up.
slothstorm>It|S|125|6 s at 160 %, then 8 s at 180 %|There it was. Goes first.
slothstorm>Three toes down|G|0|45 s at 85 %|It hangs on. It is what it does. Guard up.
slothstorm>Yawn, then sprint|S|105|30 s at 90 %, then 12 s at 160 %|The yawn was the scary part. Ignores a Guard.
anacurve>Squeeze the curve|S|85|75 s at 95 %|Every duration, one coil at a time.
anacurve>Asymptote|G|0|75 s at 88 %|You can get closer and closer. You cannot get there. Sends back a quarter of the hit.
anacurve>New shape|T|0|60 s at 90 %|The whole line just moved up a bit. Punch up.
anacurve>W prime, empty|S|115|40 s at 94 %, then 30 s at 108 %|It had a tank. It has poured the tank on you.
thresholdeagle>Twenty minute stare|S|80|75 s at 97 %, under 70 rpm|It does not blink from the gun to the end.
thresholdeagle>Times point nine five|T|0|60 s at 92 %, under 70 rpm|It takes a little off you. It is only fair. Foe’s Punch down.
thresholdeagle>One more step|S|105|30 s at 96 %, under 70 rpm, then 40 s at 110 %, under 70 rpm|One more step. One more step. One more.
thresholdeagle>Set new zones|G|0|70 s at 88 %, under 70 rpm|All your numbers are too low now. Guard up.
formodile>Ramp rate|S|85|75 s at 94 %|Five a week. Never six. Never four.
formodile>Lie in the shallows|T|0|70 s at 78 %|It lies very still in the shallows and gets fresher. A quarter of its Legs back.
formodile>Laid down in winter|G|0|80 s at 84 %|Laid down in winter. You cannot dent winter. Guard up.
formodile>Peak day|S|115|60 s at 100 %|It has been saving all of this for you.
loadtoad>In the red|S|95|60 s at 104 %, under 70 rpm|Every light on the dashboard, and the horn.
loadtoad>Swell|G|0|75 s at 88 %, under 70 rpm|It gets bigger the more you worry it. Sends back a quarter of the hit.
loadtoad>Monday morning legs|T|0|60 s at 92 %, under 70 rpm|Yours. It gave them to you. Foe’s Snap down.
loadtoad>Three hundred and a croak|S|130|70 s at 106 %, under 70 rpm|All in one go, with a croak at the end.
savannahzebra>Hold a conversation|T|0|75 s at 72 %|It would like to hear about your holiday. A quarter of its Legs back.
savannahzebra>Never above it|S|75|80 s at 75 %|One hundred and thirty-one beats. One hundred and thirty-one beats.
savannahzebra>Stripes in the heat|G|0|75 s at 75 %|Which one are you hitting? All of them are walking away. Takes half damage, and 2 Grit back.
savannahzebra>Two hours later|S|100|85 s at 76 %|And only now do you notice you are finished. Foe’s Guard down.
cuckooclock>Quarter past|S|55|30 s at 100 rpm|Small door. Small bird. Small slap.
cuckooclock>Somebody else’s nest|G|0|45 s at 95–100 rpm|It is not even its shell you are hitting. Blocks half the next hit.
cuckooclock>Wind it up|T|0|40 s at 104 rpm|Pull the chain. Both the pine cones go up. Snap up.
cuckooclock>Twelve o’clock|S|100|2 × 24 s at 112 rpm, 15 s easy between|It does all twelve. Hits twice.
lanceleviathan>Two per cent|G|0|80 s at 86 %|Nothing you do makes any difference to its graph. Guard up.
lanceleviathan>Flat as a lake|S|85|80 s at 90 %|No surges. It finds surges vulgar.
lanceleviathan>Lance|S|115|70 s at 97 %|It has only got the one point and it has made it. Ignores a Guard.
lanceleviathan>Smooth you out|T|0|60 s at 88 %|There go all your lovely spikes. Foe’s Punch down.
deepsleephamster>Eighth night|T|0|75 s at 75 %|Dark, cool, no phone. A quarter of its Legs back.
deepsleephamster>Green light|S|75|70 s at 92 %|Readiness: a hundred. Mercy: nil.
deepsleephamster>Cheeks full|G|0|75 s at 82 %|There is a whole duvet in there. Takes half damage, and 2 Grit back.
deepsleephamster>Wheel in the night|S|100|55 s at 98 %|Round and round at four in the morning, right by your head. Foe’s next move costs 2 more Grit.
pivotspider>Circular reference|T|0|45 s at 100 rpm|You are where you are because of where you are. Foe’s Snap down.
pivotspider>Conditional formatting|S|75|35 s at 107 rpm|You have gone red.
pivotspider>Freeze panes|G|0|45 s at 96–101 rpm|The top row is not going anywhere. Guard up.
pivotspider>Sum of all legs|S|105|30 s at 110 rpm, then 20 s at 116 rpm|Eight, times everything.
boundweevil>Six point five|S|85|55 s at 104 %, under 70 rpm|It would like you to know that number.
boundweevil>Shaved the handle|G|0|60 s at 88 %, under 70 rpm|There is hardly anything left there to hit. Takes half damage, and 2 Grit back.
boundweevil>Heavier than you were|T|0|60 s at 90 %, under 70 rpm|It put something in your back pocket. Foe’s Snap down.
boundweevil>Summit of a leaf|S|115|50 s at 108 %, under 70 rpm|To a weevil that is an above-category climb.
applausehyena>Hand out, both sides|S|75|3 × 7 s at 150 %, 14 s easy between|All the way down the barrier.
applausehyena>Too slow|G|0|35 s at 88 %|Up high, down low. Blocks half the next hit.
applausehyena>Roar of the crowd|T|0|30 s at 104 %|There are nine of them. It sounds like a stadium. Punch up.
applausehyena>Last laugh|S|110|12 s at 140 %, then 8 s at 170 %|Longest, too.
kudoshopper>Thumb jab|S|60|60 s at 92 %|Encouraging, but it did hurt.
kudoshopper>Kind words|T|0|60 s at 84 %|Looking strong. No, really. A quarter of its Legs back.
kudoshopper>Belly pouch full|G|0|70 s at 84 %|There is a lot of goodwill in there. It is quite thick. Guard up.
kudoshopper>Kudos bomb|S|95|65 s at 97 %|Every ride you ever did, all at one time.
stampede>Car back|T|0|55 s at 88 %|Single file. Single file. Too late. Foe’s next move costs 2 more Grit.
stampede>Regroup at the top|T|0|70 s at 80 %|Two minutes and half a flapjack. A quarter of its Legs back.
stampede>Nobody said race|S|85|40 s at 95 %, then 15 s at 120 %|Nobody said it was a race.
stampede>Two million hooves|S|105|60 s at 100 %|It is mostly the noise. It is also the hooves. Foe’s Guard down.
parliamentcrow>Say that again|T|0|45 s at 101 rpm|It dares you to. Foe’s Punch down.
parliamentcrow>Screenshot|G|0|45 s at 96–101 rpm|It kept the original. Your version bounces off. Sends back a quarter of the hit.
parliamentcrow>Beak to the point|S|80|30 s at 109 rpm|Short, public and accurate.
parliamentcrow>Everybody saw|S|105|20 s at 116 rpm, then 20 s at 110 rpm|It is on the wall now, for ever. Foe’s Guard down.
oddsmakerbeaver>Against the spread|S|85|15 s at 145 %|It moved while you were looking at it.
oddsmakerbeaver>Dam it|G|0|45 s at 88 %|Eleven thousand sticks and a no-refunds sign. Guard up.
oddsmakerbeaver>The house edge|T|0|35 s at 96 %|It is only two per cent. Of everything. Foe’s next move costs 2 more Grit.
oddsmakerbeaver>Pay up|S|115|12 s at 140 %, then 10 s at 165 %|It has your name in a small green book.
mallardmarshal>Wet glove|S|75|6 s at 170 %|It is a wet glove. Goes first.
mallardmarshal>Choose your weapon|T|0|30 s at 100 %|They are all bills. Foe’s Punch down.
mallardmarshal>Parry|G|0|40 s at 88 %|Tick, tack, and then a riposte. Sends back a quarter of the hit.
mallardmarshal>At dawn|S|110|15 s at 125 %, then 8 s at 170 %|Bring somebody to carry you home.
chrononomad>Two seconds up|S|85|75 s at 94 %|It has been two seconds up since the gate.
chrononomad>You did this in May|T|0|60 s at 90 %|You were lighter in May. Foe’s Punch down.
chrononomad>Not really there|G|0|75 s at 84 %|Neither was the headwind, that day. Takes half damage, and 2 Grit back.
chrononomad>Catch it and it is yours|S|115|50 s at 95 %, then 25 s at 110 %|You will not catch it.
bodyguardwombat>Take the wind side|G|0|75 s at 85 %|It was already standing there. Guard up.
bodyguardwombat>Hand on the back|T|0|60 s at 86 %|Just a small push. Nobody saw. A quarter of its Legs back.
bodyguardwombat>Solid rear end|S|80|65 s at 95 %|A wombat’s is mostly bone. That is a fact.
bodyguardwombat>Not my friend you don’t|S|105|55 s at 101 %|It does not say it loudly.
ultrachinchilla>Drum and flare|S|55|35 s at 105 rpm|It is not allowed the flare.
ultrachinchilla>Come on you|T|0|40 s at 102 rpm|It does not know who you are. It means it anyway. Snap up.
ultrachinchilla>Sixty hairs a follicle|G|0|45 s at 96–101 rpm|It is like hitting a cloud with a face. Takes half damage, and 2 Grit back.
ultrachinchilla>Mexican wave|S|95|2 × 24 s at 112 rpm, 15 s easy between|Up, and round, and here it comes back. Hits twice.
imperialpeacock>Fan of eyes|T|0|30 s at 104 %|A hundred and forty of them and they all saw you get dropped. Foe’s Guard down.
imperialpeacock>Champagne|S|95|10 s at 165 %|Straight in the eyes. Traditional.
imperialpeacock>Hold the pose|G|0|45 s at 86 %|You would not hit it in front of all these people. Sends back a quarter of the hit.
imperialpeacock>National anthem|S|130|20 s at 115 %, then 12 s at 165 %|Everyone stands. You had better stand too.
chainkraken>Black hands|T|0|40 s at 102 rpm|It is on your legs as well now. And the sofa. Foe’s Punch down.
chainkraken>Skip a tooth|S|60|15 s at 116 rpm|Clunk.
chainkraken>Quick link|G|0|40 s at 97–102 rpm|It opens, the hit goes through, it closes. Blocks half the next hit.
chainkraken>Point seven five|S|95|40 s at 106 rpm, then 10 s at 118 rpm|Stretched, and it knows it, and it swings.
toolboxbat>Lefty loosey|T|0|45 s at 100 rpm|Something on you has just gone round once too often. Foe’s Guard down.
toolboxbat>Allen key volley|S|80|3 × 12 s at 114 rpm, 12 s easy between|Four, five and six. Never the one you wanted.
toolboxbat>Zip tie|G|0|45 s at 96–101 rpm|That will hold. That will outlive you. Guard up.
toolboxbat>Torque to spec|S|105|50 s at 104 rpm, then 10 s at 118 rpm|Click.
leverlouse>Hook under|S|75|50 s at 102 %, under 70 rpm|Then one more, and then swear.
leverlouse>Tss tss tss|T|0|60 s at 90 %, under 70 rpm|Tss. Tss. Tss. Foe’s next move costs 2 more Grit.
leverlouse>Thumbs of iron|G|0|60 s at 88 %, under 70 rpm|It does the last bit without a lever. Everybody goes quiet. Guard up.
leverlouse>Pop the bead|S|105|60 s at 104 %, under 70 rpm|A gunshot in a small garage. Foe’s Guard down.
pandaprecise>Left paw|S|55|45 s at 94 %|Forty-nine per cent of the damage.
pandaprecise>Right paw|S|95|2 × 35 s at 97 %, 15 s easy between|And the rest, and then the left one again. Hits twice.
pandaprecise>Zero offset|T|0|60 s at 84 %|Unclip. Hold it level. Breathe. A quarter of its Legs back.
pandaprecise>Plus or minus one|G|0|70 s at 84 %|That was within tolerance. Takes half damage, and 2 Grit back.
ergsquid>Heavier, slower, heavier|T|0|45 s at 102 rpm|Slower legs, heavier pedals, slower legs. Foe’s Snap down.
ergsquid>Resistance is set|S|85|45 s at 102 rpm|It is not a suggestion.
ergsquid>Eight arms on the flywheel|G|0|50 s at 97–102 rpm|Eight arms, one flywheel, no give. Guard up.
ergsquid>Two hundred and fifty, now|S|115|30 s at 108 rpm, then 25 s at 114 rpm|Not two forty-nine. Ignores a Guard.
cleatbeetle>Rounded off|G|0|75 s at 88 %, under 70 rpm|Nothing in your toolbox fits it any more. Sends back a quarter of the hit.
cleatbeetle>Clip in|S|90|50 s at 104 %, under 70 rpm|You heard that in the next street.
cleatbeetle>Seized|T|0|60 s at 92 %, under 70 rpm|Corrosion. Time. Spite. Foe’s Snap down.
cleatbeetle>Drill it out|S|130|60 s at 108 %, under 70 rpm|It is not the one being drilled. Ignores a Guard.
turbinetoad>Setting three|S|55|50 s at 93 %|There goes the paperwork.
turbinetoad>Sweat angel|T|0|60 s at 84 %|Lie down on the cool bit of floor. A quarter of its Legs back.
turbinetoad>Loud, sorry|T|0|60 s at 86 %|What? What? It cannot hear you either. Foe’s next move costs 2 more Grit.
turbinetoad>Take off|S|95|65 s at 97 %|It was bolted to the ground. It was.
nplusone>New bike day|S|85|70 s at 95 %|Oh, that is quick. That is so quick.
nplusone>Hide the receipt|G|0|75 s at 84 %|It has always had that one. Takes half damage, and 2 Grit back.
nplusone>Just looking|T|0|60 s at 88 %|Forty tabs open. You have lost it. Foe’s Punch down.
nplusone>All nine at once|S|115|45 s at 93 %, then 30 s at 106 %|The hallway is impassable. Foe’s Guard down.
aeroibis>Smoke test|T|0|30 s at 100 %|You can see exactly where it is going round you. Snap up.
aeroibis>Tail on the back|S|80|15 s at 145 %|Turn your head and it all goes wrong. It does not turn its head.
aeroibis>Visor click|G|0|45 s at 85 %|Magnetic. Mysterious. Fogging up. Blocks half the next hit.
aeroibis>Yaw of ten degrees|S|110|25 s at 118 %, then 10 s at 160 %|It had been waiting for that wind. Foe’s Guard down.
kneesockheron>Pull them up|T|0|40 s at 100 rpm|Both. Level. Again. Punch up.
kneesockheron>Shin whip|S|60|25 s at 110 rpm|There is a lot of shin behind that.
kneesockheron>Tan line|G|0|45 s at 96–101 rpm|You could cut yourself on it. Guard up.
kneesockheron>Illegal by four centimetres|S|95|50 s at 105 rpm|Worth the fine.
ristrettoeel>Double shot|S|60|2 × 8 s at 150 %, 14 s easy between|Tiny cup. Tiny cup. Hits twice.
ristrettoeel>Shaky hands|T|0|25 s at 108 %|You try holding a bottle next to this. Foe’s Guard down.
ristrettoeel>Talk through it|G|0|40 s at 88 %|It is describing a business. The hit gets lost. Blocks half the next hit.
ristrettoeel>Four p.m. mistake|S|95|12 s at 145 %, then 8 s at 170 %|You will be awake with this one.
viennoisecrab>Laminated|G|0|70 s at 86 %, under 70 rpm|You have broken through one of them. Well done. Guard up.
viennoisecrab>Crumbs everywhere|T|0|60 s at 90 %, under 70 rpm|In your bibs. In your shifters. Foe’s Snap down.
viennoisecrab>Two hundred and twenty degrees|S|80|55 s at 102 %, under 70 rpm|Two hundred and twenty degrees, right in the face.
viennoisecrab>Eighty kilometres for this|S|105|60 s at 104 %, under 70 rpm|And it was worth every one.
gelwarlock>Double caffeine hex|T|0|60 s at 90 %|It wears off on the last climb. On purpose. Foe’s next move costs 2 more Grit.
gelwarlock>Sticky fingers|S|75|60 s at 93 %|It shook your hand. You are still holding it. Foe’s Snap down.
gelwarlock>Ninety grams an hour|T|0|60 s at 84 %|The mixture is stable. Mostly. A quarter of its Legs back.
gelwarlock>Gut bomb|S|105|55 s at 101 %|Four flavours. None of them were berry.
bananabaron>Skin on the road|T|0|40 s at 102 rpm|A classic. A classic for a reason. Foe’s Snap down.
bananabaron>Read about potassium|T|0|45 s at 95–100 rpm|It read something about cramp once. A quarter of its Legs back.
bananabaron>Peel out|S|60|20 s at 112 rpm|Three strips and then the inside.
bananabaron>Sundae best|S|95|2 × 25 s at 110 rpm, 15 s easy between|With sauce, and then more sauce. Hits twice.
mochiroo>Foil edge|S|85|65 s at 95 %|Folded nine times. Very sharp. Slightly salty.
mochiroo>Bow|T|0|60 s at 88 %|It bows. You bow. You have dropped your guard. Foe’s Guard down.
mochiroo>Hour five calm|G|0|80 s at 82 %|It has eaten on the half hour, every half hour. Takes half damage, and 2 Grit back.
mochiroo>Unwrap|S|115|45 s at 92 %, then 30 s at 107 %|One clean movement. Bacon and egg. Ignores a Guard.
gateauking>Fork first|S|75|60 s at 93 %|Straight through the icing.
gateauking>Another pot of tea|T|0|75 s at 76 %|You are not leaving yet, are you? A quarter of its Legs back.
gateauking>Cannot move|G|0|75 s at 82 %|It has had two. Try shifting it. Guard up.
gateauking>Top tier|S|100|60 s at 99 %|It has been meaning to drop that on somebody. Foe’s Snap down.
brinetortoise>Sour|T|0|60 s at 90 %, under 70 rpm|Your entire face has turned inside out. Foe’s Punch down.
brinetortoise>Cramp? What cramp|T|0|60 s at 86 %, under 70 rpm|Thirty millilitres and a shudder. A quarter of its Legs back.
brinetortoise>In the jar|G|0|75 s at 86 %, under 70 rpm|Lid on. Vinegar up to here. Takes half damage, and 2 Grit back.
brinetortoise>Last hour of four|S|115|60 s at 106 %, under 70 rpm|This is the hour it kept.
porridgemastiff>Too hot|S|75|60 s at 93 %|It did say to wait.
porridgemastiff>Too cold|T|0|60 s at 86 %|You left it. It has set. Foe’s Snap down.
porridgemastiff>Just right|T|0|70 s at 78 %|Brown sugar and a small sigh. A quarter of its Legs back.
porridgemastiff>Sticks to your ribs|S|100|60 s at 99 %|For four hours at least. Foe’s Guard down.
mochimogul>Border crossing|S|90|45 s at 105 rpm|There is no sign. There is just suddenly better tarmac.
mochimogul>Something to declare|T|0|45 s at 101 rpm|It opens the suitcase very slowly. Foe’s Guard down.
mochimogul>Chewy|G|0|50 s at 96–101 rpm|You hit it, and now your hand is in it. Sends back a quarter of the hit.
mochimogul>World tour|S|125|30 s at 109 rpm, then 25 s at 115 rpm|Next stop: you.
doughnaut>Lights swimming|S|85|60 s at 95 %|There are three of you. It hits the middle one.
doughnaut>Straight through the hole|G|0|70 s at 84 %|That is where the hit went. Blocks half the next hit.
doughnaut>Finish anyway|T|0|60 s at 86 %|Nobody would have minded if it stopped. It would have. Punch up.
doughnaut>Re-entry|S|115|45 s at 93 %, then 30 s at 106 %|Glazed on the way down. Ignores a Guard.
resolutionwyrm>Day one|S|70|65 s at 92 %|It does start with quite a lot of enthusiasm.
resolutionwyrm>Every single day|T|0|60 s at 88 %|Habit is a very large animal. Punch up.
resolutionwyrm>Quitters’ Friday|T|0|60 s at 86 %|It is only the ninth of January. Foe’s Punch down.
resolutionwyrm>Three hundred and sixty-five|S|105|60 s at 100 %|One of these for every one of those.
albatrosspair>You are not pedalling|S|85|40 s at 106 rpm|It can tell. It could always tell.
albatrosspair>Same thing they always say|T|0|45 s at 95–100 rpm|It still works on both of them. A quarter of its Legs back.
albatrosspair>Under one wing|G|0|50 s at 97–102 rpm|There is room for two, and no room for that hit. Guard up.
albatrosspair>Fifty years of this|S|115|2 × 24 s at 114 rpm, 15 s easy between|One, and then of course the other. Hits twice.
monumentram>Only straight up|S|80|45 s at 106 %, under 70 rpm|It is only four hundred metres. It is only straight up.
monumentram>April shower|T|0|60 s at 90 %, under 70 rpm|It rains sideways, and it is also hail. Foe’s Punch down.
monumentram>In the gutter|G|0|60 s at 88 %, under 70 rpm|There is a strip this wide that is not cobbles. Blocks half the next hit.
monumentram>Lift the stone|S|105|60 s at 104 %, under 70 rpm|It weighs twelve kilos and it is the best thing it owns.
midsummerbeetle>Four fifty a.m.|S|90|15 s at 145 %|Already warm. Already here. Goes first.
midsummerbeetle>Golden hour|T|0|45 s at 85 %|Everybody looks a bit better, and she looks unbearable. A quarter of its Legs back.
midsummerbeetle>Sun in your eyes|T|0|30 s at 100 %|Right at the roundabout, too. Foe’s Punch down.
midsummerbeetle>Longest day|S|130|30 s at 112 %, then 15 s at 160 %|Sixteen hours and thirty-eight minutes, in one go.
grandtourtoad>Shout at the telly|T|0|60 s at 88 %|Go now. Now. No. Not now. Oh, for heaven’s sake. Foe’s next move costs 2 more Grit.
grandtourtoad>Rest day on the sofa|T|0|75 s at 76 %|Technically it has not moved since the prologue. A quarter of its Legs back.
grandtourtoad>Sunk in the cushions|G|0|75 s at 82 %|It is in there somewhere, with the remote. Guard up.
grandtourtoad>Final stage|S|115|40 s at 92 %, then 35 s at 106 %|It stood up. Nobody has ever seen it stand up.
autumnmonarch>Leaf fall|S|70|40 s at 103 rpm|One. Then eleven thousand.
autumnmonarch>Wet leaves on the bend|T|0|45 s at 101 rpm|Beautiful. Lethal. Mostly lethal. Foe’s Snap down.
autumnmonarch>Every colour|G|0|45 s at 96–101 rpm|Red, then gold, then not there. Takes half damage, and 2 Grit back.
autumnmonarch>Last warm day|S|105|30 s at 108 rpm, then 20 s at 116 rpm|You will remember this one in February.
lanternhog>Trick|T|0|60 s at 90 %, under 70 rpm|You picked trick. Foe’s Guard down.
lanternhog>Treat|T|0|60 s at 86 %, under 70 rpm|It picked treat. It took yours as well. A quarter of its Legs back.
lanternhog>Hole with a fire in it|S|85|60 s at 100 %, under 70 rpm|It is not a smile. It is a hole with a fire in it.
lanternhog>Midnight in the patch|S|115|55 s at 107 %, under 70 rpm|All of the others opened their eyes too. Ignores a Guard.
gobblerking>Morning everyone|S|75|65 s at 92 %|Nobody asked for the trumpet.
gobblerking>Fan out|G|0|75 s at 84 %|It is now four times as wide and none of it is turkey. Guard up.
gobblerking>Second helping|T|0|75 s at 76 %|Then a lie-down. Then a third. A quarter of its Legs back.
gobblerking>Trot on|S|100|60 s at 99 %|There are eight hundred people behind it dressed as elves.
yuletitan>Needles in the carpet|T|0|60 s at 88 %|You will be finding them in July. Foe’s Guard down.
yuletitan>String of lights|S|90|70 s at 95 %|One goes out. They all come on.
yuletitan>Roots in a bucket|G|0|80 s at 84 %|You would think it would tip over. You would think. Guard up.
yuletitan>Pointy end leading|S|130|45 s at 95 %, then 30 s at 108 %|It is a large star. It comes down pointy end leading.
blitzenbull>Blink pattern|S|85|3 × 15 s at 112 rpm, 12 s easy between|Flash, flash, steady.
blitzenbull>Seen from two kilometres|T|0|45 s at 100 rpm|You cannot not look at it. Foe’s Punch down.
blitzenbull>Over the rooftops|G|0|50 s at 97–102 rpm|You heard hooves up there. You hit a chimney. Blocks half the next hit.
blitzenbull>Eight more behind it|S|115|50 s at 105 rpm, then 15 s at 118 rpm|There are eight more behind it and a very large man.
fortytwotoucan>Pop|S|85|6 s at 172 %|You jumped. Everyone jumps. Goes first.
fortytwotoucan>Setting six|T|0|30 s at 104 %|Burnt on the outside, furious on the inside. Punch up.
fortytwotoucan>Never emptied|G|0|45 s at 85 %|It has never been emptied. Things get lost in there. Takes half damage, and 2 Grit back.
fortytwotoucan>Forty-two exactly|S|115|42 s at 112 %|It is the answer. It hurts.
racecar>Was it a rat I saw|T|0|45 s at 101 rpm|It was. It will be. It was. Foe’s Snap down.
racecar>Never odd or even|G|0|50 s at 95–100 rpm|It hits it. It hit it. Which way round was that? Sends back a quarter of the hit.
racecar>There and back again|S|95|2 × 20 s at 114 rpm, 20 s easy between|Out, and then precisely the same thing home. Hits twice.
racecar>Reads the same|S|115|30 s at 110 rpm, then 30 s at 110 rpm|Read it either way. It still lands.
weekdaymole>Half past four|S|70|65 s at 92 %|Nobody is looking. Go.
weekdaymole>Weekend plans|T|0|60 s at 84 %|A long one. With hills. And a pie. A quarter of its Legs back.
weekdaymole>Not until Monday|G|0|70 s at 84 %|It will look at your hit in the new week. Blocks half the next hit.
weekdaymole>Friday feeling|S|105|45 s at 92 %, then 25 s at 108 %|It has thrown its laptop into the canal.
octosock>Left, left, left|S|55|3 × 12 s at 112 rpm, 12 s easy between|There does not appear to be a right.
octosock>Inside out|G|0|45 s at 96–101 rpm|The seam is on the outside. So is the hit. Blocks half the next hit.
octosock>Stuck to your back|T|0|45 s at 101 rpm|It is on your back. It has been there all day. Foe’s next move costs 2 more Grit.
octosock>Full drawer|S|95|50 s at 106 rpm|You only opened it a crack.
signaltortoise>Red|T|0|60 s at 86 %|You were going so well. Foe’s Snap down.
signaltortoise>Amber, hold on|G|0|70 s at 84 %|Hold on. Hold on. Guard up.
signaltortoise>Green|S|80|70 s at 94 %|Three seconds. That is all you are getting.
signaltortoise>Out of order|S|105|55 s at 101 %|Good luck, everybody. Foe’s Guard down.
catastrogull>Whole ice cream|T|0|30 s at 100 %|Cone and everything. It looked right at you. Foe’s next move costs 2 more Grit.
catastrogull>Dive on the pier|S|80|12 s at 148 %|Screaming the entire way down.
catastrogull>Mine|S|70|6 s at 168 %|Mine. Mine. Mine. Goes first.
catastrogull>End of the season|S|110|3 × 8 s at 154 %, 14 s easy between|There were eighty of them behind the chip shop. Foe’s Guard down.
hippoquake>Yawn|S|95|60 s at 102 %, under 70 rpm|A metre and a half, top to bottom, and you are on the way in.
hippoquake>Lie in the road|G|0|80 s at 86 %, under 70 rpm|There is no way round it. There is a bus stuck behind it. Sends back a quarter of the hit.
hippoquake>Splash zone|T|0|60 s at 90 %, under 70 rpm|Everyone on the pavement, up to the waist. Foe’s Guard down.
hippoquake>Bottom out|S|130|60 s at 108 %, under 70 rpm|You felt that in your fillings.
obviousgeneral>It is quite windy|T|0|45 s at 99 rpm|Well, now you have noticed. Foe’s Snap down.
obviousgeneral>You want to pedal|S|55|30 s at 107 rpm|Harder, ideally.
obviousgeneral>Drink something|T|0|45 s at 95–100 rpm|It is a good point. It is annoying how good a point it is. A quarter of its Legs back.
obviousgeneral>As I said earlier|S|95|2 × 24 s at 111 rpm, 15 s easy between|It did say it earlier. Hits twice.
interchange>Wrong exit|T|0|45 s at 101 rpm|Back round. Try again. No, that is also the wrong one. Foe’s Snap down.
interchange>Cross yourself ten times|S|85|45 s at 106 rpm|On the last one you met yourself coming.
interchange>Give way to the right|G|0|50 s at 96–101 rpm|Which right? Exactly. Sends back a quarter of the hit.
interchange>All exits|S|115|25 s at 112 rpm, then 20 s at 118 rpm|Every single one of them leads here.
tigerfull>Four minutes fifty-nine|S|60|20 s at 130 %|That is all it needs.
tigerfull>Not cute|T|0|30 s at 104 %|Say it again. Say cute. Punch up.
tigerfull>Behind the curtain|G|0|40 s at 85 %|The tail is showing. You will not mention the tail. Blocks half the next hit.
tigerfull>Sofa to sideboard|S|100|6 s at 160 %, then 10 s at 165 %|There was a vase there. Goes first.
cyclopstempo>Exactly a hundred|S|90|45 s at 98–102 rpm|Not ninety-nine. It can hear ninety-nine.
cyclopstempo>Eye contact|T|0|45 s at 100 rpm|There is only one eye. It is all contact. Foe’s Guard down.
cyclopstempo>Depth is a problem|G|0|50 s at 98–102 rpm|It cannot tell how far away your hit is, and does not care. Guard up.
cyclopstempo>Ten whole minutes|S|130|60 s at 100–105 rpm, then 10 s at 118 rpm|Squeezed into one.
quackspress>Mind the gap|T|0|60 s at 86 %|There is not one. That is the whole trick. Foe’s next move costs 2 more Grit.
quackspress>On time|S|75|70 s at 92 %|To the quack.
quackspress>Tickets, please|G|0|70 s at 84 %|You do not seem to have one. Blocks half the next hit.
quackspress>Three hundred an hour|S|105|40 s at 92 %, then 30 s at 106 %|Small feet. Unbelievable cadence.
lastvulture>Hop in|T|0|60 s at 86 %|There is a blanket. There is a biscuit. Give up. Foe’s Punch down.
lastvulture>Four kilometres back|S|85|75 s at 93 %|Now three.
lastvulture>Room for eleven|G|0|75 s at 84 %|You hit it. Something inside said ow. Guard up.
lastvulture>Sweep the road|S|115|60 s at 100 %|There is nobody behind it. There never is. Foe’s Guard down.
barnacleking>Keep left|T|0|60 s at 90 %, under 70 rpm|You kept right. It did say. Foe’s Guard down.
barnacleking>Push it under|G|0|60 s at 86 %, under 70 rpm|Push it under. See what happens. Sends back a quarter of the hit.
barnacleking>Clang|S|80|55 s at 102 %, under 70 rpm|You will hear that until Thursday.
barnacleking>Break the hull|S|100|60 s at 104 %, under 70 rpm|Below the waterline, where it is mostly spikes.
sevenspoke>Pull in|T|0|45 s at 96–101 rpm|There is a new arm on the way. A quarter of its Legs back.
sevenspoke>Straight pull|S|75|35 s at 107 rpm|Five bright lines and one bright mark.
sevenspoke>True again|G|0|45 s at 97–102 rpm|Pling, pling, pling, round. Guard up.
sevenspoke>High tide spin|S|105|30 s at 109 rpm, then 20 s at 117 rpm|It takes the whole rock pool with it.
megavolteel>Hum|T|0|45 s at 101 rpm|You can feel it in the railings. Foe’s Guard down.
megavolteel>Trip the fuse|S|85|20 s at 113 rpm|All of the kettles stop. Goes first.
megavolteel>Danger of death|G|0|50 s at 96–101 rpm|There is a small sign with a man falling over. Read it. Sends back a quarter of the hit.
megavolteel>Mains|S|115|30 s at 109 rpm, then 25 s at 116 rpm|Two hundred and thirty volts and a wet pavement.
ferrymanstork>Pay the fare|T|0|60 s at 88 %|It takes watts. Foe’s next move costs 2 more Grit.
ferrymanstork>Long pole|S|85|70 s at 94 %|It reaches the bottom. It reaches you.
ferrymanstork>Fog on the water|G|0|75 s at 84 %|You heard the bell. You did not see the boat. Takes half damage, and 2 Grit back.
ferrymanstork>The far bank|S|110|60 s at 100 %|You are getting off here.
logjaw>Patient snap|S|90|6 s at 172 %|It was a very patient log. Goes first.
logjaw>Bask|T|0|45 s at 84 %|One bit of sun. No hurry whatsoever. Punch up.
logjaw>Play log|G|0|45 s at 84 %|Look at this nice log. Takes half damage, and 2 Grit back.
logjaw>Barrel over|S|110|3 × 9 s at 152 %, 14 s easy between|You are in the mud and it is only getting started.
midgestorm>Through the netting|S|60|35 s at 107 rpm|There was one hole. Ignores a Guard.
midgestorm>In the eye|T|0|40 s at 101 rpm|Blink. Blink. There is another one. Foe’s Punch down.
midgestorm>Nothing to swat|G|0|45 s at 96–101 rpm|You clapped. You got none of them. Takes half damage, and 2 Grit back.
midgestorm>Head height|S|100|2 × 25 s at 112 rpm, 15 s easy between|They found you. They told the others. Hits twice.
velvetmoth>One small hole|T|0|45 s at 100 rpm|Right on the front. Where everyone looks. Foe’s Guard down.
velvetmoth>Dust sheet|G|0|50 s at 95–100 rpm|You hit it and now everything is grey. Blocks half the next hit.
velvetmoth>To the flame|S|85|40 s at 106 rpm|It knows. It goes anyway. It takes you with it.
velvetmoth>Full wardrobe|S|110|30 s at 109 rpm, then 20 s at 116 rpm|All of it. The good jersey as well.
deepcaver>Breathe out, more|G|0|40 s at 88 %|Breathe out. More. There. Takes half damage, and 2 Grit back.
deepcaver>Rope down|S|75|15 s at 140 %|Forty metres. There was no rope.
deepcaver>Carbide lamp|T|0|35 s at 95 %|It smells dreadful and you cannot see past it. Foe’s Punch down.
deepcaver>Other end of the hill|S|105|20 s at 115 %, then 10 s at 160 %|You thought it was behind you. Goes first.
lightningbug>Handbrake turn|S|75|20 s at 113 rpm|All seven spots, sideways.
lightningbug>Pace notes|T|0|45 s at 100 rpm|Left four, tightens, do not cut, sorry. Snap up.
lightningbug>Shut both wings|G|0|45 s at 97–102 rpm|Red, round, and very well riveted. Guard up.
lightningbug>Flat over crest|S|105|25 s at 112 rpm, then 20 s at 118 rpm|She did look. Briefly.
choirhopper>Tune up|T|0|45 s at 100 rpm|Four hundred left legs. Snap up.
choirhopper>Dead quiet|G|0|50 s at 96–101 rpm|They have all stopped. Why have they all stopped? Sends back a quarter of the hit.
choirhopper>String section|S|85|45 s at 106 rpm|It does this with its knees.
choirhopper>Finale|S|110|2 × 25 s at 113 rpm, 15 s easy between|There is an encore. Hits twice.
thornfox>The gap closes|S|85|12 s at 150 %|There was. There is not now. Goes first.
thornfox>Scratches|T|0|35 s at 95 %|You will not feel them until the shower. Foe’s Punch down.
thornfox>Gone to earth|G|0|45 s at 85 %|Eleven doors, and it is behind none of them. Takes half damage, and 2 Grit back.
thornfox>Whole hedgerow|S|110|20 s at 115 %, then 12 s at 158 %|Blackthorn, hawthorn, fox. Foe’s Guard down.
fairyringtim>Step inside|T|0|45 s at 100 rpm|A hundred years go by. It is a quarter past two. Foe’s Snap down.
fairyringtim>Spots|S|75|35 s at 107 rpm|Seven of them. Now nine. Now they are on you.
fairyringtim>Do not lick|G|0|45 s at 96–101 rpm|It is a warning and also an armour. Sends back a quarter of the hit.
fairyringtim>Cannot stop dancing|S|105|50 s at 105 rpm, then 15 s at 117 rpm|Everyone is dancing. You cannot stop dancing.
martenmarvin>Top branch|S|85|10 s at 155 %|Up one tree, down on you. Goes first.
martenmarvin>Encore, Marvin|T|0|30 s at 102 %|He bows until somebody claps. Punch up.
martenmarvin>Never on the ground|G|0|45 s at 86 %|You are hitting where he was two trees ago. Takes half damage, and 2 Grit back.
martenmarvin>The full Marvin|S|110|3 × 9 s at 153 %, 14 s easy between|He has been rehearsing this in the dark.
lichenlord>A millimetre further|S|85|50 s at 103 rpm|It has been building up to this since the Bronze Age.
lichenlord>Let me tell you|T|0|50 s at 98 rpm|This one was a dry year. Foe’s next move costs 2 more Grit.
lichenlord>Grown on|G|0|50 s at 96–101 rpm|It is not on the rock. It is the rock. Guard up.
lichenlord>Whole north face|S|110|60 s at 104 rpm|All the orange bits just moved.
snowedin>Up to the sills|T|0|60 s at 86 %|You could go out of the bedroom window. Foe’s Snap down.
snowedin>Weight of it|S|90|70 s at 94 %|It is only fluff. There are nine tonnes of only fluff.
snowedin>Quiet in there|G|0|75 s at 83 %|You hit it and nothing even makes a noise. Takes half damage, and 2 Grit back.
snowedin>Roof goes|S|115|55 s at 96 %, then 20 s at 108 %|There was a creak. You did hear the creak.
skuadmiral>Board them|S|90|12 s at 150 %|Over the side, beak out.
skuadmiral>Take the rations|T|0|35 s at 95 %|All of the biscuits and one mitten. A quarter of its Legs back.
skuadmiral>Lost an eye|G|0|45 s at 86 %|It did not need that one. Guard up.
skuadmiral>No quarter|S|110|15 s at 120 %, then 12 s at 160 %|It asked. You did not have any change.
absolutezero>Bang in the wall|S|90|50 s at 104 %, under 70 rpm|You heard a bang in the wall.
absolutezero>Metal and tongue|T|0|60 s at 90 %, under 70 rpm|Do not. You did. Foe’s Snap down.
absolutezero>Frozen solid|G|0|75 s at 88 %, under 70 rpm|You could hit it with a bus. The bus would not start. Sends back a quarter of the hit.
absolutezero>Everything snaps|S|115|60 s at 107 %, under 70 rpm|That is what everything does at minus forty. Foe’s Guard down.
hightumble>Harmonica|T|0|45 s at 100 rpm|Somebody, somewhere, is playing one. Foe’s Guard down.
hightumble>Roll by|G|0|45 s at 96–101 rpm|Neither of you moves. It does. Blocks half the next hit.
hightumble>Draw|S|75|12 s at 118 rpm|You blinked. Goes first.
hightumble>Not big enough for both|S|105|30 s at 110 rpm, then 20 s at 116 rpm|It is a perfectly large town. It is being difficult.
pinkmirage>Grand jeté|S|85|70 s at 94 %|Straight across the lake and through you.
pinkmirage>Hold the pose, darling|G|0|75 s at 84 %|You could not possibly. Guard up.
pinkmirage>Critics|T|0|60 s at 88 %|It thought your last effort was a little obvious. Foe’s Punch down.
pinkmirage>Final act|S|110|45 s at 93 %, then 30 s at 106 %|Everybody dies beautifully. You are everybody.
wallofsnail>Drop kerb|S|75|45 s at 102 %, under 70 rpm|It is supposed to be a ramp there. It moved.
wallofsnail>Double yellow|T|0|60 s at 88 %, under 70 rpm|You cannot stop here. You cannot go, either. Foe’s Snap down.
wallofsnail>Old granite|G|0|70 s at 88 %, under 70 rpm|They do not make them like this now. They stopped after him. Guard up.
wallofsnail>Clip the pedal|S|100|60 s at 104 %, under 70 rpm|On the inside of the bend, right when it mattered. Foe’s Guard down.
lampstork>All on at once|S|85|40 s at 106 rpm|All at once, right in the eyes.
lampstork>Flicker on purpose|T|0|45 s at 101 rpm|It is doing it on purpose. Foe’s Punch down.
lampstork>Out again|G|0|50 s at 96–101 rpm|It was there under the lamp. There is no lamp. Takes half damage, and 2 Grit back.
lampstork>All the way down the road|S|110|25 s at 111 rpm, then 25 s at 115 rpm|One, two, three, forty.
hallwayhuntress>Across the ceiling|S|75|50 s at 101 %, under 70 rpm|You had only just switched the light off. Goes first.
hallwayhuntress>In your helmet|T|0|60 s at 90 %, under 70 rpm|Check it. Check it again. Foe’s Punch down.
hallwayhuntress>Behind the wardrobe|G|0|60 s at 88 %, under 70 rpm|She has gone. She has not gone far. Takes half damage, and 2 Grit back.
hallwayhuntress>Eight long legs|S|100|2 × 25 s at 106 %, 15 s easy between|There, and then also there. Hits twice.
lastlight>One more loop|S|95|60 s at 103 rpm|There is still a bit of light. There is always a bit of light.
lastlight>Long shadows|G|0|50 s at 97–102 rpm|You are hitting something forty metres behind it. Takes half damage, and 2 Grit back.
lastlight>Follow me home|T|0|50 s at 97 rpm|It knows the way. It has watched you ride it. A quarter of its Legs back.
lastlight>Embers of the day|S|120|45 s at 106 rpm, then 20 s at 116 rpm|Everything the sun had left, all in one go.
cabinetmimic>Help yourself|T|0|60 s at 90 %, under 70 rpm|The door is open. There is a light on inside. Foe’s Guard down.
cabinetmimic>Bottoms up|S|85|60 s at 100 %, under 70 rpm|It was not a bottle opener.
cabinetmimic>Just a cabinet|G|0|70 s at 86 %, under 70 rpm|Walnut. Nineteen thirties. Slightly breathing. Takes half damage, and 2 Grit back.
cabinetmimic>Every bottle in the house|S|115|3 × 18 s at 108 %, 12 s easy between|They all had teeth. All of them.
muckfoal>Four legs, four ways|S|35|45 s at 85 %|All four of them, in four directions.
muckfoal>Splash about|T|0|45 s at 80 %|Oh, this is lovely. It has forgotten you are here. A quarter of its Legs back.
muckfoal>Stuck in it|G|0|60 s at 80 %|You cannot knock over what is in up to the knee. Guard up.
muckfoal>Muddy nose|S|50|60 s at 90 %|Right down your clean front. Foe’s Punch down.
cartlet>Trundle|S|35|15 s at 125 %|It got going and now it cannot stop.
cartlet>Sparks|T|0|25 s at 100 %|Tiny ones. It is very pleased with them. Snap up.
cartlet>Under the tarp|G|0|35 s at 82 %|Just a cart. Nothing in here. Certainly no face. Blocks half the next hit.
cartlet>Loose rail|S|55|12 s at 140 %|It left the track and found your ankle. Goes first.
chipshell>Look at my gem|T|0|45 s at 88 %, under 70 rpm|Closer. Look closer. Closer. Foe’s Guard down.
chipshell>Small pinch|S|35|40 s at 92 %, under 70 rpm|Just the once. For luck.
chipshell>Hide the gem|G|0|60 s at 84 %, under 70 rpm|It curls up round it and dares you. Guard up.
chipshell>Gravel kick|S|50|45 s at 96 %, under 70 rpm|Both back legs and some of the floor. Foe’s Snap down.
dribbler>Knot|T|0|45 s at 88 %, under 70 rpm|It does not know how it did that, either. Foe’s Snap down.
dribbler>Sticky spit|S|35|40 s at 92 %, under 70 rpm|It was aiming for the tree.
dribbler>Hang by one|G|0|60 s at 84 %, under 70 rpm|One thread. It holds. Nobody is more surprised than it is. Blocks half the next hit.
dribbler>Abstract period|S|50|45 s at 95 %, under 70 rpm|You just do not understand its work. Foe’s next move costs 2 more Grit.
bearlet>Roll at you|S|40|50 s at 93 %, under 70 rpm|It is a ball. It is a bear. It is in your shin.
bearlet>Fidget|T|0|45 s at 90 %, under 70 rpm|Left paw, right paw, left paw, right paw. Punch up.
bearlet>Tuck and turn|G|0|60 s at 85 %, under 70 rpm|Whatever you hit, it was going round at the time. Sends back a quarter of the hit.
bearlet>Out of the cup|S|60|40 s at 100 %, under 70 rpm|Ping, across the floor, under the fridge, and back.
doorstop>Stub|S|35|60 s at 84 %|Every toe you own, on one corner.
doorstop>Hold the door|G|0|70 s at 78 %|It is very, very good at this. Guard up.
doorstop>Just lean|T|0|60 s at 80 %|A little rest. It is mostly resting anyway. A quarter of its Legs back.
doorstop>Topple|S|50|60 s at 91 %|Slowly. You had time to move. You did not.
puddletad>Mine, this puddle|T|0|50 s at 84 %|It is eleven centimetres across and it is taken. Foe’s Punch down.
puddletad>Tail flick|S|35|45 s at 86 %|A teaspoon of warm water, thrown with real feeling.
puddletad>Sink to the bottom|G|0|60 s at 78 %|All four centimetres down. Blocks half the next hit.
puddletad>Dry season|S|50|60 s at 91 %|It has seen three of them. It is tougher than it looks.
postlet>Paper cut|S|35|40 s at 92 %, under 70 rpm|From the inside of the envelope.
postlet>Junk mail|T|0|45 s at 88 %, under 70 rpm|Double glazing. Pizza. More double glazing. Foe’s next move costs 2 more Grit.
postlet>Flap shut|G|0|60 s at 84 %, under 70 rpm|Next collection: tomorrow. Blocks half the next hit.
postlet>Wish you were here|S|50|45 s at 95 %, under 70 rpm|It is a picture of a donkey, and it stings.
tugling>Short tow|S|40|60 s at 87 %|Come along. No, this way. No.
tugling>Toot|T|0|50 s at 84 %|You turned round. That is all it wanted. Foe’s Guard down.
tugling>Rubber tyres|G|0|70 s at 79 %|There is one on every side for exactly this. Sends back a quarter of the hit.
tugling>Pull the wrong way|S|60|50 s at 94 %|It is giving it everything it has got. Foe’s Snap down.
thistlepip>Drift by|G|0|50 s at 86 %, under 70 rpm|A breeze came along at just the right moment. Blocks half the next hit.
thistlepip>Prickle|S|40|40 s at 94 %, under 70 rpm|You picked it up. Why did you pick it up?
thistlepip>Tiny roar|T|0|45 s at 90 %, under 70 rpm|It has been practising on the bees. Punch up.
thistlepip>Land on the climb|S|60|45 s at 99 %, under 70 rpm|Seven grams of dragon, straight down.
`
