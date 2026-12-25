# maisword art library

![maisword](maisword-logo.png)

[Illustrated style sheet](maisword-style-guide.png) · [Art direction](../STYLEGUIDE.md) · [Production checklist](../todos/README.md)

## Sprite sheets

Each row reads left to right. The first three sheets use transparent 42 × 42 cells. Frame zero begins at the upper left. Crop frame n at x = 42 × n, y = 0. Use integer scaling and nearest-neighbor sampling.

![Ranger variants](rangers.svg)

**[Rangers](rangers.svg)** · Default, Sunblade, Buckler, Oak helm, Mail, Swift boots, combined loadout. These are equipment previews. Breeches and Gauntlets occupy frames 7 and 8.

![World countdown](countdown.svg)

**[World timer](countdown.svg)** · Five 56 × 32 sprites in order from 5 to 1. One frame per second, with a matching number of lit pips.

![Items](items.svg)

**[Items](items.svg)** · Twelve 12 × 12 icons in game item ID order, then Mana, Dexterity and HP. Power uses the Sunblade and Armor uses the Buckler. Gear, bag and vault share these icons.

![Monster sprites](monsters.svg)

**[Monsters](monsters.svg)** · Slime, Wolf, Wraith, Ogre.

![World sprites](world.svg)

**[World and effects](world.svg)** · Tree, extraction gate, loot chest, dizzy spiral.

## Interface and environment

| File | Contents |
| --- | --- |
| [Landscape](landscape.svg) | 384 × 224 lobby and combat backdrop |
| [Pixel type](type.svg) | 8 × 14 cells in order, digits 0–9, A–Z, space, hyphen |
| [Google icon](google.svg) | 16 × 16 grid for the sign-in button |
| [Transparent logo](maisword-logo.png) | Approved wordmark at its original aspect ratio |
| [Reference sheet](maisword-style-guide.png) | Art direction and interface examples |

![Landscape](landscape.svg)

## Updating the exports

Run `node assets/export.mjs` from the repository root with Node 22 or newer. Commit regenerated SVGs with changes to [map rendering](../dist/map.js), [pixel lettering](../dist/ui.js), or the [login icon](../dist/index.html). The game draws sprites directly in the browser. Terrain, rivers, bridges and targeting marks use the map renderer. [CSS](../dist/style.css) defines frames, colors and the presence indicator.

The PNGs mirror the approved [originals](../art/). When changing the logo, keep [the served copy](../dist/logo.png) in sync.

![End of run](memorial.svg)

The death screen uses this 240 × 72 sunset scene.
