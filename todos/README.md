# maisword backlog

[Play](https://maisword.aaronchencopy2.workers.dev/) · [Design](../DESIGN.md) · [Assets](../assets/README.md) · [Style guide](../STYLEGUIDE.md)

Work down the sections in order. Check a task only when its stated outcome is verified. Balance experiments are proposals.

## Implemented · 26 milestones

Checked items describe what is in the repository. The release checks below track live verification separately.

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

## 1 · Verify the latest release

- [ ] Open the live lobby in a fresh session and confirm one logo, Google and guest entry, with no solo or password option.
- [ ] Check the Google callback returns to the maisword address on desktop and mobile.
- [ ] Create a guest, roll a new name and enter the world with the selected name.
- [ ] Submit the same name from two sessions with different capitalization. Only one reservation should succeed.
- [ ] Verify names at 3 and 16 characters, invalid symbols and the leading-letter rule.
- [ ] Claim a guest through Google and compare username, position, HP, equipment, bag and vault before and after.
- [ ] Cancel a Google claim and confirm the guest can resume.
- [ ] Try a claim with an existing Google character. Preserve both saves.
- [ ] Verify a Google player never sees the guest claim button.
- [ ] Disconnect a guest for 179 seconds, reconnect and confirm the same character returns.
- [ ] Leave a guest offline beyond three minutes and verify removal of identity, save, name and session.
- [ ] Confirm closing one of two connections does not expire a still-connected guest.
- [ ] Compare the online counter with unique connected players during login, reconnect, logout and expiry.
- [ ] Confirm a failed count request displays unavailable status instead of a false zero.

## 2 · Account reliability

- [ ] Handle abandoned guests who never reach the first game connection.
- [ ] Test a disconnect while the username picker is open.
- [ ] Make Google claims recoverable if a connection drops between name transfer and character save.
- [ ] Test cleanup after a Worker restart and a temporary database outage.
- [ ] Retire unused password login endpoints after checking migration needs for existing accounts.
- [ ] Verify the production save backend and document the recovery procedure without storing credentials.
- [ ] Configure Cloudflare MCP for deployment checks without desktop control.

## 3 · World and navigation

- [ ] Test all four corners of the 25 × 25 world. Keep the player centered and reject out-of-bounds movement.
- [ ] Check click targets inside wide and tall canvases, including the margins around the map.
- [ ] Check Map, M and Escape preserve the queued move and camera position.
- [ ] Verify all seven gates on the atlas match their extraction tiles.
- [ ] Add readable coordinate markers and a legend for players, enemies, loot and gates.
- [ ] Make the current camp or gate recognizable beneath a standing player.
- [ ] Test keyboard, touch and fullscreen navigation at 320 px width and in landscape.
- [ ] Verify movement stays on five-second turns while unrelated battles run.

## 4 · Combat and parties

- [ ] Run a live four-on-four fight with a ninth player watching.
- [ ] Test simultaneous fight requests and confirm one encounter owns the tile.
- [ ] Confirm Fight cancels a queued retreat, extraction or movement before initiative resolves.
- [ ] Verify spectators can leave but cannot attack, loot, recruit or replace a fighter.
- [ ] Test four players against four mobs and confirm each target matches its battlefield sprite.
- [ ] Verify each combatant receives a full ten-second decision window, including after reconnect.
- [ ] Test a leader disconnect, defeat and voluntary departure. Show the successor to everyone.
- [ ] Check party retreat moves every survivor and charges the correct mana.
- [ ] Test party extraction when one member has a full vault. Avoid partial deposits.
- [ ] Show the invite sender, acceptance, rejection and expiration to both sides.
- [ ] Distinguish queued actions from resolved damage and explain unavailable skills.
- [ ] Test Parry against multiple attackers and verify exactly one skipped action.
- [ ] Verify Run uses the fastest living enemy and stays between 10% and 90%.
- [ ] Keep a selected target readable when names are long or multiple enemies share a sprite.

## 5 · Art, equipment and accessibility

- [ ] Draw separate front, rear and side views for the default character.
- [ ] Add idle, walk, attack, parry, hurt and defeat frames with a consistent foot pivot.
- [ ] Draw independent helmet, chest, pants, glove and boot layers.
- [ ] Align weapon and shield anchors in every facing.
- [ ] Show equipped armor on teammates and opponents without revealing private inventory.
- [ ] Check mixed sets, removal, death and reconnect against the default appearance.
- [ ] Give the Wolf, Wraith and Ogre distinct silhouettes at map scale.
- [ ] Keep the gold dizzy spiral above helmets and add it beside the stun label.
- [ ] Verify focus rings, contrast, reduced motion and status meaning without color.
- [ ] Add an automated check that regenerated sheets match the committed exports.

## 6 · Dungeons and progression

- [ ] Place optional dungeon entrances at several danger depths.
- [ ] Offer Enter dungeon and keep traveling as separate choices.
- [ ] Implement left and right travel only, returning through the original entrance.
- [ ] Carry party membership and the encounter lock through dungeon transitions.
- [ ] Scale enemies and rewards by distance from the world center.
- [ ] Build a boss room with a visible reward and a contested return route.
- [ ] Test death, dropped equipment, disconnect and reconnect inside a dungeon.
- [ ] Verify ordinary loot and bodies expire after five minutes.
- [ ] Test bag capacity, five accessory slots and vault capacity under repeated looting.

## 7 · Design proposals to playtest

- [ ] Compare direct camp deposits with gate-only extraction before changing the economy.
- [ ] Prototype the Wizard’s visited-waypoint teleport and interruption rules.
- [ ] Test the Hunter’s delayed sector hint without exposing a live player location.
- [ ] Prototype Oracle sightings with a clear expiration time.
- [ ] Compare Blacksmith reroll costs against the value of spare gear.
- [ ] Test the Gambler’s accessory exchange with an explicit confirmation.
- [ ] Evaluate Poison, Slow and Barrier separately before combining them in combat.

## 8 · Release checks

- [ ] Replace the outdated local polling demo with a documented multiplayer development setup.
- [ ] Exercise a 48-player world and measure snapshot size, turn delays and reconnect time.
- [ ] Verify a full world rejects new connections without losing saves.
- [ ] Add browser checks for lobby entry, party creation, combat and extraction.
- [ ] Record the deployed commit and rollback target for each release.
