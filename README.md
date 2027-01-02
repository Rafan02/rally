# Rally

3D table tennis in the browser: match, practice, targets, lessons and online 1 v 1.

Plain static files, no build step.

## Deploy on Vercel
Import this repository at https://vercel.com/new, keep the framework preset "Other", and press Deploy.

## Run locally
`npx serve .`

## Files
- `index.html`, `css/home.css`, `js/home.js`: home page
- `play.html`, `css/game.css`: game page
- `js/`: game code, loaded in order by `play.html` (setup, physics, match, scene, celebrate, sound, ui, online, main)

## Online play
Peer to peer through [PeerJS](https://peerjs.com) and its public matchmaking server. The room creator's device runs the match.
Some strict networks block direct connections.

## Optional server features (Vercel)

- Leaderboard (ranked online and Daily challenge): add Upstash Redis from the Vercel Marketplace (sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`), then redeploy. Daily scores and ranked results are sent by the browser, so a determined player can cheat. Ranked needs both players to finish the match.
- Strict networks: set `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`. Players can see these values, so use credentials made only for this game.
