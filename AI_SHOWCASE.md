# The robots that fell for the same trick twice

In an early build of TRYOUT, the robots announced they knew my favourite lane. I could move once and safely ignore them. The model made a prediction exactly once. The bug was in the design of the match.

## First, make it possible to be wrong

I used a coding assistant to write the game and devise repeatable opponents for testing it. The initial request was for an offline team that learns during a short match. That was too vague to test. The useful version was more specific. Give two players the same throw rhythm and target policy. Have one stay left, and have the other respond when the robots announce a read. Compare both against a team with adaptation disabled.

The first grey setup had the opposite problem from a fair match. Left alone lost 30 out of 30 against adaptation and won 30 out of 30 without it. Switching once also won all 30. The apparent intelligence was a one-off penalty.

## What changed in the code

* [match.js](match.js) takes another look every ten seconds in Clutch. A quiet interval expires the bonus. The visible prediction lets a player show a pattern and then break it.
* [rules.js](rules.js) records where a disc was released. Changing lanes while the disc is airborne cannot manufacture a bonus. A regression test also covers a throw crossing the read boundary.
* [trajectories.js](trajectories.js) simulates 300 bouts locally. A three-weight model scores each lane using frequency, recent throws and the last throw. We train on 240 matches. On 514 test windows the new fit got 314 right. A last-lane rule tied it. The real design gain was letting players act on the read. The test does not establish that machine learning beat a simple rule.
* Aim dodges, cover pressure and long-peek counters are written rules. No chatbot runs during play. No visitor data trains the model.

## What WebStorm actually did

A second instance of WebStorm refused to start against the running profile. Separate configuration and cache paths let its command-line formatter and inspectors work on the game. The [Arena inspection profile](.idea/inspectionProfiles/) caught an unused demo flag and repeated selectors. One warning assumed our short selector helper was jQuery. It was plain JavaScript. I checked the call sites, cached the frequently used labels and wired up the demo mode. See [the inspection excerpt](evidence/before.xml).

The installed WebStorm Node integration [reported test events](evidence/reporter.txt). Node ran the assertions. Node Inspector, separately, stopped inside the prediction function and collected a CPU profile. [Breakpoint and samples](evidence/node-inspector.txt). 

### Catching two robots in one spot

Reviewers kept saying that two robots at the back melted into one. A short script, [tools/spacing.js](tools/spacing.js), measures the gap between robots over 30 matches. It counted robots overlapping 31.7%, 69.9% and 37.5% of the time in the three rounds. A number says how often, not why.

So I opened the project in WebStorm's window and ran the *Robot spacing* configuration under the debugger. It stopped with two robots 0.29 robot widths apart. An expression typed into the debugger answered the question: the Shield robot had swung 2.74 units inward at 20.2 seconds while the Spotter stood at -1.73. Each robot swayed on its own path and nothing kept the paths apart. [Screenshot of the stopped debugger](evidence/webstorm-debug-overlap.png).

The positions were worked out in the middle of a long `update` function. WebStorm's Extract Method pulled those lines into their own function, now called `formation` in [match.js](match.js). [Screenshot of the refactoring](evidence/webstorm-extract-method.png). With the code in one place, each robot got its own post and a sway that cannot reach its neighbour. The script now said 0.0% in all three rounds.

My first fix looked done, but its check ignored arms and shields, and the film still showed robots touching. A new check, [tools/overlap.mjs](tools/overlap.mjs), measures the robots as drawn. By that measure they still overlapped 5.3%, 40.3% and 23.9% of the time in the three rounds. After moving the posts and the row they line up in, they touch at most 0.2% of the time in six full scripted matches.

* **Test runner.** The coach tests ran in WebStorm's test window during the work: [8 of 8 passed](evidence/webstorm-tests.png). After the last change the shared *Tests* configuration ran everything inside WebStorm: [33 passed, 0 failed](evidence/webstorm-all-tests.png). The tests added since then ran in the terminal, where all 115 pass.
* **Inspection.** WebStorm's inspection listed 76 findings. It found five copies of the same lettering code in [sign.js](sign.js), which are now two small functions, plus seven unused names. After the fixes 61 remain, most of them spelling style and browser names. [Before and after](evidence/webstorm-inspection.txt).
* **Run configurations.** Build, Tests, Rules test, Robot spacing and Balance proof are in [.idea](.idea/runConfigurations), so anyone who opens the project gets them. They were written as files, not in WebStorm's dialog.

