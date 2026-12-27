# Build notes

Dec 26. WebStorm 2026.3.2 rejected a second instance against the existing IDE profile. Used WEBIDE_PROPERTIES with separate config, log and system paths. Its formatter processed rules.js (one scanned, one formatted). Shared .idea files adapted from our WebStorm test project. No Junie, debugger or profiler use claimed.

## Scoreless prototype
Prompt summary: a silent 3D court with 14 selectable cover spots, one robot and editable throw speed, sprint speed, slide time and peek time. Inspired by the capybara delivery winner's practice map. A browser exercise that located the target from its nameplate before each pointer click landed 3/13 throws. The automation delay contributes to that number. Lowered the opening angular speed from .87 to .49 radians/s, raised disc speed from 37 to 54 units/s, raised sprint from 14 to 17, lengthened slide from .18 to .23 s and shortened peek from .16 to .12 s. Selecting the nearest cover surface addresses overlapping hit zones. The staged replay fed exact projections into the input handler, hitting 23/23. That is a different protocol and cannot quantify a human improvement.

WebStorm formatted rules.js, test.js and main.js before the first practice push. The CLI reported three files formatted. The independent Node assertions ran in the terminal.

## Adaptation
Prompt summary: teach an opponent team to anticipate repeated choices by the last exchange, keeping all training and inference local. The softmax classifier in train.js uses three shared coefficients for each lane. Training uses 20,000 synthetic 30-choice histories with varying preferences and persistence. These are simulated lane histories, not observations of people. Evaluation uses the next 4,000 histories in the seeded stream. The trained classifier got 2,767 next lanes right versus 2,647 for the most-used lane. This modest gain is specific to this distribution. The separate repeated-aim dodge and long-peek punishments are hand-written. Turning adaptation off disables all three together.

Run node proof.js for paired, fixed-step matches. Columns show style, adaptation, wins out of 30, average points, tags taken, hits and elapsed seconds. Scripts see exact robot coordinates with small aim offsets. They test strategy viability, not human reaction or enjoyment. The stationary script and the fourth-quarter lane switch use the same throw cadence. The three score races compare the same seeds, with zero for a loss.
