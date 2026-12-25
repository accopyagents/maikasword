# maisword backlog

[Play](https://maisword.aaronchencopy2.workers.dev/) · [Design](../DESIGN.md) · [Assets](../assets/README.md) · [Style guide](../STYLEGUIDE.md)

## Open tasks

- [ ] **Top priority — Polish the tilesets.** Add terrain variants, blend path edges and refine shorelines. Check readability in the 9 × 9 view. See [tileset art direction](../STYLEGUIDE.md#tileset-polish).

## Implemented · 26 milestones

Checked items describe what is in the repository.

### Accounts and deployment

- [x] Rename the Worker and game to maisword and update the public play link.
- [x] Connect GitHub main to Cloudflare builds and run both game test suites before deployment.
- [x] Serve the shared world through authenticated WebSockets with Durable Object storage.
- [x] Integrate Supabase authentication and add a character sync path.
- [x] Limit the lobby to Continue with Google and Generate guest account.
- [x] Add username generation, manual selection and case-insensitive uniqueness.
- [x] Add a three-minute offline grace period for guests and a Google claim flow.
- [x] Show a live count of unique connected players with a green indicator.

### Exploration and interface

- [x] Add a fullscreen control and responsive layout with stats, actions and field notes.
- [x] Expand Greenreach to 25 × 25 while keeping the original tile IDs.
- [x] Center the 9 × 9 camera on the player and toggle the atlas with Map or M.
- [x] Support adjacent tile clicks, WASD and arrow keys on five-second movement turns.
- [x] Add safe tiles, depth-based encounters, camp storage and seven extraction gates.

### Parties and combat

- [x] Invite, accept, decline and leave parties of up to four players.
- [x] Give the leader control of party movement, retreat and extraction.
- [x] Replace the map with a left-to-right battle screen during combat.
- [x] Resolve fights on ten-second turns while other players continue traveling.
- [x] Lock one encounter per tile with up to four players per side or four mobs.
- [x] Let spectators watch or leave and reject interference with an active encounter.
- [x] Resolve one action per actor in Dexterity order, including Punch and Slash.
- [x] Implement Parry, one-action Stun, mana regeneration and capped Run odds.

### Loot and art

- [x] Add a 20-item bag, 12 equipment slots and a 100-item starting vault.
- [x] Drop carried gear on death, preserve the vault and expire bodies after five minutes.
- [x] Publish the approved sword logo, illustrated style sheet and art direction.
- [x] Draw the default character, equipment variants, monsters and dizzy spiral.
- [x] Export reusable SVG sprite sheets, scenery, lettering and the pixel Google icon.
