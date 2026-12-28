# Build notes

Dec 26. WebStorm 2026.3.2 rejected a second instance against the existing IDE profile. Used WEBIDE_PROPERTIES with separate config, log and system paths. Its formatter processed rules.js (one scanned, one formatted). Shared .idea files adapted from our WebStorm test project. No Junie, debugger or profiler use claimed.

## Scoreless prototype
Prompt summary: a silent 3D court with 14 selectable cover spots, one robot and editable throw speed, sprint speed, slide time and peek time. Inspired by the capybara delivery winner's practice map. A browser exercise that located the target from its nameplate before each pointer click landed 3/13 throws. The automation delay contributes to that number. Lowered the opening angular speed from .87 to .49 radians/s, raised disc speed from 37 to 54 units/s, raised sprint from 14 to 17, lengthened slide from .18 to .23 s and shortened peek from .16 to .12 s. Selecting the nearest cover surface addresses overlapping hit zones. The staged replay fed exact projections into the input handler, hitting 23/23. That is a different protocol and cannot quantify a human improvement.

WebStorm formatted rules.js, test.js and main.js before the first practice push. The CLI reported three files formatted. The independent Node assertions ran in the terminal.

## Adaptation
Prompt summary: teach an opponent team to anticipate repeated choices by the last exchange, keeping all training and inference local. The softmax classifier in train.js uses three shared coefficients for each lane. Training uses 20,000 synthetic 30-choice histories with varying preferences and persistence. These are simulated lane histories, not observations of people. Evaluation uses the next 4,000 histories in the seeded stream. The trained classifier got 2,767 next lanes right versus 2,647 for the most-used lane. This modest gain is specific to this distribution. The separate repeated-aim dodge and long-peek punishments are hand-written. Turning adaptation off disables all three together.

Run node proof.js for paired, fixed-step matches. Columns show style, adaptation, wins out of 30, average points, tags taken, hits and elapsed seconds. Scripts see exact robot coordinates with small aim offsets. They test strategy viability, not human reaction or enjoyment. The stationary script and the fourth-quarter lane switch use the same throw cadence. The three score races compare the same seeds, with zero for a loss.

## Match tuning
Increasing the movement bonus to 60 put the flanking script first in 26 of 30 matches. Replacing that with 32 plus a 28 point bonus for reacting within 1.08 s of a target appearing gave these results on the same development seeds. Treat these as tuning data, not an independent user study.

| Script | Wins of 30 | First places among primary styles | Mean score |
|---|---:|---:|---:|
| Fast entry | 23 | 11 | 12765 |
| Precision | 22 | 11 | 12787 |
| Flanking | 30 | 8 | 12239 |
| Repeat left | 0 | n/a | 5378 |
| Repeat left with adaptation off | 30 | n/a | 7483 |
| Switch right in Clutch | 30 | n/a | 8523 |

The complete reversal in the last three trials suggests a very severe counter to predictable play. Test this with less exact aiming and real players before final balancing. WebStorm formatted six JS files on the second pass. This is formatting only. No inspection results or JetBrains AI claims.

## Revised grey match

The first version let one lane switch beat the robots for the whole final phase. Clutch now refreshes its prediction every ten seconds from recent throws using the same offline weights. A quiet interval carries the prediction but expires the bonus. The new warning gives 1.8 seconds to relocate. The left, middle and right deadlines are 7.5, 6 and 4.8 seconds. Reduced Clutch health from six to four and let a Spotter coordinate a follow-up.

Replayed the same 30 development seeds at 60 steps per second. The last four scripts use the same target policy and throw interval, so actual throws can diverge with tags and target availability. Adaptation off disables the lane and aim counters and the surprise rewards. Compare wins, since scores have different bonuses.

| Script | Wins | Top finishes among first three | Mean points |
|---|---:|---:|---:|
| Fast entry | 30 | 6 | 12880 |
| Precision | 27 | 15 | 12665 |
| Flank | 30 | 9 | 11947 |
| Left only, adaptation off | 30 | | 3959 |
| Left only, adaptation on | 17 | | 2827 |
| Switch once | 20 | | 4047 |
| Respond to each read | 30 | | 5159 |

The responsive script averaged two baits. It knows the predicted lane immediately. Real players may miss the line or struggle with timing. These simulations cannot establish human comprehension or fun. The training set still represents synthetic choices rather than full match traces.

