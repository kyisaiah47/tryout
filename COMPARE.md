# Booth review

December 26. These are design comparisons, not claims about why anyone won. Browser launches, limited source excerpts and sampled videos give different kinds of evidence. No human playtest or head-to-head player study has been run.

| Evidence | Junie's Arcade | Ascend | DR1V3N WILD | Bubble Burst | Knight Dreams | TRYOUT and judgment |
|---|---|---|---|---|---|---|
| Opened this pass | [Live](https://www.juniearcade.fun/), [entry](https://devpost.com/software/junie-s-arcade), [card](https://github.com/ajitonelsonn/Junie_Arcade/blob/main/junie-arcade/app/components/GameOverCard.tsx), demo samples | [Entry](https://devpost.com/software/ascend-16kfxt), [README](https://github.com/YASH-MOHARIR/Game-Ascend), video samples, no local build | [Canvas](https://play.js13kgames.com/dr1v3n-wild/), [game loop](https://github.com/js13kGames/dr1v3n-wild/blob/main/game.js) | [Canvas](https://play.js13kgames.com/bubble-burst/), [transitions](https://github.com/js13kGames/bubble-burst/blob/main/src/SceneTransition.ts) | [Canvas](https://play.js13kgames.com/knight-dreams/), [inputs](https://github.com/js13kGames/knight-dreams/blob/main/src/core/input.ts) | [Stage](https://tryout-staging.kyisaiah47.workers.dev/), scripted complete matches and short blind agent trials |
| Audience and problem | Booth queue | Quick reflex trial | Short browser race | Pressure control | Arcade runner | Equal to Junie on walk-up intent, behind on evidence from an actual event |
| Idea | Three separate skills | One timing loop | Chase checkpoints | Risk overinflation | Survive the run | Ahead on a single opponent that changes tactics within a match |
| Implementation | Tournament score cards | React and Three.js | Timer-driven attraction | Scene reset | Action map | Equal on basic input state, behind the tiny games on build size |
| Working scope | Live hub and score flow | Video shows precision feedback | Live canvas | Live canvas | Live canvas | Three phases and live standings verified. Board replay frame verified |
| Hard part | Event integration | Shrinking margin | Race pacing | Pressure and release | Timing input | Predictable play countered locally. Different challenges, no speed comparison |
| Proof | Booth and leaderboard footage | Combo in demo | Public build | Public build | Public build | Ahead on repeatable bot ablation, behind on real visitor evidence |
| Design and use | Multiple menus | Single action | Self-playing start | Hold and release | Several mapped inputs | Behind Ascend on first action simplicity |
| Demo | Camera plus screen inset | Short full play | Browser | Browser | Browser | Behind until the score, predictions and side screen are in one cut |
| Write-up | Booth flow | Feedback and precision | Concise README | Clear control notes | Development notes | Equal on reproducing a play session. Needs a short AI story |
| JetBrains use | WebStorm and Junie | Feedback award | No claim | No claim | No claim | Behind. Real WebStorm checks, no Junie evidence |
| Design | Personal souvenir | One clear number | Countdown | Clear risk | Arcade movement | Behind on control comprehension |
| Impact | Physical setup | Quick repeat | Instant start | Easy replay | Short trials | Equal in intended throughput, unproven in a crowd |
| Quality of idea | Tournament | Precision | Racing | Risk | Timing | Lead with the deliberate fake, absent from the other descriptions |
| Presentation | Hands and displays | Combo closeup | Instant demo | Instant demo | Instant demo | Behind on booth footage |

## Six comparisons and changes

1. Junie's card distinguishes game type from overall score. Our phase number looked like a health counter. Split HITS from core power. A second reviewer understood three hits.
2. Ascend uses one large precision cue. Our BLOCKED obscured why points fell. Keep a timed deduction visible. Hit text then collided with robot labels, so move it below play.
3. DR1V3N WILD separates its attract mode and countdown. Our start looked like an active match to a blind reviewer. Hide score and timer until Play. Staging now reads DEMO.
4. Bubble Burst gives holding and releasing distinct results. Our duck prompt contradicted the peek prompt. Prioritize release during an attack and mark the sprint destination. Peek still needs live testing.
5. Knight Dreams separates actions from input devices. A reviewer clicked the robot label and missed. Route label clicks to the same delayed throw as model clicks. A scripted run landed 93 of 96 and took 107.35 seconds. Exact label clicks inflate accuracy.
6. Junie's booth camera shows what the queue can see. Our first board observer saw the score but missed the replay when the tab was inactive. Start replay on its first render and repeat between exhibitions. A same-origin spectator frame displayed a 64-frame highlight starting at game second 6.44. A separate popup also received live scores. Two physical displays remain untested.

Highest priority is JetBrains evidence because it is the first tie-breaker. Next come teaching the controls and showing the counterplay. Avoid copying event mascots, long footage, external score services or other games' source. None of these references documents a ten-second lane prediction that the player can exploit for a one-use bonus.
