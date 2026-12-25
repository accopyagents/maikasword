# MaikaSword master instructions

Read [DESIGN.md](DESIGN.md) before changing gameplay and [ARCHITECTURE.md](ARCHITECTURE.md) before changing networking or deployment. Follow the owner's latest decisions and update the relevant document when a rule changes. Keep proposals separate from implemented features.

## Current handoff

Keep the online-only client and Worker in sync. Read README.md and run both test suites before release. The owner prefers short updates. The original art reference is private and described in DESIGN.md.

## Core game rules

- Tap an adjacent tile or direction key once to move one tile. Hold a direction key or adjacent tile for 400 ms to walk one tile per travel turn. A bright cyan frame marks the next step. Retap the same direction to cancel either a single pending step or continuous walking. Clear the matching move on the server. The world timer shows one large pixel-art frame per second from 5 to 1. Changing direction replaces the route. Stop at the coast, combat, stun, disconnect or loss of party leadership.
- Place each dropped item in its own ground slot with no gameplay limit per tile. Select one item as the turn’s action. Higher Dexterity wins a contested item, with join order breaking ties. A losing player gets no substitute item. A full bag leaves the item on the ground. Preserve the five-minute expiry.
- Lock all ground loot for everyone on a tile during any battle, including spectators and later arrivals. Check the lock when queuing and resolving a pickup. Unlock only when combat ends.
- E13 is a normal Foxglove Woods tile. New spawns receive PvP Safe. The tag ends immediately on entering Tier II or higher, or on a valid Fight attempt against an untagged player. Returning to green terrain or reconnecting never restores it. Only a new spawn after death or extraction restores protection. Untagged players can fight anywhere. Never pull protected party members into PvP. Monsters ignore the tag.
- Show Power, Dexterity and Mana on separate rows with pixel icons. Gear and bag use square slots. Show vault slots only in prep. Omit field guide and field notes.

- Send live tiles, players, loot and encounters only within four tiles on each axis. Keep the entire 9 × 9 square visible, padding beyond the coastline with ocean. Use remaining space for UI. The atlas shows fixed geography and the viewer’s position only.

- Keep Greenreach fixed at 25 × 25 with a centered 9 × 9 camera. Randomize monster packs only, never the geography. Follow [monster generation](DESIGN.md#monster-generation-and-encounters) for spacing, caps and expiry. Start PvE only on movement into an unlocked tile with an existing pack.
- Travel advances every five seconds. Each battle has its own ten-second maximum per round. Resolve immediately once every eligible player on both sides chooses an action. Wait counts. Mobs act automatically. Spectators, stunned players and offline characters never hold up the round. Preserve initiative and leave other fights and world movement untouched.
- On the last disconnect, cancel queued actions immediately. Keep the character stationary, vulnerable and unable to act. Detach them from party travel. Reconnecting alive before expiry restores control. Repeated disconnects never extend the deadline.
- After five minutes offline, kill the character on that tile if still alive. Drop carried and equipped items once, preserving the registered player's vault. Guest identity expiry at three minutes does not shorten the character's five-minute timer. See [logout and idle death](DESIGN.md#logout-and-idle-death).

## Gameplay priorities

- Make the first fight understandable with Punch, Run and Parry. Keep PvE worthwhile even on an empty server.
- Let weapons and five accessories create builds. Preserve classless, level-free progression.
- Dexterity sets initiative only. Test one action each at 20 vs 5 Dex. Parry cancels the first incoming attack and inflicts one move of Stun. On a miss, drain current mana and stun the defender. Refill mana once per applicable turn, including early combat rounds.
- Test Run at equal Dexterity (50%), against 1.5× Dex (10% floor) and with 3× Dex (90% ceiling). Failure consumes 10 mana and the current action only.
- Keep inventory, equipped gear and vault storage separate. Never let death delete banked items or duplicate loot.
- Protect beginners while leaving room for extreme builds. Treat balance numbers marked for playtesting as adjustable.
- Use original pixel art. Keep private reference images and credentials out of the repository.

## Working on the prototype

1. Edit the source under `dist/` directly. It is tracked and hand-written. Avoid a second bundled copy.
2. Keep game rules in `dist/game.js` and shared encounter and session handling in `room.mjs`. Accept player intent only on the server and validate it against current state.
3. Run `node test.js` and syntax-check changed scripts. Add regression tests for rule changes. For UI work, check movement, combat, gear, extraction and reload in a browser.
4. For networking changes, test two independent sessions on the same tile. Verify initiative, target selection, one-time loot and reconnect behavior.
5. Preserve saves when changing item indices or state shape. Document migrations and limitations. Keep the README accurate about which features are live.

Keep owner-facing updates short. Report what changed, what was tested and any outstanding blocker.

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
