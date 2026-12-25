# maisword · Master design

A live browser RPG on a large pixel-art grid. Start fresh after death, find a weapon and combine five unpredictable accessories into a powerful build. No fixed classes or levels. PvE should be fun even when no other players are nearby.

## Starting character

| Stat | Default | Rule |
|---|---:|---|
| Power | 5 | Base physical and magic damage is 5. |
| HP | 50 | Starting health. |
| Dexterity | 5 | Higher Dexterity acts first. One move per turn. |
| Armor | 1 | Subtract directly from incoming damage. A 5-point hit deals 4. |
| Mana | 20 | Mana capacity. Restore 10% of capacity each turn, initially 2 mana. |

All characters use mana. Everyone starts with **Punch** (2 mana), **Run** (10 mana) and **Parry** (all current mana at risk). Weapons add abilities.

## Combat

The server resolves actions on ticks. Sharing a PvP-enabled tile does not automatically start a fight. Either player can choose **Fight** and target the other without waiting for consent. If both choose Fight, start one encounter.

Resolve Fight before Dexterity ordering. It cancels all queued actions for the two players, including movement, dungeon entry or exit, and extraction. Both players then select combat actions and targets. Normal Dexterity and escape rules apply once combat begins. Protected tiles remain safe.

### Parties and encounters

Invite nearby players on the same tile. A party has up to four players and travels as a unit. Its leader queues movement, starts PvP, attempts retreat and extracts the group. Each player chooses their own action and hostile target. When the leader falls or leaves, leadership passes to the next surviving member.

Only one fight can occupy a tile. Lock both sides when it starts, with up to four players per side or up to four mobs against a party. Later arrivals can watch or leave. They cannot attack, loot, join either side or change the roster during combat. The lock ends on defeat, successful escape or loss of an entire side.

Travel resolves every five seconds. Combat replaces the map with a side-on battlefield and has a ten-second maximum per round. Resolve immediately when every living player able to act on both sides has selected a move. Wait counts as a choice. Mobs automatically choose attacks, stunned actors skip their move and neither spectators nor offline players count toward readiness. Each new round gets a fresh ten seconds. At timeout, resolve submitted actions with the usual Dexterity order. Early resolution never advances movement or another fight. Independent fights and world movement continue concurrently. Exploration uses a centered 9×9 camera. Map or M shows the fixed 25×25 terrain, extraction gates and the viewer’s position. Never show other players, monster packs, loot or fights on the atlas.

The field view contains exactly 9 × 9 cells centered on the ranger. Pad off-world cells with ocean. Use remaining space for interface panels. The server limits live snapshots to at most four tiles from the viewer on each axis, including diagonals.

Each actor gets at most one move per applicable turn. Higher Dexterity resolves first for attacks, skills and movement. At 20 vs 5 Dexterity, the faster player can escape before a slower attack, but cannot act twice. No turn score or extra attacks. Monsters currently have 5 Dexterity. Players win ties against monsters. Player ties follow join order.

### Logout and idle death

When the last connection closes, clear the player’s queued action and leave their character on that tile for five minutes. Detach them from party travel. They remain targetable in combat and take no actions. They do not delay ready players. Reconnecting before death restores control and cancels the countdown. Repeated disconnect notifications do not extend the deadline.

If still offline after five minutes, the character dies on that tile. Drop carried items and equipped gear exactly once. Preserve the vault for a registered account. A temporary guest account still expires after three minutes offline. Its remaining idle character cannot be reclaimed and follows the same death timer.

### Run

Run costs 10 mana and the current move on either outcome. Success retreats to the previous tile. Failure leaves you exposed on the same tile. You can act again next turn. Normal end-of-turn mana recovery still applies.

| Relative Dexterity | Escape chance |
| --- | ---: |
| Enemy has at least 1.5× your Dex | 10% |
| Enemy has 1.25× your Dex | 30% |
| Equal | 50% |
| You have 2× enemy Dex | 70% |
| You have at least 3× enemy Dex | 90% |

Scale linearly on each side of equality. For each 0.1× advantage over the slower actor, subtract 8 percentage points if the enemy is faster or add 2 if the runner is faster. Clamp to 10–90%.