What did not work: a breakpoint with a condition made the match so slow that I stopped that run. WebStorm offered no profiling for this setup, so the CPU samples come from Node. 

## What Junie found that 31 green tests did not

Junie, JetBrains' coding agent, joined late, when all 31 tests passed and we thought the rules were done. It ran in the terminal on the free Junie Lite model ([price shown: $0.00](evidence/junie-lite.txt)). [.junie/AGENTS.md](.junie/AGENTS.md) told it how the game works and one rule that mattered: never change scores or timings to make a test pass, report it instead.

The first job was only to hunt for bugs and prove each one with a small script. After 6 minutes 36 seconds it had four, all real ([its report](evidence/junie-bug-hunt.txt)):

1. **A gadget for nothing.** Start running to a gadget and you had it at once. Get knocked back on the way and you kept it.
2. **A lesson that never came.** Take the core late, and the sign never told you gadgets exist.
3. **A throw that vanished.** A disc still in the air when a round changed was deleted. A good throw simply did not count.
4. **A tie off the board.** With ten equal scores on the list, an eleventh equal score is left out.

We asked it to fix the first three and add tests. The fourth stays on purpose: whoever reached a score first keeps the place.

**What Junie got wrong.** Its first fix for the vanishing throw made the round wait for the disc, and ignored every click during that wait. For up to half a second the mouse was dead, in a game with one button. All tests passed. Claude caught it reading the change and sent it back with the reason. Junie agreed, removed the block in 2 minutes 17 seconds and [added a test for that click](evidence/junie-fixes.txt). It had also dropped a comment that explained why gadgets wait, and put it back. In the bug hunt it first expected the wrong line on the sign, checked, and corrected itself. Its small proof scripts were deleted after the run, so the lasting proof is the three new tests.

**Checked in WebStorm.** A breakpoint on the line that gives the gadget stopped with the run finished and no gadget yet. One step later the player held a Decoy. [Screenshot](evidence/webstorm-debug-gadget.png). So the gadget now comes on arrival, never before.

The fixes cost little: in 30 scripted matches Precision won 12 instead of 13, and always staying left against robots that cannot learn won 18 instead of 19. The other win counts stayed the same then. The numbers below are from the current build.

## The test the scripts missed

A blind agent found the target and tried the circles on the floor but landed no hits in ten seconds. A second reached the core and still thought the opening countdown belonged to them. Those observations led to a clearly separate demo, easier robot targets, an explicit capture marker and separate hit and core counters. An earlier script had been aiming at exact coordinates.

The [scripted matches](proof.js) then got slower reactions and shakier aim. In 120 matches, always staying left won 17. The same player against robots with learning switched off won 57. Answering each prediction won 63. These are scripts, not visitor statistics. A harsher [stress test](visitors.js) with no dodging lost every lane match with or without learning, so it shows nothing about learning. We publish both.

## The screen told people everything at once

The next review was about what a passer-by sees. Score, clock, hints and warnings were web labels on top of a 3D rooftop. We moved them onto things in the scene: a scoreboard on the roof, charge on the core itself, words where a disc lands. Then fresh AI agents looked at stills of the first ten seconds and said what they would do.

* Round 1: they knew what to throw at, but not how to move. Only 3 of 10 for "the robots are predicting me".
* Round 2: movement was clear. The eye read as "watching me", not "guessing my next lane".
* Round 4: 7 of 10 for prediction, 6 of 10 overall. They still counted about seven messages in 11 seconds.

One of the changes on the way was a sentence. The hint stopped describing the robots and started describing you: "They expect you here. Run to another lane."

The next problem was timing. The eye showed up before the player had any habit, so it was only a rule on a sign. Now the first ten seconds hold three lessons, one at a time, and each waits until the player has done it: throw, run, then the eye. The eye opens after a few throws from one lane, at the moment the robots turn to that lane. That took four more rounds. In round 8 it never opened, because one lucky hit had left the robots dizzy. Round 9 scored 7 of 10 and the reviewer explained the game unprompted: the robots learn your lane, so you switch and hit them while they watch the old one. It also said the lesson feels scripted, which is fair.

## A warning that did nothing

