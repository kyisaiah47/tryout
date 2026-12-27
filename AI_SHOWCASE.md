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

The installed WebStorm Node integration [reported test events](evidence/reporter.txt). Node ran the assertions. Node Inspector, separately, stopped inside the prediction function and collected a CPU profile. [Breakpoint and samples](evidence/node-inspector.txt). The project does not claim a Junie session or a graphical WebStorm debugging session.

## The test the scripts missed

A blind agent found the target and tried the circles on the floor but landed no hits in ten seconds. A second reached the core and still thought the opening countdown belonged to them. Those observations led to a clearly separate demo, easier robot targets, an explicit capture marker and separate hit and core counters. An earlier script had been aiming at exact coordinates.

The [scripted matches](proof.js) then got slower reactions and shakier aim. Over the same 30 seeds, always staying left won 4. The same player against robots with learning switched off won 18. Answering each prediction won 19. These are scripts, not visitor statistics. A harsher [stress test](visitors.js) with no dodging lost every lane match with or without learning, so it shows nothing about learning. We publish both.

## The screen told people everything at once

The next review was about what a passer-by sees. Score, clock, hints and warnings were web labels on top of a 3D rooftop. We moved them onto things in the scene: a scoreboard on the roof, charge on the core itself, words where a disc lands. Then fresh AI agents looked at stills of the first ten seconds and said what they would do.

* Round 1: they knew what to throw at, but not how to move. Only 3 of 10 for "the robots are predicting me".
* Round 2: movement was clear. The eye read as "watching me", not "guessing my next lane".
* Round 4: 7 of 10 for prediction, 6 of 10 overall. They still counted about seven messages in 11 seconds.

One of the changes on the way was a sentence. The hint stopped describing the robots and started describing you: "See the eye? They expect you in this lane." All four rounds are in [LOOK.md](LOOK.md). The reviewers were AI agents, not visitors.

[Build diary](BUILD.md) · [Automated checks](adaptive.test.js) · [Play the game](https://kyisaiah47.dev/hackathons/tryout/)
