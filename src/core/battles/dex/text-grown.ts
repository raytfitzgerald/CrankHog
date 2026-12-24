// The Hoggeymon you can only grow (Ray, 24 December 2026: "make sure every single hoggemon goes through some sort of
// evolution cycle (or at least most of them...)"): never found on the map nor brought by a feat, each is what another
// becomes at a level (evolve.ts). A line stays one type, so its core moves carry over. The few that never change are
// the one-offs: the legendary ones, the hours ones past the first and a handful of the ladder's great beasts.
// Written by hand. Ids are made from the first word and are save keys: never rename one.

import type { BattleType } from '../types'

export interface GrownPet {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  /** What it grows from, and the level it does. */
  readonly from: string
  readonly at: number
  /** How grand a stage it is: its strength (pets.ts) and how big it stands. */
  readonly stage: 'u' | 'r' | 'e'
  readonly body: string
  readonly col: readonly [string, string]
  readonly f: readonly string[]
  readonly blurb: string
}

/** Where one of the ladder's own grows into another of them: from>to@level. */
export const LADDER_LINES: readonly string[] = [
  'hatchling>drake@38',
  'drake>dragon@52',
  'dragon>elder@70',
  'goose>geese@28',
  'drone>ufo@36',
  'lycracat>leadlynx@18',
  'leadlynx>kickcheetah@32',
  'kickcheetah>jaunelion@48',
  'polkaleopard>snowleopard@44',
  'tubetoad>potholefrog@16',
  'repeatram>alpeibex@34',
  'tailferret>wattweasel@22',
  'wattweasel>solowolverine@36',
  'dustbunny>headhare@15',
  'gelslug>wheelleech@16',
  'cleatcricket>pointsmantis@30',
  'spokeworm>ouroboros@40',
  'echeloneel>pelohydra@38',
  'echelonorca>lapleviathan@52',
  'domdonkey>dompegasus@44',
  'bidonbadger>bidondjinn@36',
  'crosscrane>trackstork@32',
  'descentfalcon>thunderbird@46',
  'thermcondor>colgriffin@50',
  'sprintunicorn>watthorse@64',
  'hcyak>torqueminotaur@46',
  'cobblearmadillo>pavetroll@34',
  'punckraken>kraken@52',
  'stagecamel>tourbehemoth@52',
  'colmarmot>summityeti@54',
  'caveBear>switchsasquatch@46',
  'cassettepillar>cogcolossus@44',
  'derdragonfly>cadqilin@42',
  'velviper>tailwyvern@50',
  'intiguana>kjkaiju@44',
  'soigneurseal>tunnelwalrus@32',
  'kudoskoala>icebear@34',
  'feedmonkey>gruppettogorilla@30',
]

