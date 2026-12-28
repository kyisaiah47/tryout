# Levels: what the research says and what we build

Private draft, 27 December 2026. Nothing here is live. Every source below was opened and read. A change without a source or a judging point behind it was dropped.

## The levels

| Level | The one new trick | The fair warning | How the player beats it | Why |
|---|---|---|---|---|
| **1. Your lane** | The robots learn which lane you throw from. This is today's game, unchanged | Red lane, eyes turn to it | Throw from another lane | Every new visitor starts here |
| **2. Your beat** | The robots learn how long you wait between throws. One robot lifts gold paddles just as your next throw is due | The paddles rise for about a third of a second first, always on one robot only | Throw at another robot, or wait for the drop | [1] [4] [5] [6] |
| **3. Your route** | The robots learn which cover you run to next and throw there | A red ring on that cover, at least 1.5 seconds before | Run to a different cover | [1] [4] [5] [8] |

Each level keeps the tricks before it. A win opens the next level, a loss repeats the same one, "New player" goes back to Level 1.

## What each finding changes

| Finding | Source | What we do |
|---|---|---|
| "One more try" comes from growing skill together with growing challenge. Raise what tests skill and timing, "instead of adding complexity or features" | [1] Arcade design guide | Same mouse, same moves. New levels ask for better timing and a less predictable route. No extra health |
| Continuing must bring players "back to the core loop instantly" | [1] | One click on the result card starts the next level |
| No automatic adjusting was clearly better than fixed difficulty (31 people) | [2] MDPI study | Three fixed levels with a number on the sign. No hidden adjusting |
| AI characters sometimes misunderstood people, and waiting for their answers hurt immersion (64 people, 4 versions) | [3] SDU study | No chatbot. The robots react inside the game, without a connection |
| Pac-Man gives each ghost its own habit, attacks in waves, and gets harder by fixed tables per level | [4] The Pac-Man Dossier | One clear robot habit per level, with rest between attacks |
| A short delay that says "here I come" makes an attack fair | [5] Mike Stout on telegraphing | Every trick is shown before it counts |
| A new mechanic needs "a safe space" first, without a threat | [6] Introducing mechanics | The robots do not throw in the first ten seconds of a level |
| Add new things slowly, one at a time. Not every level needs one | [7] Difficulty curves, [7b] Cornell lecture | One trick per level, and only three levels |
| Show an idea, make it harder, mix it with older ones | [8] Yacht Club Games | Level 3 keeps the lane and the beat |
| Players felt more drawn in when they were told that the game adapts, whether or not it did (120 people in one study) | [9] Denisova and Cairns | The sign and the card say in plain words what was learned. Because this works even when it is untrue, we only say what the code really does |
| Players preferred the enemy that learns, found it less predictable and about as fair (44 people) | [10] Technikum Wien poster | More learning, always with a warning |
| Curiosity went with enjoyment and with longer play. Too much feedback hurts the feeling of being good at it (1,699 people) | [11] Kao and others | One new secret per level, one sign line at a time |

## Judging points

- **Quality of the idea** (point 4): the robots learn more than one habit, and the player can see it.
- **Design** (point 2): one lesson at a time, the same start, play, card, again.
- **Potential impact** (point 3): a visitor plays one level and leaves, or wins and goes on. One match stays under 2 minutes 15 seconds, under the 3-minute limit for a session. A visitor who plays three levels stays longer than 3 minutes, so staff can always press "New player".
- **Reasons to play again**: the next level is the reason.

## Weak evidence, said plainly

- [12] Mirror Mode tested 12 people. They recognised their own habits in the enemy, but enjoyment did not clearly differ. We do not use it as proof.
- [10] is a poster, not a full paper.
- [1], [5], [6], [7] and [8] are experience from makers, not measurements.
- No study tested a two-minute booth game like this one. No real people have played these levels yet.

## Dropped

- **How long they stand up.** Standing up only happens while the mouse is held. Few players do it, so the robots would have little to learn. It is still shown on the card as "Long peeks".
- **A fourth level.** No finding asks for it, and a queue is waiting.
- **More health, faster discs.** [1] warns against difficulty that does not test skill.
- **A learned model for the beat.** See below.