For group playtests, use the fastest living hostile in the encounter, regardless of selected target. Ordinary movement cannot bypass combat. The button rounds current odds for display. Resolve using exact odds when the runner acts. If all threats have left, spend no mana and allow normal movement next turn.

### Parry and Stun

Parry is a defensive reaction. It uses the whole move and arms at turn start so it can catch a faster opponent. The prototype requires positive mana and an enemy on the same tile.

- **Success** — The first valid incoming attack is canceled before damage, healing or mana costs. Parry costs zero. The attacker gains **Stun** and skips their next move. Other attackers can still hit.
- **Miss** — If nobody attacks, drain the defender's current mana and apply **Stun** to the defender. Maximum mana stays unchanged. Waiting, running and attacks without enough mana do not trigger a block.
- **Stun** — A non-stacking status effect on players and monsters. Skip exactly one subsequent action opportunity, including Run or Parry. Clear the effect automatically. Show it on the affected character and in combat feedback.
- **Mana** — Survivors regenerate 10% of maximum mana once at turn end, including stunned turns. At 7/20 mana, a successful Parry ends at 9 and a miss ends at 2.

Playtest assumptions include self-stun on a miss, canceling the incoming hit in addition to stunning the next move, and blocking only the first attacker. No Dexterity bonuses apply.

## Gear and storage

