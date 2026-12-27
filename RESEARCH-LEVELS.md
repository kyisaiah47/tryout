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

## The entrance

| Scene | Length | Skip | Why |
|---|---|---|---|
| Welcome: the sign lights up, the player lands on the roof | 2.0 s, Play works at once | Play | The contest asks for "a complete, coherent product experience" (a) |
| First match: camera swoops down, robots drop in, "Level 1" | 2.6 s | any click or key | "Capture the excitement of esports" (b); players get it within seconds (c) |
| Level 2: one disc hits, the second at the same beat is batted away | 2.5 s | any click or key | Shows the trick instead of telling it (6, c) |
| Level 3: the player runs, a red ring waits at the next cover, the disc lands there, the player turns away | 2.5 s | any click or key | Same |
| "Again" on the same level | none | | Keeps the queue moving (b) |

The skipping click never throws. A second click within 0.25 s of Play counts as a double click and does nothing. Timer, score and learning wait until the scene ends. With reduced motion the camera stays still and the picture fades in (0.5, 1 and 1.5 s). Everything is skippable because of (d), an opinion piece. Effects stay small because of (e), of which we read only the abstract.

The game draws everything once before the first scene starts, so the player's landing no longer stutters. Landing, robots, sign and level-up have their own sounds, made in code, and follow the sound button. Browsers allow sound only after a click, so the very first welcome is silent.

A turn is at most 2.6 s + 2 min 15 s + 12 s for the card: about 2 min 30 s, plus the time a player waits before the first throw.

`node tools/entrance.mjs OUT` checks skip, replay and reset. `SPEED=1` measures frame times, `SHOTS=1` takes pictures.

a. https://cloud9.devpost.com/rules
b. https://cloud9.devpost.com/details/submission-specifics
c. https://www.gamedeveloper.com/business/how-to-make-people-play-your-game-during-a-convention
d. https://www.gamedeveloper.com/design/splash-screens-are-wrong
e. https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d