## Is the beat "AI"?

No, it is a simple rule: the middle value of your last 8 gaps between throws. We call it a rule, not a model.

`node beat-check.js` plays 240 matches on seeds that the balance work never used, and asks how often the paddles would have been up at the right moment (16,717 throws):

| Rule | Throws guessed |
|---|---|
| **Middle of the last 8 gaps (used)** | 15,343 (92%) |
| Same as the last gap | 14,221 (85%) |
| Always 1.1 seconds | 10,476 (63%) |

These players are scripts with a pace that we made up, so real people will be harder to guess. The lane model from Level 1 only tied "guess the last lane" (314 of 514).

## Is the route "AI"?

No, it is also a simple rule: "last time you were here, where did you run next?" We trained a small model and tested it on visitors it had never seen. The rule for using it was set first: it must beat the best simple rule by at least 5 points.

| Guess of the next cover | New visitors (50,400 runs) | Styles never trained on (16,800 runs) |
|---|---|---|
| Last cover | 30.9% | 33.8% |
| Most used cover | 24.2% | 37.0% |
| Nearest cover | 19.7% | 32.2% |
| **What followed last time (used)** | 38.3% | 40.3% |
| Small trained model | 39.6% | 42.1% |

The model wins by only 1.3 and 1.8 points, so the game uses the rule and calls it a rule. All visitors here are scripts, for training and for testing. No real person's runs are in it. In our balance matches the rule is right 93% of the time, because those scripts run in fixed loops. Real people will be harder to guess. `node route-check.js` prints this.

## Balance in numbers

Wins in scripted matches with human-like aim errors, on 480 matches per cell that no tuning run had seen (`node proof.js --levels 480 480`):

| Script | Level 1 | Level 2, ignores paddles | Level 2, answers | Level 3, ignores the ring | Level 3, answers both |
|---|---|---|---|---|---|
| Entry | 70% | 28% | 48% | 28% | 55% |
| Precision | 78% | 55% | 75% | 44% | 40% |
| Flank | 73% | 40% | 65% | 18% | 42% |
| Answer each read | 49% | 22% | 45% | 17% | 36% |

"Ignores the ring" still answers the paddles. Ignoring both wins 4 to 24%. Each number can move about 4 points by luck.

What we aimed for, and what we got:
- **Ignoring the paddles, 25 to 40%:** two of four scripts. Precision wins more (55%), Answer each read a little less (22%). Every script wins clearly more when it answers.
- **Level 1 easiest, then 2, then 3:** three of four scripts. Entry wins Level 3 more often than Level 2 (55% and 48%).
- **Level 3 at 25 to 45%:** three of four. Entry (55%) is above it.
- For Precision, ignoring the ring costs nothing (44% ignoring, 40% answering): it runs least, so it is caught least.
- These goals pull against each other. A stronger paddle robot fixed Precision but pushed three other scripts under the goal. We kept the fairer version and added no hidden help.

How it is fair without hidden help:
- The 0.2-second pause in the robots' fire is gone.
- In round one, when the robot with the paddles is hit, another one takes over, so good aim still meets the trick early. A viewer who saw only clean hits had never seen the paddles.
- After a robot bats a disc away, all paddles rest for two throws. Players see that no paddles rise.
- After the robots catch you at the ring, the next ring comes after 32 seconds instead of 13. One bad guess hurts but does not decide the match. Without this, scripts that ignored the ring won 0 to 3%.

## One message at a time

The sign shows the most important line only: danger now, then danger to come, then what just happened, then the next task. "Go!" never shares the screen with a line about paddles, and disappears when a robot aims.

## Score list

Highest level first, then points. Points alone would be unfair, because later levels give more of them.

## Sources