WebStorm's Arena command-line inspection caught an unused demoMode in main.js and flagged repeated selectors. The selector check assumed jQuery, but our helper wraps querySelector. Cached the HUD elements and reused the mode flag. A repeat inspection cleared both categories. Type warnings remain. See evidence/before.xml. The Node test runner used WebStorm's installed IntelliJ reporter via sh webstorm-tests.sh on macOS. See evidence/reporter.txt. Node's own Inspector set a breakpoint at predict, confirmed a right-lane read and sampled the scripted matches with node diagnose.js. The highest sample counts were in update and tick. This excludes rendering. See evidence/node-inspector.txt. No IDE debugger, profiler, GUI screenshots or Junie use claimed for this pass.

## Booth visibility pass

The first ten-second blind Open Agentic Web browser review (10.1 seconds elapsed, seven seconds of the match clock) found the target, threw and moved by clicking the mint stripe. The reviewer guessed three hits but confused that goal with core health. Simultaneous peek and duck prompts conflicted and the point loss was unexplained. Split HITS from core health, labelled the gadget choices, prioritized movement and release cues, and kept the exact deduction visible for a second. A repeat comprehension test on the new prompts is outstanding.

Lowered the camera and moved closer, enlarged discs and bots, bent knees behind cover and added impact freeze, spin, fragments and a camera impulse. The nearest obstructions fade. The new Rusher can now reach the middle. Both practice and match signal danger before a stationary player is hit. After retuning steady throws from 57 to 46, the 30 seeds gave fast entry 30 wins and 10 first places, precision 27 and 11, flanking 30 and 9. Left only won 13 times with adaptation versus 30 without. Switching once won 20 and repeated counterplay 30. These are scripted policy trials. See evidence/node-inspector.txt.

The two browser demo policies use the same seed and directly call gameplay functions with exact coordinates plus small aim offsets. Entry moves every 2.8 seconds and attempts throws every .94 seconds. Precision uses 4.15 and 1.24 seconds with a held peek. Both wait for a visible unguarded target. Their start delay, browser frame rate and impacts differ from the fixed-step tests.

## First rooftop art
WebStorm formatted court.js and main.js. Local Three.js geometry and a canvas-painted court, sign and horizon keep the build offline. The grey recordings show two complete scripted wins on seed 7, entry 13,418 with 104/112 hits and precision 13,702 with 75/80. The separate 20-second clip shows the newer art. No human playtest results are claimed.

## Booth pass
Added a local board, snapshots, auto play, synthesized cues and a score card. An early scripted pointer match ended at 13,866 and a second window received that score. In a separate stationary run, 8,209 appeared in both windows and the main screen returned to zero within 4.7 seconds. A second-window observer saw live play but missed the replay while backgrounded. The replay now starts on the first rendered frame and returns between exhibitions. A live match interrupts it. A call-sign selection temporarily extends the result screen.

An independent ten-second agent test understood three hits and moving but made zero hits. The match clock advanced only one second. The render loop had discarded elapsed time above 60 ms per frame. Now catch up in small physics steps, lower resolution on sustained slow frames, and accept clicks on target labels. Opening throws get aim assistance, armor waits for the first hit, and a sprint marks the destination. A bait now belongs to the lane and prediction at release, so changing lanes during disc travel cannot steal points. The WebStorm formatter and its test reporter ran again. Node ran the new checks and all 30 state resets. The sound toggle produced a peak amplitude of 0.0723 in an offline 48 kHz audio buffer. No listening test.

The current scripted results in evidence/styles.txt use policies 0 to 5 in proof.js order. Columns are wins, mean points, tags taken, hits, seconds, baits, reads. Same 30 seeds as above. No claim about the skill distribution of real visitors.

## Noisy inputs and a second blind test
A fresh reviewer understood the three-hit counter and both click controls but missed eight times in ten seconds as their game clock advanced about one second. Another reached the core but read the exhibition countdown as their own. Removed exhibition scoring and timer, named the mint circles, moved feedback away from robot labels, and put a clickable destination on the core after the third hit. In the revised scripted rooftop recording the game advanced 11.03 seconds in 11.22 seconds of wall time at the beginning, then finished at 103.76 game seconds in 107.35 seconds. The final card read Playmaker, 10,008 points, 93 of 96 hits. The script aimed at visible labels. It cannot prove a new visitor can play.

