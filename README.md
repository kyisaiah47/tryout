# TRYOUT

[MIT license](LICENSE) • Mouse-only disc sport. [Play TRYOUT](https://kyisaiah47.dev/hackathons/tryout/) • [Spectator screen](https://kyisaiah47.dev/hackathons/tryout/?board)

## Run a booth

With Node installed, run `npm ci` and `npm run build` once before the event. Copy the resulting dist folder onto the booth computer. Inside that folder run `python3 -m http.server 8768 --bind 127.0.0.1` and open http://127.0.0.1:8768/ in a WebGL2 browser. Both screens can now run without Wi-Fi. Click Scoreboard and move that window to the second monitor. Keep both windows visible and on the same origin. Sound starts off.

The game stores today's top ten scores with preset call signs in this browser. Replay frames live only in memory. Play again starts a fresh match. Next player returns to the automatic demonstration. The result closes after 4.7 seconds unless you open the name selector. Role labels are for fun. Reaction time measures the median delay between an opponent appearing and releasing a successful throw.

## Match
Click robots to throw. Aim ahead of a fast target. Click a mint cover marker to sprint and slide. Hold the marker and drag toward a robot to take a steady shot, then release to duck. A red line warns of an incoming tag.

* Break in (40 seconds). Land three throws and reach the last two rows. The first lane beyond the starting line supplies a shield, a decoy on movement or a disc that bypasses armor. A late arrival costs core power.
* Hold (50 seconds). Keep the core above zero. Switch off the captain to slow attacks, dodge a rusher by sliding, stop spotters before they reveal you and change angles to get past shields.
* Clutch (45 seconds max). Three opponents have four charges each. Avoid the lane they expect and change your lead. Empty all three before the clock expires with some core power left. Click to play again.

Practice uses ?practice and the scripted input exercise uses ?demo. Add ?board to open the second screen manually. The demonstration uses scripted target coordinates. Add ?demo&precision for the second play style.

## Reproduce
Run npm test for the controller and match checks, node trajectories.js --save to refit the current model and node proof.js for scripted matches. See BUILD.md for methodology and limitations.

Left gives 35% faster throws. The middle path gets close to the core. Right earns 24 extra points per hit. Switch cover when MOVE appears. A flank catches stationary players even if they duck. In Clutch, the robots read your recent shots every ten seconds. Feed them three or more throws in a lane, then switch and land a hit after the read for a 150-point bait bonus.

## Behind the match

[AI workflow story](AI_SHOWCASE.md) • [WebStorm and gameplay notes](BUILD.md) • [Comparison rounds](COMPARE.md)

To repeat the browser endurance check, build the game, then run `python3 tools/endurance.py > trial.jsonl`. Open http://127.0.0.1:8783 in a fresh, visible browser window with no other game windows open. Do not reload. The script uses the actual canvas and emits a sample every 30 seconds for 15 minutes. Frame rate here counts animation callbacks. Browser heap size is optional and excludes GPU memory. This intentionally sends precise synthetic input and automatically restarts completed matches. The test harness is excluded from the public build.
