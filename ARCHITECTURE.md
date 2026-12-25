# MaikaSword technical plan

## Running today

The [private preview](https://maikasword-meadow.leisurelyorbit17.chatgpt.site) serves static files through Cloudflare. JavaScript runs the game and saves the solo world to localStorage on that browser origin. A local file save does not transfer automatically. GitHub stores the source. The hosted preview has a separate deployment process.

| Path | Responsibility |
| --- | --- |
| dist/index.html | Page structure and styling |
| dist/map.js | Canvas terrain, sprites and grid |
| dist/ui.js | Input, action queue, solo saves and shared polling |
| dist/game.js | World, stats, tick resolution, drops and extraction |
| server.js | Loopback Node server with in-memory sessions and HTTP polling |
| test.js | Engine regression checks |

For a solo release, test the source, publish only the contents of `dist/` as static assets and verify the deployed page. Keep hosting credentials and personal project configuration outside GitHub. The local server is for development. It has no durable storage or production identity checks.

## Future multiplayer option (deferred)

Start with one small shared world. Keep the existing browser client and move authority to a TypeScript Cloudflare Worker with a Durable Object per world. Use WebSockets for actions and updates, and SQLite-backed storage for world state and vaults. The solo frontend can remain on Vercel independently of the future multiplayer backend.

1. Authenticate players and bind each connection to one character. Send only visible world state and the owner's private inventory.
2. Schedule five-second global turns while active. Queue actions by player and turn ID. Resolve each turn once and send a snapshot after reconnects.
3. Persist turn results, deaths, loot transfers and extraction atomically. Track expiration by timestamp so inactive worlds can sleep.
4. Verify two browsers see the same fight. Race two looters for one drop, reconnect during extraction and restart the world to check vault contents.
5. Measure tick latency, connection count, storage writes and cost on crowded tiles before opening access. The design aims for uncapped encounters, but server capacity has yet to be measured.
