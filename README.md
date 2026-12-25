# maisword

![maisword](art/maisword-logo.png)

[Visual style guide](STYLEGUIDE.md) · [Illustrated sheet](art/maisword-style-guide.png) · [Master design](DESIGN.md)

[Play Greenreach](https://maisword.aaronchencopy2.workers.dev/) · [Sprite sheets and assets](assets/README.md) · [Project TODOs](todos/README.md)

Continue with Google or generate a temporary guest. Choose an available username. Logging out leaves a vulnerable, inactive character on the tile for up to five minutes before death. Guests can claim their progress with Google before leaving. Guest accounts expire after three minutes offline.

Hold a direction key or adjacent tile for 400 ms to walk continuously. Tap the same direction again to cancel a single queued step or stop continuous walking. Cyan marks the next step. Choose one ground item each turn outside battle. Prep has square slots for gear, bag and vault. In the field, press B for gear and bag.

## Deployment

Cloudflare builds main using npx wrangler deploy. The Worker saves characters in Durable Object storage by default. To enable PostgreSQL sync, set a production SAVE_TOKEN secret matching the private credential in Supabase. See ARCHITECTURE.md. Run node test.js, node online.test.mjs and node inventory.test.cjs before deploying. Never upload secrets to Git.

## Play and test

Run `node test.js` and `node online.test.mjs` for engine and multiplayer checks. Use the deployed site for authenticated play.

Look for a monster on the map. Step onto its tile to fight, then loot and equip. Larger packs display a count. Monsters never spawn under players. The world starts with up to 12 packs, then rolls a 35% chance every 30 seconds for one additional pack. Packs stay at least four tiles apart and expire after 25 minutes without combat. See [monster generation](DESIGN.md#monster-generation-and-encounters).

 Travel every five seconds using arrows, WASD or adjacent tiles. M toggles the 25×25 atlas. Invite up to three nearby rangers. The leader moves the party. Combat rounds resolve as soon as all eligible players choose actions or after ten seconds, whichever comes first. Mobs are automatically ready. Greenreach has a fixed layout, with one locked fight per tile and spectators free to watch or leave. Higher Dexterity acts first. Everyone gets one move. Parry blocks the first attack for free and stuns the attacker for one move. Miss and you lose your current mana and skip your next move. Run risks 10 mana and your move. The button shows your chance against the fastest enemy. Reach a gold gate and clear the tile to extract. E13 is a normal Foxglove Woods tile. New spawns receive PvP Safe. The tag ends immediately on entering Tier II or higher, or on a valid Fight attempt against an untagged player. Returning to green terrain or reconnecting never restores it. Only a new spawn after death or extraction restores protection. Untagged players can fight anywhere. Never pull protected party members into PvP. Monsters ignore the tag.

The legacy local polling server does not support the current online-only sign-in flow.
