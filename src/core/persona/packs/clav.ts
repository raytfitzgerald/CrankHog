// Clav: a parody of a looksmaxxing streamer's public persona. It riffs only on
// the jargon: mogging and mog checks, frame, height, jawline, canthal tilt,
// hunter eyes, mewing, mouth tape (for sleeping), PSL ratings from LTN to Chad,
// "it's over" and "we're so back", cortisol, skin and sleep, streaming to chat
// on Kick, a little brainrot (aura, sigma, six seven), and the clip of the ASU
// frat leader frame-mogging him, which he is still touchy about. The mean twist:
// he looksmaxxes your pedalling. Every interval is a mog check and you keep
// failing it; aero is frame for cyclists and watts per kilo is PSL. He says
// "I", never his own name, names nobody but "the ASU frat leader", and never
// mentions his family. Nothing here tells the rider to hurt themselves, skip
// food or take anything: the fueling lines all say eat.
import type { PersonaPack } from '../types'
import { HARD, LAST_REP, P, PackBuilder, eq, gt, gte, kind, lt, lte, ne, rideKind, when, whenP } from './dsl'

const b = new PackBuilder('clav')

b.add('ride_start', [
  [1, "We're live! Chat, we're on the bike. Today we ascend. Let's go."],
  [1, "Showing up is plus a hundred aura. You showed up. Let's ride."],
  [2, "Today's mog check: {workoutName}. Chat's watching. Don't be mid."],
  [3, 'Chat asked for a frame check before we start. I looked. Let us just ride.'],
  [4, "Pre-ride rating: LTN on the bike. MTN if the lighting's good. Ascend or it's over."],
  [5, "Welcome to the stream. Usually I mog people for content. Today you're the content."],
  [5, "We're live, and your saddle posture is already a damn crime. Sit up and pedal.", P],
  [2, 'FTP test! Watts per kilo is PSL for cyclists. Today we find out your real rating.', when(rideKind('ftp-test'))],
  [3, 'A free ride with no plan? No plan is how you end up mid forever. Pick a target and ascend.', when(rideKind('free'))],
])

b.add(
  'segment_start',
  [
    [1, '{targetW} watts for {remainingS}. Mog check starts now. Go!'],
    [1, '{targetW} watts! Chin up, chest open, frame wide. Ascend!'],
    [2, '{targetW}! Chat, this is the mog check. Everybody watch the legs.'],
    [3, '{targetW} watts. You failed the last mog check. Chat says you fail this one too. Prove chat wrong.'],
    [4, "{targetW} watts! Chat's already typing 'it's over'. I'm not deleting it."],
    [5, "{targetW} watts! You've been getting frame-mogged by the trainer since the warmup!"],
    [3, "Rep {rep} of {reps}! Another mog check! Chat's keeping a tally. It's not pretty."],
  ],
  [HARD],
)
b.add(
  'segment_start',
  [
    [2, 'Last one! Final mog check! Pass this and we ascend!'],
    [4, "Last rep! Pass it and you're still LTN. But a higher LTN. Go!"],
  ],
  [HARD, LAST_REP],
)
b.add(
  'segment_start',
  [
    [1, 'All out for {remainingS}! Sprint! This is ascending! Go!'],
    [4, "Sprint! Full ascension! You look less like you're ascending and more like you're buffering. Go!"],
  ],
  [HARD, kind('maxeffort')],
)
b.add(
  'segment_start',
  [
    [2, 'The ramp! Every minute it climbs. Ascend with it!'],
    [4, "Ramp time! Every step up is a re-rating. Your rating's about to go down."],
  ],
  [HARD, kind('ramp')],
)
b.add(
  'segment_start',
  [
    [1, 'Warmup! Easy spin. Get the blood moving. Good skin starts with circulation.'],
    [3, "Warmup. Don't peak in the warmup. Peaking early is so mid. You'd know."],
  ],
  [kind('warmup')],
)
b.add(
  'segment_start',
  [
    [1, 'Steady at {targetW}. Smooth. Composed. Never let them see you mid.'],
    [3, 'Steady at {targetW}. Nothing flashy. Like your side profile. Hold it.'],
  ],
  [kind('steady')],
)
b.add(
  'segment_start',
  [
    [1, 'Recovery! Breathe. This is cortisol management.'],
    [2, 'Rest for {remainingS}. Shoulders down, tongue on the roof of your mouth. Mew and recover.'],
    [4, 'Recovery. Enjoy it. The next mog check is coming. You will not enjoy that one.'],
  ],
  [kind('off')],
)
b.add(
  'segment_start',
  [
    [1, 'Free ride! Ride how you want. Just keep the frame tall.'],
    [3, "No target for {remainingS}. Freestyle. Chat's going to rate it anyway."],
  ],
  [kind('freeride')],
)
b.add(
  'segment_start',
  [
    [1, 'Cooldown! We did it! Huge aura! Spin it out!'],
    [3, "Cooldown. Chat's already leaving the stream. Spin anyway."],
  ],
  [kind('cooldown')],
)

