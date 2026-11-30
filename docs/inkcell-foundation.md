# InkCell foundation kit

For the agents building the sim, play scene, editor and levels. Design contract: `docs/inkcell-design.md`.
Package `games/inkcell` (`@16bitink/inkcell`): `pnpm --filter @16bitink/inkcell dev|test|typecheck`, dev port 5182.

## Run it

- `pnpm --filter @16bitink/inkcell dev`, then `http://localhost:5182/` (Phaser: Speck swims over the water tile, `src/scenes/SwimScene.ts`, a placeholder) and `/specimens.html` (the plate: every ch1 species, every part at tiers 1-3, food, protein, ring; `?still=SECONDS` freezes the clock).
- Screenshot with the dev server running: `node dev/snap.mjs [page] [out.png] [x,y,w,h]` (`VIEW=WxH` sets the window). Default writes `dev/shots/specimens.png`.
- `src/art/img/` and `dev/art/` belong to the generated-art pipeline (bosses, backdrops, water tile, menu). Don't hand-edit.

## Body space (everything uses it)

The cell faces +x, its outline fits the unit circle (radius 1), y points down as on screen, angles go from +x towards +y. World = body × the cell's radius, rotated by its facing (`toWorld` / `toBody`). Speeds are in radii/s, so they scale with size steps.

## src/design (Node-safe; import from `src/design`)

- Types: `PartKind` (`whip cilia jet filter jaws sucker spike toxin shock plates eyespot feelers`), `Tier` 1-3, `PlacedPart { kind, tier, angle, mirror? }` (mirror = a copy at -angle, drawn flipped, counts as two), `CellDesign { body: { aspect 1..2.2, bulge -1..1 }, ink, pattern, parts, eyes? }`, `InkName` (`moss teal sky violet rose madder ochre sepia`), `Pattern` (`plain stipple stripes rings`), `EyeLook` (`bright sleepy grumpy worried`), `Unlocked = Partial<Record<PartKind, Tier>>` (highest unlocked tier).
- `CATALOGUE[kind]`: `{ name, slot: 'front'|'back'|'anywhere', layer: 'membrane'|'inner'|'shell', max, button?: 'dash'|'toxin'|'shock', diet?: 'plant'|'meat'|'both', tiers: { 1|2|3: { cost, size, span, effects } } }`. `size` = reach out of the membrane (radii), `span` = half the membrane arc it covers (rad). Effects: `speed turn eat bite drain sting armor view sense power hurt cooldown`. Tune numbers there only. `FRONT_ARC 0.96`, `BACK_ARC 1.05`, `MAX_PARTS 16`.
- Geometry: `radiusAt(body, phi)`, `pointAt(design, angle) -> { x, y, nx, ny, normal, r }`, `outline(design, steps=96) -> Pt[]`, `insideBody(design, x, y)`, `partInstances(design) -> PartInstance[]` (mirrors expanded, `flipped`, `source` index), `hitAreas(design) -> HitArea[]` with `role: 'mouth'|'spike'|'plate'|'vent'|'zap'` and a shape (`arc { center, span, inner, outer }` measured from the membrane, or `circle { x, y, r }`), `insideHit(design, area, x, y)`, `wrapAngle`, `areaOf`, `toWorld(p, cx, cy, facing, scale)`, `toBody(...)`.
  - mouths (filter/jaws/sucker): arc ±span, from 0.18 inside the membrane to `size` out.
  - spike: tip circle r = 0.28·size near the tip. plates: arc ±span, out to `size` (armor on that side).
  - jet/toxin: vent circle (r 0.16) at `size` out (where the dash pushes from and the cloud starts). shock: circle r = `power` around the centre.
- `stats(design) -> { topSpeed, turnRate, hearts, mass, view, buttons, diet: 'plant'|'meat'|'both'|'none', totals, cost, counts }`. `BASE`: speed 1.6 radii/s, turn 2.2 rad/s, 3 hearts (+1 when mass ≥ 1.3), part mass 0.04, long bodies turn slower, eyespot view capped at +0.45. Speed divides by √mass.
- `validate(raw: unknown, unlocked) -> { ok: true, design } | { ok: false, errors }`: shape, ranges, enums, locked tiers, slots, per-kind max, total parts, overlapping footprints (only within one layer: eyes may sit over mouths, plates over cilia). Returns a clean copy. `ALL_UNLOCKED` for NPCs. `slotAllows(slot, angle)` for the editor.
- `SPECIES[id]` (`speck bacterium grazer nipper puffball blob`): `{ name, latin, design, size (radius vs Speck), temper }`. `SPECK` = the player's start (filter, 2 cilia pairs, 2 eyespots). Green Beads are food art, Whirly a generated image.
- `designHash(design)`, `bodyHash(design)` (FNV-1a hex): cache keys.

## src/art (browser; import from `src/art`)