Then the lesson had a new fault: the eye opened, the lane went red, and nothing happened to a player who stayed. A warning without a threat teaches nothing. Now the robots draw their aim into that lane and fire together. Stay, and you are hit and lose 100 points. Leave, and they hit an empty lane and you score.

For rounds 10 and 11 the reviewers also got a short clip of live play. All six understood both halves, staying and leaving. Three fresh reviewers in round 11 gave 6, 6 and 6.5 of 10 for clarity, and 6, 5 and 6.5 for wanting to play. They still counted eight or nine messages in 26 seconds. Those are not great scores, and they are not hidden.

## A message that spoiled the trick

Round 13 gave the best scores so far: 7, 7 and 7 of 10 for clarity, 7, 8 and 8 for wanting to play. All three reviewers also named the same worst moment. A player left the red lane in time, and a red "They knew!" popped up just before "Fooled!". The message belonged to a throw made a moment earlier. It read as a failure in the middle of the best move in the game. Now only a player who stays sees it, and the sign changes to "They look the wrong way. Throw!" once you leave.

Round 14 checked that change. Clarity stayed at 7, 7 and 7, and nobody named "They knew!" any more. All three now named "They are dizzy", still on the sign while a robot was aiming again. It now leaves when the daze ends.

## Lines that outlived their moment

Rounds 15 to 17 looked at one cue: "Throw now!", shown when the robots hit an empty lane. All nine reviewers knew what to click. Round 15 also found lines that stayed up after they stopped being true, such as "Switch lanes" for a player who had already switched. Those now leave with the moment. In round 16 nobody understood "Drain their batteries", so it became "Beat all three robots".

Round 17 gave 6, 7 and 7 of 10 for clarity. It is not solved. The change from round two to round three still shows three messages in about a second and a half, and "The eye learns" comes after the eye has already struck.

## Too much advice, and some of it wrong

A teammate then played the build for 45 seconds with scripted clicks and counted 24 message changes. Some contradicted each other: "Run to the gold circle", then "They hit you running". Now the sign gives one order for the core, and the ring only says "Go!" after the robots have thrown. A full scripted match shows 13 lines. The first version of "Go!" lit up a moment before the blue robot fired, so it now waits until there is time to react.

"Throw now!" had a similar fault: it was not always safe. So we changed the rule, not the words. Fooled robots really do hold their fire.

It took eight more rounds. Round 25, the last one before the levels, got 6, 6 and 7 of 10 for clarity, and 7, 7 and 7 for wanting to play. That is about level with round 11 for clarity (6, 6 and 6.5) and better for wanting to play (6, 5 and 6.5). We kept asking about the same two scenes until the score held, so treat it as a floor check, not as proof. The start of round three is still the weakest moment.

## Three levels, and a model we did not use

Every new idea for the levels had to come from something we could open and read: studies, notes by game makers, contest winners. [RESEARCH-LEVELS.md](RESEARCH-LEVELS.md) lists them, says which are weak, and marks three choices that are only ours.

Level 2 learns your rhythm. Level 3 learns which cover you run to next. For Level 3 an agent trained a small model and tested it on players it had never seen. We had set the bar first: beat the best plain rule by 5 points. It won by 1.3 and 1.8. So the game uses the rule, and we call it a rule.

## The match nobody could explain

An outside look at a full match found the worst fault late. A scripted player hid well, fooled the robots and still lost, and nothing said why. In round two every robot throw drains the core, even one that misses. In 1,440 scripted matches the core went dark in 565 of 618 losses.

The obvious advice was "Keep moving". We checked it against the scripts before writing it, and it was wrong: most hits came right after throwing, just after a Spotter's throw, or while standing up. So the game now counts how you were hit in this match and names that. A fresh AI reviewer then saw stills of a lost match and answered: the throws drained the core, hit the robots that are winding up first. It gave the explanation 7 of 10. The same reviewer said the "-5" was small beside everything else on screen, and that a high score made a losing card read like a win. The loss is now the headline of that card, the number at the core is large, and the tip is chosen from the same match numbers the card shows.

No numbers of the game were changed for this. The win counts before and after are the same.

All twenty-five rounds are in [LOOK.md](LOOK.md). The reviewers were AI agents looking at stills and clips, not visitors. No real person has tested the game yet.

[Build diary](BUILD.md) · [Automated checks](adaptive.test.js) · [Play the game](https://kyisaiah47.dev/hackathons/tryout/)