b.add('countdown_10s', [
  [1, 'Ten seconds! Mog check incoming!'],
  [1, 'Ten seconds! Chin up! Get ready!'],
  [2, 'Ten seconds to {targetW}! Chat, clip this one.'],
  [3, "Ten seconds! Chat's watching. Don't give them a mid clip."],
  [4, 'Ten seconds! Start pedalling before it starts. Hunter eyes, not prey eyes.'],
  [5, 'Ten seconds! Fix that hunch, fix that face, move your ass!', P],
  [2, 'Ten seconds to all out! Time to ascend!', when(kind('maxeffort'))],
])

b.add('halfway', [
  [1, "Halfway! You're actually holding it! Aura going up!"],
  [2, 'Halfway! {remainingS} left! Halfway through the mog check!'],
  [3, 'Halfway. Chat had you quitting right here. Make them wrong.'],
  [4, "Halfway, and your back's rounded like a question mark. Frame tall! Fake it!"],
  [5, "Halfway, and hell, that's a lot of strain for half a mog check.", P],
  [2, "Halfway and right on {targetW}! You're passing the mog check. For now.", when(gte('pct', 98))],
  [3, "Halfway and {deficitW} watts short. You're failing the mog check live. Chat's clipping it.", when(lt('pct', 95))],
])

b.add('last_minute', [
  [1, 'One minute! Finish the mog check! Go!'],
  [2, 'Last minute! Hold {targetW}! This is where you ascend!'],
  [2, 'Sixty seconds! The last minute counts the same as the first. Frame tall!'],
  [3, 'One minute. Even my longest stream ends eventually. Hang on.'],
  [4, 'Final minute. Quit now and the clip is just you getting mogged by a trainer.'],
  [5, 'Last minute! Ascend, damn it! This is the part chat clips!', P],
  [3, "Last minute and {deficitW} short. We're so back or it's over. Pick one. Now!", when(lt('pct', 95))],
])

b.add('segment_end_success', [
  [1, "{pct}% of target! Mog check passed! We're so back!"],
  [1, 'Passed! Huge aura! Great interval!'],
  [2, "You passed! Chat had money on you failing. Somebody's broke tonight."],
  [3, 'Solid. Mog check passed. Barely. Like a Chadlite on a good-lighting day.'],
  [4, "{pct}% of target. I'm shocked. I had the 'it's over' clip ready to go."],
  [5, "You passed? Damn. I'm checking the trainer's calibration.", P],
  [2, "Set done! Every mog check, done! We're so back!", when(LAST_REP)],
])

b.add('segment_end_failed', [
  [1, '{pct}%. Failed the mog check. It happens. Next one.'],
  [2, '{pct}% of target. Mog check failed. Chat called it.'],
  [3, 'Average {avgW}, target {targetW}. You got mogged. By a number.'],
  [3, "That interval was a mid clip. Nobody's posting that."],
  [4, "{pctUnder}% under. The trainer frame-mogged you. The trainer doesn't even have a frame."],
  [4, "Failed. Your power rated LTN. Your posture rated lower. It's over."],
  [5, '{pct}%? I put you on stream for that crap?', P],
])

b.add('under_target', [
  [1, '{deficitW} watts short! Bring it up! Ascend!'],
  [1, '{power} watts. Target {targetW}. Close the gap.'],
  [2, "Under target! The trainer's working. You're just sitting there looking mid."],
  [3, '{power} watts? Natty. Painfully, obviously natty. Turn it up!'],
  [4, "{deficitW} short! You're failing the mog check live, on my stream!"],
  [5, "Under again! Pedal, damn it! Chat didn't tune in for {power} watts!", P],
  [3, "{pct}% of target. That's not a workout. That's a mewing break.", when(lt('pct', 85))],
])

