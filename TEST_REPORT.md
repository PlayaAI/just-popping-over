# Test report, 23 December 2026

Everything ran on one Linux machine with Node 22 and headless Chromium using software graphics.

**Two people have not yet played this over the real internet.** Scripted riders have finished it against the real server. The other bad connections below were simulated on one machine.

## Two riders, start to postcard

Two scripted riders played the whole story through the real server, using the game's own network code. Each run had five breaks: three dropped connections (one of them both riders at once) and two that went silent without closing.

| Connection | Route | Round trip | Result |
|---|---|---|---|
| Good home internet | Short way | about 55 ms | Passed |
| Far apart | Short way | about 190 ms | Passed |
| Far apart | Scenic way | about 185 ms | Passed |
| Awful, with stalls | Short way | 300 ms and up, spikes over 700 ms | Passed. Visibly jerky |
| Two real browser windows, key presses, two drops | Short way | about 220 ms | Passed |
| **The real server**, through a private tunnel from a Mac, two drops | Short way | about 240 ms | Passed, but choppy. The Mac was heavily overloaded at the time |

After every run both riders held the same postcard. In the first four, the ground was also checked empty and both riders had picked something up.

## Everything else

| Suite | Result |
|---|---|
| Type check | Clean |
| Game rules (`npm test`) | 26 of 26 passed, plus 7 of 7 for the guest version, including full solo stories on both routes |
| Server and inbox (`npm run test:net`) | 12 of 12 passed, two of them for the guest version |
| Browser (`npm run test:browser`): co-op opening, full solo, suggestion booth, guest version | 4 of 4 passed, no page errors |
| Behind real nginx, and behind Caddy with a copy of the live site's settings | Co-op opening and booth passed under a path, and the site's other pages answered as before |
| Deploy script | Tested on a local Docker: deploy, status, rollback, refusing while someone rides, and putting the old version back when the new one is broken |

One run got stuck when a rider mounted a bike. That was the test's fake bad connection delivering data out of order, which a real connection never does. It put 429 of 4,000 messages out of order before the fix and none after.

## Found and fixed in this round

- An invite link could be ignored on a slow connection. The page asked the server whether two-player was available and gave up after 2.5 seconds, leaving the friend at the solo menu. The server now says so in the page itself, and the co-op browser test blocks that request to prove it.
- A connection that died silently was never noticed. The screen stayed frozen for the 20 seconds the test waited. It now reconnects by itself after about 5 seconds.
- In the finale, a rider without a planted lamp could not pick up the sequin a friend was lighting.
- A friend who closed their tab was locked out of their own ride. The link now gives them their seat back.
- A frozen or hidden tab kept pulling the wagon. It now lets go after about a second.
- Someone hosting on localhost got an invite link that pointed at the friend's own computer.
- On a slow line, skipped updates could leave the two screens disagreeing.
- Uneven connections made movement stutter. Playback now adapts to the line.
- Aiming her eye overshot on a slow line. Taps now nudge, holds sweep.

## Not verified

- The guest version with two riders all the way to the postcard over a network. Two browser windows were tested through signing, the switch, her eye and the start of the haul. The rest was tested solo.
- Two people on two devices over the real internet.
- How long it takes people, or whether it's fun. The scripted riders take about 7 minutes without stopping. 15 to 20 is an estimate.
- Frame rate on real graphics hardware.
- Firefox, Safari, Edge, phones and touch controls.
- How the audio sounds.
- Accessibility with real users, including screen readers.
