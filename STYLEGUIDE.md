# maisword · Visual style guide

![The maisword world, default skin, enemies, equipment, interface and status icons](art/maisword-style-guide.png)

Use this sheet for all new art and interfaces. [Master design](DESIGN.md) governs mechanics, item counts and balance. Values and equipment examples in the picture illustrate appearance only.

## Identity

Use the [transparent logo](art/maisword-logo.png) at its original aspect ratio. Use lowercase **maisword** in text. Keep the downward silver sword, gold guard, turquoise jewel, capped leather grip and sparkle on the i. Leave one letter-height of clear space around the mark. Below 160 px wide use plain text. Never redraw the wordmark with a font.

## Player and equipment

The base player has tousled brown hair, an ivory shirt, brown trousers, plain shoes and bare hands. Reserve the hood and scarf for wearable items. A new player must look unequipped.

| Slot | Visible change | Restore on removal |
| --- | --- | --- |
| Helmet | Cover hair under the helmet silhouette. Leave the face visible where the design allows. | Hair and ears |
| Chest | Replace shirt and shoulders. Draw rear capes behind the body. | Shirt |
| Pants | Replace legs from belt to ankle. | Cloth trousers |
| Gloves | Follow the hands under held objects. | Bare hands |
| Boots | Cover the trouser cuffs and follow the feet. | Plain shoes |

Each armor item needs an independent layer for every facing and animation frame. Use the same foot pivot, hand anchors and scale as the base sprite. Mirror only symmetric art. Draw rear elements first, then body, legs, boots, chest, headgear, hands and held items. Adjust occlusion for back views.

Use confirmed equipment for local and remote sprites, portraits and inspection views. Portraits show only the pieces in frame. Bag and vault contents never change appearance. Mark previews clearly. Removing one piece restores only its region. Rebuild from current gear after reconnect or death. Test mixed sets, bare head with armor, helmet alone and full removal.

## Tileset polish

Break up repeating grass with small clusters of blades and occasional stones. Feather dirt paths into grass with stepped pixel edges. Match shoreline corners across adjacent tiles and use a thin band of pale foam against cyan water. Keep tile centers low contrast so sprites and loot remain easy to spot. Review a full 9 × 9 patch at gameplay scale for seams and obvious repeats.

## World and creatures

- Use crisp square pixels, stepped shading, upper-left highlights and cool contact shadows. Snap to the pixel grid and scale sprites by whole numbers with nearest-neighbor sampling.
- Greenreach uses an overhead view with visible building fronts, copper roofs, yellow-green canopy clusters and cyan water. Keep paths quiet around feet. Use rocky banks, bridge arches and torch pairs to identify crossings and entrances.
- Give dungeons a clear horizontal route with violet masonry and pools of torchlight. Keep the exit visible on the left. Reserve the largest silhouette and gold loot glints for the boss end.
- Distinguish enemies by outline at map scale. The slime is low and round, the fox has a sweeping tail and the stone guardian has broad shoulders and antlers. Keep targeting marks outside silhouettes.

## Interface

Use these production color targets in sRGB. Pine ink #081D20 backs panels in #143337. Use ivory #FFF0CD for text and gold #FFDA80 for frames and focus. Use scarlet #FF4357 for health, blue #169DFF for mana, amber #E89424 for primary buttons and forest #165941 for secondary actions.

Use a chunky pixel serif for headings and a legible system face for long text. Set headings at 24 px, body at 16 px and numeric labels at 14 px or larger with tabular figures. Use a 4 px spacing unit, 8 px gaps, 16 px panel padding and thin gold borders with clipped corners. Keep controls at least 44 px tall.

Keep the world left and controls right on wide layouts. Stack on narrow screens with the turn clock, resources and current action visible. Use icon plus current / maximum for each bar. Show target, cost and chance before commitment. Mark focus with an outer ring, queued moves with a check and label, and unavailable actions with a reason. Preserve contrast without relying on hue.

## Status and motion

| Effect | Mark | Placement |
| --- | --- | --- |
| Stun | Open gold dizzy spiral, dark gaps between loops | Above the affected head and beside “Stunned · 1 move” until the skip resolves |
| Poison | Purple skull with lime droplets | Beside the remaining duration |
| Barrier | Faceted cyan shield | Beside remaining absorption |

Keep status marks above the tallest helmet. The spiral must read when still. Allow a gentle wobble during Stun and freeze it for reduced motion. Never delay turn feedback for animation. Poison and Barrier remain design proposals.

## Review before release

Check silhouettes on bright grass and dark stone at normal zoom, gear swaps in every facing, focus by keyboard, 320 px layouts, long labels, reduced motion and status readability in grayscale.
