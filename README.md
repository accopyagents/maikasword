# MaikaSword

## Release status

The solo game is ready for Vercel. No Vercel production URL has been verified yet. The earlier private ChatGPT preview is separate. The owner wants standalone hosting, with no additional gameplay changes in this milestone.

Check for an existing Vercel project before importing `accopyagents/maikasword` from GitHub. Use the repository root and branch `main`. The checked-in `vercel.json` runs `node test.js` and publishes `dist/`. Account access is required. Verify movement, combat and reload on the production URL, then record that URL here. Saves are local to the browser and site origin.

| Start here | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Master instructions for contributors and coding agents |
| [DESIGN.md](DESIGN.md) | Gameplay rules, art direction and open decisions |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Hosting, code map and online multiplayer plan |

## Play and test

Open **dist/index.html** in a modern browser for solo play. The solo save lives in browser storage. Keep one solo tab open at a time.

For shared play, run `node server.js` from this folder with Node 22+ and open http://127.0.0.1:8787/?shared in two independently opened tabs. Avoid duplicating a tab because that copies its session key. No packages or build needed. Run `node test.js` for engine checks.

Move east from camp, punch twice, loot and equip. Each click queues the next five-second turn, replacing the previous choice. Faster characters repeat the attack on the chosen target if mana allows. Use Run to retreat. Reach C3, E5 or G7 and clear the tile to extract. Camp storage is also available at A5.

The local server uses memory only. Restarting clears all shared characters, world and vaults. Players remain in the world when tabs close. Loopback only, no production authentication or abuse controls. Do not expose the development server to the internet. Static hosting serves solo mode only. Art is drawn procedurally. NPC services, status effects and loadout-based matchmaking are future work.
