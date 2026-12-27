# TRYOUT at a booth

## The problem
A team at an event has a table, a screen and a line of fans. A booth game has to be understood while people walk past, be over before the line gives up, and be ready for the next person without staff touching it.

This is not an invented need. Cloud9 already runs games at its booth. At the 2024 LCS Championship fans could join [live custom matches, with a different game each day](https://lolesports.com/en-US/news/2024-lcs-championship). In 2018 the booth had [cornhole, oversized Jenga and Connect Four](https://thegamehaus.com/columns/na-lcs-sponsors-teams-oracle-arena/2018/09/08). At the 2026 LCS Championship in Duluth, fans filled a card by [visiting the booths](https://lolesports.com/en-us/news/fans-guide-to-the-lcs-championship), which rewards a stop that is quick.

TRYOUT adds a game that one person plays, a crowd can follow, and a gamer gets something from: notice your own habit and break it. The end card names the habit the robots spotted.

## Who runs it
One staff member, who sets it up in the morning. After that the job is to hand over the mouse.

| Need | How TRYOUT covers it | Measured |
|---|---|---|
| Time per player | Longest possible match 2 min 15 s | A scripted match and the return to the start screen took about two minutes ([log](evidence/offline-booth.txt)) |
| Line | About 30 players an hour at the measured pace, about 24 if every match runs to the limit. Changing players adds to this | Calculated from the times above |
| Waiting, with 5 people ahead | About 10 to 12 minutes | Calculated |
| Reset | None by hand. The end card leaves after 12 seconds, or the next player taps New player | 90 clean resets in a row, slowest 18.8 ms |
| No Wi-Fi | Everything is in one folder, under 1 MB | Full match with all outside requests blocked: none were attempted |
| Learning it | Three instructions, one at a time, in play | AI reviewers of stills and short clips only, [twenty-five rounds](LOOK.md) |
| The crowd | Second window with the live match, today's best scores and a replay of the best throw | Two windows on one computer |
| Long day | After 30 quiet seconds on the title a demo match plays, marked "DEMO". Any click or key brings the title back, Play starts a match | 15 minutes in a browser on the three-level code, 7 matches, no errors |
| Privacy | Names are picked from a list. Nothing is typed or sent. Scores stay in that browser | Read from the code and the request log |

Event guides say why the no-Wi-Fi part matters: "[Venue WiFi fails more often than it works](https://www.guideflow.com/blog/interactive-demos-trade-shows-events)". That is a company that sells demo software, so read it as advice, not as a statistic.

## One level per turn

One level is one turn: under 2 minutes 15 seconds, plus a 2.6-second move from the title into the court. A winner may go on to the next level when nobody is waiting. Three levels in a row take longer than 3 minutes (about 5 to 7), so at a busy booth switch on **one level per turn**.

* **What it does:** a win ends the turn. The card shows the result, and the big button says "New player".
* **By key:** press **L** on the title. The sign says "One level per turn: on" for a moment. Press again for off.
* **By link:** add `?turn=one` for on, `?turn=all` for off.
* It is off by default. The computer remembers the choice after a reload, without a connection.
* After a loss the player may still try the same level again. Staff can press "New player" at any time.

The score list puts the **highest level first, then points**, because later levels are harder and give more points. Each visitor has one row, with their best result.

## Set up, five steps
1. At home: `npm ci`, `npm run build`, copy the `dist` folder to the booth computer.
2. In that folder: `python3 -m http.server 8768 --bind 127.0.0.1`
3. Open http://127.0.0.1:8768/ and make it full screen.
4. Click the screen icon at the bottom left and drag the new window to the second monitor.
5. Tap **Turn sound on** if the hall allows it.

If something looks wrong during the day, reload the page. Today's scores stay.

## Not tested yet
* No visitor has played. Times come from a script, and people may be slower between turns.
* I found no published numbers for how long lines at these booths are.
* A second physical monitor, a touch screen and a full day of running were not tried.