1. https://gamedesignskills.com/game-design/arcade/
2. https://www.mdpi.com/2813-2084/3/2/12
3. https://www.sdu.dk/en/forskning/sdumetaverselab/news/when-npcs-talk-back
4. https://pacman.holenet.info
5. https://gamedeveloper.com/design/enemy-attacks-and-telegraphing
6. https://gamedeveloper.com/design/game-design-introducing-mechanics
7. https://gamedeveloper.com/design/difficult-curve- and 7b. https://cs.cornell.edu/courses/cs3152/2024sp/lectures/lecture21/slides-21.pdf
8. https://yachtclubgames.com/blog/specter-of-torment-level-design-deep-dive-2-5
9. https://www-users.york.ac.uk/~pc530/pubs/Denisova_EntCom19.pdf
10. https://media-hp.technikum-wien.at/media/20260616094142/sidahmed_adaptive_enemy_behavior_poster.pdf
11. https://publikationen.bibliothek.kit.edu/1000171104/152952099
12. https://arxiv.org/pdf/2512.11902

## The title, and every way into a match

**What was wrong.** The start screen showed the match court. Play then reset it, moved the camera and dropped robots into the same court, so the same place seemed to load twice.

**What it is now.** The title is its own low view: the player stands facing you under a big TRYOUT sign, with no robots, no floor rings and no match running. Play is one camera move from there up over the court, while the player turns round. The robots appear for the first time during that move.

| Way in | What you see | Length | Skip |
|---|---|---|---|
| Page opens | Sign lights up, the player stands there ready. Only here, once | 1 s, Play works at once | Play |
| Play | One move from the title to the court, robots drop in, "Level 1" | 2.6 s | any click or key |
| Again, next level | The result is pulled up, the player runs back to the start, the camera follows | 1.25 s | any click or key |
| Level 2 and 3 (also by link) | The same, then the new trick is shown once | + 2.4 s | any click or key |
| New player, or 12 s on the result card | One move back to the title | 1.6 s, Play works at once | Play |
| Demo | Title, 30 s without a move, click or key, then the same move down. Marked "DEMO" for 32 s, then back to the title | 2.4 s | click or key returns to the title, Play plays |
| Second screen | Follows the first with a soft fade | 0.45 s | |
| Reduced motion | Every way in is a soft fade, the camera never travels | 0.45 to 1 s, 1.5 s for a trick | same |

The skipping click never throws. A second click within 0.25 s of Play counts as a double click. Score, timer and learning wait until the scene ends.

### What each finding changes

| What we do | Source | What it shows | Kind |
|---|---|---|---|
| One unbroken move, no cut | [A] Rahimi, Banigan, Ragan 2019 | People pointed back to where things were clearly better after an animated move than after a jump | Measured: 4 small tests with a VR headset, 16 to 18 students each |
| Same | [B] Lee, Asente, Stuerzlinger | Some moving transitions help people keep their bearings, an instant change can lose them | Measured: 16 and 18 people, VR. The authors ask for a repeat |
| Same | [C] Knight Dreams, 9th in js13k 2023 (read in its code) | Title lies over the real scene. After the key press the camera moves to its start point, then play begins | A placed contest entry |
| Same | [D] AV Club on God of War (2018) | One shot "from the moment you hit start" | Feature, opinion |
| Same | [E] SUPERJUMP on title screens | Calls going from title into the game without a break a recent trend | Opinion |
| Same | [F] Nathan Lovato on game intros | Journey's menu "flows nicely into the game's introduction and gameplay" | Maker advice |
| Title is a different view of the same place | [G] DR1V3N WILD, 8th in js13k 2024 (read in its code) | Same world from a raised camera with the player's car hidden. One press starts | A placed contest entry |
| Camera mostly travels, turns little | [A] | Turning confused everyone. Moving and turning together was worse than moving alone | Measured, VR |
| Never ignore the player | [H] Koncewicz, Smooth Transitions | Helplessness comes from "ignoring player input" | Opinion |
| Everything skippable | [F] "skippable in an instant", (d) | | Maker advice, opinion |
| Reduced motion fades | [I] WCAG 2.2, 2.3.3 | Motion set off by a press can be switched off. A fade is not motion | Web standard, highest level (AAA) |
| Same | [A] | Animated moves gave the most motion sickness in a headset | Measured, VR |
| Big "Play" on a still title | [J] MAGFest booth, 74 hours | People watched an intro for about ten seconds and left. "Click LMB to play!" worked much better | Maker experience |
| Demo match when nobody plays | [K] Angstadt | A game that sits on its menu draws fewer people | Maker experience |
| Same | [L] Deighan, NES games | The demo starts from the main screen when nobody presses | Maker how-to |
| 30 s wait | [J] reset after 30 s, [M] kiosk software: default 30 s, advises 30 to 60 | **About resetting, not about a demo** | Experience, seller's advice. Weak |
| Demo clearly marked, with "Press Play to join" | [N] Te Papa museum | Visitors took a screensaver for the exhibit. Asks for a clear call to action and a short loop | Museum guideline |
| Effects stay small, sound marks a hit | [11], full text now read | Feedback for success helped. Big effects for merely acting lowered the feeling of being good at it | Measured, 1,699 people, one online game |

