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

Defer status effects such as stun and poison. Tie resolution, escape odds and minimum damage are playtest decisions.

## Gear and storage

- Armor slots cover helmet, chest, pants, gloves and boots.
- Five flexible accessory slots drive randomized combinations.
- Carry 20 items in addition to equipped gear. No backpack.
- The vault starts at 100 items.
- Death resets the character. The body remains lootable for five minutes, then disappears with all unclaimed loot.

## World

Move between adjacent tiles every few seconds. Danger increases toward the center. The outer boundary may be square or circular. Planned NPC services include teleportation and player tracking.

Monsters spawn randomly on tiles and persist on the server between encounters. They stay on their home tile and despawn after 25 minutes without interaction. Enforce mob caps. Exact limits are open.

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