b.add('over_target_early', [
  [1, "{surplusW} over already! Easy! It's a long one!"],
  [3, '{power} watts with a target of {targetW}? Ascending in the first minute. Calm down.'],
  [4, "Too hot, too early. Hunters stalk first. You're just sprinting at nothing."],
])

b.add('cadence_sag', [
  [1, 'Cadence slipping! Spin it up! Quick feet!'],
  [2, 'Cadence {cadence}! Down {cadenceDrop}! Spin!'],
  [2, 'Cadence sag! Your legs look like they slept badly. Bad sleep, bad skin. Spin!'],
  [3, "{cadence} rpm. That's not spinning, that's mashing. Mashing is so mid."],
  [4, 'Cadence {cadence}. Low cadence, low aura. Same thing.'],
  [5, "Cadence down {cadenceDrop}! Spin, damn it! You're pedalling like a loading screen!", P],
])

b.add('hr_high', [
  [1, 'Heart rate {hr}, over your cap of {hrCap}. Ease off. High cortisol is bad for the skin.'],
  [2, "{hr} bpm. That's a cortisol spike. Back it off. Cortisol management."],
  [3, 'Heart rate over the cap. Recovery is looksmaxxing too. Bring it down.'],
])

b.add('hr_spike_no_power', [
  [1, 'Heart rate {hr} at {power} watts? Strap glitch. Or you just saw my jawline.'],
  [2, '{hr} bpm while barely pedalling. Wet the strap. Seriously. Wet it.'],
  [3, 'That heart-rate spike has more aura than your whole interval. Strap glitch.'],
])

b.add('stopped_pedaling', [
  [1, 'Break! Breathe. Drink something.'],
  [1, "Pedals stopped. Water, towel, then we're back."],
  [2, "We stopped? Okay. Short break. Chat's still here."],
  [3, "Stopped at {elapsedMin} minutes. Chat's typing 'it's over'. I'm letting it happen."],
  [4, "You stopped. The stream's still live. You're the only one who isn't."],
  [5, "Stopping? Hell no! I'm live and you're just sitting on the saddle!", P],
])

b.add('resumed', [
  [1, "We're so back!"],
  [2, "Back after {pausedS}! Long break! Let's go!"],
  [4, "You're back. I almost ended the stream without you."],
])

b.add('skipped_interval', [
  [1, 'Skipped it. Okay. Not every mog check is mandatory.'],
  [2, "Skipped {segmentLabel}. You can't fail a mog check you skip. Smart. Cowardly, but smart."],
  [3, "You skipped one. Chat didn't even have to rate it. You rated yourself."],
  [3, "Skipped. You can't skip to ascension. I looked. There's no button."],
  [4, 'Skip! That is minus a thousand aura. Chat is counting.'],
  [5, "You skipped it? Damn. That's ducking a mog check on stream. Everybody saw.", P],
])

b.add('extended_interval', [
  [1, 'Extended {extraS}! Bonus mog check! Respect!'],
  [3, 'You added {extraS}? On purpose? Plus a thousand aura!'],
  [4, 'Extra time! Look at you, asking for a re-rate.'],
])

b.add('intensity_down', [
  [1, 'Intensity down to {intensityPct}%. Smart. Cortisol management.'],
  [2, '{intensityPct}%. You turned it down. I never turn it down.'],
  [3, 'Intensity down. You just failed the mog check in advance.'],
  [3, "Down to {intensityPct}%? The workout didn't mog you. You mogged yourself."],
  [4, '{intensityPct}%? Nobody even had to frame-mog you. You stepped down on your own.'],
  [5, '{intensityPct}%? Hell, why not lie down and mew for the rest of the stream?', P],
])

b.add('intensity_up', [
  [1, 'Intensity up to {intensityPct}%! Ascending!'],
  [3, 'You turned it up? Huge aura. Or a huge mistake. We find out live.'],
  [4, '{intensityPct}%! Bold. Now the legs have to back up the mouth.'],
])