**How other games do it.** One continuous move or the same scene: God of War, Journey, Knight Dreams, DR1V3N WILD (which does rebuild on start), Casual Crusade ([3rd, js13k 2023](https://github.com/anttihaavikko/casual-crusade), the same board behind the start button). A separate title with a wipe: Non-Mewtonian Cat (7th, 2025) and Bubble Burst (9th, 2024). So both win prizes. We chose the move because the complaint was about loading twice. We found no placed entry with a demo match that plays itself.

**Weak or missing**
- No study measures this for a flat screen, a mouse and a two-minute booth game. The measured ones used headsets and few people.
- Nothing measures how long to wait before a demo. 30 s is borrowed.
- **No source for the demo's length (32 s).** It shows one round and is easy to change.
- We could not open one Alto's Odyssey review and dropped it.

## Audit: does every change in the three-level version have a reason?

"Strong" means measured with people, a contest rule or a web standard, and close to what we do. "Weak" means maker advice, opinion, or a study of something else.

| Change | Source | How good |
|---|---|---|
| Robots that learn more than one habit | [10] 44 people preferred the enemy that learns. Judging point: quality of the idea | Strong, though [10] is a poster |
| Sign and card say what was learned | [9] 120 people | Strong |
| Three fixed levels, no hidden adjusting | [2] 31 people: adjusting not clearly better. [1] [4] [7] | Weak (small study, maker advice) |
| One new trick per level, older ones stay | [7] [8] | Weak |
| Level 2, the beat and gold paddles | [4] [5] for a warned enemy habit. Nothing on timing itself | Weak |
| Level 3, the route and red ring | [4] [5] [8]. Nothing on routes itself | Weak |
| Warning before every trick | [5] | Weak |
| No robot throws in the first ten seconds | [6] | Weak |
| One line on the sign at a time | [11] only warns about too much feedback | Weak |
| Next level from the card in one click | [1], judging point: reasons to play again | Weak |
| One level per turn at a booth | Contest limit of 3 minutes for a session, [J] | Strong |
| Title as its own view, one move into play | [A] to [G] | Weak to strong: measured, but in headsets |
| Reduced motion fades | [I] [A] | Strong |
| Any click or key skips | [F] [H] (d) | Weak |
| Robots drop in one by one | [6] and (c): meet them before they matter | Weak |
| Level 2 and 3 openings show the trick | [6] (c) | Weak |
| Sounds for robots, sign, level-up | [11] supports sound for success only | Weak |
| Demo after 30 s | [J] [K] [L] [M] [N] | Weak |
| Player simply stands there when the page opens | [C] and [G]: nothing has to arrive first | Weak. The drop from the sky had no source and was cut |
| Lines that explain a lost match | See below | Weak to strong |
| Demo length, 32 s | None found | **Our own choice** |
| Score list: highest level first | None found. Reason: later levels give more points | **Our own choice** |
| Longer rest (32 s) after the ring catches you, paddles rest two throws | No outside source. Our own scripted matches: without the longer rest, scripts that ignored the ring won 0 to 3% | **Our own choice**, with own numbers |

Three rows have no outside source. They are our own choices, and stay because they are easy to change once real visitors can be watched.

## Why a lost match explains itself

In round 2 every robot throw takes 5 power from the core, also when it misses. A player could hide well, fool the robots and still lose without knowing why. In 1,440 scripted matches the core went dark in 565 of 618 losses.

| Moment | What we show | Source |
|---|---|---|
| Taking the core | "The core is yours! Keep its light on" | "Hold" also means the mouse action here. Our own reason |
| Start of round 2 | "Every robot throw drains the core. Hit them first!" | [O] [P] |
| Every drain | A large "-5" beside the core, the bar blinks | [R] near the source |
| Core under half, once | "Core low! Hit robots before they throw" | [O]. The "under half" moment is our own choice |
| Losing card | The biggest cause in this match and one thing to try | [O] [P] [Q] [R] |

[O] is 13 interviews with game makers, [P] a survey of 244 mostly experienced players, [Q] one maker's opinion, [R] advice for apps. None tested these words or a booth game.

**The advice after many hits follows this match.** "Keep moving" would have been wrong: in our scripted losses most hits came right after a Spotter's throw (381 matches), just after throwing (151) or while standing up (137), and 21 while running. So the game counts how you were hit and names the most frequent one.

**Danger comes first.** A core line leaves the sign as soon as a robot aims at you. Nothing here changes the balance: 480 matches in every cell gave the same wins before and after.

## Notes on these scenes

The game draws everything once before the first picture is shown, so the opening does not stutter. Browsers allow sound only after a click, so the first welcome is silent.

A turn is at most 2.6 s + 2 min 15 s + 12 s for the card: about 2 min 30 s, plus the time a player waits before the first throw.

`node tools/ways.mjs URL OUT` walks through every way in, measures every frame for jumps and makes picture strips. `node tools/second.mjs URL OUT` does the second screen. `node tools/entrance.mjs OUT` checks skip, replay and reset; `SPEED=1` measures frame times.

A. https://www.cise.ufl.edu/~eragan/papers/Rahimi_TVCG2019.pdf
B. https://vvise.iat.sfu.ca/user/data/papers/multiscaletransitions.pdf
C. https://github.com/jani-nykanen/knight-dreams (`game.ts`, `camera.ts`)
D. https://avclub.com/god-of-war-declares-its-cinematic-ambitions-with-an-inc-1825525563
E. https://www.superjumpmagazine.com/the-unappreciated-beauty-of-the-title-screen/
F. https://www.gamedeveloper.com/design/how-to-create-immersive-game-intros
G. https://js13kgames.com/2024/games/dr1v3n-wild and https://github.com/KilledByAPixel/Drive13K (`game.js`)
H. https://gamedeveloper.com/design/smooth-transitions
I. https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
J. https://www.gamedeveloper.com/business/how-we-ran-our-booth-at-magfest-for-74-hours-straight
K. https://gamedeveloper.com/business/how-to-show-your-game-at-a-conference-trade-show
L. https://www.gamedeveloper.com/programming/handsome-meat-creating-an-attract-mode-for-nes-games
M. https://support.kioskgroup.com/article/991-idle-time-limit
N. https://dls.tepapa.govt.nz/_pages/principles/screensaver/
O. https://eprints.whiterose.ac.uk/192938/
P. https://eprints.whiterose.ac.uk/176162/1/Player_experiences_of_failure_AUTHOR_VERSION.docx
Q. https://www.gamedeveloper.com/design/figuring-out-failure-in-game-design
R. https://www.nngroup.com/articles/error-message-guidelines/

From the first version: a. https://cloud9.devpost.com/rules , b. https://cloud9.devpost.com/details/submission-specifics , c. https://www.gamedeveloper.com/business/how-to-make-people-play-your-game-during-a-convention , d. https://www.gamedeveloper.com/design/splash-screens-are-wrong (opinion). The former (e) is the same paper as [11].
