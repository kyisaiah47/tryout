# TRYOUT

A two-minute booth game. The player throws discs at robots from three lanes, and the robots learn the player's lane. Mouse only.

## Where things are
* `match.js`: all rules. No drawing here. `create`, `throwDisc` and `update` can run in Node.
* `coach.js`: picks the one line shown on the rooftop sign.
* `volley.js`: the attack in the first eye lesson. `watch.js`: the eye and the red lane.
* `main.js`: Three.js scene and input. `sign.js`, `hud.js`: scoreboard and hit words.
* `proof.js`: 30 scripted matches per play style. Its numbers are quoted in the documents.

## Rules
* `npm test` runs every check. Run it before you say a change works.
* Do not change scores, timings or robot behaviour to make a test pass. Report it instead.
* Everything runs offline. Add no packages and no network calls.
* One message on the sign at a time.
* Do not add GitHub Actions or push. Do not touch `evidence/`.
* No Riot names, art or terms.
