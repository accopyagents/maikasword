# MaikaSword master instructions

Read [DESIGN.md](DESIGN.md) before changing gameplay and [ARCHITECTURE.md](ARCHITECTURE.md) before changing networking or deployment. Follow the owner's latest decisions and update the relevant document when a rule changes. Keep proposals separate from implemented features.

## Current handoff

The immediate goal is a standalone Cloudflare Workers Static Assets deployment of the existing solo game. Read the release status in [README.md](README.md) first. Leave multiplayer and new features for later. The owner prefers short updates. The original art reference is private and described in DESIGN.md.

## Gameplay priorities

- Make the first fight understandable with Punch, Run and Parry. Keep PvE worthwhile even on an empty server.
- Let weapons and five accessories create builds. Preserve classless, level-free progression.
- Dexterity sets initiative only. Test one action each at 20 vs 5 Dex. Parry cancels the first incoming attack and inflicts one move of Stun. On a miss, drain current mana and stun the defender. Refill mana once per global turn.
- Test Run at equal Dexterity (50%), against 1.5× Dex (10% floor) and with 3× Dex (90% ceiling). Failure consumes 10 mana and the current action only.
- Keep inventory, equipped gear and vault storage separate. Never let death delete banked items or duplicate loot.
- Protect beginners while leaving room for extreme builds. Treat balance numbers marked for playtesting as adjustable.
- Use original pixel art. Keep private reference images and credentials out of the repository.

## Working on the prototype

1. Edit the source under `dist/` directly. It is tracked and hand-written. Avoid a second bundled copy.
2. Keep game rules in `dist/game.js` so solo play and the local server use the same simulation. Accept player intent only on the server and validate it against current state.
3. Run `node test.js` and syntax-check changed scripts. Add regression tests for rule changes. For UI work, check movement, combat, gear, extraction and reload in a browser.
4. For networking changes, test two independent sessions on the same tile. Verify initiative, target selection, one-time loot and reconnect behavior.
5. Preserve saves when changing item indices or state shape. Document migrations and limitations. Keep the README accurate about which features are live.

Keep owner-facing updates short. Report what changed, what was tested and any outstanding blocker.
