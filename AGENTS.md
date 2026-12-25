# MaikaSword master instructions

Read [DESIGN.md](DESIGN.md) before changing gameplay and [ARCHITECTURE.md](ARCHITECTURE.md) before changing networking or deployment. Follow the owner's latest decisions and update the relevant document when a rule changes. Keep proposals separate from implemented features.

## Current handoff

Keep the online-only client and Worker in sync. Read README.md and run both test suites before release. The owner prefers short updates. The original art reference is private and described in DESIGN.md.

## Core game rules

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