- `UNIT_PX = 100` px per body unit in every texture. `BOIL_FRAMES 3`, `BOIL_FPS 8` (as InkFish). Palette: `WASHES[ink]`, `PART_WASH`, `PAPER #f4eddc`, `INK #1b1a1f`. `Pen` is InkFish's (`src/art/pen.ts`, rng in `src/sim/rng.ts`).
- Phaser: `new CellView(scene, design, radiusPx, seed?)` → `.container` (set its x/y, depth), `.setFacing(rad)`, `.setRadius(px)`, `.update(seconds)` each frame, `.destroy()`. Bakes its textures on first use.
- Static canvas: `drawCell(ctx, design, { x, y, radius, facing, time, seed? })` for menus, editor thumbnails, the plate.
- Textures (lazy, `ensureCellTextures(scene, design)`, `ensureFoodTextures(scene)`, `ensureTexture(scene, key, make)`):
  - `cell-body-<bodyHash>-<f>`: `BODY_TEX` (212 px) square, centred. `bodyCanvas(design, f)`.
  - `cell-part-<kind>-<tier>-<f>`: drawn pointing +x, origin `partLayout(kind, tier).ox/.oy` = the membrane anchor. `partCanvas({ kind, tier, frame })`.
  - `cell-part-eyespot-<tier>-<look>-<l|r>-<f>`: centred on the eye; frames 0-2 open boil, 3 half, 4 shut (`EYE_FRAMES`); placed `EYE_INSET` inside, never rotated (they look forward).
  - `cell-food-plant-<single|pair|four|chain>-<f>`, `cell-food-protein-<f>`, `cell-ring-<f>` (6 frames, `RING_FPS 8`). Sizes `FOOD_SIZE { plant 0.2, protein 0.2, ring 0.4 }` units; texture side `foodTexSize(kind)`.
- Frames per part (`PART_ART[kind].frames/fps/layer`): whip 8 @14, cilia 4 @10, jet 4 @6 (squeeze, squirt on 2), filter 3, jaws 4 (open 0.06→0.58 rad), sucker 3, spike/plates 3 (boil), toxin 3 (drop grows), shock 4 (frame 0 quiet, sparks on 1-3), eyespot 5, feelers 4. For game feel, the play scene may drive jaws/jet/shock frames from sim events instead of time (`placements(design)` gives each sprite's variant, position, rotation, flip, origin and depth; `partFrameAt` is the default clock).
- Layers: `under` (whip, cilia, jet, spike, feelers: bases tucked under the body) < body < mouths/toxin/shock < plates < eyes.

## Numbers that matter

- Speck: round, teal, 3 hearts, plant diet, no buttons. Nipper 1.1×, Puffball 1.5×, Blob 3× Speck's radius.
- Part reach (tier 1/2/3): whip 1.0/1.25/1.5, spike 0.4/0.55/0.7, sucker 0.5/0.64/0.78, feelers 0.6/0.8/1.0. Keep hit areas in step with art: change `size`/`span` in the catalogue, never in art files.
- Cilia and plates are drawn on an arc of radius 0.7/0.92: put them on the sides of long bodies, not on the pointed ends.

## Performance

Measured 2026-11-30 (`node dev/perf.mjs '?level=8&bot'`, M1 Pro, Chrome 158). Baseline: **5–6 fps** at 1440×900@2x and ~7 fps on the phone profile (844×390@3, CPU 4× throttled). After: 60 fps on both, no frame over 50 ms through three size steps at 4× speed.

- **The cause** was the backdrop's 2D canvas, not Phaser: Chrome's GPU canvas (Skia Graphite) takes a slow path for CanvasPattern fills under a transform and for drawImage from an `<img>`; three scaled full-screen water/glass fills cost ~100–150 ms a frame. The editor's slide had the same fills (~18 fps while editing). Sim, scene sync, HUD and WebGL submit were all under 2 ms even throttled.
- **Rules for later chapters:**
  - Never fill with a CanvasPattern or drawImage an `<img>` per frame. Copy images to a canvas once (`toCanvas`) and tile with `tileFill` (whole-pixel drawImage per tile). Anything still (the editor's glass, water, meniscus) is baked once per size and blitted.
  - The depth's camera blur (4 steps at medium quality) is the biggest GPU pass; fewer steps with wider offsets shows banding, so keep it and skip the camera when the depth is empty (done). Don't add more full-screen filters.
  - The stage renders at min(DPR, 2) and steps down to 1.7× then 1.4× after 2.5 s of slow frames (`src/app/renderScale.ts`), climbing back once after 20 s of fast ones. On a 5K display or a busy GPU this is what keeps it playable.
  - Bake every texture a level needs before play (textures count stays flat during play in `?perf`; a jump means a mid-play bake). DOM HUD: write only when a value changes.
- **Measuring:** `?perf` (dev) or `host.devTools` (DEV_UNLOCK) shows the ink readout (fps, worst frame of the last second, sprites, textures; `?perf` adds sim/sync/backdrop/gl ms and draw calls) on every screen; `window.__perf.summary()` for scripts. `dev/perf.mjs` takes VIEW, DPR, THROTTLE, TOUCH, PROFILE=1 (top JS self time), SHOT. Other agents' browsers share the GPU: compare A/B inside one run, not across runs.

## Tests

`test/design.test.ts` (geometry, hit areas, stats monotonic per tier, validate rejects, catalogue), `test/placement.test.ts` (art anchors match geometry, draw order, keys). Add sim tests under `test/` next to them.

Dialog check: `/dialogs.html` renders every DOM dialog, toast, HUD and editor panel with the longest real strings (all 50 levels, the catalogue) and reports text escaping its plate in `window.__issues`; `VIEW=1440x900 node dev/snap.mjs "dialogs.html?scale=0.5&cols=2" out.png` (phone: `VIEW=844x390 TOUCH=1`, scale 0.8) prints the overflow list and saves a contact sheet. Run it after any UI change.

Wording: player text says **mutation** and **protein**; code keeps `ring` (RingView, `ring` goals, `ringKey`, texture keys) and `dna` (`view.dna`, the bank). Do not rename the identifiers, only the words a player reads. The mutation art is a short golden DNA double helix (`ringCanvas` in `src/art/foodArt.ts`).
