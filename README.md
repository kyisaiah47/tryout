# TRYOUT

[MIT license](LICENSE) • Mouse-only disc sport. Build with npm ci and npm run build. Open dist/index.html offline.

## Match
Click robots to throw. Aim ahead of a fast target. Click a mint cover marker to sprint and slide. Hold the marker and drag toward a robot to take a steady shot, then release to duck. A red line warns of an incoming tag.

* Break in (40 seconds). Land three throws and reach the last two rows. The first lane beyond the starting line supplies a shield, a decoy on movement or a disc that bypasses armor. A late arrival costs core power.
* Hold (50 seconds). Keep the core above zero. Switch off the captain to slow attacks, dodge a rusher by sliding, stop spotters before they reveal you and change angles to get past shields.
* Clutch (45 seconds max). Three opponents have six charges each. Avoid the lane they expect and change your lead. Empty all three before the clock expires with some core power left. Click to play again.

Practice uses ?practice and the scripted input exercise uses ?demo. This build is a silent grey prototype. The demonstration uses exact target coordinates.

## Reproduce
Run npm test for the controller and match checks, node train.js to refit the local model and node proof.js for scripted matches. See BUILD.md for methodology and limitations.