Run `node visitors.js` for 30 seeds from 101 to 130. The noise is synthetic. Each axis adds twice the spread times the centered sum of three independent uniform draws. A random wait of up to 450 ms changes the rhythm. Policies 0 through 2 are entry, precision and flank. Policy 3 always takes the left lane. Policy 4 switches away from each read in Clutch. Columns in evidence/noisy.txt are spread, policy, adaptation enabled, then wins, average score, mean hit fraction and mean baits. With spread .45, left won all 30 with or without adaptation. At .85, left won eight without adaptation and three with it. Switching won eight against adaptation with the initial weights. This is a stress test of game logic with exact opponent locations and artificial errors. These rates cannot estimate human wins.

## Which model is worth keeping?
The first lane model guessed the next throw. The actual game asks which lane to watch during the next ten seconds. Ran 300 complete synthetic matches with adaptation off to avoid feeding a model's own answers back into its labels. Each simulated player has a random preference, variation in move and throw timing and a chance to change that preference. For the second model, each example uses the preceding ten seconds and a unique most-used firing lane in the following ten. We exclude ties and windows with fewer than three prior throws. The first in-game read can use up to 30 throws, so the evaluation matches later windows more closely.

240 matches supplied 1,998 training examples. On 514 eligible windows from the other 60 matches, prior majority got 269 correct, the original model 284 and the new fit 314. Simply predicting the last lane also got 314. There is no measured advantage over that baseline here. We kept the fit for its ability to combine both persistent and recent habits with no runtime training. The larger-noise response script now wins seven of 30 versus three staying left. The original six policy results and first-place counts did not change. These are simulated decisions. No training data leaves the computer.

## Sustained play and spectator view
The initial booth logic run completed 54,000 steps at 60 Hz in 900 seconds after a 30-match reset exercise. That log is from the early booth build. Ran 30 state resets again after the new fit. The separate WebGL endurance run uses the finished rooftop with the prior weights. At approximately 3 minutes 40 seconds we loaded a second board in a temporary same-origin frame. A channel probe received 64 snapshots, starting at 6.4397 game seconds. The board displayed Best move • Replay at the same timestamp with Guest 9845 on its list. This exercises the actual spectator renderer. Physical dual monitors were not tested.

On the public game at kyisaiah47.dev/hackathons/tryout/ a browser script invoked the home and play handlers thirty times in a row, waiting one frame after each action. All thirty started in Break In with no hits, throws, points, reads, traps or end flag. The slowest pair took 67.6 ms. This bypasses the result countdown and is separate from waiting for thirty full matches. See tools/reset-check.js for the equivalent check.

The finished arena ran for 900 seconds at a 1,600 pixel canvas width. In 30 half-minute windows the browser averaged 116.5 animation callbacks per second (lowest window 99.1, median 118.5). It finished 7 matches with 0 window errors. JavaScript heap snapshots ranged from 30.8 to 50.2 MB and ended at 31.5 MB. We captured the tab in segments. The longest callback gap was 1283 ms. There were visible stalls, so this cannot demonstrate a locked 60 fps. It also does not measure GPU memory. The log is in [browser-endurance.jsonl](evidence/browser-endurance.jsonl). The runner under tools reproduces the measurement on a fresh build.

## The second rooftop
Numbers above this line belong to earlier builds. The robots now dodge, bat away expected throws and punish repeats harder, so old and new win counts cannot be compared.

`node proof.js` plays every style on 30 seeds twice, once with sharp aim and once with slower, less exact aim (called human there, but it is a script). Full table in [styles.txt](evidence/styles.txt). With the less exact aim:

| Script | Wins of 30 |
|---|---:|
| Flank | 20 |
| Answer each read | 19 |
| Stay left, learning off | 18 |
| Entry | 17 |
| Precision | 15 |
| Set a habit, then break it by the clock | 8 |
| Stay left | 4 |
| Switch once | 0 |

Staying left wins 18 against robots that do not learn and 4 against robots that do. The only difference between those two rows is the learning. Switching once and never again is as bad as not switching. These are scripted matches and say nothing about how often visitors will win.

`node visitors.js` is a harsher test with random waits and no dodging ([noisy.txt](evidence/noisy.txt)). There, every lane script lost all 30, with learning on or off, so it does not show an effect of learning. Entry won 30 at the smaller error and 5 at the larger.