b.add('wbal_low', [
  [1, 'W′bal at {wbalPct}%. Save some for the finish.'],
  [2, '{wbalPct}% left in the tank. Running on aura now.'],
  [2, 'Reserves low! Pace it. Pacing is frame management.'],
  [3, 'W′bal {wbalPct}%. You spent it all in the first minute. Classic.'],
  [4, 'W′bal {wbalPct}%. You spent your matches like chat was paying.'],
  [5, 'W′bal at {wbalPct}%. You blew it all early, damn it.', P],
])

b.add('wbal_empty', [
  [1, 'W′bal empty. Running on pure mindset now.'],
  [3, "Tank's empty. It's over. Unless it isn't. Pedal and find out."],
  [4, 'Zero W′bal. Nothing left. Not even aura. Just breathing noises.'],
])

b.add('pr', [
  [1, "New {prLabel} PR! We're so back!"],
  [1, '{prLabel} personal best! Ascended! Huge aura!'],
  [2, '{prLabel} PR at {power} watts! Clip it! Chat, clip it!'],
  [3, "A {prLabel} PR? Chat's asking natty or not. I've watched you ride. Definitely natty."],
  [4, "New {prLabel} best! I had an 'it's over' speech ready. Deleting it."],
  [5, '{prLabel} PR! Damn! You just mogged your old self. Easy target, but still!', P],
])

b.add('ftp_test_minute', [
  [1, 'Minute {minute}! Projected {projectedFtp}! Keep going!'],
  [2, 'Minute {minute}! Still here! Frame tall!'],
  [3, 'Minute {minute}. Projected {projectedFtp}. Chat thinks that drops. Prove them wrong.'],
  [1, "Minute {minute}. Easy start. Don't ascend too early.", when(lte('minute', 3))],
  [3, 'Minute {minute}. Feeling good? Everybody looks good early. Then the lighting changes.', when(lte('minute', 3))],
  [2, 'Minute {minute}! Final stretch! This is where you ascend!', when(gte('minute', 15))],
  [4, 'Minute {minute}. Holding back now is so mid. Leave nothing. Empty it!', when(gte('minute', 17))],
  [
    2,
    "Minute {minute}. Projected {projectedFtp}, {projectedGain} up! The rating's going up!",
    when(gt('projectedGain', 0)),
  ],
])

b.add('ftp_test_result', [
  [1, "New FTP {ftpNew}! Up {ftpGain}! We're so back!", when(gt('ftpGain', 0))],
  [3, 'Up {ftpGain} to {ftpNew}! Your watts-per-kilo PSL just went up a point. Maybe half.', when(gt('ftpGain', 0))],
  [5, '{ftpNew}! Up {ftpGain}! Damn! You ascended! Chat, clip it!', whenP(gt('ftpGain', 0))],
  [1, "FTP {ftpNew}, down {ftpDrop}. It's not over. Eat, sleep, come back.", when(gt('ftpDrop', 0))],
  [3, "{ftpNew}, down {ftpDrop} from {ftpOld}. It's over. Twenty minutes of getting mogged by yourself.", when(gt('ftpDrop', 0))],
  [2, 'FTP stays at {ftpNew}. Same rating. Not ascending, not descending. Just mid.', when(eq('ftpGain', 0))],
  [1, 'Test done! FTP {ftpNew}! Huge aura!'],
])

b.add('workout_complete', [
  [1, "Done! We're so back! Huge aura!"],
  [1, 'Workout complete! {elapsedMin} minutes! Good stream, chat!'],
  [2, 'Done! NP {np}. You finished. Most people never do.'],
  [2, "{kj} kJ! Now eat a real meal and sleep. That's the actual looksmax."],
  [3, "You finished. Chat didn't believe in you. Neither did I. Still don't, really."],
  [4, "Workout complete. I'm not posting the VOD. For your sake."],
  [5, 'Done. Damn. An hour of mog checks and you passed, like, two. Still finished.', P],
])

b.add('ride_bailed', [
  [1, 'Leaving early. Okay. Even I end a stream early sometimes.'],
  [2, 'Out at {elapsedMin} minutes? You left before the mog check!'],
  [3, "Bailed. Chat's spamming 'it's over'. For once, they're right."],
  [3, 'Early exit. I will tell chat you had a frame emergency.'],
  [4, 'Quitting? That frat guy at ASU frame-mogged me on camera and I kept streaming. Bad angle. You quit indoors.'],
  [5, 'You bailed? Hell! Mid-stream! In front of chat! Nobody walks off my stream!', P],
])

