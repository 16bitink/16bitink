# Whale size comparison: art status

**Nothing left to paint.** Every animal and every meal in the video is painted (checked 2026-12-01: `MISSING_WHALES` lists only `perucetus`, `MISSING_MEALS` is empty). The only figure that stays unpainted is *Perucetus colossus*, and that is by design.

## Where each painting lives

| On screen | File |
|---|---|
| Vaquita (and its calf, the seven on the survey card) | `vaquita.ts` |
| Harbour porpoise | reused: `../../orcastomach/art/porpoise.ts` |
| Bottlenose dolphin (step 3 and the range card) | `bottlenose.ts` |
| Beluga | `beluga.ts` |
| Narwhal (tusk in `drawExtra`, grown by `u`) | `narwhal.ts` |
| Long-finned pilot whale | `pilot.ts` |
| Orca | reused: `../../foodchain/art/orca.ts` |
| Gray whale (the scoop and its sediment plume) | `gray.ts` |
| Humpback | reused: `../../foodchain/art/humpback.ts` |
| Sperm whale | reused: `../../kraken/whaleArt.ts` |
| Bowhead | `bowhead.ts` |
| Fin whale (the lunge, the asymmetric jaw) | `fin.ts` |
| Blue whale | reused: `../../foodchain/art/blueWhale.ts` |
| Argentinosaurus (the twist's dinosaur check) | `argentinosaurus.ts` (via `props.ts`) |
| Salmon, capelin, Greenland halibut, amphipods | `mealsPainted.ts` |
| Small fish, herring, mackerel, "fish", cod, krill, copepods, squid, giant squid, seal | reused (see `meals.ts`) |

`toothed.ts` and `baleenKit.ts` hold the shared pieces of the toothed whales and the baleen whales.

## Ghost only, by design

- `perucetus` (*Perucetus colossus*): never painted solid. The twist draws it as a grey **dashed** outline (`traceWhale` with its build, from `placeholders.ts`) over a fossil-rib motif, swelling up and then shrinking 2023 → 2024 → 2025. Keep it that way: no skeleton gore, no solid animal.

## If a painting is ever redone

1. Export a `RawWhale` (see `contract.ts`) from its own file: a **full side view, FACING RIGHT**, about `len` px long, **snout tip to the notch of the flukes** (the narwhal: upper-jaw tip, not the tusk tip). `gulp` 0..1 opens the mouth; `t` is idle motion only and `beat` the fluke phase, and neither may move the snout tip; `mouth` says where meals go in; anything past the snout goes in `drawExtra`; keep `build`; set `painted: true`.
2. Swap it into `REUSED` in `roster.ts`. `fitWhale` measures the drawing once and places it facing left at the exact size.
3. Check it on `?video=whalesize-kit` and `?video=whalesize-kit&only=<id>` (red cross on the snout tip, red bracket for the length, yellow dot at the mouth, the gulp opening and shutting, a fade to 40% every other second).

**Fading:** never fade a painting with `globalAlpha` on the frame. Pass `alpha` in the pose: `fitWhale` paints it onto a scratch canvas and lays that down faded once, because column-drawn bodies overlap their strips and stripe at `globalAlpha < 1`.

**Style:** pen-drawn but painterly, like `foodchain/art/blueWhale.ts`: layered washes a little off the outline, light along the back, thin interior ink, a firm outline and a real eye with a catchlight. No `ctx.filter` on big sprites (it blanks the canvas). The video shows the animal's **left** side (it faces screen-left).