A full scripted match in the browser, clicking where a person would, ended at 20,206 points as a Playmaker with 96% of throws hitting and no page errors. Thirty clean resets in a row passed, the slowest in 36.6 ms. All 21 automated checks passed, also through WebStorm's reporter ([reporter.txt](evidence/reporter.txt)). WebStorm's formatter ran over the changed files.

Four rounds of blind reads, including what failed, are in [LOOK.md](LOOK.md).

The new build then ran for 15 minutes in one visible-size (1,600 pixel) headless Chrome window on the Mac's graphics chip. 30 half-minute samples, lowest 59 frames per second, longest gap between frames 317 ms, 7 matches finished, 0 errors. The browser was capped at 60. JavaScript memory read 39.6 MB in every sample, but Chrome rounds that number, so it only shows that nothing large leaked. One computer, scripted player. The [log](evidence/browser-endurance.jsonl) replaces the older one described above.

## Third rooftop: one lesson at a time (Dec 27)
Win counts above belong to earlier builds. [styles.txt](evidence/styles.txt) and [noisy.txt](evidence/noisy.txt) hold this one.

**Robots apart.** `node tools/spacing.js` plays 30 seeds and measures the gap between robots that are up. Below 1.00 robot width they overlap on screen.

| Round | Time overlapping, before | After | Closest, after |
|---|---:|---:|---:|
| 1 | 31.7% | 0.0% | 1.04 widths |
| 2 | 69.9% | 0.0% | 1.10 widths |
| 3 | 37.5% | 0.0% | 0.99 widths |

The closest moment in round 3 is a hair under one width and too short to show in the percentage. The cause was found in WebStorm's graphical debugger and the code was split out with its Extract Method. The story and the screenshots are in [AI_SHOWCASE.md](AI_SHOWCASE.md).

**Balance.** Same 30 seeds, slower and less exact scripted aim:

| Script | Wins of 30 |
|---|---:|
| Flank | 22 |
| Entry | 20 |
| Answer each read | 19 |
| Stay left, learning off | 19 |
| Precision | 13 |
| Set a habit, then break it by the clock | 7 |
| Stay left | 2 |
| Switch once | 1 |

These seeds were used for tuning. On 90 fresh seeds: flank 65, stay left with learning off 57, answer each read 56, entry 55, precision 42, trick by the clock 24, stay left 8. The aim errors are invented, so none of this predicts how often visitors win. The harsher `node visitors.js` test still lost every lane match with or without learning and shows nothing about it.

**Checks.** 27 automated checks pass. New ones cover the order of the lessons, the eye opening inside nine seconds in at least 27 of 30 seeds, and robot spacing. Thirty clean resets passed, the slowest in 40.6 ms. A full scripted match with all outside requests blocked is in [offline-booth.txt](evidence/offline-booth.txt). The 15-minute browser run was made with the build before this one and was not repeated.

## Junie's fixes, Dec 27

Junie (free Junie Lite model) hunted for faults while all 31 checks passed. It found four, and three are fixed: a gadget now comes on arrival, the sign teaches gadgets in round 2 if the core was taken late, and a disc in the air survives a round change. Equal scores keep their order on purpose. The first version of the third fix ignored clicks while a round waited, so it went back and was corrected.

33 automated checks pass. `node proof.js` on the final code, slower and less exact scripted aim:

| Script | Wins of 30 |
|---|---:|
| Flank | 22 |
| Entry | 20 |
| Answer each read | 19 |
| Stay left, learning off | 18 |
| Precision | 12 |
| Set a habit, then break it by the clock | 7 |
| Stay left | 2 |
| Switch once | 1 |

On 90 fresh seeds (1001 to 1090) with the final code: flank 59, entry 55, stay left with learning off 53, answer each read 52, precision 45, trick by the clock 18, stay left 9, switch once 5. The aim errors are invented here too, so this does not predict how often visitors win.

The final code also ran for 15 minutes in one 1,600 pixel headless Chrome window: 30 half-minute samples, lowest 58.8 frames per second, longest gap 283 ms, 8 matches finished, 0 errors. The browser was capped at 60. One computer, scripted player. The [log](evidence/browser-endurance.jsonl) replaces the older one.

## Robots apart as drawn, and one eye (Dec 27)