Start with the unarmored [default skin](STYLEGUIDE.md#player-and-equipment). Each equipped armor piece visibly changes the corresponding body region for all players. Unequipping restores that region independently.

- Armor slots cover helmet, chest, pants, gloves and boots.
- Five flexible accessory slots drive randomized combinations.
- Carry 20 items in addition to equipped gear. No backpack.
- The vault starts at 100 items.
- Death resets the character. The body remains lootable for five minutes, then disappears with all unclaimed loot.

## World

Move between adjacent tiles every five seconds. Danger increases toward the center. Foxglove Woods extends to the map edges. Mobs can spawn throughout the Woods. Planned NPC services include teleportation and player tracking.

### Monster generation and encounters

Greenreach has a fixed 25 × 25 layout. The 9 × 9 camera moves with the player. Terrain, tier boundaries, rivers, bridges and gates stay in place. Randomize monster placement and pack size only.

The server places up to 12 packs when it first populates the world. Every 30 seconds of active play it rolls once for a 35% chance to place one more pack. Pick uniformly from eligible tiles. Skip the attempt if no tile qualifies. Never replay missed rolls in a burst after downtime.

- Each pack occupies a single home tile. Keep at least four tiles between pack locations, counting diagonal steps. Exclude the entire 7 × 7 square centered on each existing pack.
- Exclude safe zones, extraction gates, players, active encounters, loose loot and tiles still on the one-minute kill cooldown.
- Tier I spawns one slime. Tiers II, III and IV spawn one to two wolves, one to three wraiths or one to four ogres respectively. Limit the world to 48 individual monsters. The map shows counts for groups.
- Entering a tile with an existing pack starts a fight for the moving party if the tile is unlocked. Combat rounds last at most ten seconds. Waiting, joining, reconnecting, spectating and spawning monsters cannot start a fight. Another player must explicitly choose Fight for PvP.
- Remove packs after 25 minutes without combat. Active battles refresh the timer. Standing nearby or watching does not. Check expiry before movement and on world wake-up.

The engine settings live in `wildlife` in [dist/game.js](dist/game.js).

### Dungeons

Place dungeon entrances across the world. On an entrance tile, players can choose **Enter dungeon** or continue across the overworld.

Each dungeon is a single horizontal route. Enter at the left end, move right to advance and left to retreat. The entrance doubles as the only exit. Anyone bringing loot back out must retrace the same narrow passage, creating a choke point where players can intercept one another on PvP-enabled tiles.

Most dungeons end with a boss guarding a large loot reward. Scale dungeon difficulty by the entrance’s distance from the world center. The closer the entrance is to the center, the tougher the dungeon.

## NPC services

Teleportation and player tracking are planned. The following services, costs and limits are playtest proposals. None are live yet.

Visit the NPC on their tile outside combat. Show the cost and outcome before confirmation. A service uses the turn. The server checks eligibility again at resolution and charges only on success. Taking damage interrupts the request.

| NPC | Service | Proposed tradeoff |
| --- | --- | --- |
| Wizard | Travel to a waypoint visited this run. | Spend 10 mana. Channel for two global turns. Block occupied hostile destinations and extraction gates. Carry all gear and effects through the jump. |
| Hunter | Follow a recent opponent's trail. | Spend 5 mana for one approximate sighting. See tracking rules below. |
| Oracle | Reveal a nearby boss or rare event for six turns. | Spend 4 mana. Show the region and event type, keeping player locations hidden. |
| Blacksmith | Reroll one modifier on unequipped gear. | Consume a spare item of the same slot type. Preserve the item's unique ability. Preview possible rolls first. |
| Gambler | Exchange a carried accessory for a random accessory. | Surrender the original. Show the reward pool and odds before confirming. |

### Tracking mechanics

1. Choose an opponent encountered in a PvP tile within the last 12 global turns. The Hunter offers no global player directory.
2. On success, mark the fixed 3×3 map sector that held the target at the end of the previous turn. Show the sighting's age. The marker stays stationary and fades after three turns. Send only the sector to the tracker.
3. Warn the target immediately. They can change direction, use a waypoint or enter safety. Allow one successful search per hunter every six turns and one sighting per target every six turns across all hunters.
4. Reject searches if the target was protected at the sighting or is currently protected, dead, offline or extracted. Return the same “Trail lost” result without charging mana. Clear markers on death, extraction or entry into safety. A new run starts with no old trails.

## Status effects

Stun is implemented above. The following additional effects are future proposals for players and monsters.

| Effect | Proposed behavior | Reapplication and counterplay |
| --- | --- | --- |
| Poison | Lose 2 HP through armor at the end of each of the next three global turns. Can kill. | Refresh duration without stacking damage. An antidote consumes one action and clears poison before the damage tick. |
| Slow | Reduce Dexterity by 25% for the next two turns. Recalculate initiative at turn start. | Refresh duration only. |
| Barrier | Absorb up to 8 damage after armor for two turns. Poison bypasses the barrier. | Keep the larger remaining shield and refresh duration. |

Resolve actions in initiative order, then ongoing damage, deaths and finally the single mana refill for survivors. A poison applied on turn 4 deals damage on turns 5, 6 and 7. Refreshing poison never skips a tick already due.

Display an icon, remaining turns and stack or shield value beside each affected character. Explain skipped actions and damage in the combat log. Moving or escaping retains effects. Death and successful extraction clear them.

## Tileset polish (planned)

Give Greenreach more varied terrain and smoother transitions between grass, paths and shoreline. Preserve the fixed map, tile boundaries and movement rules. Check that players, mobs, loot and gates stand out across the full 9 × 9 view. Follow the [tileset art direction](STYLEGUIDE.md#tileset-polish).

## Art reference

Follow the [visual style guide](STYLEGUIDE.md). Stun uses a golden dizzy spiral above the affected player or monster.

Private reference **image.webp** (554 × 554, river and cottage, visible signature GHAMMUTZ). Use it to guide original artwork.

- Bright overhead fantasy countryside with visible building fronts. Warm orange roofs and earth paths stand out against yellow-green grass and cool forest shadows.
- Shape tree crowns with clusters of leaves in distinct bands of light and shade. Keep grass quieter around characters.
- Use cyan rivers with pale ripples, irregular rocky banks and small crossings. Scatter flowers, mushrooms and other details in groups.
- For the first art test, build a meadow tile set with a cottage, river bend and stone bridge. Check player and monster readability at gameplay zoom.

## Proposals for playtesting

- Try five-second ticks, main-hand and off-hand slots, two-handed weapons and stacking duplicate accessories.
- Test extraction through public portals that take three interruptible ticks. Keep extracted gear at full power. Try gear-based spawn regions and protected outskirts to prevent veteran spawn camping. Consider bounties for hunting weaker players.
- Test common through mythic rarities. Item destruction on death and durability remain undecided.
- Prototype reusable 32×32 terrain and character sprites, 64×64 bosses and 24×24 icons. Generate art drafts during development, clean up the pixels and palette by hand, then assemble the world procedurally.
- The online stack and its validation plan live in [ARCHITECTURE.md](ARCHITECTURE.md).

## Prototype scope

Start on E13. Clear enemies, equip drops and reach a gold gate to bank loot. Re-enter with vault gear. The 9×9 camera follows players across the 25×25 world. Five-second movement turns, one-step movement, attacker ties by join order, an instant gate on a cleared tile and a damage floor of one are temporary tuning choices. Prep shows gear, bag and vault together. In the field, show only gear and bag. Drag or select an item and choose a compatible square to move or swap it.

The earlier private preview may lag behind GitHub. The current build uses two hand slots, five armor slots and five stackable accessory slots. Players choose one command per tick. Dexterity affects order only. Movement, looting and waiting currently cost no mana. Ordinary drops expire after five minutes. Monster packs follow the generation and encounter rules above.

Prepare equipment before deploying. During a run, use extraction gates to bank loot.

 The Node server supports a shared world over HTTP polling for local tests. The deployed Worker uses authenticated WebSockets for shared play. See README.md for setup and limitations.

## Travel controls, inventory and ground loot

- Tap an adjacent tile or direction key once to move one tile. Hold a direction key or adjacent tile for 400 ms to walk one tile per travel turn. A bright cyan frame marks the next step. Retap the same direction to cancel either a single pending step or continuous walking. Clear the matching move on the server. The world timer shows one large pixel-art frame per second from 5 to 1. Changing direction replaces the route. Stop at the coast, combat, stun, disconnect or loss of party leadership.
- Place each dropped item in its own ground slot with no gameplay limit per tile. Select one item as the turn’s action. Higher Dexterity wins a contested item, with join order breaking ties. A losing player gets no substitute item. A full bag leaves the item on the ground. Preserve the five-minute expiry.
- Lock all ground loot for everyone on a tile during any battle, including spectators and later arrivals. Check the lock when queuing and resolving a pickup. Unlock only when combat ends.
- E13 is a normal Foxglove Woods tile. New spawns receive PvP Safe. The tag ends immediately on entering Tier II or higher, or on a valid Fight attempt against an untagged player. Returning to green terrain or reconnecting never restores it. Only a new spawn after death or extraction restores protection. Untagged players can fight anywhere. Never pull protected party members into PvP. Monsters ignore the tag.
- Show Power, Dexterity and Mana on separate rows with pixel icons. Gear and bag use square slots. Show vault slots only in prep. Omit field guide and field notes.

## Death screen

Replace all play controls on death with the location, opponent or offline cause, and a private list of dropped items. Keep the summary through reconnects even if someone loots the body. Banked items stay safe. Start a new run returns the player to prep with fresh spawn protection. Never respawn automatically.

## Monster actions

Each monster spends one action per eligible round. Two consecutive Parries by the same player prompt the pack to prepare. Stunned monsters skip their action and prepare on their next available turn. A charged monster guards instead of stacking buffs. This memory ends with the encounter.

| Monster | Attack | Self-buff | Defense |
| --- | --- | --- | --- |
| Slime | Splatter | Bubble Up | Gel Shield |
| Wolf | Bite | Howl | Sidestep |
| Wraith | Soul Touch | Gather Gloom | Phase |
| Ogre | Club Smash | Enrage | Brace |

A buff adds half the base attack, rounded up, to the next attack attempt. Guard halves the next incoming hit, rounding damage up. Normally monsters guard on action 3 and every fourth action thereafter when uncharged and unguarded, and prepare every fifth action if uncharged. Show each monster’s last move and active bonuses in the target list.

## Inactive PvP fights

End a player fight after three consecutive combat rounds with no action queued by either side. Any participant’s action, including a deliberate Wait, resets the count. Spectators and world travel ticks do not count. Leave everyone on the tile, unlock movement and loot, and keep offline death timers running. Monster fights continue normally.
