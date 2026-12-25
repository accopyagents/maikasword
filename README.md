# maisword

![maisword](art/maisword-logo.png)

[Visual style guide](STYLEGUIDE.md) · [Illustrated sheet](art/maisword-style-guide.png) · [Master design](DESIGN.md)

[Play Greenreach](https://maikasword.aaronchencopy2.workers.dev) with a generated guest login, an existing email account or solo play. Google appears when enabled in Supabase. Solo saves stay in the current browser. Online characters start fresh. Leaving a fight resolves one last turn.

## Deployment

Cloudflare builds main using npx wrangler deploy. The Worker saves characters in Durable Object storage by default. To enable PostgreSQL sync, set a production SAVE_TOKEN secret matching the private credential in Supabase. See ARCHITECTURE.md. Run node test.js and node online.test.mjs before deploying. Never upload secrets to Git.

## Play and test

Open **dist/index.html** in a modern browser for solo play. The solo save lives in browser storage. Keep one solo tab open at a time.

For local shared testing, run `node server.js` from this folder with Node 22+ and open http://127.0.0.1:8787/?shared in two independently opened tabs. Avoid duplicating a tab because that copies its session key. No packages or build needed. Run `node test.js` for engine checks.

Move east from camp, punch twice, loot and equip. Travel every five seconds using arrows, WASD or adjacent tiles. M toggles the 25×25 atlas. Invite up to three nearby rangers. The leader moves the party. Combat actions resolve every ten seconds, with one locked fight per tile and spectators free to watch or leave. Higher Dexterity acts first. Everyone gets one move. Parry blocks the first attack for free and stuns the attacker for one move. Miss and you lose your current mana and skip your next move. Run risks 10 mana and your move. The button shows your chance against the fastest enemy. Reach a gold gate and clear the tile to extract. Camp storage is also available at E13.

The local server uses memory only. Restarting clears all shared characters, world and vaults. Players remain in the world when tabs close. Loopback only, no production authentication or abuse controls. Do not expose the development server to the internet. Static hosting serves solo mode only. Art is drawn procedurally. NPC services, status effects and loadout-based matchmaking are future work.