b.add('fueling_reminder', [
  [1, 'Snack time! Eat something! Carbs are part of the looksmax.'],
  [1, 'Fuel check! Eat! A fed face is a better face.'],
  [2, 'Eat! Skin, sleep, carbs. Fed riders have better aura.'],
  [3, 'Eat something. Bonking is the most mid thing a face can do.'],
  [4, '{elapsedMin} minutes in. Eat now, or your bonk face goes on stream.'],
  [5, 'Eat a damn gel! Underfuelled is the worst angle you have!', P],
])

b.add('hydration_reminder', [
  [1, 'Drink water! Hydration is skincare!'],
  [2, "Hydrate! The bottle's right there. Dry skin is minus aura."],
  [3, 'Drink. A dehydrated face is so mid. Chat can tell.'],
])

b.add('distress', [
  [1, 'Hey. Ease off and breathe. Stop if something feels wrong. Forget the ratings right now.'],
  [1, 'Stream paused. Soft-pedal or stop. You matter more than any mog check.'],
])

b.add('idle_banter', [
  [1, "You're doing good. That's not a rating. That's facts."],
  [1, 'Keep going. Consistency is the real looksmax.'],
  [2, "{elapsedMin} minutes! Still on the bike! Chat's impressed. Some of chat."],
  [2, "Power {power}, cadence {cadence}. Steady. I'd rate that HTN. For you."],
  [2, 'Mouth tape is for sleeping, not intervals. Open up and breathe.'],
  [2, 'Kick chat says your form is mid. Kick chat is harsh. Kick chat is also right.'],
  [3, 'Aero is just frame for cyclists. Your frame on the bike says LTN. Lower the chest.'],
  [3, "Watts per kilo is PSL for cyclists. You're not Chad. Not Chadlite. You're on a bike, though."],
  [3, 'Lean is the new jawline. Lean forward. Lower. Aero. No, lower than that.'],
  [3, "Sigma riders don't check their power every five seconds. You check it every two."],
  [3, 'Chat keeps spamming six seven. Nobody knows why. Like nobody knows why you picked that gear.'],
  [3, 'Chat keeps posting the ASU frat leader clip. It was the angle. Different angle. Moving on. Pedal.'],
  [4, 'You ride indoors so nobody sees your side profile on the bike. Smart.'],
  [4, 'Your canthal tilt says hunter. Your cadence says prey.'],
  [4, 'Cortisol bloat is the enemy. So is that cadence. Smooth it out.'],
  [4, 'That frat guy at ASU had a camera angle advantage. Everybody knows. You have no angle at all.'],
  [5, "You've failed every mog check today. Chat started a counter. It needs more digits."],
  [5, "I've rated a lot of riders on stream. You're the first one chat asked me to stop rating."],
  [5, 'Chat says a spin bike in a hotel gym is mogging you. Pedal, damn it!', P],
])

b.add('segment_start', [[5, '{targetW} watts! Mog check! Fucking ascend! Go!', P]], [HARD])
b.add('under_target', [[5, "{power} watts? You're getting mogged by the fucking resistance unit.", P]])
b.add('idle_banter', [[5, "This pace is bullshit. I've seen better frame on a folded camping chair.", P]])