// id|name|type|from@level|stage|body|colours|features|blurb
const LINES = `
postmaster|Postmaster Pigeon|spin|pigeon@16|u|bird|#6b7a90 #f2c23a|cap whistle bigwings|Runs the whole loft now. Your parcel is late because you were rude in 2019.
peregrand|Peregrand|spin|postmaster@38|e|bird|#2f3a52 #e8d8b8|big bigwings crown ruff angry|Everyone laughed at the pigeon. The pigeon went away for a while.
frankfurther|Longfurter|sprint|dog@18|u|quad|#9a4a2a #f2c23a|long ears tail helmet stripes|Another forty centimetres. Goes round corners in instalments.
daschhund|Dash Hound|sprint|frankfurther@40|e|quad|#4a2018 #f0752e|long ears tail big flame streaks angry|All that length was runway.
pinchpress|Track Pump Crab|climb|crab@20|u|crab|#c8502e #9fd2e0|bottle cap barnacles|One claw is a floor pump. It will not lend it.
crustacean|Crankshell|climb|pinchpress@42|e|crab|#5a1f2a #f2c23a|big crown barnacles spikes scar|Sea level is just where its climb starts.
sinkhole|Sinkhole Toad|climb|potholefrog@34|e|frog|#3a4650 #4c95d6|big puddle teeth cobbles|The council came to measure it. The council has not come back.
wheelbaron|Baron Wheelsuck|diesel|wheelleech@30|r|worm|#4a2f4a #e0808a|big crown teeth sleepy|Has not had its face in the wind since 1994. Owns three houses.
galehare|Gale Hare|diesel|headhare@28|r|hoof|#7a8aa0 #eff4fa|longears flat streaks big mane|It stopped fighting the wind and hired it.
laundrat|Laundrat|sprint|sockrat@17|r|quad|#e8eef4 #4c95d6|roundears stripes tail big bubbles towel|Runs a small launderette for lost socks. Asks no questions.
goldenpresta|Golden Presta|spin|prestabeetle@18|r|bug|#f2c23a #fff6d6|antennae shine wings crown|Every valve cap you ever lost, melted down and worn.
feltgiant|Dryer Lord|spin|lintling@20|r|bulk|#c9b9d0 #8a7a9a|big fluff shaggy smoke|The filter was never emptied. This is who was never emptied.
queenwatt|Queen Watt|sprint|sweatbee@19|r|bug|#f2c23a #1a1d24|stripes bigwings crown antennae big|One drop from every rider she ever stung. She calls it honey.
undermiller|Undermole|climb|chamoismole@20|r|quad|#4a4a5a #f0b8c0|goggles big hammer mud|Dug a tunnel under the climb. It is steeper in the tunnel.
reelmoth|Ribbon Moth|spin|bartapemoth@20|r|moth|#e0383b #f4f1e6|stripes antennae streaks big|Unwinds itself behind it like a victory lap.
bonkquake|Bonkquake|diesel|bonkmouse@20|r|bulk|#8a7a90 #f2c23a|roundears tail big dizzy|It saw the light at the end of the tunnel and ate it.
nightderby|Midnight Derby|spin|rollerbat@24|r|bat|#3a2f5a #f08ad0|big ears fangs helmet stars|Quads by day, hangs from the disco ball by night.
burnmark|Saddlesaur|climb|chafehog@26|r|croc|#a83a4a #ffd0d8|spikes angry big horns|Started as a small sore spot. Everything big does.
segmentbaron|Crown Squirrel|sprint|segsquirrel@26|r|quad|#8a4a2a #f2c23a|ears bushy crown big watch|Buries stolen crowns all over town. Remembers nearly all of them.
grandnome|Grand Metronome|spin|metromantis@26|r|bug|#2f5a4a #f2c23a|antennae arms big wings watch|Has never been early. Has never been late. Has never been invited back.
moraine|Moraine Monitor|climb|gravelgecko@28|r|croc|#8a7a6a #d9b87a|spots tail dust big spikes|Swallows a kilo of gravel every morning for its digestion. Digests cars.
emperorpuddle|Emperor of Puddles|diesel|puddlepenguin@28|r|bird|#23305a #f2c23a|belly drip big crown ruff puddle|His empire is mostly ankle deep.
sealantshell|Sealant Tortue|climb|tubelessturtle@28|r|shell|#3a5a5a #f4f1e6|drip big spikes bubbles|Punctured forty times today. Has not noticed one.
voleplayer|Avatar Vole|spin|virtualvole@28|r|quad|#5ad0e8 #f08ad0|roundears grid big stars helmet|Weighs four hundred grams. Has entered itself as fifty kilos.
runawaybunch|Lemming Express|diesel|pacelemmings@30|r|quad|#c98f5a #4c95d6|roundears trio big flag streaks|The one at the front finally learned to read a map.
regatta|Duck Regatta|diesel|ducks@26|r|bird|#f2d24a #2f8a5a|trio big flag cap streaks|They grew up. They got organised. They got a flag.
slumberjack|Slumberjack|diesel|restsloth@32|e|ape|#6a5a4a #a9c09a|sleepy big shaggy moss beard|Slept through a storm, a harvest and two world championships. Woke up enormous.
trampolinx|Clear Air Hare|sprint|bunnyhop@30|r|quad|#4c95d6 #ffffff|longears air big wings streaks|Hopped a kerb one day and simply never landed.
twentyoneturns|Hairpin Serpent|climb|switchsnake@32|e|serpent|#3f7a4a #f2c23a|big fins crown trackstripes|Twenty-one bends, each with a number and a grudge.
nachtlicht|Broom Light|diesel|lanternfly@32|r|bug|#d8322f #ffe26a|wings glow antennae lantern big|Leads home everyone who came last, and is oddly proud of every one.
grandhaunt|Grand Haunt|diesel|ghost@36|e|wisp|#dfe9f2 #8a6ad0|big crown smoke lights stars|Still friendly. Much bigger. Please be normal about it.
finalkilometre|Red Kite Fox|sprint|flammefox@32|r|quad|#e0383b #ffffff|ears bushy flag big flame streaks|You see the red arch. You see the tail. That is your lot.
coffinbeak|Supertuck Toucan|sprint|tucktoucan@32|r|bird|#1a1d24 #f0953a|bigbeak tuck big streaks helmet|Banned in eleven countries. Sits on the top tube anyway.
scarabdisc|Solid Scarab|sprint|discbeetle@34|r|bug|#1c1a26 #f2c23a|disc big horn shine wings|Whum. Whum. Whum. That is the sound of you losing.
oracleparrot|Radio Parrot|spin|cageparrot@36|r|bird|#d8322f #4fa860|beak talk cap whistle bigwings big|Has heard every team car for ten years and is ready to talk.
quillwall|Quillwall|diesel|pelopine@38|e|urchin|#3a3a44 #f2c23a|big spikes angry crown|A hundred and seventy riders, no gaps, all of them sharp.
banquetbandit|Banquet Bandit|diesel|snackraccoon@38|e|ape|#5a5a6a #f2c23a|roundears mask bushy big banana cap|Hit nine feed zones in one afternoon. Left thank you notes.
perpetualshell|Threshold Tortoise|diesel|tempotortoise@38|e|shell|#2f5a6a #e8d36a|helmet big watch spikes|It is still doing the same number. It has been doing it since Tuesday.
wattquake|Warhead Rhino|sprint|wattrhino@44|e|bulk|#4a4f5a #f0752e|horn horns angry big embers flame|Two thousand watts. Steers on the second of March.
pendulumsteed|Eternal Steed|diesel|hourhorse@44|e|hoof|#3a2f5a #f2c23a|big mane watch halo stars tail|Rode the hour. Asked for another one.
wallbasilisk|Cockatrice of the Wall|spin|bonkbasilisk@60|e|wyrm|#5a2f4a #9fe05a|crown angry big bigwings teeth|Look it in the eye at kilometre one hundred and sixty. Nobody has twice.
monsoonewt|Monsoon Salamander|diesel|drizzlenewt@26|u|newt|#2f6a8f #9fd2ff|tail drip big frill cap|It was only spitting when you left.
peasouper|Pea Souper|spin|fogmoth@30|r|moth|#b9c4c0 #6a7f7a|big antennae smoke sleepy|You can hear it. You cannot see your own hands.
galegull|Force Ten Gull|sprint|gustgull@26|u|bird|#e8eef4 #f2c23a|big bigwings angry streaks bigbeak|Flies backwards to work. Gets there before you.
meltdownlizard|Tarmac Dragon|climb|heatlizard@32|r|croc|#d8602e #f2c23a|spots big sail flame dust|The road is soft where it has been lying.
permafrost|Permaferret|diesel|frostbiteferret@32|r|otter|#9fc8e0 #ffffff|cold icicles big ruff whiskers|Has been cold for forty thousand years. Has not once complained, unlike you.
hailmarshal|Hailstorm Boar|climb|hailhog@34|e|bulk|#7a8fa8 #ffffff|big cold tusks icicles angry spikes|The insurance people know its name.
doublerainbow|Double Rainbow|spin|rainbowcarp@34|e|serpent|#f08ad0 #5ad0e8|big fins stripes halo stars|What does it mean? It means you are about to lose.
thundercolossus|Yak of the Anvil|sprint|thunderyak@42|e|bulk|#2a2f4a #f2d24a|shaggy horns bolt big angry lights embers|Count the seconds between the flash and the yak.
blizzardangel|Archangel of the Drift|diesel|snowangel@34|e|wisp|#ffffff #a9d4f0|halo cold big crown icicles lights|You lay down in the snow and made one. It got up.
sirocco|Sirocco Stoat|sprint|mistralmink@34|e|otter|#c89a5a #f4e2b8|tail streaks dust big fangs ruff|Came over from the desert with half of it in its coat.
lunarmonarch|Moon Empress|spin|moonmoth@26|r|moth|#dfe6ff #8a6ad0|big glow antennae crown stars lights|She pulls the tides. She could pull a bunch.
wideawowl|Three A.M. Owl|spin|insomniowl@34|e|bird|#4a3a5a #f0953a|ears dizzy big bigwings stars lights|It is thinking about something it said in 2009.
sunlark|Sunlark|sprint|dawnlark@30|r|bird|#f0953a #ffe26a|talk big bigwings halo whistle|Goes up and drags the day after it by one corner.
lighthousecrab|Lighthouse Keeper|climb|headlampcrab@30|r|crab|#f4f1e6 #e0383b|big lights lantern barnacles stripes|Swapped its shell for a lighthouse. The lighthouse has not noticed.
owlcatcher|Dream Jar|diesel|nightjar@34|e|bird|#3a3348 #b05ae0|sleepy big bigwings bell stars bigbeak|Eats moths, moonlight and whatever you were just dreaming about.
cadulathegrand|Lord Cadula|spin|vampirebat@42|e|bat|#1a1420 #d8322f|big ears fangs crown ruff smoke scar|Has been invited in. That was a mistake.
overtimeghost|Ghost of Overtime|diesel|ghostrider2@30|r|wisp|#8a94a3 #4c95d6|sleepy big watch smoke chain|It only stayed to finish one thing.
nebulasnail|Nebula Snail|spin|starsnail@42|e|snail|#1c1a4a #f08ad0|stars big lights halo rune|It carries a small galaxy around and has never once brought it up.
summitibex|Hairpin King|climb|switchgoat@26|u|hoof|#8a7a6a #f4f1e6|bighorns horns beard crown big|Ten bends a day since it was a kid. It is not a kid now.
gradientgiant|Gradient Ogre|climb|gradientgnome@32|r|ape|#7a5a4a #d8322f|cap beard big hammer angry|The sign said fifteen. It ate the sign.
stormpuffin|Admiral Puffin|climb|summitpuffin@34|e|bird|#1a1d24 #f0752e|bigbeak big bigwings cap ruff scar|Two thousand metres up and still smells of fish.
bigringtitan|Fifty-Six Tooth Slug|climb|kidneyslug@32|r|worm|#4a4a5a #f0752e|angry big cog spikes teeth|Has never shifted down. Does not accept that there is a down.
stoopdove|Falling Star Dove|sprint|descendingdove@34|e|bird|#eff4fa #f2c23a|dive big bigwings streaks halo flame|Peace, at a hundred and eleven kilometres an hour.
grandtourtitan|Colossus of the Long Day|climb|granfondogolem@42|e|golem|#6a6a72 #d8322f|cobbles big moss flag rune crown snowcap|Every rider who finished pinned a number on it. It is wearing nine thousand.
falsesummit|False Summit Fox|diesel|crestcrest@32|r|quad|#b9762e #f4e2c0|ears bushy sleepy big snowcap scar|That is the top. No. That is the top. No.
komunderlord|Polka Dot Underlord|climb|kommole@32|r|quad|#f4f1e6 #d8322f|roundears polka big crown goggles mud|Takes the points from underneath.
funicat|Gondola Lion|diesel|cablecarcat@34|e|quad|#c8962e #4c95d6|mane tail hang big bell crown|Does not climb. Is conveyed.
turbojerboa|Afterburner|sprint|jetjerboa@32|r|quad|#e0a05a #f0752e|longears tail air flame streaks big helmet|Two back legs and a complete disregard for landing gear.
peakzilla|Peakzilla|sprint|peakpowerpika@26|u|ape|#e0b84a #d8322f|roundears angry big teeth flame|One very good five seconds and it has never been the same.
mach1snail|Mach Snail|sprint|sonicsnail@42|e|snail|#4c95d6 #f0752e|helmet streaks big flame fins|The slime trail is on fire.
chronotapir|Lord of the Skinsuit|sprint|tttapir@34|e|bulk|#2a2f3a #eff4fa|helmet stripe big watch streaks|Forty kilometres alone with nobody but its own nose.
echidnatrain|Convoy Porcupine|diesel|drafthedgehog@32|r|urchin|#6a5138 #4c95d6|spikes streaks big flag|One spine each. Everybody holds the one in front.
pistolprawn|Heavyweight Shrimp|sprint|sprintshrimp@34|e|scorpion|#3fa87a #f0752e|arms big antennae spikes shine crown|Punches so hard that the water boils. You are not even in water.
starshiproo|Orbital Roo|sprint|rocketroo@32|r|quad|#d8602e #eff4fa|longears tail flame big stars helmet|There was a joey in the pouch. It is mission control now.
tntsalamander|Nitro Salamander|sprint|nitronewt@32|r|newt|#f0752e #ffe26a|flame big embers frill angry|Handle with care. Or do not handle. Do not handle.
gravelkaiser|Kaiser Gravel|climb|gravelgator@34|e|croc|#7a6a4a #f4e2b8|spikes dust big teeth crown cobbles scar|Fifty kilometres of white road and it is lying across all of them.
slothstorm|Lightning Sloth|sprint|velocisloth@42|e|ape|#8a7a5a #f2d24a|sleepy streaks big bolt shaggy|Four hours of nothing at all. Then this.
anacurve|Critical Power Anaconda|diesel|powercurvepython@34|e|serpent|#2f5a4a #5ad0e8|grid big fins spikes crown|Drops steeply on the left. Goes on for ever to the right.
thresholdeagle|Threshold Eagle|climb|ftpfalcon@32|r|bird|#5a3f2a #f2c23a|bigwings crown big angry ruff|Went up two watts. Told the entire valley.
formodile|Fitness Leviathan|diesel|ctlcrocodile@34|e|croc|#23405a #7cf0c0|spikes big grid lights teeth fins|Forty-two days of patience with a jaw on the end.
loadtoad|Overload Toad|climb|tsstoad@42|e|frog|#a83a4a #f2c23a|angry big spikes bubbles crown rune|Three hundred points in a day and the graph went off the paper.
savannahzebra|Aerobic Zebra|diesel|zone2zebra@32|r|hoof|#f4f1e6 #1a1d24|stripes mane sleepy big halo watch|Could do this all day. Has. Is.
cuckooclock|Cuckoo Clock Tower|spin|cadencecuckoo@26|u|bird|#7a4a2a #f2c23a|talk big watch crown whistle|On the hour, every hour, at ninety-five rpm.
lanceleviathan|Evenly Paced Narwhal|diesel|npnarwhal@34|e|whale|#5a7a9a #f4f1e6|horn big fins lights halo|One long, straight, level line with a whale behind it.
deepsleephamster|Hibernator|diesel|hrvhamster@32|r|bulk|#d9a86a #fff1dc|roundears sleepy big fluff ruff moss|Slept seven nights in a row and just kept going.
pivotspider|Pivot Table Spider|spin|spreadsheetspider@32|r|spider|#1f7a4a #eff4fa|grid big crown lights antennae|Rows, columns, and you in cell D7.
boundweevil|Featherweight Weevil|climb|wkgweevil@34|e|bug|#5a4a8a #f2c23a|antennae shine big horn wings crown|Carries two hundred times itself uphill and has drilled out its toothbrush.
applausehyena|Ovation Hyena|sprint|highfivehyena@32|r|quad|#c98f5a #f08ad0|ears spots talk big thumbs mane|Laughs at everything, claps at everything, means about half of it.
kudoshopper|Kudos Boomer|diesel|kudoskangaroo@26|u|ape|#c9804a #f0752e|longears tail thumbs big towel|Gave a hundred thumbs up. Grew the thumbs for it.
stampede|The Whole Herd|diesel|groupridegnu@32|r|bulk|#5a5a6a #d9b87a|horns trio big dust mane|Rolling out at nine. Rolling over you at nine fifteen.
parliamentcrow|Unkindness|spin|crewcrow@32|r|bird|#14141c #b05ae0|talk big bigwings ruff smoke scar|Has read all fifty posts and has notes.
oddsmakerbeaver|House Beaver|sprint|bettingbeaver@34|e|otter|#5a3a24 #4fa860|roundears tusks big crown cap chain|Built the dam, owns the lake, sets the line.
mallardmarshal|Duel Master Drake|sprint|duelduck@32|r|bird|#2f5a3a #f2c23a|cap angry big flag scar ruff|Ten paces, turn, quack.
chrononomad|Your Best Self|diesel|ghostpacer@34|e|wisp|#7cf0c0 #1f4a6a|helmet big streaks lights halo|It is you, on the best day you ever had. It has not aged at all.
bodyguardwombat|Wingbeast|diesel|wingmanwombat@32|r|bulk|#6a5a4a #4c95d6|roundears towel big helmet scar|Ten rides together. It would take a bus for you.
ultrachinchilla|Terrace Chinchilla|spin|cheerchinchilla@26|u|quad|#b9b4c9 #e0383b|roundears fluff flag big talk whistle|Ninety minutes, both halves, extra time, no voice left.
imperialpeacock|Emperor of the Top Step|sprint|podiumpeacock@42|e|bird|#1f5a8a #7cf0c0|bigwings crown big halo stars ruff|There are three steps. It had the other two taken away.
chainkraken|Ten Thousand Kilometre Chain|spin|chainlube@26|u|serpent|#3a3a44 #f0953a|shine big chain fins rust|One hundred and sixteen links, every one of them worn, every one of them loyal.
toolboxbat|Workshop Vampire|spin|spareboxbat@32|r|bat|#4a5a6a #e0383b|big ears chain rust lantern watch|Comes out after midnight to fix the thing you nearly fixed.
leverlouse|Bead Breaker|climb|tyrelevertick@32|r|bug|#d8b23a #2f3440|antennae spikes big horn arms|Has never met a tyre it could not get off. Has pinched every tube.
pandaprecise|Dual Sided Panda|diesel|powermeterpanda@26|u|bulk|#f4f1e6 #1a1d24|roundears mask big grid lights|Left forty-nine. Right fifty-one. It has booked a specialist.
ergsquid|Giant ERG Squid|spin|smarttrainersquid@34|e|squid|#1f2f5a #5ad0e8|grid big lights chain scar|You do not hold the watts. The watts hold you.
cleatbeetle|Titanium Bolt|climb|cleatcockroach@42|e|scorpion|#8a94a3 #f2c23a|shine big spikes helmet chain rust|Five hundred rides, no thread left, still will not come out.
turbinetoad|Industrial Fan Toad|diesel|fanfrog@26|u|frog|#4a5a6a #9fd2e0|puddle big cog grid chain|Setting one: breeze. Setting two: hold the cat.
nplusone|N+2 Narwhal|diesel|nbp1@34|e|whale|#2f5a6a #f0953a|horn horns big fins wheel barnacles|There was a space on the wall where another one could go.
aeroibis|Wind Tunnel Ibis|sprint|aerohelmetibis@32|r|bird|#2a2f3a #f08ad0|tall helmet big streaks bigbeak wings|Cannot look down. Cannot hear. Saves four watts.
kneesockheron|Over-the-Knee Heron|spin|sockheightheron@26|u|bird|#f08ad0 #f4f1e6|tall stripes oneleg big crown|The officials brought a ruler. The ruler was not long enough.
ristrettoeel|Triple Ristretto Eel|sprint|espressoeel@26|u|serpent|#2a1810 #e0a05a|dizzy big fins smoke bolt|It has not blinked since the café. It would like to tell you an idea.
viennoisecrab|Pain au Crustacé|climb|croissantcrab@32|r|crab|#d9a05a #6a3a20|cobbles big crown shine|Twenty-seven layers, a chocolate centre and two very buttery claws.
gelwarlock|Gel Warlock|diesel|gelgoblin@32|r|ape|#5a3f8a #9fe05a|drip angry cap big beard bubbles|A hundred empty sachets round a small green fire.
bananabaron|Split Baron|spin|bananabat@26|u|bat|#f2d24a #7a4a2a|big ears banana fangs crown|Three scoops, two wings, one cherry, no shame.
mochiroo|Rice Cake Samurai|diesel|ricecakeroo@34|e|ape|#f4f1e6 #d8322f|longears tail helmet big shine flag|Wrapped each one in foil by hand at five in the morning. It is ready.
gateauking|Gâteau Maximus|diesel|cakestopcat@32|r|quad|#f0b8c0 #6a3a2a|ears tail crown big fluff bell mane|Three tiers. Sits in the window so nobody else can have the last slice.
brinetortoise|Brine Elder|climb|pickleturtle@34|e|shell|#5a7a3a #d9e07a|drip big barnacles bubbles crown weed|Four hours in, both calves gone, it drank the whole jar and stood up.
porridgemastiff|Bowl Mastiff|diesel|porridgepug@32|r|quad|#a98a6a #f4f1e6|roundears sleepy big fluff ruff smoke|Up at six. Oats on. Do not speak to it until the honey is in.
mochimogul|Passport Mole|spin|mochimole@42|e|bulk|#e79ad0 #f4f1e6|roundears big shine crown goggles flag|Three countries, three stamps, one hundred and eleven sweets.
doughnaut|Doughnaut|diesel|bonkbagel@34|e|blob|#e0b05a #f08ad0|ring dizzy big halo stars spots|Bonked so hard it left the atmosphere. There were sprinkles up there.
resolutionwyrm|Twelfth Month Wyrm|diesel|newyearnewt@32|r|wyrm|#2f3f7a #f2c23a|stars big bell halo whiskers|Everybody makes one on the first. This is what one looks like if you keep it.
albatrosspair|Golden Wedding Albatross|spin|valentinevulture@34|e|bird|#f4f1e6 #f08a9a|trio big bigwings halo ruff bell|Fifty years on one tandem. The one at the back has been steering the whole time.
monumentram|Monument Ram|climb|springlamb@32|r|hoof|#e8e0d0 #8a7a6a|fluff cobbles bighorns big mud scar|Mud to the eyebrows and a cobble under one arm.
midsummerbeetle|Solstice Queen|sprint|solsticesun@42|e|moth|#ffcf4a #f0752e|glow big halo crown stars lights antennae|There is no night in her. She stayed for the whole of it.
grandtourtoad|Sofa King Toad|diesel|tourtoad@34|e|frog|#6a4a3a #f2c23a|sleepy big crown flag banana|Three weeks, twenty-one stages, one cushion with a permanent toad in it.
autumnmonarch|October Crown|spin|leafpeeper@32|r|bird|#c8502e #f2c23a|bigwings big crown leaf ruff tail|Turns the whole valley orange with one shake.
lanternhog|Jack Lantern|climb|pumpkinpig@34|e|bulk|#e8762e #1a1d24|roundears angry big flame lantern smoke crown|Hollow, glowing, and grinning at something just behind you.
gobblerking|Fanfare Turkey|diesel|turkeytrot@32|r|bird|#7a3a24 #f0b84a|bigwings big ruff crown flag|Everyone else is in bed. It has already done forty in fancy dress.
yuletitan|Great Fir|diesel|festivefir@42|e|treant|#5a4030 #1f7a4a|stars snowcap big lights bell crown halo|It was up before you were. It has presents. They are watts.
blitzenbull|Tail Light Stag|spin|rudolf@34|e|hoof|#6a3f28 #e0383b|antlers glow big lights ruff bell scar|Seven nights in the dark in December and it lit all seven.
fortytwotoucan|Deep Fried Toucan|sprint|toastertoucan@34|e|bird|#1a1d24 #f0953a|bigbeak big flame smoke bigwings bolt|Do not put a fork in it. Somebody put a fork in it.
racecar|Racecar|spin|palindromepig@34|e|bulk|#f08ad0 #1a1d24|roundears wheel big helmet stripes|Same forwards as backwards, and quick in both.
weekdaymole|Friday Mole|diesel|mondaymole@32|r|quad|#4c95d6 #f2c23a|roundears goggles big stars flag thumbs|It got through all of them, one Monday at a time. It is Friday.
octosock|Laundry Day Kraken|spin|oddsock@26|u|squid|#e0383b #4c95d6|stripes big spikes bubbles fins|Eight socks, sixteen patterns, no pairs.
signaltortoise|Four Way Junction|diesel|traffictortoise@32|r|shell|#3a4152 #4fa860|glow big lights chain cobbles|Has eight lamps and has never let two of them be green.
catastrogull|Gullmageddon|sprint|seagullofdoom@32|r|bird|#f4f1e6 #d8322f|angry big bigwings bigbeak flame scar|It ate the bin. It ate the sign about not feeding it.
hippoquake|The Crater|climb|pothaha@42|e|bulk|#6a6f7a #4c95d6|roundears big puddle teeth cobbles horns moss|They tried filling it in. They tried a cone. It ate the cone.
obviousgeneral|General Knowledge|spin|catchwords@26|u|ape|#4a6a4a #f2c23a|cap talk big beard thumbs watch|Promoted for pointing out that it was uphill.
interchange|The Magic Roundabout|spin|spaghettisnake@34|e|serpent|#d9a05a #4c95d6|zigzag big trackstripes lights fins chain|Five small roundabouts going one way round a big one going the other.
tigerfull|Not So Tiny Tiger|sprint|tinytiger@24|u|quad|#f0953a #1a1d24|ears stripes tail big teeth angry scar|Everyone said how sweet. It heard them. It ate its vegetables.
cyclopstempo|Unblinking Century|spin|cosmiccyclops@42|e|golem|#4a3f7a #f2c23a|horn big lights halo rune crown|One eye, one number, ten minutes, no blinking.
quackspress|Bullet Train Duckling|diesel|ducklingdrafter@32|r|bird|#f2d24a #4c95d6|trio streaks big helmet whistle|Departs on the second. Three ducklings, no stops.
lastvulture|Sag Wagon Condor|diesel|beardedvulture@34|e|bird|#3a3440 #d8322f|ruff big bigwings sleepy lantern scar wheel|It does not chase anybody. It simply keeps coming.
cabinetmimic|Drinks Cabinet Mimic|climb|mimicbottle@34|e|bin|#6a4a34 #5ad0e8|tusks angry bottle big teeth lantern lights|You left a cage empty for ten rides. It moved on to furniture.
barnacleking|Channel Marker|climb|pricklebuoy@30|r|urchin|#d8322f #f4f1e6|big barnacles lights bell spikes|Rings when boats get close. Rings when you get close.
sevenspoke|Mag Wheel Star|spin|fivespoke@32|r|star|#4c95d6 #f2c23a|big shine crown lights|Grew back every spoke it ever lost, all at once, in alloy.
megavolteel|Substation Eel|spin|drainpipeeel@36|e|serpent|#23304a #f2d24a|big fins bolt lights chain|The street has been dark since Tuesday. It is full.
ferrymanstork|The Ferryman|diesel|ferryheron@38|e|bird|#23283a #f2c23a|tall bigbeak big lantern crown bell weed|One coin over. Nobody has asked about back.
logjaw|Log Jaw|sprint|mirecroc@34|e|croc|#4a3a24 #8fae5a|big mud moss teeth twigs angry|You sat on it. You ate a sandwich on it. It let you.
midgestorm|Midge Weather|spin|bogmidge@28|r|wisp|#2f2f3a #9aa3b0|big smoke wings angry|The forecast says dry, light wind, and four billion midges.
velvetmoth|Black Tie Moth|spin|sootmoth@34|e|moth|#1a1822 #f0752e|big antennae crown embers ruff|Eats only the finest merino. Leaves a card.
deepcaver|Shaft Champion|sprint|potholer@32|r|bug|#6a4a2a #f2c23a|helmet antennae cleats big lantern chain scar|Went down for fun. Came up in another county with a medal.
lightningbug|Rally Ladybird|spin|ladybrake@32|r|bug|#d8322f #ffffff|spots bigwings antennae helmet streaks flame|Counted her spots. Decided that was enough counting.
choirhopper|Grand Orchestra Hopper|spin|hushhopper@34|e|bug|#4fa860 #f2c23a|longears cleats crown big whistle wings|A whole field, one bow, and a pause exactly where you were about to breathe.
thornfox|Hedge Marshal|sprint|bramblefox@36|e|quad|#8a3a20 #7cc47f|ears bushy twigs big spikes leaf scar|The hedge is not in its way. The hedge works for it.
fairyringtim|Ringmaster Timothy|spin|toadstooltim@32|r|shroom|#d8322f #f4f1e6|big spots crown shrooms beard|You did lick him, then. Welcome to the ring.
martenmarvin|Marvin the Magnificent|sprint|pinemarvin@36|e|otter|#7a4424 #f2c23a|ears whiskers bushy big crown bigwings cap|Paid everybody back their nuts. With interest. In public.
lichenlord|Lichen Laird|spin|lichenlad@38|e|snail|#5a6a5a #f0a83a|spots big moss crown rune beard|Four thousand years, four metres, and he can describe each of them.
snowedin|The Whole Drift|diesel|drifter@40|e|bulk|#eff6fb #7a9ab8|cold fluff sleepy big icicles horns|The door does not open. Neither does the other door.
skuadmiral|Pack Ice Pirate|sprint|iceskua@38|e|bird|#4a5a6a #d8322f|big bigwings angry icicles cap scar patch|Has a ship. It is somebody else’s ship.
absolutezero|Minus Forty|climb|coldsnap@40|e|croc|#5a9fd0 #ffffff|icicles teeth big cold spikes crown|The one number where both kinds of thermometer agree, and both of them have burst.
hightumble|Showdown|spin|tumblewheel@32|r|urchin|#8a5a34 #f2c23a|big dust spikes cap wheel|High noon. Empty street. It rolls in from the left.
pinkmirage|Salt Lake Prima|diesel|saltflamingo@38|e|bird|#e0508a #ffe3ee|tall bigbeak oneleg big crown bigwings shine|Swapped legs. The audience wept.
wallofsnail|Kerbstone King|climb|kerbsnail@32|r|snail|#6a6f7a #f2c23a|cobbles big crown scar|Buckled four hundred rims. Keeps the spokes.
lampstork|Lamplighter Crane|spin|streetlampstork@36|e|bird|#2f3a3a #ffe26a|tall lantern big lights bigwings crown|Lights the whole street, one beak at a time, then puts it out behind you.
hallwayhuntress|Aunt Tegenaria|climb|shedspider@32|r|spider|#3a2a24 #d9c0a0|big dust fangs crown lantern|The size of a dinner plate. Knows everyone’s birthday.
lastlight|Lastlight|spin|firstlight@50|e|moth|#2a2f5a #f0953a|big halo stars lights glow ruff|It was the first thing in the sky on your first ride. Now it waits up for you to get home.
`

export const GROWN_PETS: readonly GrownPet[] = LINES.trim()
  .split('\n')
  .map((l) => {
    const [slug, name, type, from, stage, body, col, f, ...blurb] = l.split('|') as [string, ...string[]]
    const [before, at] = from!.split('@') as [string, string]
    return {
      id: `pet.${slug}`,
      name: name!,
      type: type as BattleType,
      from: `pet.${before}`,
      at: Number(at),
      stage: stage as GrownPet['stage'],
      body: body!,
      col: col!.split(' ') as [string, string],
      f: f!.split(' ').filter(Boolean),
      blurb: blurb.join('|'),
    }
  })