Win counts above belong to earlier builds. [styles.txt](evidence/styles.txt) (30 seeds) and [styles-120.txt](evidence/styles-120.txt) (120 seeds) hold this one.

**Robots apart, measured again.** The 0.0% in the section on the third rooftop used one width per robot and missed arms and shields. `tools/overlap.mjs` compares the robots as drawn on screen, over six full scripted matches in the browser.

| Round | Time overlapping, before | After |
|---|---:|---:|
| 1 | 5.3% | 0.0% |
| 2 | 40.3% | 0.0% |
| 3 | 23.9% | 0.0% |

The worst moment before covered 62% of a robot. Now none is covered. A robot that is flying away after a hit is not counted.

**Balance.** `node proof.js 120`, slower and less exact scripted aim:

| Script | Wins of 120 |
|---|---:|
| Flank | 87 |
| Entry | 65 |
| Answer each read | 63 |
| Stay left, learning off | 57 |
| Precision | 55 |
| Set a habit, then break it by the clock | 32 |
| Stay left | 17 |
| Switch once | 7 |

The aim errors are invented, so this does not predict how often visitors win.

**Checks.** 38 automated checks pass in the terminal. The WebStorm run shown in the evidence folder had 33. A full scripted match ended at 22,495 points as a Playmaker. The 15-minute run above was made on the build before this one and was not repeated.

## Fewer lines, one order at a time (Dec 27)

The game file starts `a4e097524`. Rules that changed: fooled robots hold their fire a little longer, and "Go!" at the core needs 0.7 seconds to spare.

**Balance.** `node proof.js 120`, slower and less exact scripted aim: flank 87, entry 65, answer each read 63, stay left with learning off 57, precision 55, set a habit then break it by the clock 32, stay left 17, switch once 5. Only the last one moved, from 7. The aim errors are invented, so this does not predict how often visitors win.

**Checks.** 43 automated checks pass in the terminal. The WebStorm run shown in the evidence folder had 33. `tools/overlap.mjs`, six scripted matches in the browser: robots touched 0.1% of the time in round one, 0.2% in round two and never in round three, with 11% of a robot covered at worst, for a moment. The same code ran for 15 minutes in one 1,600 pixel headless Chrome window: 30 half-minute samples, never below 59.8 frames per second, longest gap 117 ms, 8 matches finished, no errors. The browser was capped at 60. One computer, scripted player. The [log](evidence/browser-endurance.jsonl) replaces the older one. Windows of 1280 x 720, 1366 x 768, 1512 x 786, 1920 x 1080 and 1024 x 768 were checked by eye on stills.

## Three levels, a new title and a reason for every loss (Dec 27, final build)

**What is new.** Levels 2 and 3, a title that is its own view with one camera move into the match, sounds made with Codex Sound, and lines that explain a lost core. Level 1 keeps its rules. Reasons and sources are in [RESEARCH-LEVELS.md](RESEARCH-LEVELS.md).

**Balance.** `node proof.js 120` on Level 1 prints the same table as before: flank 87, entry 65, answer each read 63, stay left with learning off 57, precision 55, set a habit then break it by the clock 32, stay left 17, switch once 5. `node proof.js --levels 480 480` plays 480 matches for every script and level. Its win counts are the same before and after the new lines. The aim errors are invented, so this does not predict how often visitors win.

**Sound.** The first versions made their tones and noise in code. All of that is gone. Each sound is now a recording from Codex Sound, an AI sound tool, and frequent ones have two to four takes. `tools/bank.py` cuts them into `sounds.flac` and sets how loud each one plays. [Loudness in five matches](evidence/loudness.md). It was measured, and nobody has listened to it.

**Checks.** 115 automated checks pass in the terminal. Ninety resets in three runs of thirty all started clean, the slowest in 19 ms. Six scripted matches each on Levels 1 and 3: robots as drawn touched at most 0.1% of the time. A full turn with all outside requests blocked took 114 seconds with no page errors. The same build ran for 15 minutes in one 1,600 pixel headless Chrome window: 30 half-minute samples, never below 119.4 frames per second, longest gap 92 ms, 7 matches finished, no errors. One computer, scripted player, and the browser was not capped at 60 this time. The [log](evidence/browser-endurance.jsonl) replaces the older one. The WebStorm run shown in the evidence folder had 33 checks.