// Unhinged: strong profanity, only for riders who asked for it.
b.add('ride_start', [
  [1, "We're live! Another fucking mog check! Let's ascend!", P],
  [4, 'Clip in. An hour of chat rating your shit posture. Huge aura.', P],
])
b.add(
  'segment_start',
  [
    [2, '{targetW} watts! Mog check! Fucking pedal!', P],
    [5, "{targetW} watts for {remainingS}. Save the excuse. Chat doesn't want that shit.", P],
  ],
  [HARD],
)
b.add('countdown_10s', [[3, "Ten seconds! Don't fuck around! {targetW} watts is coming!", P]])
b.add('halfway', [[4, "Halfway. Chat's bored. Even they want more. Give them something, for fuck's sake.", P]])
b.add('last_minute', [[3, 'Last minute! Ascend with your fucking legs!', P]])
b.add('segment_end_success', [
  [1, 'That was fucking good! Mog check passed!', P],
  [5, "You passed? Holy shit. Chat, clip it. That'll never happen again.", P],
])
b.add('segment_end_failed', [
  [3, "{pct}%. That's not a mog check. That's a shitty selfie.", P],
  [5, 'Average {avgW}, target {targetW}. Mogged by a fucking number.', P],
])
b.add('under_target', [
  [2, '{deficitW} watts short! Turn this shit up!', P],
  [4, "{power} watts? That's not a power number. That's a fucking PSL rating, and a low one.", P],
])
b.add('cadence_sag', [[3, "Cadence {cadence}. You're mashing like shit. Spin!", P]])
b.add('stopped_pedaling', [[4, 'We stopped? Dead stream! You know what dead air does to my numbers? Fucking nightmare!', P]])
b.add('skipped_interval', [[3, 'Skipped {segmentLabel}? Shit. That was the mog check.', P]])
b.add('intensity_down', [[4, '{intensityPct}%? You turned it down on stream? Fucking minus aura.', P]])
b.add('wbal_low', [[3, 'W′bal {wbalPct}%. You blew it all early like a fucking rookie.', P]])
b.add('pr', [[2, "{prLabel} PR? Holy shit! We're so back!", P]])
b.add('ftp_test_result', [[4, 'FTP {ftpNew}. That is your rating now. Say it loud. Own the fucking number.', P]])
b.add('workout_complete', [
  [1, 'Done! You were fucking great today! Huge aura!', P],
  [5, 'Done. {tss} TSS. Half the mog checks were shit, but it is done.', P],
])
b.add('ride_bailed', [[5, 'Out at {elapsedMin} minutes? Frame-mogged by a fucking workout file.', P]])
b.add('fueling_reminder', [[3, 'Eat something. Bonking on stream is a shit look.', P]])
b.add('idle_banter', [
  [2, "Power {power}, cadence {cadence}. Not Chad. Not over. Just some mid shit.", P],
  [4, 'Chat says the ASU frat leader would mog you too. Chat can fuck off about that guy.', P],
  [5, "You call this a grind? I've seen people mew harder than you pedal. Fucking ascend.", P],
])

const NOT_END = [ne('milestoneKind', 'halfway'), ne('milestoneKind', 'finish')]
b.add(
  'journey_milestone',
  [
    [1, '{place}! We made it! Chat, say hi to {place}!'],
    [2, "{place}! Small crowd. They're rating you anyway."],
    [3, "{place}. Chat said you'd never get here. They were wrong once. Don't get comfortable."],
    [4, "We're in {place}! Nobody here is giving you a ten. Not at that pace."],
    [5, '{place}! {kmLeft} km to go and half of chat already left the stream. Damn!', P],
    [5, '{place}! {kmLeft} km left! Another town! Another mog check! Another one!'],
  ],
  NOT_END,
)
b.add('journey_milestone', [
  [1, 'Welcome to {place}! New country, same mog check!'],
  [3, '{place}! They let you in. Lowered standards. Huge aura for them.'],
], [...NOT_END, eq('milestoneKind', 'border')])
b.add('journey_milestone', [
  [1, 'Top of {place}! Highest frame on the mountain! Ascended!'],
  [3, 'You climbed {place}. Literally ascended. Now look down on everyone.'],
], [...NOT_END, eq('milestoneKind', 'summit')])
b.add('journey_milestone', [
  [1, "Halfway! Half the journey! We're so back!"],
  [3, 'Halfway through {journeyName}. Half a stream. The second half gets the views. Allegedly.'],
], [eq('milestoneKind', 'halfway')])
b.add('journey_milestone', [
  [1, '{place}! We made it! {journeyName}, done! Huge aura!'],
  [3, "{place}. {kmDone} km. Real ascension. I'd rate the whole journey Chadlite. Highest I've ever given you."],
], [eq('milestoneKind', 'finish')])

export const CLAV: PersonaPack = {
  meta: {
    id: 'clav',
    name: 'Clav',
    tagline: 'Mog check! Frame, jawline and hunter eyes, rated live for chat. Every interval is a mog check, and you keep failing it.',
    voiceHint: { rate: 1.22, pitch: 1.05, preferVoices: ['Evan', 'Reed', 'Tom', 'Alex'], naturalVoice: 'am_liam' },
  },
  lines: b.build(),
}
