// The wild Hoggeymon (Ray, 24 December 2026: "a shitload of other hoggemon ... found in the water / mud / caves / long
// grass", plain ones common and impressive ones rare). Each lives in a habitat, turns up at its rarity and is found at
// its own levels, so a place in the world only says which habitats it has and how strong it is (areas.ts) and whoever
// fits is there. Every line is written by hand. Ids are made from the first word and are save keys: never rename one.

import type { Habitat, Rarity, Roamer } from '../habitats'
import type { BattleType } from '../types'

/** A wild Hoggeymon: where and how often it's found (Roamer), and who it is. */
export interface WildPet extends Roamer {
  readonly name: string
  readonly type: BattleType
  readonly body: string
  readonly col: readonly [string, string]
  readonly f: readonly string[]
  readonly blurb: string
  /** What it grows into, and the level it does. */
  readonly evolves?: { readonly to: string; readonly at: number }
  /** How strong it is beside its rarity's usual, in percent: a famously useless one is well under 100. */
  readonly might: number
}

// id|name|type|rarity|levels|body|colours|features|evolves to @ level|might|blurb
const LINES: Readonly<Record<Habitat, string>> = {
  water: `
tugling|Tugling|diesel|u|5-38|whale|#7c9ab0 #f0752e|barnacles whistle|anchorback@40||Pulls things ten times its size, mostly in the wrong direction.
sogsprat|Sogsprat|diesel|c|2-34|fish|#8b97a3 #c9d2d8|dizzy|dreadpike@30|55|Widely agreed to be the worst Hoggeymon there is. It heard you. It is remembering.
dreadpike|Dreadpike|diesel|e|36-70|serpent|#1f5f7a #f2c23a|big angry teeth fins||106|Spent thirty levels being laughed at. Has a list. You were nice to it, probably.
bidotter|Bidotter|spin|c|2-22|otter|#8a6242 #ecd3ae|whiskers bottle|weirwarden@22||Floats on its back with your bottle on its belly. It is its bottle now.
weirwarden|Weirwarden|spin|r|24-60|otter|#4d3a2c #d9b98a|whiskers weed scar cap||105|Runs the weir. Keeps a ledger of every bottle that has gone over it.
jellybidon|Jellybidon|spin|c|3-26|jelly|#e79ad0 #ffd7f0|bubbles|monsoonbell@26||Mostly water, a little electrolyte. Slightly fizzy if shaken.
monsoonbell|Monsoon Bell|spin|r|28-64|jelly|#5a5fd0 #9fd2ff|big lights drip bolt||104|Brings its own weather. Rings once before the rain starts.
splotch|Splotch|sprint|u|6-30|squid|#d9644a #f7b79a|bubbles|deepwriter@30||Squirts ink when startled, when happy, and once during a eulogy.
deepwriter|Deepwriter|sprint|e|34-70|squid|#4a2f6e #c79af0|big lights scar|||Has written down everything that ever sank. Eight copies at once.
skimray|Skimray|sprint|u|5-30|ray|#6fa8b8 #e9f4f2|spots|tidecloak@28||Glides over the riverbed looking expensive.
tidecloak|Tidecloak|sprint|r|30-66|ray|#1e3f6e #77c3ff|big lights fins|||You think the tide is going out. That is just it leaving.
bollardcrab|Bollard Crab|climb|c|2-24|crab|#e0692e #ffd9a0|barnacles|harbourmaster@24||Has been mistaken for a mooring post by four separate boats. Held on every time.
harbourmaster|Harbourmaster|climb|r|26-62|crab|#7a2f2a #f2c23a|big barnacles cap weed||106|Nobody docks without a word. The word is please.
clampet|Clampet|climb|c|3-28|clam|#a9a2b8 #f0a6b8|barnacles|pearlguard@28|85|Shuts when spoken to. A good listener, or shut.
pearlguard|Pearlguard|climb|r|30-66|clam|#3f4f8a #ffe3ee|big crown lights|||What is inside is worth a fortune. What is outside has never lost a finger.
kelpony|Kelpony|diesel|u|6-30|seahorse|#4fa87a #e8d36a|weed|riptidecourser@32||Rides the current side-saddle. There is no saddle.
riptidecourser|Riptide Courser|diesel|r|33-68|seahorse|#1f7f8f #bff5ea|big fins frill bubbles|||Can hold a pace into a flood all day. Finds canals beneath it.
pricklebuoy|Prickle Buoy|climb|c|2-30|urchin|#5a3f7a #a98ad0|bubbles|||Marks the channel. Also marks swimmers.
fivespoke|Fivespoke|spin|c|2-32|star|#f08a4a #ffd9a0||||Loses a spoke, grows it back. Loses a race, does not grow it back.
canalcroc|Canal Croc|climb|u|8-34|croc|#6a8a4a #c9d18a|weed|sluicejaw@34||Someone let it go when it got too big for the bath. It would like a word.
sluicejaw|Sluicejaw|climb|r|36-70|croc|#3f5a3a #e8d36a|big teeth chain scar||106|Opens and closes the lock by itself. Mostly closes.
drainpipeeel|Drainpipe Eel|spin|u|5-36|snake|#3a4a5a #f2d24a|bolt trackstripes|||Lives in the downpipe. Explains the lights flickering, and the smell.
ferryheron|Ferry Heron|diesel|u|10-44|bird|#7c8fa8 #f2c23a|tall bigbeak bell|||Stands on one side until somebody pays, then stands on the other.
anchorback|Anchorback|diesel|e|40-76|whale|#46617a #dfe9ee|big barnacles chain scar||104|Every ship it ever outlasted left something behind on it.
oldfathom|Old Fathom|diesel|l|52-100|whale|#141c3a #6a7fd0|big lights stars barnacles|||Older than the lake. Nobody knows how it got in. Nobody has asked it twice.
`,
  mud: `
muckfoal|Muck Foal|diesel|c|2-18|hoof|#8a6a4a #4a3420|mud ears|muddobbin@18||Four legs, one puddle, no regrets.
mudlet|Mudlet|diesel|c|2-22|blob|#7a5a3c #b08a5e|mud bubbles|wallowmaw@22|85|You scraped it off your frame and it followed you home.
wallowmaw|Wallowmaw|diesel|r|24-62|bulk|#5a3f2a #c79a6a|big mud teeth moss||104|Sits down in a bog and the bog moves over.
rutworm|Rutworm|climb|c|2-28|worm|#c98a7a #f0c0ae|mud|trenchwyrm@32||Follows the one good line through the field. Ruins the one good line.
trenchwyrm|Trenchwyrm|climb|e|34-72|worm|#6a2f3a #e88826|big teeth spikes embers||106|The course designer swears there was no trench there yesterday.
peatfrog|Peat Frog|sprint|c|2-24|frog|#6b7a3a #d9d08a|mud|quagbaron@26||Preserved in peat for two thousand years. Woke up wanting a snack.
quagbaron|Quag Baron|sprint|r|28-64|frog|#4a5a2a #f2c23a|big crown moss|||Owns the bog. Owns the next bog. Collects bogs.
splatsnail|Splat Snail|diesel|c|3-26|snail|#a0764a #d9b48a|mud|fenhouse@20||Arrives late, covered in it, delighted.
fenhouse|Fen House|diesel|u|22-60|snail|#6a5138 #b9c48a|big moss lantern shrooms||104|There is a light on inside and a smell of soup. It lets riders in out of the rain.
clodfoot|Clodfoot|climb|u|6-32|golem|#7d5f45 #a9825a|mud twigs|mirecolossus@34||Three fields in a trench coat.
mirecolossus|Mire Colossus|climb|e|36-74|golem|#4a3a2c #8fae5a|big moss mud teeth||105|Every shoe the bog ever took is in there somewhere. Size 44 left, anyone?
marshlight|Marshlight|spin|u|6-30|wisp|#6fd0a0 #2f8a6a|lights|willothewheel@30||Shows you a shortcut. Do not take the shortcut.
willothewheel|Will o’ the Wheel|spin|e|32-70|wisp|#8ff0c0 #1f6a7a|big wheel lights smoke|||The last wheel you will ever follow. Holds a lovely steady pace, though.
mirecroc|Hub Snapper|sprint|u|8-40|croc|#6a4f34 #a3b06a|mud moss|||Looks like a log until you put a foot down.
bogmidge|Bog Midge|spin|c|2-30|bug|#3a3a44 #9aa3b0|wings antennae||80|There is never one of them.
muddobbin|Mud Dobbin|diesel|r|18-56|hoof|#6a4a34 #2f2018|mane mud tail|||Pulled the first broom wagon. Still thinks you are going to abandon.
grandmothermire|Grandmother Mire|climb|l|50-100|croc|#2f3a2a #c9b04a|big moss shrooms crown lantern scar|||The bog is hers. The path is hers. The bike you lost in 1998 is hers.
`,
  cave: `
chipshell|Chipshell|climb|c|2-18|crab|#7a7f8a #c9a0b8|crystals|gemback@18|90|Has one gem. Shows it to absolutely everyone.
cartlet|Cartlet|sprint|u|4-20|bin|#6b7a90 #f0a03a|wheel rust|minecartmoll@20||A very small mine cart. Nobody pushed it.
driplet|Driplet|diesel|c|2-24|blob|#7ab0c8 #d7f0ff|drip icicles|stalagmaw@30|85|Drips once every nine seconds. Has been doing it since the ice went.
stalagmaw|Stalagmaw|diesel|r|32-68|golem|#6f7f8f #d7f0ff|big teeth icicles||104|Took ten thousand years to grow the bottom teeth. Very proud of them.
dynamobat|Dynamo Bat|spin|c|2-24|bat|#4a4f6e #8ff5ff|ears lights|vaultwing@25||Only lights up while it is flapping. Flaps quite a lot in the dark.
vaultwing|Vaultwing|spin|r|27-64|bat|#2a2440 #b05ae0|big ears fangs scar|||Hangs in the biggest chamber and hums. The chamber hums back.
lampworm|Lampworm|climb|c|3-30|worm|#b9a48a #ffe26a|lure|tunnelregent@36||Holds out a little light to see who comes. You came.
tunnelregent|Tunnel Regent|climb|e|38-74|worm|#3a2a5a #ffe26a|big crown teeth lure|||Every tunnel is its throne room. Take your helmet off.
spokespinner|Spokespinner|spin|u|6-30|spider|#6b5a7a #c9d6e6||wheelweaver@30||Laces a wheel overnight. Thirty-two spokes, all sticky.
wheelweaver|Wheelweaver|spin|r|32-68|spider|#2f2a3a #e0383b|big wheel scar|||Never been out of true in its life. Do not ride through the web.
quartzling|Quartzling|sprint|u|8-32|crystal|#a98af0 #dcb8ff|shine|prismarch@34||Rings like a glass when you tap it. Hates being tapped.
prismarch|Prismarch|sprint|e|36-74|crystal|#5ad0e8 #f08ad0|big crown lights stars|||Splits one sprint into seven colours and hits you with each of them.
echonewt|Echo Newt|diesel|c|2-26|newt|#f0c8c0 #e88a9a|frill sleepy|palewyrm@32||Has no eyes to speak of. Speaks of them often, often, often.
palewyrm|Pale Wyrm|diesel|r|34-70|wyrm|#e8dcd4 #e0808a|big frill sleepy||105|Has never seen the sun and is not sure you are being honest about it.
gloomcap|Gloomcap|climb|c|2-26|shroom|#5a5f9a #cfd6df|sleepy|sporewarden@24||Grows where it is dark and damp. Your shoe bag is ideal.
sporewarden|Sporewarden|climb|r|26-62|shroom|#2f6a6a #b9f0d0|big lights shrooms beard|||Breathes out once a season. The whole cave comes up mushrooms.
minecartmoll|Minecart Moll|sprint|r|20-58|wisp|#9fb0c4 #f0a03a|wheel lantern smoke|||No brakes in life. No brakes now.
gemback|Gemback|climb|r|18-56|crab|#4a5a6a #f06a8a|crystals|||A crab wearing a fortune. Pinches to order.
sootmoth|Soot Moth|spin|u|6-42|moth|#4a4450 #e0a05a|antennae|||Lands on the clean jersey. Always the clean jersey.
potholer|Potholer|sprint|c|2-32|bug|#8a6a3a #f2c23a|helmet antennae cleats|||Went down there for fun. Everyone is still asking why.
thelowlight|The Low Light|spin|l|48-100|jelly|#10142c #8ff5ff|big lure lights stars|||There is a lake under the lake, and something down there has left a lamp on for you.
underking|The Underking|climb|l|54-100|golem|#2c2836 #f0752e|big crown crystals rune embers scar||103|The mountain does not have a king in it. The mountain is sitting on one.
`,
  grass: `
thistlepip|Thistlepip|climb|u|5-32|newt|#8f6fc0 #9fd07a|quills|thistledrake@34||Floats about on the wind. Insists it is flying.
grassnip|Grassnip|sprint|c|2-20|quad|#7cc05a #d9f0a0|roundears tail leaf|meadowmane@24||Nips your ankles from the verge. Thinks it is winning.
meadowmane|Meadowmane|sprint|r|26-62|quad|#d9a84a #4fa860|mane tail leaf angry|||When the whole field leans one way with no wind, it is running.
nettlekin|Nettlekin|climb|c|2-18|sprout|#5a9a4a #3f7a3a|angry|stingbriar@17||Wanted a hug once. Everybody still talks about it.
stingbriar|Stingbriar|climb|u|18-40|sprout|#3f7a4a #a83a6a|spikes angry scar|thornmonarch@38||Grew over the bike rack in a week. The bikes are fine. You can’t have them.
thornmonarch|Thorn Monarch|climb|e|40-76|ape|#2f5a3a #d03a6a|big spikes crown leaf||105|There was a hedge maze here. It stood up.
dandyclock|Dandyclock|spin|c|2-24|puff|#f4f6ee #d9e0c4||seedstorm@26||One good breath and it is all over the county.
seedstorm|Seedstorm|spin|r|28-64|puff|#ffffff #b9d08a|big streaks crown|||Ten thousand of them, all going the same way, none of them asking you.
ladybrake|Ladybrake|spin|c|2-32|bug|#d8322f #1a1d24|spots wings antennae|||Counts her spots before every descent. Brakes once for each.
balehop|Balehop|diesel|c|3-24|bulk|#e0c060 #f4e2a0|shaggy|haystalker@27||A bale of hay that got bored. Rolls downhill and pretends it meant to.
haystalker|Haystalker|diesel|r|29-64|bulk|#b98a3a #6a4a24|big shaggy horns twigs|||You counted nine bales in that field. Count again.
cowpatbeetle|Cowpat Beetle|diesel|c|2-30|bug|#5a4a34 #8a7a4a|antennae mud|dungchariot@28|60|Pushes one ball of it up one hill every day. Will not be talked out of it.
dungchariot|Dung Chariot|diesel|r|30-66|bug|#2f5a6a #f2c23a|big wheel helmet horn||112|Finally got it over the hill. Nothing has stopped it since.
hushhopper|Hush Hopper|spin|u|5-38|bug|#a0c06a #f0f0d0|longears cleats|||Goes quiet when you walk past. Starts up again to tell the others.
larkspurt|Larkspurt|sprint|c|2-22|bird|#c9a06a #f4e2c0|whistle|skyclarion@23||Up at five. Wants you up at five.
skyclarion|Sky Clarion|sprint|r|25-60|bird|#e0b84a #4c95d6|big bigwings crown whistle|||One note from it and the whole bunch sits up and looks for the attack.
strawman|Straw Marshal|diesel|u|8-34|ape|#d9b45a #7a4a2a|twigs patch cap|hollowharvest@36||Still pointing at a turn the race stopped using in 1987.
hollowharvest|Hollow Harvest|diesel|e|38-74|ape|#6a4a2a #f0752e|big flame twigs scar smoke|||They stopped putting crows on it. The crows asked.
bramblefox|Bramble Fox|sprint|u|8-42|quad|#c8602e #f4e2c0|ears bushy twigs|||Knows every gap in every hedge and which ones close behind you.
thistledrake|Thistledrake|climb|e|34-72|wyrm|#7a4fae #6fbf5a|big quills bigwings||102|Lands softly on the hardest gradient it can find, then asks what kept you.
clovercalf|Clover Calf|climb|c|2-26|bulk|#9a6a4a #f4e6d8|leaf patch bell|fourleafbull@29||Eats luck. Has never found it filling.
fourleafbull|Fourleaf Bull|climb|r|31-66|bulk|#3a2f2a #4fa860|big horns leaf angry||104|Ran out of luck to eat. Started on fences.
thelongmeadow|The Long Meadow|diesel|l|50-100|bulk|#4a8a4a #f4e2a0|big moss antlers fluff stars shrooms|||You rode across it for an hour before it breathed in.
`,
  wood: `
bearlet|Ball Bearling|climb|u|4-22|ape|#7a5a44 #d9c0a0|roundears shine|loosebearing@22||Rolled out from under a tree and has not stopped fidgeting since.
dribbler|Silk Dribbler|climb|c|2-16|spider|#a9b89a #e8f8ff|drip|dewweaver@16|85|Its webs are mostly knots. It says they are abstract.
twigby|Twigby|climb|c|2-22|log|#8a6242 #e0c090|leaf|timberwake@25||A stick. No, look closer. No, it is a stick. Wait.
timberwake|Timberwake|climb|r|27-62|treant|#6a4a34 #7cc47f|big moss||104|Was a bridge for eighty years. Handed in its notice.
acornet|Acornet|diesel|c|2-26|sprout|#b9803a #7a5232|cap|oakfather@36||Small, round and extremely patient about it.
oakfather|Oakfather|diesel|e|38-76|treant|#5a4a34 #4fa860|big beard shrooms crown||105|Three hundred years growing, three hundred standing, and now it would like a ride.
barkmoth|Bark Moth|spin|u|6-28|moth|#a08a6a #e0c8a0|antennae|lunarveil@28||You leaned your bike against it. It was too polite to say.
lunarveil|Lunar Veil|spin|r|30-66|moth|#bfe8d0 #8a6ad0|big lights antennae stars|||Follows the moon. On cloudy nights it follows your rear light.
fawnwheel|Fawnwheel|sprint|c|3-24|hoof|#c98f5a #fff1dc|spots ears|stagbreaker@28||All legs. Has not been told which order they go in.
stagbreaker|Stagbreaker|sprint|r|30-66|hoof|#7a4a34 #f4e2c0|big antlers ruff scar|||Has never once waited for the lights.
rollerlouse|Roller Louse|diesel|c|2-24|shell|#6b7a90 #9aa3b0|antennae|siegelouse@27||Rolls up when worried. Rolls off when it is on a hill. Worries about hills.
siegelouse|Siege Louse|diesel|r|29-64|shell|#3a4152 #e0383b|big spikes helmet chain||105|Fourteen plates of armour round something that is still quite worried.
toadstooltim|Toadstool Tim|spin|c|2-30|shroom|#d8322f #f4f1e6||||Do not lick him. People keep licking him.
dewweaver|Dew Weaver|climb|r|16-54|spider|#8fae8a #e8f8ff|lights leaf|||Hangs a hundred tiny mirrors before dawn and is gone by the time you stop.
hootenant|Hootenant|diesel|u|6-28|bird|#8a6f52 #e8d8b8|ears cap|coloneldusk@29||Second in command of the night. Salutes everything, including bins.
coloneldusk|Colonel Dusk|diesel|r|31-68|bird|#3a3348 #f0a03a|big bigwings ears scar|||Knows where you were last night. Approves of the pace.
pinemarvin|Pine Marvin|sprint|u|7-40|otter|#6a3f28 #f2d08a|ears whiskers bushy|||A pine marten called Marvin. Fast, brown, and owes everybody nuts.
loosebearing|Loose Bearing|climb|r|22-60|ape|#4a3428 #c9a06a|big roundears teeth scar||106|You hear a faint grinding from the woods. That is not your bottom bracket.
thewooditself|The Wood Itself|climb|l|52-100|treant|#3a3a24 #7cc47f|big antlers rune lights|||Stop looking for it among the trees.
`,
  rock: `
doorstop|Doorstop|diesel|c|2-24|crystal|#a3a8b0 #7a7f8a|moss sleepy|standingstone@24|80|Has big dreams of standing.
pebblet|Pebblet|climb|c|2-18|blob|#9a938a #c9c2b8|cobbles|tumbledown@19|85|Got into your shoe at the bottom. Rode all the way up for free.
tumbledown|Tumbledown|climb|u|19-42|golem|#8a8378 #b9b0a4|cobbles angry|landslip@40||Used to be a wall. Came down on purpose.
landslip|Landslip|climb|e|42-78|golem|#5a524a #e88826|big angry spikes dust scar||106|The road is closed. It is why.
skree|Skree|sprint|c|2-26|newt|#b08a6a #e8c9a0|spikes dust angry|cliffdrake@34||Only knows how to go downhill sideways.
cliffdrake|Cliff Drake|sprint|r|36-70|wyrm|#8a4a34 #f2c23a|big spikes angry bigwings|||Sleeps on a ledge a hand wide. Rolls over in its sleep. Never falls.
cragkid|Crag Kid|climb|c|3-26|quad|#d8d2c8 #9a8a7a|horns beard|corniceram@29||Standing on something. Always standing on something.
corniceram|Cornice Ram|climb|r|31-66|quad|#7a7064 #f4f1e6|big bighorns shaggy scar||104|Headbutted a mountain once. The mountain has a col there now.
flintbeak|Flintbeak|spin|u|8-34|bird|#6a6f7a #f0752e|bigbeak embers|obsidiancondor@38||Strikes sparks off the road. Has burned down two picnics.
obsidiancondor|Obsidian Condor|spin|e|40-76|bird|#1c1a26 #b05ae0|big bigwings bigbeak ruff scar|||Its shadow gets to the summit a minute before you do.
mossback|Mossback|diesel|c|3-30|shell|#7a8a6a #c9b48a|moss|cairntortoise@33||Has not moved today. Has plans to.
cairntortoise|Cairn Tortoise|diesel|r|35-70|shell|#6a6a72 #d9d4c4|big cobbles moss flag||106|Walkers add a stone each. It has started carrying the hill.
lichenlad|Lichen Lad|spin|u|6-40|snail|#8a8f7a #e0b84a|spots|||Grows one millimetre a year and tells you about each of them.
standingstone|Standing Stone|diesel|r|24-62|crystal|#8f949e #5f6470|rune moss|||Been facing the sunrise for four thousand years. Turned round to look at you.
grandfatherscree|Grandfather Scree|climb|l|54-100|golem|#a39a8c #f4f1e6|big beard cobbles snowcap rune||102|Every mountain you have ever climbed was him, lying down.
`,
  snow: `
flurrkin|Flurrkin|spin|c|2-28|blob|#e4eef6 #a9d4f0|fluff cold|whiteout@32||A snowball with feelings. Mostly one feeling.
whiteout|Whiteout|spin|e|34-72|wisp|#f4faff #9ab8d8|big cold angry streaks|||You cannot see it. You also cannot see your front wheel.
frostnip|Frostnip|sprint|c|3-28|crystal|#a8def8 #e4f6ff|cold|glaciersaint@38||Goes for the fingers, then the toes, then the group chat.
glaciersaint|Glacier Saint|sprint|e|40-78|crystal|#5aa8e8 #ffffff|big halo icicles lights||103|Moves a metre a year, all of it forward.
sledpup|Sled Pup|diesel|c|2-26|quad|#b9c4d0 #ffffff|ears bushy bell|avalanchehound@30||Will pull anything. Has pulled a sofa. Nobody asked.
avalanchehound|Avalanche Hound|diesel|r|32-68|quad|#6a7f98 #ffffff|big ears bushy bell mane||105|You bring one down the mountain, you follow one down the mountain.
drifter|Drifter|diesel|u|10-46|bulk|#dfe9f2 #a9c0d4|cold fluff sleepy|||Comes in through the gap under the door. All of it, by morning.
iceskua|Ice Skua|sprint|u|8-44|bird|#7a8a9a #e8f4ff|bigwings angry icicles|||Eats what you drop. Has started making you drop things.
ptarmac|Ptarmac|climb|c|2-26|bird|#d9d4cc #8a7a6a|spots|ptarmageddon@31||White in winter, brown in summer, wrong in spring.
ptarmageddon|Ptarmageddon|climb|r|33-70|bird|#ffffff #e0383b|big bigwings angry flame||107|The P is silent. Nothing else about it is.
mitten|Mitten|spin|c|3-28|otter|#ffffff #f0b8c0|ears whiskers|erminecount@29||There were two of them this morning. It is not saying anything.
erminecount|Ermine Count|spin|r|31-66|otter|#f4f1ea #1a1d24|ears crown ruff bell|||Wears itself to parties.
coldsnap|Cold Snap|climb|u|9-46|croc|#9fc8e0 #e4f6ff|icicles teeth|||Arrives overnight. Gets the pipes first.
aurorox|Aurorox|climb|l|52-100|bulk|#23305a #7cf0c0|big horns lights stars shaggy cold|||When it shakes the snow off its back, the sky changes colour. Every time.
`,
  sand: `
puddletad|Last Puddle Tad|diesel|c|2-20|fish|#5aa89a #ffe26a|puddle|oasistoad@20|70|Lives in the only puddle for ninety kilometres. Very protective of it.
grainling|Grainling|diesel|c|2-26|blob|#e0c48a #f4e2b8|dust|dunelurker@31|85|It gets everywhere. It is everywhere. It is in your chain.
dunelurker|Dune Lurker|diesel|r|33-68|worm|#c89a5a #7a4a2a|big teeth spikes dust||105|The dune was over there a minute ago.
scuttlesting|Scuttlesting|sprint|c|3-26|scorpion|#c8703a #f2c23a||stingmarshal@28||Checks your shoes for scorpions. Then there is one.
stingmarshal|Sting Marshal|sprint|r|30-66|scorpion|#5a2a3a #f0752e|big helmet spikes scar|||Keeps order on the flats. The order is: it goes first.
pricklypete|Prickly Pete|climb|c|2-24|cactus|#5a9a5a #f06a8a|cap|constablecactus@23||Friendly, if you respect the first rule, which is distance.
constablecactus|Constable Cactus|climb|u|25-60|cactus|#3f7a4a #f2c23a|big helmet angry whistle||105|Both arms up since 1911. Has never once surrendered.
tumblewheel|Tumblewheel|spin|c|2-32|urchin|#b08a4a #d9b87a|dizzy dust|||Only ever turns up when it has gone quiet and somebody is about to attack.
mirage|Mirage|spin|u|8-34|wisp|#f4c890 #f08a6a|sleepy|fatamorgana@36||A café, two kilometres ahead. Still two kilometres ahead.
fatamorgana|Fata Morgana|spin|e|38-74|wisp|#f0a0c0 #6a5ad0|big crown stars lights|||An entire finish line, crowd and all. You sprinted for it. Lovely sprint.
sunskink|Sun Skink|sprint|c|2-28|newt|#e8a04a #d8322f|spots spikes|sailbackrex@39||Does nothing until eleven, then does it very quickly.
sailbackrex|Sailback Rex|sprint|e|41-78|croc|#a83a2a #f2c23a|big sail teeth angry||106|Points the sail at the crosswind and rides away from everybody.
saltflamingo|Salt Flamingo|diesel|u|8-44|bird|#f08a9a #ffd0d8|tall bigbeak oneleg|||Practises one-leg drills all day. Has never swapped legs.
oasistoad|Oasis Toad|diesel|r|20-60|frog|#3f9a8a #ffe26a|big bubbles leaf||104|The oasis is real. It is sitting in it. It is not sharing.
thenoon|The Noon|sprint|l|53-100|wyrm|#ffcf4a #ffffff|big flame halo bigwings embers|||No shade, no breeze, no water, and there it is, right overhead, wanting to race.
`,
  town: `
postlet|Postbox Pup|climb|c|2-18|bin|#e0605a #a8201f|sleepy|pillarboxer@18||Gets postcards. Only postcards. Hums while it reads them.
binjamin|Binjamin|diesel|c|2-24|bin|#5a7a6a #7f9a8a|banana|skiplord@25||Collected on Tuesdays. Always gets out by Wednesday.
skiplord|Skiplord|diesel|r|27-62|bin|#c8962e #6b7a90|big crown chain rust||105|One rider’s rubbish is his entire kingdom.
conekitten|Cone Kitten|sprint|c|2-22|quad|#f4a24a #ffffff|ears tail cone|roadworkslion@27||Closed a lane of the ring road by falling asleep in it.
roadworkslion|Roadworks Lion|sprint|r|29-64|quad|#e8a83a #f0752e|big mane cone angry tail||103|Diversion ends when it says so.
kerbsnail|Kerb Snail|climb|c|2-32|snail|#8f949e #c9ccd2|cobbles|||Tall enough to buckle a rim. Not tall enough to see.
streetlampstork|Streetlamp Stork|spin|u|8-42|bird|#4a5a5a #ffe26a|tall lantern sleepy|||Comes on at dusk. Goes off when you are right underneath it.
shedspider|Shed Spider|climb|c|2-30|spider|#5a4a44 #a08a7a|dust|||It is your bike now in the sense that it lives on it.
guttergoldfish|Gutter Goldfish|spin|c|2-30|fish|#f0953a #ffd9a0|puddle|drainshark@32|60|Won at a fair, lost down a grate, doing really well for itself considering.
drainshark|Drain Shark|spin|e|34-72|fish|#55657a #e8eef2|big fin teeth scar puddle||105|Every drain cover on your street is slightly loose. It checks them.
pillarboxer|Pillar Boxer|climb|r|18-56|bin|#d8322f #a8201f|angry thumbs scar||103|Takes a letter at nine and a swing at quarter past five.
sootkin|Sootkin|spin|c|2-26|blob|#3a3a44 #6b6b78|smoke angry|chimneywraith@28||Sneezes and redecorates.
chimneywraith|Chimney Wraith|spin|r|30-66|wisp|#4a4a58 #f0752e|big smoke embers cap|||Comes down for presents. Goes back up with your heat.
courierchimp|Courier Chimp|sprint|u|6-34|ape|#7a5a44 #e8c9a0|roundears cap watch|dispatchsilverback@37||Fixed gear, no brakes, your parcel is in a hedge.
dispatchsilverback|Dispatch Silverback|sprint|e|39-76|ape|#4a4f5a #c9ccd2|big angry cap chain scar||104|Runs forty riders and one radio. The radio is afraid of it.
pennyfarthing|Old Penny Farthing|diesel|l|50-100|bulk|#6a4a2a #f2c23a|big wheel ruff cap rust lantern|||The first one. It remembers when all this was cobbles, and it was faster then.
`,
}

const idOf = (slug: string): string => `pet.${slug}`

function read(habitat: Habitat, text: string): WildPet[] {
  return text
    .trim()
    .split('\n')
    .map((l) => {
      const [slug, name, type, rarity, levels, body, col, f, evolves, might, ...blurb] = l.split('|') as [string, ...string[]]
      const [lo, hi] = levels!.split('-').map(Number) as [number, number]
      const [to, at] = (evolves ?? '').split('@')
      return {
        id: idOf(slug),
        name: name!,
        type: type as BattleType,
        habitat,
        rarity: rarity as Rarity,
        levels: [lo, hi],
        body: body!,
        col: col!.split(' ') as [string, string],
        f: f!.split(' ').filter(Boolean),
        blurb: blurb.join('|'),
        might: might ? Number(might) : 100,
        ...(to ? { evolves: { to: idOf(to), at: Number(at) } } : {}),
      }
    })
}

export const WILD_PETS: readonly WildPet[] = (Object.keys(LINES) as Habitat[]).flatMap((h) => read(h, LINES[h]))
