# Just Popping Over to 9:00

*Your bike has other plans.*

Two bikes, eight arms, one headlamp. A side-on pixel-art adventure for one rider and an NPC, or two riders on two devices.

## Two versions

| | First version | She Has a Mind Now (the guest version in the code) |
|---|---|---|
| Address on the server | `/` | `/guest/` |
| Octavia | A wonderful contraption | Has a mind. Somebody signs for her |
| Her eye | Always open | Shut until you open it, and shut where people keep no records |
| Her show | Whatever happened on the way | Only what people agreed to |

She Has a Mind Now takes its rules from working drafts of the Burner AI Constitution and The Machine's Code. Nobody has adopted those drafts, and this is one reading of them. Lines are paraphrased, never quoted. The server explains both versions at `/versions`.

No AI runs in either version.

## Play it

**Solo, no install:** open `dist/index.html` (or `dist/guest.html`) in a desktop browser. It is one file, needs no network and never calls out. Your tow partner is Cricket, an NPC, and labelled as one.

**With the server (needed for two riders):** install Node 20 or newer, then in this folder:

```
npm install
npm run play
```

Open http://localhost:9000. A prebuilt copy is included, so if you haven't changed any code, `node dist/server.js` alone works too, with no install.

**Two devices on the same Wi-Fi**

1. Run the commands above on one computer. It prints a line like `Same Wi-Fi: http://192.168.1.20:9000`.
2. Both devices open **that** address. (`localhost` only works on the computer running the server.)
3. Rider one clicks **Invite a friend**, then **Start the ride**, and shares the link or the five-letter code.
4. Rider two opens the link, or types the code and clicks **Join ride**.

If the second device can't connect, the host's firewall is blocking Node on port 9000. Guest Wi-Fi often blocks device-to-device traffic too.
To use another port: `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`).

## Controls

All remappable in Settings.

| Key | Does |
|---|---|
| WASD or arrows | Walk, pedal, pull and steer |
| Space | Brake |
| E | Interact, mount, hitch |
| F | Fold your four arms (hold, or toggle in Settings) |
| G | Solo: fold Cricket's four |
| Q | Swap sides at a stop |
| P | Parking brake |
| L | Lock or unlock your bike |
| B | Bell, or ping a find |
| 1 to 9 | Pick a dialogue line, or gesture |
| V, H, X | Guest version: her eye, hear her out, her off switch |
| R | Help, and the friendly local reset |
| Tab / Esc | Paper map / menu |

Settings also has reduced motion, low flash, text size, separate volumes and mute. No cue depends on colour, sound or voice chat.

## How it ships

`PlayaAI/just-popping-over` is the main repository. The server runs one known commit of its `main` branch, in its own container. The builder keeps a copy of released versions. `PLAYA_AI.md` explains the pattern.

1. Work on a branch and open a pull request. GitHub runs every test, including two riders playing the whole story, and builds the container.
2. Merge to `main`. That publishes it: once the tests pass, GitHub moves the `live` branch, and the server fetches that within a minute. It waits while anyone is riding, and leaves changes to `compose.yml` to a person. To undo, revert on `main`. `/api/health` says which commit is running.
3. Now and then, bring the builder's copy up to date. That still needs a computer signed in to both GitHub accounts and able to log in to the server. The same script shows and rolls back what is live, and can deploy if GitHub can't:

```
./deploy/deploy.sh             # update the builder's copy, and ship the latest main if it isn't live yet
./deploy/deploy.sh status      # which commit is live
./deploy/deploy.sh rollback    # back to the one before
```

The script refuses if GitHub's tests haven't passed, or if someone is mid-ride (`FORCE=1` overrides that). If the new version doesn't come up healthy, it puts the old one back by itself. **A deploy ends any ride in progress**, because rides live in memory. For the same reason, run one copy only.

4. Check it for real: `LIVE=https://deep.playa-ai.org/games/popping npm run test:live` plays the whole story against the live server. It takes about 7 minutes and needs Node 22.

### First time on a server

Needs Docker and a web server that handles HTTPS. Run `deploy.sh`, then on the server run `sudo bash ~/apps/popping-over/add-to-caddy.sh deep.playa-ai.org /games/popping 9140` once. To move to a domain of its own later, set `BASE_PATH` to empty in `compose.yml` and send the whole domain to the port. The container listens on 127.0.0.1:9140 only. The defaults (`SERVER=playa-vps`, `DIR=apps/popping-over`, `PORT=9140`) can be overridden.

Suggestions and gifts live in the Docker volume `popping-over_data` and survive deploys. **Nothing backs that volume up yet.**

### Settings

| Variable | Default | |
|---|---|---|
| `PORT` | 9000 | |
| `HOST` | 0.0.0.0 | |
| `DATA_DIR` | `./data` | `/data` in the container |
| `TRUST_PROXY` | off | `1` behind exactly one proxy you control. The container sets it |
| `BASE_PATH` | none | The path players see. `/games/popping` in the container |

Each rider uses about 30 KB a second. There are no accounts and no matchmaking: a ride's code is its only key. If a friend loses their tab, they can open the link again and take their seat back. Empty rides expire after 15 minutes.

## The suggestion inbox

Cards are saved in `DATA_DIR/inbox.json` on the server. No web address lists them. On that machine:

```
npm run inbox -- list
npm run inbox -- show SPOKE-XXXXXXXX
npm run inbox -- review SPOKE-XXXXXXXX approved
npm run inbox -- review SPOKE-XXXXXXXX published
npm run --silent inbox -- export csv > cards.csv
```

A card must be approved before it can be published to the public board. 

On the server:

```
docker exec popping-over-game-1 node scripts/inbox.mjs list
```

## Tests

```
npm run check
npm test
npm run test:net
npx playwright install chromium    # once
npm run test:browser
npm run test:story                 # both riders, start to finish, on bad connections; about 7 minutes
```

See `TEST_REPORT.md` for results and `DESIGN_NOTES.md` for what was held back.

## License

The game is open source under the [MIT license](LICENSE), copyright 2026 Playa AI. Use it, change it, share it. Keep the copyright and license notice with any copy.

The Pixelify Sans font (SIL Open Font License), PixiJS and its helper libraries, and ws are other people's work, bundled into `dist/`. Their licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Where things are

- `src/shared/world.ts` is the whole game: rules, story, cleanup. It runs in the browser for solo and on the server for two.
- `src/shared/guest.ts` is everything the guest version changes about those rules. `src/client/edition.ts` is what it changes on screen.
- `src/client/versions.html` is the page that explains both.
- `src/shared/data.ts` holds the street, props and the 12 pieces of MOOP.
- `src/client/scene.ts` and `src/client/art/` draw everything. All art is painted by code and all sound is synthesised.
- `src/server/` is rooms, sockets and the inbox.
