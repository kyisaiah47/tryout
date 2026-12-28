# TRYOUT

[MIT license](LICENSE) • Mouse-only disc sport. [Play TRYOUT](https://kyisaiah47.dev/hackathons/tryout/) • [Spectator screen](https://kyisaiah47.dev/hackathons/tryout/?board) • [92-second film](https://youtu.be/fTNo5x25nV0)

## Run a booth

With Node installed, run `npm ci` and `npm run build` once before the event. Copy the resulting dist folder onto the booth computer. Inside that folder run `python3 -m http.server 8768 --bind 127.0.0.1` and open http://127.0.0.1:8768/ in a WebGL2 browser. Both screens can now run without Wi-Fi. Click Scoreboard and move that window to the second monitor. Keep both windows visible and on the same origin. Sound starts off. The large tag under Play turns it on. [What a booth needs](BOOTH.md) has the timings.

The game stores today's top ten scores with preset call signs in this browser. Replay frames live only in memory. Again starts a fresh match. New player returns to the title. After 30 quiet seconds a demo match plays there, marked DEMO. The result stays for 12 seconds. Tapping the name tag turns to the next call sign and gives you 12 more. Role labels are for fun. Reaction time measures the median delay between an opponent appearing and releasing a successful throw.

## Three levels
Each level adds one trick the robots learn about you. A win opens the next level, a loss repeats it, and New player goes back to Level 1. One level is one turn.

| Level | The robots learn | You see | You answer |
|---|---|---|---|
| [1](https://kyisaiah47.dev/hackathons/tryout/) | The lane you throw from | The lane turns red, an eye opens on it | Throw from another lane |
| [2](https://kyisaiah47.dev/hackathons/tryout/?level=2) | How long you wait between throws | One robot lifts gold paddles just as your next throw is due | Hit another robot, or wait until they drop |
| [3](https://kyisaiah47.dev/hackathons/tryout/?level=3) | Which cover you run to next | A red ring on that cover | Run to a different one |

Each level keeps the tricks before it. The lane guess is a small trained model. The other two are plain rules. Why each one is there: [RESEARCH-LEVELS.md](RESEARCH-LEVELS.md).

## Match
Click robots to throw. Aim ahead of a fast target. Click a circle on the floor to sprint and slide into cover. Hold down on yourself to stand up, drag onto a robot to take a steady shot, then release to duck. Red on the floor means a tag is coming. Move.

* Break in (40 seconds). Land three throws and reach the last two rows. The first lane beyond the starting line supplies a shield, a decoy on movement or a disc that bypasses armor. A late arrival costs core power.
* Hold (50 seconds). Keep the core above zero. Every robot throw drains it, even one that misses, so hit them before they throw. Switch off the captain to slow attacks, dodge a rusher by sliding, stop spotters before they reveal you and change angles to get past shields.
* Clutch (45 seconds max). Three opponents have four charges each. Avoid the lane they expect and change your lead. Empty all three before the clock expires with some core power left. Click to play again.

Practice uses ?practice and the scripted input exercise uses ?demo. Add ?board to open the second screen manually. The demonstration uses scripted target coordinates. Add ?demo&precision for the second play style.

## Reproduce
Run npm test for the controller and match checks, node trajectories.js --save to refit the current model and node proof.js for scripted matches. See BUILD.md for methodology and limitations.

Left gives 35% faster throws. The middle path gets close to the core. Right earns 24 extra points per hit. A flank catches stationary players even if they duck.

The robots learn which lane you throw from. After a few throws from one lane they turn to it, the lane goes red and a big eye opens on its floor. Throw from that lane and a robot may knock the disc away: "They knew!". Throw from another lane and it scores extra: "Fooled!". So the way to win is to show a habit, then break it.

## Sound
Every sound in the game is a recording made with Codex Sound, OpenAI's AI sound tool. They sit in one file, `sounds.flac`. The code only plays, mixes and pitches them. The game has no music. The film's music comes from Codex Sound too, and its voice is Kokoro, a synthetic voice.

## Behind the match

[Approach and method](METHOD.md) • [Levels: research and balance](RESEARCH-LEVELS.md) • [Booth plan](BOOTH.md) • [AI workflow story](AI_SHOWCASE.md) • [WebStorm and gameplay notes](BUILD.md) • [Comparison rounds](COMPARE.md)

To repeat the browser endurance check, build the game, then run `python3 tools/endurance.py > trial.jsonl`. Open http://127.0.0.1:8783 in a fresh, visible browser window with no other game windows open. Do not reload. The script uses the actual canvas and emits a sample every 30 seconds for 15 minutes. Frame rate here counts animation callbacks. Browser heap size is optional and excludes GPU memory. This intentionally sends precise synthetic input and automatically restarts completed matches. The test harness is excluded from the public build.
