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
