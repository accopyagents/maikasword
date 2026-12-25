# MaikaSword

## Release status

The standalone target is Cloudflare Workers Static Assets. Production URL pending verification. The earlier private preview is separate. Solo saves stay in the current browser and origin.

### Deploy from GitHub

1. In [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), create an application and connect the existing GitHub repository `accopyagents/maikasword`.
2. Choose `main`, name the Worker `maikasword` and keep the repository root. Leave the build command empty. Use `npx wrangler deploy` for deployment. Wrangler runs `node test.js` before publishing only `dist/`.
3. Verify the workers.dev URL with a fresh solo save. Move east, punch twice, loot and reload. Record the verified URL here. Check the connected production branch before pushing future releases.

| Start here | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Master instructions for contributors and coding agents |
| [DESIGN.md](DESIGN.md) | Gameplay rules, art direction and open decisions |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Hosting, code map and online multiplayer plan |

## Play and test

Open **dist/index.html** in a modern browser for solo play. The solo save lives in browser storage. Keep one solo tab open at a time.

For shared play, run `node server.js` from this folder with Node 22+ and open http://127.0.0.1:8787/?shared in two independently opened tabs. Avoid duplicating a tab because that copies its session key. No packages or build needed. Run `node test.js` for engine checks.

Move east from camp, punch twice, loot and equip. Each click queues the next five-second turn, replacing the previous choice. Higher Dexterity acts first. Everyone gets one move. Parry blocks the first attack for free and stuns the attacker for one move. Miss and you lose your current mana and skip your next move. Run risks 10 mana and your move. The button shows your chance against the fastest enemy. Reach C3, E5 or G7 and clear the tile to extract. Camp storage is also available at A5.

The local server uses memory only. Restarting clears all shared characters, world and vaults. Players remain in the world when tabs close. Loopback only, no production authentication or abuse controls. Do not expose the development server to the internet. Static hosting serves solo mode only. Art is drawn procedurally. NPC services, status effects and loadout-based matchmaking are future work.
