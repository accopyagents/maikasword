# MaikaSword · Master design

A live browser RPG on a large pixel-art grid. Start fresh after death, find a weapon and combine five unpredictable accessories into a powerful build. No fixed classes or levels. PvE should be fun even when no other players are nearby.

## Starting character

| Stat | Default | Rule |
|---|---:|---|
| Power | 5 | Base physical and magic damage is 5. |
| HP | 50 | Starting health. |
| Dexterity | 5 | Higher Dexterity acts first and gets proportionally more actions. |
| Armor | 1 | Subtract directly from incoming damage. A 5-point hit deals 4. |
| Wisdom | 20 | Mana capacity. Restore 10% of capacity each turn, initially 2 mana. |

Everyone spends mana on every move, including warriors. Everyone starts with **Punch** (2 mana) and **Run** (10 mana). Weapons add abilities.

## Combat

The server resolves actions on ticks. Players sharing a PvP tile enter combat and select an action and target. More players can join and choose targets freely. No intended player cap per tile. Escaping takes an action.

At 20 Dexterity, a character gets four actions for every one at 5 Dexterity. Higher Dexterity also wins initiative. Keep the rate linear for intermediate values.

Mana restores once per global turn, regardless of action count. At 20 Wisdom, four punches cost 8 mana and restore only 2 at turn end.

Stun and poison are planned for a later combat pass. Tie resolution, escape odds and minimum damage are playtest decisions.

## Gear and storage

- Armor slots cover helmet, chest, pants, gloves and boots.
- Five flexible accessory slots drive randomized combinations.
- Carry 20 items in addition to equipped gear. No backpack.
- The vault starts at 100 items.
- Death resets the character. The body remains lootable for five minutes, then disappears with all unclaimed loot.

## World

Move between adjacent tiles every few seconds. Danger increases toward the center. The outer boundary may be square or circular. Planned NPC services include teleportation and player tracking.

Monsters spawn randomly on tiles and persist on the server between encounters. They stay on their home tile and despawn after 25 minutes without interaction. Enforce mob caps. Exact limits are open.

## NPC services

Teleportation and player tracking are planned. The following services, costs and limits are playtest proposals. None are live yet.

Visit the NPC on their tile outside combat. Show the cost and outcome before confirmation. A service uses the turn. The server checks eligibility again at resolution and charges only on success. Taking damage interrupts the request.

| NPC | Service | Proposed tradeoff |
| --- | --- | --- |
| Wizard | Travel to a waypoint visited this run. | Spend 10 mana. Channel for two global turns. Block occupied hostile destinations, camp and extraction gates. Carry all gear and effects through the jump. |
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

Stun and poison are the first planned effects. The rules below are proposals for later playtesting. Apply them to players and monsters.

| Effect | Proposed behavior | Reapplication and counterplay |
| --- | --- | --- |
| Stun | Cancel the next action within two global turns, including Run. A canceled action costs no mana. | Cannot stack. After cancellation, resist new stuns through the end of the following turn. |
| Poison | Lose 2 HP through armor at the end of each of the next three global turns. Can kill. | Refresh duration without stacking damage. An antidote consumes one action and clears poison before the damage tick. |
| Slow | Reduce Dexterity by 25% for the next two turns. Recalculate initiative and action credit at turn start. | Refresh duration only. Preserve fractional action credit. |
| Barrier | Absorb up to 8 damage after armor for two turns. Poison bypasses the barrier. | Keep the larger remaining shield and refresh duration. |

Resolve actions in initiative order, then ongoing damage, deaths and finally the single mana refill for survivors. A poison applied on turn 4 deals damage on turns 5, 6 and 7. Refreshing poison never skips a tick already due. At 20 Dexterity, a stunned player with four punches queued loses one punch, spends 6 mana on the other three and regenerates 2 at 20 Wisdom.

Display an icon, remaining turns and stack or shield value beside each affected character. Explain skipped actions and damage in the combat log. Moving or escaping retains effects. Death and successful extraction clear them.

## Art reference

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
- The proposed online stack and its validation plan live in [ARCHITECTURE.md](ARCHITECTURE.md).

## Prototype scope

Start at the west edge. Clear enemies, equip drops and reach a gold gate to bank loot. Re-enter with vault gear. The 9×9 test map compresses the journey to the center. Five-second turns, one-step movement, automatic repeat attacks within a turn, guaranteed escape if still alive, attacker ties by join order, an instant gate on a cleared tile and a damage floor of one are temporary tuning choices. The outer ring is safe from PvP.

The private Cloudflare preview runs solo in the browser. The current build uses two hand slots, five armor slots and five stackable accessory slots. Players choose one command per tick. Only attacks repeat with Dexterity. Movement, looting and waiting currently cost no mana. Ordinary drops expire after five minutes. Occupied inner tiles can spawn up to three monsters depending on depth, with a world cap of 48. Occupancy currently refreshes the inactivity timer.

Camp allows direct deposits, so extraction is optional in the prototype. Playtest whether to restrict deposits to gates before introducing a persistent economy.

 The Node server supports a shared world over HTTP polling for local tests. Neither mode is a production service. See README.md for setup and limitations.
