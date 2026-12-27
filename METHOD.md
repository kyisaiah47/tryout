# Approach and method

## The question
Category 3 asks for a booth game that anyone can start at once, that ends clearly, and that people want to try again. I wanted one more thing: a skill gamers really use. Good opponents notice what you repeat. So the robots in TRYOUT do that, and the player learns to see it coming.

## How the game answers it
* **Start at once.** One mouse, two actions: click a robot to throw, click a circle to run.
* **Learn by doing.** Throw, run, then the eye. Each instruction stays until it is done.
* **The twist.** Throw a few times from one lane and the robots turn to it, the lane goes red and an eye opens on the floor. The robots draw their aim into that lane and fire. Stay, and you get hit and lose 100 points. Leave, and they hit nothing, and you score.
* **A clear end.** Three rounds, 2 minutes 15 seconds at most. The end card shows points, how often you fooled them and the habit they spotted.
* **Again.** Matches differ, three play styles each win some of the scripted races, and the day's best scores hang next to the game.

## How it was made
Each step had to pass a check before the next one began.

1. **Idea, then grey boxes.** Movement and throwing first, with no score and no art.
2. **Make the learning matter.** Scripts with different habits play the same matches with learning on and off ([proof.js](proof.js)). In the current build a player who always stays left wins 57 of 120 when the robots do not learn and 17 of 120 when they do.
3. **Choose the model honestly.** A small model was trained on this computer from simulated matches. It got 314 of 514 test cases right. A plain rule, "they will use the last lane again", also got 314. I do not claim that machine learning beats the rule. The model runs on the booth computer and needs no network.
4. **Look, then ask.** Fresh AI agents saw stills, later also clips of live play, and said what they would do. Every round is in [LOOK.md](LOOK.md), bad scores included.
5. **Fix in the IDE.** WebStorm's debugger, refactoring, test window and inspection were used on real faults, and Junie hunted for more. See [the build story](AI_SHOWCASE.md).
6. **Try the booth.** Offline match, resets, long runs and a second window. See [BOOTH.md](BOOTH.md).

## Which tool did what
| Tool | What it did here |
|---|---|
| WebStorm 2026.3.2 | Stopped the match in the debugger to find why robots overlapped, Extract Method on that code, test window, inspection, formatting, shared run configurations |
| Junie CLI 26.12.2, free Junie Lite model | Found four faults that the tests missed, fixed three and added three tests |
| Claude Opus | Rules, screens, words, tests and documents. Reviewed Junie's changes and sent one back |
| OpenAI Codex | The 3D rooftop, the player, the robots and the film |
| Node | All automated checks and the scripted matches |

JetBrains Air has not been used.

## Limits
The scripts have invented aim errors and are not people. The reviewers are AI agents looking at pictures and clips. No visitor has played yet.
