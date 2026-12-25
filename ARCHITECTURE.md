# MaikaSword architecture

Cloudflare serves dist/ unchanged for solo play. The JavaScript Canvas client connects to /world by WebSocket for online play. The first frame carries a Supabase access token. worker.ts verifies it against Auth, binds a single active socket per user and enforces expiry. The publishable key is public. Keep SAVE_TOKEN in encrypted production Worker secrets only.

Greenreach is a single SQLite-backed Durable Object, limited to 48 sockets including pending connections. room.mjs shares dist/game.js with solo mode. The server queues one intent per ranger for the current five-second turn. A departing ranger resolves one final turn. Reconnecting before resolution retains the seat. Camp storage and equipment changes are immediate. Snapshots mask other inventories and loot contents.

The world and outstanding saves commit together to Durable Object storage. A retry queue projects the latest character state into Supabase. PostgreSQL rejects older revisions, and updates character, vault and progression in one transaction. Pending saves take precedence on reconnect. Keep one world until ownership transfers between worlds are implemented. Do not independently edit player balances or reset the Durable Object while writes are pending.

The existing MaikaSword Supabase project has the signup trigger and maika_sync migration applied. The SQL is saved in private dashboard snippets. The function checks a private game credential, separate from any Supabase admin key. New users receive a character, an empty vault and progression. Player sessions have owner-only read access. To rotate the credential, pause joins, update maika_private.credential and the production secret, then verify pending saves drain.

The Node server is a loopback-only polling harness. It has no production identity checks. Test with node test.js and node online.test.mjs. Verify real email confirmation, two independent accounts, reconnection and vault persistence on production before expanding access. Capacity under sustained load remains unmeasured.
